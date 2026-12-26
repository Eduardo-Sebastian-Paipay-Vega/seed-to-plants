---
name: f1-gate0-auditor
description: Audita en modo solo lectura la completitud de **`Fase 0` (`F1-INI-01` / `F1-GATE-00`)** antes de iniciar `F1-PRO-01` en `Fase 1`. Verifica que las 12 etapas de `Fase 0` (`G0`, `F1a`, `F1b`, `F2/G1`, `F3/F4/G2`, `F5`, `F6a/DOC-002`, `F6b/FAS-006`, `F7/G3`, `F8/FAS-008`, `G4/FAS-019`, `FIN/DDS_LISTO_SDD`) hayan emitido sus artefactos obligatorios, que `G4` esté en `APROBADO` o `APROBADO_CON_OBSERVACIONES`, y que no existan `BLOQUEANTE` abiertos. Emite `audit-f1-gate0.yaml` o bloquea con `PHASE0_INPUT_INCOMPLETE`. Incluye `scripts/audit-fase0-inputs.mjs`.
---

# `/f1-gate0-auditor` — Auditoría de Completitud de `Fase 0` (`F1-INI-01` / `F1-GATE-00`)

Garantiza que **`F1-INI-01`** actúe como una **compuerta de verificación *fail-closed*** antes de descomponer requisitos en `F1-PRO-01`: comprueba que **todas las etapas de `Fase 0` (`Fase 0.0` + `Fase 0.1`)** estén completas y hayan producido sus artefactos obligatorios.

> Referencias (*progressive disclosure*):
> - [`references/fase0-required-artifacts.yaml`](references/fase0-required-artifacts.yaml) — lista cerrada de las 12 etapas de `Fase 0` y sus archivos obligatorios (alineada 1:1 con `AUDITORIA_COMPLETA_FASE_0.md`).
> - [`scripts/audit-fase0-inputs.mjs`](scripts/audit-fase0-inputs.mjs) — validador determinista sin dependencias (`--self-test` o `--project <ruta-proyecto>`).

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Etiquetas cubiertas** | `F1-INI-01` + `F1-GAT-01` (`F1-GATE-00` sobre `F1-E-01`) |
| **Entrada (solo lectura)** | Raíz de proyecto con los outputs de `Fase 0`: `docs/discovery/`, `docs/dds/00-gobernanza/`, `docs/fase-0/`, `pk-v3/`, `DOC-001-stakeholders/outputs/`, `F0-SUB-06-pov-roles/outputs/`, `pk-v4/` y `dds-baseline-f0/` |
| **Salidas** | `audit-f1-gate0.yaml` (reporte de cobertura por etapa, archivos faltantes, estado de `G4`) + veredicto `PASS` \| `PHASE0_INPUT_INCOMPLETE` |
| **Handoff** | `PASS` habilita `F1-PRO-01` (*Descomposición de RFs* → `Lt - V.4`); `PHASE0_INPUT_INCOMPLETE` detiene el flujo |

---

## 2. Flujo de Verificación (`Mermaid`)

