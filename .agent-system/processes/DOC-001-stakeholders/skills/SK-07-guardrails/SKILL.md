---
name: SK-07-guardrails
description: Límites cuantitativos duros, reglas normativas RFC 2119 (`R-01..R-09`), Tabla de Ambigüedad Cero y desviaciones prohibidas para impedir alucinaciones en DOC-001.
---

# `SK-07` — Reglas y Guardrails (`DOC-001`)

- **Fuente única:** `contracts/validation-rules/rules-rfc2119.yaml`, `contracts/validation-rules/limites-cuantitativos.yaml` (límites 5.1, integración 4.6 y ubicación 3.3) y `contracts/error-codes/errors.yaml`.
- **Reglas clave:**
  - `R-01..R-04` (`DEBE`): solo `verificado` + `evidencia_ref` suma; solo `cantidad_personas_neta`; 1 `categoria_beneficiario`; Mendelow determinista.
  - `R-05..R-07` (`NO DEBE`): no inventar cifras sin padrón/censo; no borrar fichas (usar `inactivo`); no omitir `criterios_exito` ni mezclar niveles de poder.
  - `R-08` (`DEBERÍA`, `PV-03`): grupo `> 500` personas designa representante verificado.
- **Ambigüedad cero:** nunca asumir `verificado`, nunca asumir `beneficiario_directo`, nunca rellenar `legitimidad`/`urgencia` con `3`.
- **Desviaciones y anti-patrones prohibidos (`5.4`, `7.2`):** sin conteos manuales, sin adjetivos subjetivos ("alto", "crítico"), sin inflación de beneficiarios, sin stakeholder "caja negra" ni verificación fantasma.
- **Calidad transversal (`7.3`):** 100% de métricas reproducibles, privacidad mínima en `persona_fisica` (sin DNI/dirección privada salvo exigencia legal) y archivos versionados `stk-NNN-<slug>.md`.
- **Validador ejecutable:** `node contracts/validation-rules/validate-doc001.mjs --self-test` (o `<registro-maestro.json>`).
