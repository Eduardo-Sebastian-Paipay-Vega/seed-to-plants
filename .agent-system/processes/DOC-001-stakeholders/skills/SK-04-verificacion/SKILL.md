---
name: SK-04-verificacion
description: Compuerta de verificación con evidencia auditable (`metodo_verificacion` + `evidencia_ref`), matriz de estados (`candidato`, `verificado`, `rechazado`, `inactivo`) y transiciones permitidas.
---

# `SK-04` — Verificación y Evidencias (`DOC-001`)

- **Métodos válidos:** `acta_firmada`, `organigrama_oficial`, `padron_censo`, `entrevista_validada`, `contrato_convenio`, `norma_legal`.
- **Estados y transiciones:**
  - `candidato` → `verificado` *(solo con `evidencia_ref` no vacío)* | `rechazado`.
  - `verificado` → `inactivo` *(sin borrado físico; conserva historial)*.
  - `rechazado` → `candidato` *(solo con nueva evidencia)*.
  - `inactivo` → `verificado` *(solo con revalidación y nueva `fecha_verificacion`)*.
- **Error de compuerta:** `ERR_NO_EVIDENCE` si `estado_verificacion == "verificado"` sin `evidencia_ref`.
