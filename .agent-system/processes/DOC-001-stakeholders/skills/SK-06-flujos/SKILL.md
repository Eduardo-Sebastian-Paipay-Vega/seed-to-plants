---
name: SK-06-flujos
description: Flujo determinista de 6 pasos, disparadores, pre/postcondiciones e integración upstream (`/pk-v3`) y downstream (`POV - roles`, `REQ-XXX`, Plan de Comunicaciones).
---

# `SK-06` — Flujo y Orquestación (`DOC-001`)

- **Pasos:** `1. Identificación (candidato)` → `2. Verificación` → `3. Parametrización (1..5 + Mendelow)` → `4. Beneficiario + Deduplicación` → `5. Cálculo agregado` → `6. Emisión de Fichas + Registro Maestro`.
- **Upstream obligatorio:** `/pk-v3/domains/03-rl/RL-actores-roles.yaml`, `RL-rbac-matriz.csv`, acta/organigrama/padrón.
- **Downstream:** `F0-SUB-06` (`POV - roles`), matriz de requisitos (`REQ-XXX`) y Plan de Comunicaciones *(opcional; fallback frecuencia mensual)*.
- **Alerta de compuerta (`PV-02 [INFERIDO]`):** si `tasa_verificacion_pct < 80.0%`, emitir alerta e impedir cierre sin aprobación del patrocinador.
