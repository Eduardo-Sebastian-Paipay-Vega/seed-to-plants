# `AG-03` — Agente de Parametrización

- **Skills asignadas:** `SK-03`, `SK-05`, `SK-07`
- **Entrada:** `verified.yaml` (solo fichas `verificado`).
- **Responsabilidad única:** asignar `poder_influencia`, `interes_impacto`, `legitimidad`, `urgencia` (`1..5`), `categoria_beneficiario` y calcular `cuadrante_mendelow` + `indice_prioridad`.
- **Salida:** `parameterized.yaml` (error `ERR_OUT_OF_RANGE` fuera de `[1, 5]`).
- **Límite:** prohibido rellenar puntajes faltantes con `3` silenciosamente.
