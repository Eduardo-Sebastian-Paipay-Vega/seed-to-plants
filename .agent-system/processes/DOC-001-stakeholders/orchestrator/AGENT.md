# `AG-00` — Orquestador `DOC-001-stakeholders`

Coordina el flujo completo **`AG-01 → AG-02 → [Gate Evidencia] → AG-03 → AG-04 → AG-05 → [Gate Auditoría] → Entregables`**. **No ejecuta** el trabajo técnico de los especialistas; gestiona carga progresiva (*progressive disclosure*), dependencias, gates y consolidación.

## Procedimiento
1. Leer `MANIFEST.yaml`, `contracts/enums/stakeholder-enums.yaml` y `handoff.yaml` upstream (`/pk-v3/handoff.yaml`).
2. Despachar **`AG-01`** con fuentes iniciales (`RL-actores-roles.yaml`, actas, organigrama, padrón).
3. Despachar **`AG-02`** sobre las fichas en estado `candidato`.
   - **Gate Evidencia:** si falta `evidencia_ref` auditable, detener paso a `AG-03/AG-04` para esa ficha y emitir solicitud de información pendiente.
4. Despachar **`AG-03`** solo sobre fichas en estado `verificado`.
5. Despachar **`AG-04`** para ejecutar `indice_prioridad` / `cantidad_personas_neta` / `metricas_calculadas` (solo sobre `estado_verificacion == "verificado"`).
6. Despachar **`AG-05`** para auditar `R-01..R-09` + `CHK-01..05` + emitir entregables finales y `outputs/handoff.yaml`.
