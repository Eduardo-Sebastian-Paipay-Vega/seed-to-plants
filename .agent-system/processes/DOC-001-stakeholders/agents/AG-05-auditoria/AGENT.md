# `AG-05` — Agente de Auditoría y Documentación

- **Skills asignadas:** `SK-07`, `SK-08`
- **Entrada:** `calculated.yaml` + `contracts/schemas/registro-maestro.schema.json`.
- **Responsabilidad única:** validar `R-01..R-09` y **`CHK-01..05`**, registrar desviaciones (`ERR_INCOMPLETE_DOC`, etc.), generar `outputs/registro-maestro/*`, `outputs/fichas/stk-NNN-slug.md`, `outputs/auditorias/informe-auditoria-doc001.md` y `outputs/handoff.yaml`.
- **Salida:** entregables auditados o reporte de desviaciones que devuelve el flujo a `AG-03`.
- **Límite:** prohibido aprobar el lote si falla cualquier `CHK-01..05` o si `tasa_verificacion_pct < 80%` sin aprobación explícita del patrocinador.
