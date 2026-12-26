---
name: bseg-master-loop
description: Orquestador maestro en loop persistente para todo el **Flujo BSEG** (`Fase 0` completa + `Fase 1` completa → `READY_FOR_PHASE_2`). Gestiona el avance en disco (`_bseg/estado.csv`) para no depender de la memoria del chat y poder cortar/reanudar en cualquier punto, encadena las 12 etapas de `Fase 0` con `/f1-gate0-auditor` (`audit-fase0-inputs.mjs`) y las etapas de `Fase 1` (`F1-PRO-01`, `F1-SUB-02`, `F1-SUB-03`, `F1-GATE-EXIT`) con el escáner físico `scripts/audit-fase1-outputs.mjs`. Cero dependencias externas.
---

# `/bseg-master-loop` — Orquestador Maestro en Loop Persistente (**Flujo BSEG**)

Ejecuta de principio a fin el **Flujo BSEG (`Fase 0` + `Fase 1`)** sin saltarse ninguna etapa ni perder el hilo entre sesiones.

> Referencias (*progressive disclosure*):
> - [`references/bseg-etapas-y-artefactos.yaml`](references/bseg-etapas-y-artefactos.yaml) — mapa cerrado de las **18 etapas** (`12` de `Fase 0` + `6` de `Fase 1`).
> - [`scripts/bseg_loop.mjs`](scripts/bseg_loop.mjs) — cola persistente `_bseg/estado.csv` (`init`, `estado`, `siguiente`, `actualizar`, `reanudar`, `--self-test`).
> - [`scripts/audit-fase1-outputs.mjs`](scripts/audit-fase1-outputs.mjs) — escáner físico de artefactos de `Fase 1` (`--project <ruta>`, `--self-test`), simétrico a `audit-fase0-inputs.mjs`.

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Entradas** | Idea del proyecto + carpeta raíz del proyecto destino (`--project <ruta>`) |
| **Estado persistente** | `_bseg/estado.csv` (escritura atómica: `PENDIENTE` \| `EN_CURSO` \| `APROBADO` \| `BLOQUEADO` \| `ESCALADO`) |
| **Salidas verificadas** | **`Fase 0` (`12/12` vía `audit-fase0-inputs.mjs`)** → **`Fase 1` (`6/6` vía `audit-fase1-outputs.mjs`)** → sello **`READY_FOR_PHASE_2`** |
| **Handoff** | Autoriza y entrega a [`/f2-first-go-orquestador`](../f2-first-go-orquestador/SKILL.md) (**`First Go` / `Fase 2`**) únicamente cuando `bseg_loop.mjs estado` dice **`TERMINADO`** y ambos escáneres devuelven `PASS` |

---

## 2. Flujo End-to-End (`Mermaid`)

