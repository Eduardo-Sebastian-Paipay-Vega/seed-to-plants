---
name: SK-08-auditoria
description: Ejemplos canónicos (Caso A válido, Caso B borde 100% solapamiento, Caso C inválido STK-099), checklist binario `CHK-01..05` y controles `QA-01..08` para cerrar DOC-001.
---

# `SK-08` — QA y Documentación (`DOC-001`)

- **Checklist binario obligatorio:**
  - `CHK-01 (R-01)`: 100% de fichas en totales con `estado_verificacion == "verificado"` y `evidencia_ref`.
  - `CHK-02 (R-02)`: beneficiarios suman solo `cantidad_personas_neta`.
  - `CHK-03 (R-04)`: `cuadrante_mendelow` coincide con `poder` e `interes`.
  - `CHK-04 (Esquema)`: valida contra `contracts/schemas/registro-maestro.schema.json`.
  - `CHK-05 (Ambigüedad cero)`: cero cifras/verificaciones inventadas.
- **Casos de referencia:**
  - **A (Válido):** `STK-001..003` (`1251` alcance, `1000` directos, `250` indirectos, `100%` verificado).
  - **B (Borde):** `STK-004` (`factor_solapamiento_pct: 100.0` → `cantidad_personas_neta: 0`).
  - **C (Inválido):** `STK-099` → `ERR_NO_EVIDENCE`, `ERR_OUT_OF_RANGE`, `ERR_INCOMPLETE_DOC`.
