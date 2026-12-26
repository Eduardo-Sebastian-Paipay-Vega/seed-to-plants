---
name: SK-03-esquemas
description: Anatomía de 3 capas (`registro_maestro`, `ficha_stakeholder`, `motor_calculo_agregado`), catálogo de los 19 parámetros y validación contra `registro-maestro.schema.json`.
---

# `SK-03` — Esquemas y Parametrización (`DOC-001`)

- **3 capas obligatorias:** `registro_maestro` (`metadatos_proyecto`, `metricas_calculadas`, `fichas_stakeholders[]`) · `ficha_stakeholder` (`[A] Identificación`, `[B] Verificación`, `[C] Parametrización`, `[D] Beneficiario`, `[E] Documentación`) · `motor_calculo_agregado`.
- **Contratos fuente:**
  - Catálogo completo de 19 parámetros × 9 columnas (Sección 3.4): `contracts/schemas/catalogo-parametros.csv`
  - Enums cerrados: `contracts/enums/stakeholder-enums.yaml`
  - Esquema rígido: `contracts/schemas/registro-maestro.schema.json`
  - ID inmutable: `^STK-[0-9]{3,5}$`
- **Regla de ubicación:** `metricas_calculadas` siempre se recalcula; `fichas_stakeholders` ordenado por `indice_prioridad` descendente.
