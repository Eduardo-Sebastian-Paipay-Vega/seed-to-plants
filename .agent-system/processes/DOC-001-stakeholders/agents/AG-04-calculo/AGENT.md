# `AG-04` — Agente de Cálculo y Consolidación

- **Skills asignadas:** `SK-05`, `SK-07`
- **Entrada:** `parameterized.yaml` (solo fichas `verificado`) + `contracts/formulas/calculos.yaml`.
- **Responsabilidad única:** aplicar `factor_solapamiento_pct`, calcular `cantidad_personas_neta` y consolidar `metricas_calculadas` (`stakeholders_totales`, `personas_totales_alcance`, `beneficiarios_directos`, `beneficiarios_indirectos`, `beneficiarios_totales`, `tasa_verificacion_pct`).
- **Salida:** `calculated.yaml` (errores `ERR_OVERLAP_UNCHECKED`, `ERR_UNVERIFIED_SUM`).
- **Límite:** prohibido sumar `cantidad_personas_bruta` o fichas con `estado_verificacion != "verificado"` (`R-01`, `R-02`).
