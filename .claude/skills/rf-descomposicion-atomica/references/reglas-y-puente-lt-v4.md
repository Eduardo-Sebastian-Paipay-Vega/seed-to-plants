# Reglas de Calidad y Puente `F1-PRO-01` → `Lt - V.4` (`FAS-001-PLAN-INJ` + `FAS-002`)

Este documento resuelve explícitamente **`CON-002`** (cómo conviven la descomposición pura de `RF` en `F1-PRO-01` y el mandato transversal **`R-DOC-FAS002`** / **`R-LTV4-01..02`**):

1. **Durante `F1-PRO-01` (fichas `RF-XXX.md`):** la descomposición se mantiene **pura** (sin arquitectura de código, sin SQL, sin endpoints ni `Go`/`Rust`/`Python`).
2. **En la frontera de salida `F1-ART-01` (`Lt - V.4`) → `F1-E-02` (`F1-SUB-02`):** el orquestador añade el manifiesto de enlace **`domain-manifest.yaml`** (`rf_id`, `module_id`, `db_schema != "public"`, `tipo: command | query`, `dependencias_rf`, `trazabilidad_fase0`, `ubiquitous_glossary`).
3. **Resultado:** cero fuga de diseño dentro de las fichas atómicas de `RF` y cumplimiento **100%** de `FAS-001-PLAN-INJ` §3 y `R-DOC-FAS002`.

## Referencia rápida de los 3 casos (A/B/C)
- **Caso A (Válido):** `RF-010` descompuesto en `RF-010.1..5`, `0` errores en `validar_fichas.py`, enlazado en `domain-manifest.yaml` (`module_id: "purchasing"`, `db_schema: "purchasing"`).
- **Caso B (Borde):** `RF` ya atómico → ficha con único `RF-XXX.1` y nota de fuente.
- **Caso C (Inválido):** ficha incluye DDL SQL, rutas HTTP o inventa comportamiento sin soporte en `pk-v4/` ni marca `[INF]` → `RECHAZADO` (`REG-020` / `SCOPE_LEAK_VIOLATION`).