```mermaid
flowchart LR
    F0["Outputs Fase 0<br/>(12 etapas G0..FIN)"] --> CHK["audit-fase0-inputs.mjs<br/>(solo lectura)"]
    CHK --> G4{"¿G4 APROBADO o<br/>APROBADO_CON_OBS?"}
    G4 -->|"No / faltan archivos"| BLK["PHASE0_INPUT_INCOMPLETE"]
    G4 -->|"Sí (12/12 OK)"| OUT["audit-f1-gate0.yaml<br/>→ PASS a F1-PRO-01"]
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-GATE0-01 (`DEBE`):** verificar la existencia de los artefactos obligatorios de las **12 etapas** de `Fase 0` (sin saltos ni omisiones).
- **R-GATE0-02 (`DEBE`):** verificar que `G4` (`/pk-v4/auditoria-final/handoff.yaml`) reporte `veredicto_auditoria` ∈ `{APROBADO, APROBADO_CON_OBSERVACIONES}` con `0` `BLOQUEANTE`.
- **R-GATE0-03 (`DEBE`):** verificar la presencia de `EXC-wont-have.yaml`, `DOC-001-glosario.yaml`, `DOC-002` y `baseline-fase-0.yaml` (`DDS_LISTO_SDD`).
- **R-GATE0-04 (`NO DEBE`):** modificar ni escribir archivos dentro de las carpetas de `Fase 0` (auditoría estrictamente solo lectura).
- **R-GATE0-05 (`DEBE`):** emitir **`PHASE0_INPUT_INCOMPLETE`** si falta cualquier artefacto obligatorio o `G4 = RECHAZADO`.
- **R-GATE0-06 (`DEBE` — vigencia e impacto en código):** comprobar que la línea base/rama de `Fase 0` sea la **vigente** frente al repo hermano de código/API (`PHASE0_STALE_BASELINE` si hay commits/RF más recientes) y ejecutar un **chequeo de solo lectura** de impacto en código antes de aprobar cualquier `ADR` que elimine capacidades existentes (ej. IA de pago).

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Falta `dds-baseline-f0/baseline-fase-0.yaml` | Asumir `Fase 0` cerrada | **BLOQUEAR** (`PHASE0_INPUT_INCOMPLETE`) y pedir `/f0-cierre-documental` |
| `G4 = RECHAZADO` | Avanzar a `F1-PRO-01` | **BLOQUEAR** (`PHASE0_INPUT_INCOMPLETE`) y devolver a `F7`/`G4` |
| `G4 = APROBADO_CON_OBSERVACIONES` | Ocultar observaciones | Permitir **`PASS_WITH_WARNINGS`** registrando observaciones en `audit-f1-gate0.yaml` |

- **Caso A (Válido canónico):** 12/12 etapas completas, `G4 = APROBADO`, `0` bloqueantes → `PASS` (`errors: 0`).
- **Caso B (Borde):** 12/12 etapas completas, `G4 = APROBADO_CON_OBSERVACIONES` → `PASS_WITH_WARNINGS` (`warnings: 1`).
- **Caso C (Inválido):** falta `pk-v4/decisiones-agregacion.csv`, falta `EXC-wont-have.yaml` o `G4 = RECHAZADO` → `PHASE0_INPUT_INCOMPLETE`.

---

## 4. Uso del CLI (`scripts/audit-fase0-inputs.mjs`)

```bash
# Auto-prueba determinista (Casos A, B y C)
node .claude/skills/f1-gate0-auditor/scripts/audit-fase0-inputs.mjs --self-test

# Auditar un proyecto real antes de ejecutar F1-PRO-01
node .claude/skills/f1-gate0-auditor/scripts/audit-fase0-inputs.mjs --project ./ruta-al-proyecto
```

---

## 5. Checklist Binario (`CHK-01..06`)

- [ ] `CHK-01`: Las 12 etapas (`G0`..`FIN`) tienen sus artefactos obligatorios verificados.
- [ ] `CHK-02`: `G4` está en `APROBADO` o `APROBADO_CON_OBSERVACIONES` con `0` `BLOQUEANTE`.
- [ ] `CHK-03`: `DOC-001-glosario.yaml`, `DOC-002` y `EXC-wont-have.yaml` existen y son legibles.
- [ ] `CHK-04`: `dds-baseline-f0/baseline-fase-0.yaml`, `indice-entregables-fase-0.csv` y `handoff-sdd.yaml` presentes.
- [ ] `CHK-05`: Auditoría ejecutada en modo solo lectura (sin mutar `Fase 0`).
- [ ] `CHK-06`: Dictamen `audit-f1-gate0.yaml` emitido (`PASS`, `PASS_WITH_WARNINGS` o `PHASE0_INPUT_INCOMPLETE`).