```mermaid
flowchart LR
    INI(["Idea / Proyecto"]) --> F0["Fase 0 (12 etapas)<br/>G0 .. FIN-SDD"]
    F0 --> G0{"audit-fase0-inputs.mjs<br/>(12/12 PASS)"}
    G0 -->|"PHASE0_INPUT_INCOMPLETE"| F0
    G0 -->|"PASS"| F1["Fase 1 (F1-PRO-01 → F1-SUB-02<br/>[RF ∥ CU → F1-PRO-06] → F1-SUB-03)"]
    F1 --> GX{"audit-fase1-outputs.mjs<br/>(6/6 PASS)"}
    GX -->|"PHASE1_EXIT_BLOCKED"| F1
    GX -->|"PASS"| DONE(["TERMINADO · READY_FOR_PHASE_2"])
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-BSEG-01 (`DEBE`):** mantener el estado real en `_bseg/estado.csv` mediante `scripts/bseg_loop.mjs`; prohibido dar la corrida por terminada si `estado` no reporta `TERMINADO`.
- **R-BSEG-02 (`DEBE`):** bloquear la entrada a `Fase 1` hasta que `audit-fase0-inputs.mjs` retorne `PASS` (`12/12`).
- **R-BSEG-03 (`DEBE`):** bloquear el cierre `READY_FOR_PHASE_2` hasta que `audit-fase1-outputs.mjs` retorne `PASS` (`6/6`).
- **R-BSEG-04 (`NO DEBE`):** NO DEBE escribir código de producción durante `Fase 0` o `Fase 1` (`R-PLAN-ONLY`, `SCOPE_LEAK_VIOLATION`) ni sobrescribir paquetes congelados.
- **R-BSEG-05 (`DEBE` — QA independiente obligatorio):** ninguna etapa de generación por lotes (`F1-PRO-01`, `F1-SUB-02`, `F1-SUB-03`) puede cerrarse como `APROBADO` por autoevaluación; requiere dictamen independiente registrado.
- **R-BSEG-06 (`DEBE` — respaldo local):** tras cada tanda masiva de generación o corrección (`>= 10` archivos), hacer un **commit local de checkpoint** (sin push ni PR) antes de continuar.

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Sesión interrumpida a mitad | Reiniciar desde cero | Ejecutar `bseg_loop.mjs reanudar` y retomar desde la etapa `EN_CURSO` o primera `PENDIENTE` |
| Falta un archivo físico en disco | Marcar etapa `APROBADO` de palabra | Bloquear en `audit-fase0-inputs.mjs` o `audit-fase1-outputs.mjs` |
| `init` sobre `_bseg/estado.csv` existente | Sobrescribir el progreso | Rechazar con `ERR_STATE_EXISTS` |

- **Caso A (Válido canónico):** `12/12` `Fase 0` + `6/6` `Fase 1` verificados en disco → `estado: TERMINADO`, `READY_FOR_PHASE_2`.
- **Caso B (Borde):** sesión cortada en etapa `10/18` → `reanudar` devuelve exactamente la etapa `10/18` sin perder avances previos.
- **Caso C (Inválido):** falta `domain-manifest.yaml` o `DICTAMEN-F1-06.md` → `audit-fase1-outputs.mjs` devuelve `PHASE1_EXIT_BLOCKED` (`exit 1`).

---

## 4. Comandos CLI

```bash
# 1. Inicializar cola persistente del Flujo BSEG en un proyecto
node ~/.claude/skills/bseg-master-loop/scripts/bseg_loop.mjs init --state _bseg/estado.csv

# 2. Ver estado / siguiente etapa / reanudar tras un corte
node ~/.claude/skills/bseg-master-loop/scripts/bseg_loop.mjs estado --state _bseg/estado.csv
node ~/.claude/skills/bseg-master-loop/scripts/bseg_loop.mjs siguiente --state _bseg/estado.csv
node ~/.claude/skills/bseg-master-loop/scripts/bseg_loop.mjs reanudar --state _bseg/estado.csv

# 3. Marcar resultado de una etapa
node ~/.claude/skills/bseg-master-loop/scripts/bseg_loop.mjs actualizar --state _bseg/estado.csv --id F0-G0 --status APROBADO

# 4. Escanear físicamente los artefactos de Fase 0 y Fase 1
node ~/.claude/skills/f1-gate0-auditor/scripts/audit-fase0-inputs.mjs --project .
node ~/.claude/skills/bseg-master-loop/scripts/audit-fase1-outputs.mjs --project .

# 5. Auto-pruebas deterministas
node .claude/skills/bseg-master-loop/scripts/bseg_loop.mjs --self-test
node .claude/skills/bseg-master-loop/scripts/audit-fase1-outputs.mjs --self-test
```

---

## 5. Checklist Binario (`CHK-01..06`)

- [ ] `CHK-01`: `_bseg/estado.csv` inicializado y actualizado en cada etapa.
- [ ] `CHK-02`: `audit-fase0-inputs.mjs --project .` en `PASS` (`12/12` etapas de `Fase 0`).
- [ ] `CHK-03`: `F1-PRO-01` + `domain-manifest.yaml` congelados antes de bifurcar `F1-SUB-02`.
- [ ] `CHK-04`: `PK-V5` (`TERMINADO`), `Lt-V5/V6` (`audit_far04.py`) y `DICTAMEN-F1-06.md` presentes.
- [ ] `CHK-05`: `F1-SUB-03` (`G-07`, `G-08`, `G-09`) y `audit-fase1-outputs.mjs --project .` en `PASS` (`6/6`).
- [ ] `CHK-06`: `bseg_loop.mjs estado` reporta `TERMINADO` con sello **`READY_FOR_PHASE_2`**.
