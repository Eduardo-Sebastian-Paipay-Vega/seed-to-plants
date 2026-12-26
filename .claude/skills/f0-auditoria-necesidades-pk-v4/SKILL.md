---
name: f0-auditoria-necesidades-pk-v4
description: Ejecuta `F0-SUB-07` (`Auditoría de necesidades`) comparando en modo solo lectura los dos paquetes upstream (`PK - POV - RL` en `F0SUB06_APROBADO` y `PK - V.3` en `PK_V3_CONGELADO`). Detecta qué falta, evalúa con rigor **ventajas, desventajas, impacto, esfuerzo y riesgo** cada brecha o propuesta `PROP-NNN` antes de agregarla (anti-feature creep), resuelve conflictos inter-rol en el **`Bucle R3`** (`CONF-###` → endurecimiento, partición o compensación), valida **Gate `G3`** (`F0-GAT-09`: cero empates vacíos) y emite **`PK - V.4`** (`/pk-v4/`) con anexos estructurados (`decisiones-agregacion.csv`, `pk-v4-delta.yaml`, `conflictos-resueltos.yaml`, `manifest-pk-v4.yaml`, `handoff.yaml`).
---

# `/f0-auditoria-necesidades-pk-v4` — Comparación, Agregación y `PK - V.4` (`F0-SUB-07` / `G3`)

Cruza **`PK - POV - RL`** *(necesidades reales desde cada rol)* contra **`PK - V.3`** *(paquete base DDS congelado)* para decidir **con evidencia qué SÍ conviene agregar, qué ajustar y qué descartar**, analizando **ventajas y desventajas**, resolviendo contradicciones (`CONF-###`) y emitiendo **`PK - V.4`** listo para **`F8: Proceso Unicornio`**.

> Referencia (*progressive disclosure*):
> - [`references/matriz-decision-v4.md`](references/matriz-decision-v4.md) — plantillas de `decisiones-agregacion.csv`, `pk-v4-delta.yaml`, `conflictos-resueltos.yaml` y criterios de resolución (`endurecimiento`, `partición`, `compensación`).

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Etiquetas cubiertas** | `F0-SUB-07`, `F0-ART-25`, `F0-ART-26`, `F0-PRO-17`, `F0-LOP-05`, `F0-ART-27`, `F0-GAT-09` *(equiv. Flujo Integral: `F0-PRO-06`, `F0-LOP-03`, `F0-GAT-04`)* |
| **Entradas (solo lectura)** | 1. **`PK - POV - RL`** (`.agent-system/processes/F0-SUB-06-pov-roles/outputs/`: `pov-maestro.yaml`, `fichas/pov-rol-NNN-*.yaml`, `contradicciones-constructivas.md`, `handoff.yaml` en `F0SUB06_APROBADO`)<br>2. **`PK - V.3`** (`/pk-v3/`: `01-rf/`, `02-cu/`, `03-rl/`, `04-limites-contratos/`, `traceability/EXC-wont-have.yaml`, `handoff.yaml` en `PK_V3_CONGELADO`) |
| **Salidas multi-formato (`/pk-v4/`)** | `PK_V4_Resumen_Auditoria.md` *(frontmatter YAML)* + `decisiones-agregacion.csv` *(ventajas/desventajas/veredicto por ítem)* + `pk-v4-delta.yaml` *(solo cambios aceptados sobre `PK - V.3`)* + `conflictos-resueltos.yaml` *(`CONF-###`)* + `manifest-pk-v4.yaml` + **`handoff.yaml`** (`G3_APROBADO` / `PK_V4_CONGELADO`) |
| **Handoff** | Alimenta **`F0-PRO-18` (`F8: Proceso Unicornio` — delta post-V4)** |

---

## 2. Flujo de Ejecución (`Mermaid`)

