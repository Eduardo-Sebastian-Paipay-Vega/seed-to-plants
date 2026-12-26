---
name: f0-proceso-unicornio
description: Ejecuta **`F0-PRO-18` (`F8: Proceso Unicornio` — delta post-V4)** integrando el motor de oportunidades de valor (`Requirement Discovery Engine`: `JTBD + Event Storming + Benchmarking + Kano`, 6 categorías de oportunidad `Automatización / Inteligencia / Anticipación / Integración / Colaboración / Adaptabilidad`) sobre `PK - V.4` (`G3_APROBADO`), `PK - V.3` y `PK - POV - RL` en modo solo lectura. Evalúa cada propuesta con 12 criterios + la pregunta *"¿Qué sucede si NO incorporamos esta propuesta?"*, clasifica en `CORE / EXPECTED / DIFFERENTIATOR / INNOVATION / FUTURE / REJECTED` y decide con las 7 acciones (`INCORPORAR`, `AJUSTAR`, `FUSIONAR`, `SUSTITUIR`, `DIFERIR`, `DESCARTAR`, `PENDIENTE_EVIDENCIA`). Emite los 4 artefactos no duplicados en `/pk-v4/unicornio/` (`matriz-cobertura.csv`, `evaluacion-propuestas.csv`, `analisis-impacto-v4.md`, `informe-validacion-v4.md`) + `handoff.yaml` hacia **`F0-PRO-19`**.
---

# `/f0-proceso-unicornio` — Delta Inteligente Post-V4 (`F0-PRO-18` / `F8`)

No repite lo que ya hacen `F0-SUB-07`, `F0-SUB-06` ni `F0-PRO-15`: actúa como **capa de evaluación rigurosa, descubrimiento de oportunidades de diferenciación (`RD-07`) y control de regresión** sobre **`PK - V.4` (`G3_APROBADO`)**.

> **Principio rector:** el objetivo **no** es agregar la mayor cantidad de funciones, sino incorporar **únicamente** aquello que resuelva un problema real con valor demostrado y sin romper `PK - V.3` / `PK - V.4`.

> Referencias (*progressive disclosure*):
> - [`references/motor-unicornio-y-rd.md`](references/motor-unicornio-y-rd.md) — plantillas de `matriz-cobertura.csv`, `evaluacion-propuestas.csv`, 6 categorías de oportunidad y mapeo `RD-01..RD-10`.
> - [`references/fas-001-unicornio-schema.yaml`](references/fas-001-unicornio-schema.yaml) — contrato completo **`FAS-008`** *(evita colisión con `FAS-001` de compuertas)*: `operador_creacion` (`6` operadores), `clasificacion_kano`, `puntaje_compuesto`, cupos (`max_candidatas_activas = 3`, `ratio_paridad_unicornio = 80/20`, `umbral_evidencia_minima = 2`), `R-01..R-08` y `PV-01..03`.
> - [`scripts/validate-unicornio.mjs`](scripts/validate-unicornio.mjs) — validador determinista ejecutable (`--self-test` o `<candidatas.json>`).

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Etiquetas cubiertas** | `F0-PRO-18` *(equiv. Flujo Integral: `F0-PRO-08`)* |
| **Entradas (solo lectura)** | `/pk-v4/` (`G3_APROBADO`: `pk-v4-delta.yaml`, `decisiones-agregacion.csv`, `conflictos-resueltos.yaml`, `manifest-pk-v4.yaml`, `handoff.yaml`), `/pk-v3/` (`PK_V3_CONGELADO`) y `F0-SUB-06/outputs/` (`PK - POV - RL`) |
| **Salidas nuevas (`/pk-v4/unicornio/`)** | 1. `matriz-cobertura.csv` *(`cubierta / parcial / ausente / duplicada / contradictoria`)*<br>2. `evaluacion-propuestas.csv` *(12 criterios + "¿qué pasa si NO?" + 6 clases + 7 decisiones)*<br>3. `analisis-impacto-v4.md` *(frontmatter YAML + compatibilidad y control de regresión)*<br>4. `informe-validacion-v4.md` *(5 controles obligatorios + `CHK-01..06`)*<br>5. `handoff.yaml` *(estado `F8_UNICORNIO_APROBADO`)* |
| **Handoff** | Alimenta **`F0-PRO-19` (`Normalización e incoherencias`) → `F0-GAT-10` (`G4: Baseline DDS`) → `F0-FIN-01` (`Creación documentaria`)** |

---

## 2. Flujo de Ejecución (`Mermaid`)

