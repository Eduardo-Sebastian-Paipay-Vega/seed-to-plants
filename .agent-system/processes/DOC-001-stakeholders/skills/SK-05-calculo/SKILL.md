---
name: SK-05-calculo
description: Fórmulas deterministas de `indice_prioridad`, `cuadrante_mendelow`, deduplicación por `factor_solapamiento_pct` y `metricas_calculadas` filtradas estrictamente por `verificado`.
---

# `SK-05` — Cálculo y Deduplicación (`DOC-001`)

- **Fuente única de fórmulas:** `contracts/formulas/calculos.yaml`.
- **Pesos por defecto (`PV-01 [INFERIDO]`):** `0.35*poder + 0.30*interes + 0.20*legitimidad + 0.15*urgencia` *(suma exacta `= 1.00`)*.
- **Deduplicación:** `cantidad_personas_neta = round(cantidad_personas_bruta * (1 - factor_solapamiento_pct / 100))`.
- **Cuadrante Mendelow:** `poder >= 3 & interes >= 3` → `gestionar_de_cerca`; `>=3 & <3` → `mantener_satisfecho`; `<3 & >=3` → `mantener_informado`; `<3 & <3` → `monitorear`.
- **Bloqueo:** prohibido sumar fichas con `estado_verificacion != "verificado"` (`ERR_UNVERIFIED_SUM`).