```mermaid
flowchart LR
    POV["PK - POV - RL<br/>(F0SUB06_APROBADO)"] --> COMP["1. Comparación y<br/>cruce de brechas"]
    V3["PK - V.3<br/>(PK_V3_CONGELADO)"] --> COMP
    COMP --> EVAL["2. Evaluación Ventajas vs.<br/>Desventajas (Impacto/Esfuerzo/Riesgo)"]
    EVAL --> R3{"3. Bucle R3:<br/>¿CONF-### abierto?"}
    R3 -->|"Sí"| RES["Endurecimiento / Partición /<br/>Compensación"]
    RES --> R3
    R3 -->|"No"| G3{"Gate G3:<br/>F0-GAT-09"}
    G3 -->|"FAIL"| EVAL
    G3 -->|"PASS"| V4["PK - V.4 (/pk-v4/)<br/>+ handoff.yaml (G3_APROBADO)"]
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-01 DEBE:** verificar `F0SUB06_APROBADO` y `PK_V3_CONGELADO` antes de comparar; prohibido modificar `/pk-v3/` o `F0-SUB-06-pov-roles/outputs/`.
- **R-02 DEBE:** evaluar **todo ítem candidato** (`brecha`, `parcial`, `PROP-NNN`, `permiso_faltante`, `permiso_excesivo`, `RN en fricción`) con **ventajas, desventajas, impacto, esfuerzo, riesgo y veredicto explícito** (`incorporar_v4`, `ajustar_existente`, `diferir_backlog`, `descartar`).
- **R-03 DEBE:** resolver cada `CONF-###` en `Bucle R3` con **endurecimiento**, **partición** o **compensación** (cero empates vacíos o "se verá luego").
- **R-04 NO DEBE:** aprobar una propuesta que colisione con `EXC-wont-have.yaml` sin un `ADR` explícito fuera de esta subfase.

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Brecha sin análisis de desventajas | Aprobarla por entusiasmo | Mantener `en_evaluacion` y completar ventajas/desventajas/riesgo |
| `CONF-###` bloqueante sin consenso | Elegir una postura en silencio | Devolver a `Bucle R3` y escalar al patrocinador/usuario con 2–3 opciones |
| Propuesta choca con `EXC-wont-have.yaml` | Incluirla en `pk-v4-delta.yaml` | Marcar `descartar` (requiere `ADR` formal para reabrir) |

- **Caso A (Válido):** `PROP-001` (cuadre parcial de caja) aporta ventajas claras, esfuerzo bajo, riesgo controlado, `limpio` contra `EXC` → `incorporar_v4` en `pk-v4-delta.yaml`.
- **Caso B (Borde):** `CONF-001` (anulación en 1 clic vs aprobación de supervisor) → resuelto por **partición**: anulación `< umbral` en 1 clic + `>= umbral` requiere aprobación → `G3` `PASS`.
- **Caso C (Inválido):** `PROP-099` sin análisis de desventajas y colisionando con `EXC-wont-have.yaml` entra a `pk-v4-delta.yaml` → rompe **`R-02`/`R-04`**, `Gate G3` `FAIL`.

---

## 4. Checklist Binario — Gate `G3` (`F0-GAT-09` / `F0-GAT-04`)

- [ ] `CHK-01`: Entradas `F0SUB06_APROBADO` y `PK_V3_CONGELADO` verificadas en modo solo lectura.
- [ ] `CHK-02`: 100% de brechas, `PROP-NNN` y hallazgos RBAC/RN evaluados con ventajas, desventajas y veredicto en `decisiones-agregacion.csv`.
- [ ] `CHK-03`: `0` conflictos `CONF-###` bloqueantes sin resolución concreta (`endurecimiento`, `partición` o `compensación`).
- [ ] `CHK-04`: Cero colisiones silenciosas contra `EXC-wont-have.yaml`.
- [ ] `CHK-05`: `pk-v4-delta.yaml`, `manifest-pk-v4.yaml` y `handoff.yaml` (`G3_APROBADO`) emitidos con trazabilidad 100% `PK - V.3 + POV → PK - V.4`.

> **Handoff:** al aprobar **`G3`**, `/pk-v4/` alimenta **`F0-PRO-18` (`F8: Proceso Unicornio` — delta post-V4)**.