```mermaid
flowchart LR
    IN["PK - V.4 (G3_APROBADO)<br/>+ PK - V.3 + PK - POV - RL"] --> COB["1. Cobertura A vs B<br/>(matriz-cobertura.csv)"]
    COB --> OPP["2. Oportunidades (6 cat.)<br/>JTBD + Event Storming + Kano"]
    OPP --> EVAL["3. Evaluación 12 criterios<br/>+ ¿Qué pasa si NO?<br/>(evaluacion-propuestas.csv)"]
    EVAL --> DEC["4. 7 Decisiones +<br/>CORE..REJECTED"]
    DEC --> REG["5. Impacto y Regresión<br/>(analisis-impacto-v4.md)"]
    REG --> VAL["6. 5 Controles + CHK-01..06<br/>(informe-validacion-v4.md)"]
    VAL --> OUT["handoff.yaml → F0-PRO-19"]
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-01 DEBE:** verificar `G3_APROBADO` en `/pk-v4/handoff.yaml` antes de ejecutar y mantener intactos los paquetes upstream.
- **R-02 DEBE:** evaluar cada propuesta con los **12 criterios**, la pregunta **"¿Qué sucede si NO incorporamos esta propuesta?"**, su clase (`CORE`, `EXPECTED`, `DIFFERENTIATOR`, `INNOVATION`, `FUTURE`, `REJECTED`) y una de las **7 decisiones** (`INCORPORAR`, `AJUSTAR`, `FUSIONAR`, `SUSTITUIR`, `DIFERIR`, `DESCARTAR`, `PENDIENTE_EVIDENCIA`).
- **R-03 DEBE:** ejecutar los **5 controles obligatorios**: trazabilidad bidireccional, control de regresión, control de contradicciones, control de evidencia insuficiente y control de alcance (`EXC-wont-have.yaml`).
- **R-04 NO DEBE:** aprobar como `INCORPORAR` ningún ítem marcado `PENDIENTE_EVIDENCIA`, clasificar `MUST_BE` como función unicornio, superar **`max_candidatas_activas = 3`** (`30%` esfuerzo máx.) ni aprobar candidatas con **`puntaje_compuesto = impacto * (confianza/100) * viabilidad < 35.0`** o **`clasificacion_kano != ATTRACTIVE`** (`FAS-001`). Ejecutar `node scripts/validate-unicornio.mjs <candidatas.json>`.

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Propuesta atractiva sin evidencia de usuario/mercado | Marcarla `INCORPORAR` | Clasificar `PENDIENTE_EVIDENCIA` y solicitar respaldo |
| Oportunidad de categoría `Inteligencia`/`IA` de alto costo | Meterla en `CORE` | Evaluar como `INNOVATION` / `FUTURE` y decisión `DIFERIR` o `DESCARTAR` |
| Cambio nuevo altera una regla vigente en `PK - V.3` | Sobrescribirla en silencio | Bloquear en `analisis-impacto-v4.md` y exigir `SUSTITUIR` + `ADR` |

- **Caso A (Válido):** alerta temprana (`Anticipación`) respaldada por evidencia `EV-USU-*`, riesgo bajo, sin regresión → `DIFFERENTIATOR` + `INCORPORAR`.
- **Caso B (Borde):** automatización IA de alto valor pero costo alto para MVP → `INNOVATION` + `DIFERIR` *(conservada con trazabilidad para Fase 2)*.
- **Caso C (Inválido):** propuesta `INCORPORAR` con `evidencia: "parece buena idea"` y rompiendo un `RN` de `PK - V.3` → rompe **`R-03`/`R-04`**, rechazada.

---

## 4. Checklist Binario (`CHK-01..06`)

- [ ] `CHK-01`: `G3_APROBADO` verificado; cero modificaciones sobre `/pk-v3/`, `F0-SUB-06` o `F0-SUB-07`.
- [ ] `CHK-02`: `matriz-cobertura.csv` completa (`cubierta`, `parcial`, `ausente`, `duplicada`, `contradictoria`).
- [ ] `CHK-03`: 100% de propuestas en `evaluacion-propuestas.csv` con 12 criterios + *"¿qué pasa si NO?"* + clase + decisión (`7` válidas).
- [ ] `CHK-04`: `0` ítems `PENDIENTE_EVIDENCIA` marcados como `INCORPORAR`.
- [ ] `CHK-05`: `analisis-impacto-v4.md` confirma `0` regresiones silenciosas sobre `PK - V.3`.
- [ ] `CHK-06`: `informe-validacion-v4.md` y `handoff.yaml` emitidos (`F8_UNICORNIO_APROBADO`).

> **Handoff:** alimenta **`F0-PRO-19` (`Normalización e incoherencias`) → `F0-GAT-10` (`G4: Baseline DDS`) → `F0-FIN-01` (`Creación documentaria`)**.
