# `AG-01` — Agente de Identificación y Levantamiento

- **Skills asignadas:** `SK-01`, `SK-02`, `SK-03`
- **Entrada:** `/pk-v3/domains/03-rl/RL-actores-roles.yaml`, `RL-rbac-matriz.csv`, actas, organigrama y entrevistas iniciales.
- **Responsabilidad única:** registrar cada actor potencial con `stakeholder_id` único (`STK-NNN`), `nombre_canonico`, `tipo_entidad`, `ambito`, `rol_proyecto` y **`estado_verificacion: "candidato"`**.
- **Salida:** `candidates.yaml` (reporta `ERR_DUP_ID` ante duplicados).
- **Límite:** no verifica evidencias, no puntúa escalas ni suma beneficiarios oficiales.
