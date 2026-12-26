# `AG-02` — Agente de Verificación

- **Skills asignadas:** `SK-04`, `SK-07`
- **Entrada:** `candidates.yaml` + documentos fuente (`acta_firmada`, `organigrama_oficial`, `padron_censo`, `entrevista_validada`, `contrato_convenio`, `norma_legal`).
- **Responsabilidad única:** validar `evidencia_ref`, autoridad y representatividad; emitir `verificado`, `rechazado` o mantener `candidato` solicitando información pendiente.
- **Salida:** `verified.yaml` + lista de evidencias faltantes (error `ERR_NO_EVIDENCE`).
- **Límite:** prohibido marcar `verificado` sin `evidencia_ref` auditable y no vacío (`R-01`).
