# Matriz de Etiquetas y Mapeo — **Flujo BSEG · `fase-0.drawio.json`**

> **Prefijo:** `F0` · **Nodos/contenedores etiquetados:** **75** · **Aristas trazadas:** **72**  
> Generado con `/diagram-reviewer` (`scripts/diagram-cli.mjs`). Completa la columna **Skill(s) / Subagente** para vincular cada parte con skills existentes o nuevos subagentes (`/subagent-architect`).

## 1. Inventario de Nodos y Contenedores

| Etiqueta | Página | Tipo | Contenedor padre | Nombre | E/S | Skill(s) / Subagente | Estado |
| :--- | :--- | :---: | :--- | :--- | :---: | :--- | :---: |
| `F0-INI-01` | Flujo Integral (F1-F8) | `INI` | raíz | IDEA | 0/1 | `/f0-inicial` | ✅ Mapeado |
| `F0-GAT-01` | Flujo Integral (F1-F8) | `GAT` | raíz | G0: Alcance, semillas y reglas de repo | 1/1 | `/f0-inicial` | ✅ Mapeado |
| `F0-PRO-01` | Flujo Integral (F1-F8) | `PRO` | raíz | F1: Descubrimiento paralelo por subagentes | 1/4 | `/dds-dag-bootstrap` | ✅ Mapeado |
| `F0-ART-01` | Flujo Integral (F1-F8) | `ART` | raíz | Rama Foros / Usuarios 01_evidencia_foros.md | 1/1 | `AGT-F0-USUARIOS` (`/f0-investigacion-evidencia`) | ✅ Mapeado |
| `F0-ART-02` | Flujo Integral (F1-F8) | `ART` | raíz | Rama Softwares 02_evidencia_softwares.md | 1/1 | `AGT-F0-SOFTWARES` (`/f0-investigacion-evidencia`) | ✅ Mapeado |
| `F0-ART-03` | Flujo Integral (F1-F8) | `ART` | raíz | Rama Encuestas 03_evidencia_encuestas.md | 1/1 | `AGT-F0-ENCUESTAS` (`/f0-investigacion-evidencia`) | ✅ Mapeado |
| `F0-ART-04` | Flujo Integral (F1-F8) | `ART` | raíz | Rama Documentos / Papers 04_evidencia_docs.md | 1/1 | `AGT-F0-PAPERS` (`/f0-investigacion-evidencia`) | ✅ Mapeado |
| `F0-PRO-02` | Flujo Integral (F1-F8) | `PRO` | raíz | F2: Consolidación y limpieza (Req. V1) | 5/2 | `/f0-unificacion-req-v1` | ✅ Mapeado |
| `F0-LOP-01` | Flujo Integral (F1-F8) | `LOP` | raíz | Bucle R1: deduplicación, ambigüedad, evidencia | 1/1 | `/f0-unificacion-req-v1` (`Bucle R1`) | ✅ Mapeado |
| `F0-GAT-02` | Flujo Integral (F1-F8) | `GAT` | raíz | G1: Req. V1 atómicos y trazables | 1/1 | `/f0-unificacion-req-v1` (`Gate G1`) | ✅ Mapeado |
| `F0-ART-05` | Flujo Integral (F1-F8) | `ART` | raíz | F3: Benchmarking adversarial bench_software.md + CSV | 1/1 | `/f0-benchmark-req-v2` (`F3`) | ✅ Mapeado |
| `F0-PRO-03` | Flujo Integral (F1-F8) | `PRO` | raíz | F4: Matriz de síntesis y plan de mitigación (Req. V2) | 2/2 | `/f0-benchmark-req-v2` (`F4`) | ✅ Mapeado |
| `F0-LOP-02` | Flujo Integral (F1-F8) | `LOP` | raíz | Bucle R2: ventajas y cierre de desventajas | 1/1 | `/f0-benchmark-req-v2` (`Bucle R2`) | ✅ Mapeado |
| `F0-GAT-03` | Flujo Integral (F1-F8) | `GAT` | raíz | G2: Mitigaciones con métrica o criterio de cierre | 1/1 | `/f0-benchmark-req-v2` (`Gate G2`) | ✅ Mapeado |
| `F0-PRO-04` | Flujo Integral (F1-F8) | `PRO` | raíz | F5: Consolidación pre-entrega (V3) Paquete base DDS + manifiesto | 1/1 | `/f0-normalizacion-pk-v3` (`STD-DDS-F5-001`) | ✅ Mapeado |
| `F0-PRO-05` | Flujo Integral (F1-F8) | `PRO` | raíz | F6: Multiplicación por roles y tensión dialéctica | 1/2 | `/f0-stakeholders-doc001` + `/f0-pov-roles` | ✅ Mapeado |
| `F0-ART-06` | Flujo Integral (F1-F8) | `ART` | raíz | Subagentes por rol × artefacto rol_nombre_necesidades.md | 1/1 | `/f0-pov-roles` (`fichas/pov-rol-NNN.*`) | ✅ Mapeado |
| `F0-PRO-06` | Flujo Integral (F1-F8) | `PRO` | raíz | Mesa de contradicción | 3/2 | `/f0-auditoria-necesidades-pk-v4` | ✅ Mapeado |
| `F0-LOP-03` | Flujo Integral (F1-F8) | `LOP` | raíz | Bucle R3: CONF-### → endurecimiento, partición o compensación | 1/1 | `/f0-auditoria-necesidades-pk-v4` (`Bucle R3`) | ✅ Mapeado |
| `F0-GAT-04` | Flujo Integral (F1-F8) | `GAT` | raíz | G3: Conflictos resueltos sin empates vacíos | 1/1 | `/f0-auditoria-necesidades-pk-v4` (`Gate G3`) | ✅ Mapeado |
| `F0-PRO-07` | Flujo Integral (F1-F8) | `PRO` | raíz | F7: Segregación arquitectónica (V4) | 1/4 | `/f0-normalizacion-pk-v3` + `/f0-auditoria-necesidades-pk-v4` | ✅ Mapeado |
| `F0-ART-07` | Flujo Integral (F1-F8) | `ART` | raíz | Requisitos .md + .csv | 1/1 | `/pk-v3/domains/01-rf/` + delta `V.4` | ✅ Mapeado |
| `F0-ART-08` | Flujo Integral (F1-F8) | `ART` | raíz | Casos de uso .md + .feature | 1/1 | `/pk-v3/domains/02-cu/` + delta `V.4` | ✅ Mapeado |
| `F0-ART-09` | Flujo Integral (F1-F8) | `ART` | raíz | Roles / RBAC .md + .yaml/.csv | 1/1 | `/pk-v3/domains/03-rl/` + `DOC-001` | ✅ Mapeado |
| `F0-ART-10` | Flujo Integral (F1-F8) | `ART` | raíz | Límites y contratos .md + OpenAPI/JSON Schema/SQL/TS/.mmd | 1/1 | `/pk-v3/domains/04-limites-contratos/` + delta `V.4` | ✅ Mapeado |
| `F0-PRO-08` | Flujo Integral (F1-F8) | `PRO` | raíz | F8: Proceso Unicornio (delta post-V4 + incoherencias) | 4/1 | `/f0-proceso-unicornio` (`F8`) | ✅ Mapeado |
| `F0-GAT-05` | Flujo Integral (F1-F8) | `GAT` | raíz | G4: Aprobación de baseline DDS | 1/1 | `/f0-auditoria-incoherencias` (`Gate G4`) | ✅ Mapeado |
| `F0-PRO-09` | Flujo Integral (F1-F8) | `PRO` | raíz | DDS endurecido / listo para Spec-Driven Development | 1/0 | `/f0-cierre-documental` (`/dds-baseline-f0/`) | ✅ Mapeado |
| `F0-SUB-01` | Fase 0.0 y 0.1 | `SUB` | raíz | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | 0/0 | Cadena `Fase 0.0` (6 skills + 4 subagentes) | ✅ Mapeado |
| `F0-INI-02` | Fase 0.0 y 0.1 | `INI` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | IDEA | 0/1 | `/f0-inicial` | ✅ Mapeado |
| `F0-GAT-06` | Fase 0.0 y 0.1 | `GAT` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | G0: Alcance, semillas y reglas | 1/1 | `/f0-inicial` | ✅ Mapeado |
| `F0-PRO-10` | Fase 0.0 y 0.1 | `PRO` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | F1: Búsqueda de requerimientos | 1/1 | `/dds-dag-bootstrap` | ✅ Mapeado |
| `F0-SUB-02` | Fase 0.0 y 0.1 | `SUB` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | SUBAGENTES (paralelo) | 1/1 | `/f0-investigacion-evidencia` | ✅ Mapeado |
| `F0-AGT-01` | Fase 0.0 y 0.1 | `AGT` | SUBAGENTES (paralelo) | op - usuarios | 0/1 | `AGT-F0-USUARIOS` (subagente) | ✅ Mapeado |
| `F0-ART-11` | Fase 0.0 y 0.1 | `ART` | SUBAGENTES (paralelo) | 01_evidencia_foros.md | 1/0 | `AGT-F0-USUARIOS` (salida única) | ✅ Mapeado |
| `F0-AGT-02` | Fase 0.0 y 0.1 | `AGT` | SUBAGENTES (paralelo) | op - softwares | 0/1 | `AGT-F0-SOFTWARES` (subagente) | ✅ Mapeado |
| `F0-ART-12` | Fase 0.0 y 0.1 | `ART` | SUBAGENTES (paralelo) | 02_evidencia_softwares.md | 1/0 | `AGT-F0-SOFTWARES` (salida única) | ✅ Mapeado |
| `F0-AGT-03` | Fase 0.0 y 0.1 | `AGT` | SUBAGENTES (paralelo) | op - encuestas | 0/1 | `AGT-F0-ENCUESTAS` (subagente) | ✅ Mapeado |
| `F0-ART-13` | Fase 0.0 y 0.1 | `ART` | SUBAGENTES (paralelo) | 03_evidencia_encuestas.md | 1/0 | `AGT-F0-ENCUESTAS` (salida única) | ✅ Mapeado |
| `F0-AGT-04` | Fase 0.0 y 0.1 | `AGT` | SUBAGENTES (paralelo) | op - papers | 0/1 | `AGT-F0-PAPERS` (subagente) | ✅ Mapeado |
| `F0-ART-14` | Fase 0.0 y 0.1 | `ART` | SUBAGENTES (paralelo) | 04_evidencia_docs.md | 1/0 | `AGT-F0-PAPERS` (salida única) | ✅ Mapeado |
| `F0-PRO-11` | Fase 0.0 y 0.1 | `PRO` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | F2: Unificación y consolidación | 1/1 | `/f0-unificacion-req-v1` | ✅ Mapeado |
| `F0-ART-15` | Fase 0.0 y 0.1 | `ART` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | Req. V.1 | 1/1 | `REQ_V1_Maestro_Unificado.md` (`/f0-unificacion-req-v1`) | ✅ Mapeado |
| `F0-GAT-07` | Fase 0.0 y 0.1 | `GAT` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | G1: V.1 atómicos y trazables | 1/1 | `/f0-unificacion-req-v1` (`Gate G1`) | ✅ Mapeado |
| `F0-SUB-03` | Fase 0.0 y 0.1 | `SUB` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | Refinamiento y Extracción (V.2 → V.3) | 2/2 | `/f0-benchmark-req-v2` (`ART-BMK-RF-001`) | ✅ Mapeado |
| `F0-PRO-12` | Fase 0.0 y 0.1 | `PRO` | Refinamiento y Extracción (V.2 → V.3) | Normalización inicial (deduplicación y evidencia) | 0/1 | `/f0-benchmark-req-v2` (`Pre-check G1`) | ✅ Mapeado |
| `F0-PRO-13` | Fase 0.0 y 0.1 | `PRO` | Refinamiento y Extracción (V.2 → V.3) | F3/F4: Benchmarking adversarial y Matriz de síntesis | 1/1 | `/f0-benchmark-req-v2` (`F3/F4`) | ✅ Mapeado |
| `F0-PRO-14` | Fase 0.0 y 0.1 | `PRO` | Refinamiento y Extracción (V.2 → V.3) | Extracción real de información | 1/0 | `/f0-benchmark-req-v2` (`Ciclo V.3`) | ✅ Mapeado |
| `F0-ART-16` | Fase 0.0 y 0.1 | `ART` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | Req. V.2 | 1/1 | `REQ_V2_Sintesis_Mitigacion.md` (`/f0-benchmark-req-v2`) | ✅ Mapeado |
| `F0-GAT-08` | Fase 0.0 y 0.1 | `GAT` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | G2: Mitigaciones con métrica | 1/1 | `/f0-benchmark-req-v2` (`Gate G2`) | ✅ Mapeado |
| `F0-ART-17` | Fase 0.0 y 0.1 | `ART` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | V.3 (pre-empaquetado) | 1/1 | `REQ_V3_Preempaquetado.md` (`/f0-benchmark-req-v2`) | ✅ Mapeado |
| `F0-PRO-15` | Fase 0.0 y 0.1 | `PRO` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | F5: Normalización estructural (DDS) | 1/1 | `/f0-normalizacion-pk-v3` (`STD-DDS-F5-001`) | ✅ Mapeado |
| `F0-SUB-04` | Fase 0.0 y 0.1 | `SUB` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | Segregación de Artefactos Base | 1/1 | `/f0-normalizacion-pk-v3` (`/pk-v3/domains/`) | ✅ Mapeado |
| `F0-ART-18` | Fase 0.0 y 0.1 | `ART` | Segregación de Artefactos Base | RF (Requisitos) | 0/0 | `/pk-v3/domains/01-rf/` (`RF-inventario.csv` + `rf/` + `rnf/`) | ✅ Mapeado |
| `F0-ART-19` | Fase 0.0 y 0.1 | `ART` | Segregación de Artefactos Base | CU (Casos de uso) | 0/0 | `/pk-v3/domains/02-cu/` (`specs/` + `features/*.feature`) | ✅ Mapeado |
| `F0-ART-20` | Fase 0.0 y 0.1 | `ART` | Segregación de Artefactos Base | RL (Roles / RBAC) | 0/0 | `/pk-v3/domains/03-rl/` (`RL-actores-roles.yaml` + `RL-rbac-matriz.csv`) | ✅ Mapeado |
| `F0-ART-21` | Fase 0.0 y 0.1 | `ART` | Segregación de Artefactos Base | Límites y contratos | 0/0 | `/pk-v3/domains/04-limites-contratos/` (`RN` + `estados` + `schemas/`) | ✅ Mapeado |
| `F0-ART-22` | Fase 0.0 y 0.1 | `ART` | Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (PK - V.3) | PK - V.3 (Paquete base) | 1/0 | `/pk-v3/` (`PK_V3_CONGELADO`) | ✅ Mapeado |
| `F0-SUB-05` | Fase 0.0 y 0.1 | `SUB` | raíz | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | 0/0 | Cadena `Fase 0.1` (`5 skills + DOC-001 + F0-SUB-06`) | ✅ Mapeado |
| `F0-ART-23` | Fase 0.0 y 0.1 | `ART` | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | PK - V.3 (Paquete base) | 0/2 | `/pk-v3/` (entrada de `Fase 0.1`) | ✅ Mapeado |
| `F0-PRO-16` | Fase 0.0 y 0.1 | `PRO` | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | F6: Descomposición de roles | 1/1 | `/f0-stakeholders-doc001` (`DOC-001` · `8+5+1`) | ✅ Mapeado |
| `F0-SUB-06` | Fase 0.0 y 0.1 | `SUB` | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | POV - roles | 1/1 | `/f0-pov-roles` (`FAS-006`) | ✅ Mapeado |
| `F0-LOP-04` | Fase 0.0 y 0.1 | `LOP` | POV - roles | Loop: necesidades y puntos de vista por rol × artefacto | 0/1 | `/f0-pov-roles` (1 subagente/rol) | ✅ Mapeado |
| `F0-ART-24` | Fase 0.0 y 0.1 | `ART` | POV - roles | PK - POV - RL | 1/0 | `outputs/pov-maestro.yaml` + `fichas/pov-rol-NNN.*` | ✅ Mapeado |
| `F0-SUB-07` | Fase 0.0 y 0.1 | `SUB` | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | Auditoría de necesidades | 2/1 | `/f0-auditoria-necesidades-pk-v4` | ✅ Mapeado |
| `F0-ART-25` | Fase 0.0 y 0.1 | `ART` | Auditoría de necesidades | PK - POV - RL | 0/1 | `F0-SUB-06/outputs/` (entrada solo lectura) | ✅ Mapeado |
| `F0-ART-26` | Fase 0.0 y 0.1 | `ART` | Auditoría de necesidades | PK - V.3 | 0/1 | `/pk-v3/` (entrada solo lectura) | ✅ Mapeado |
| `F0-PRO-17` | Fase 0.0 y 0.1 | `PRO` | Auditoría de necesidades | Comparación, agregación y Mesa de contradicción | 3/2 | `/f0-auditoria-necesidades-pk-v4` | ✅ Mapeado |
| `F0-LOP-05` | Fase 0.0 y 0.1 | `LOP` | Auditoría de necesidades | Bucle R3: CONF-### Endurecimiento / partición | 1/1 | `/f0-auditoria-necesidades-pk-v4` (`Bucle R3`) | ✅ Mapeado |
| `F0-ART-27` | Fase 0.0 y 0.1 | `ART` | Auditoría de necesidades | PK - V.4 | 1/0 | `/pk-v4/` (`pk-v4-delta.yaml` + anexos) | ✅ Mapeado |
| `F0-GAT-09` | Fase 0.0 y 0.1 | `GAT` | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | G3: Conflictos resueltos | 1/1 | `/f0-auditoria-necesidades-pk-v4` (`Gate G3`) | ✅ Mapeado |
| `F0-PRO-18` | Fase 0.0 y 0.1 | `PRO` | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | F8: Proceso Unicornio (delta post-V4) | 1/1 | `/f0-proceso-unicornio` (`F8`) | ✅ Mapeado |
| `F0-PRO-19` | Fase 0.0 y 0.1 | `PRO` | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | Normalización e incoherencias | 1/1 | `/f0-auditoria-incoherencias` (`Pipeline Híbrido`) | ✅ Mapeado |
| `F0-GAT-10` | Fase 0.0 y 0.1 | `GAT` | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | G4: Baseline DDS | 1/1 | `/f0-auditoria-incoherencias` (`Gate G4`) | ✅ Mapeado |
| `F0-FIN-01` | Fase 0.0 y 0.1 | `FIN` | Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental | Creación documentaria (DDS listo SDD) | 1/0 | `/f0-cierre-documental` (`/dds-baseline-f0/`) | ✅ Mapeado |

## 2. Inventario de Aristas / Flujo

| Etiqueta | Página | Origen | Destino | Texto |
| :--- | :--- | :--- | :--- | :--- |
| `F0-E-01` | Flujo Integral (F1-F8) | `F0-INI-01` | `F0-GAT-01` | — |
| `F0-E-02` | Flujo Integral (F1-F8) | `F0-GAT-01` | `F0-PRO-01` | — |
| `F0-E-03` | Flujo Integral (F1-F8) | `F0-PRO-01` | `F0-ART-01` | — |
| `F0-E-04` | Flujo Integral (F1-F8) | `F0-PRO-01` | `F0-ART-02` | — |
| `F0-E-05` | Flujo Integral (F1-F8) | `F0-PRO-01` | `F0-ART-03` | — |
| `F0-E-06` | Flujo Integral (F1-F8) | `F0-PRO-01` | `F0-ART-04` | — |
| `F0-E-07` | Flujo Integral (F1-F8) | `F0-ART-01` | `F0-PRO-02` | — |
| `F0-E-08` | Flujo Integral (F1-F8) | `F0-ART-02` | `F0-PRO-02` | — |
| `F0-E-09` | Flujo Integral (F1-F8) | `F0-ART-03` | `F0-PRO-02` | — |
| `F0-E-10` | Flujo Integral (F1-F8) | `F0-ART-04` | `F0-PRO-02` | — |
| `F0-E-11` | Flujo Integral (F1-F8) | `F0-PRO-02` | `F0-GAT-02` | — |
| `F0-E-12` | Flujo Integral (F1-F8) | `F0-GAT-02` | `F0-ART-05` | — |
| `F0-E-13` | Flujo Integral (F1-F8) | `F0-ART-05` | `F0-PRO-03` | — |
| `F0-E-14` | Flujo Integral (F1-F8) | `F0-PRO-03` | `F0-GAT-03` | — |
| `F0-E-15` | Flujo Integral (F1-F8) | `F0-GAT-03` | `F0-PRO-04` | — |
| `F0-E-16` | Flujo Integral (F1-F8) | `F0-PRO-04` | `F0-PRO-05` | — |
| `F0-E-17` | Flujo Integral (F1-F8) | `F0-PRO-05` | `F0-ART-06` | — |
| `F0-E-18` | Flujo Integral (F1-F8) | `F0-PRO-05` | `F0-PRO-06` | — |
| `F0-E-19` | Flujo Integral (F1-F8) | `F0-ART-06` | `F0-PRO-06` | — |
| `F0-E-20` | Flujo Integral (F1-F8) | `F0-PRO-06` | `F0-GAT-04` | — |
| `F0-E-21` | Flujo Integral (F1-F8) | `F0-GAT-04` | `F0-PRO-07` | — |
| `F0-E-22` | Flujo Integral (F1-F8) | `F0-PRO-07` | `F0-ART-07` | — |
| `F0-E-23` | Flujo Integral (F1-F8) | `F0-PRO-07` | `F0-ART-08` | — |
| `F0-E-24` | Flujo Integral (F1-F8) | `F0-PRO-07` | `F0-ART-09` | — |
| `F0-E-25` | Flujo Integral (F1-F8) | `F0-PRO-07` | `F0-ART-10` | — |
| `F0-E-26` | Flujo Integral (F1-F8) | `F0-ART-07` | `F0-PRO-08` | — |
| `F0-E-27` | Flujo Integral (F1-F8) | `F0-ART-08` | `F0-PRO-08` | — |
| `F0-E-28` | Flujo Integral (F1-F8) | `F0-ART-09` | `F0-PRO-08` | — |
| `F0-E-29` | Flujo Integral (F1-F8) | `F0-ART-10` | `F0-PRO-08` | — |
| `F0-E-30` | Flujo Integral (F1-F8) | `F0-PRO-08` | `F0-GAT-05` | — |
| `F0-E-31` | Flujo Integral (F1-F8) | `F0-GAT-05` | `F0-PRO-09` | — |
| `F0-E-32` | Flujo Integral (F1-F8) | `F0-PRO-02` | `F0-LOP-01` | — |
| `F0-E-33` | Flujo Integral (F1-F8) | `F0-LOP-01` | `F0-PRO-02` | — |
| `F0-E-34` | Flujo Integral (F1-F8) | `F0-PRO-03` | `F0-LOP-02` | — |
| `F0-E-35` | Flujo Integral (F1-F8) | `F0-LOP-02` | `F0-PRO-03` | — |
| `F0-E-36` | Flujo Integral (F1-F8) | `F0-PRO-06` | `F0-LOP-03` | — |
| `F0-E-37` | Flujo Integral (F1-F8) | `F0-LOP-03` | `F0-PRO-06` | — |
| `F0-E-38` | Fase 0.0 y 0.1 | `F0-AGT-01` | `F0-ART-11` | — |
| `F0-E-39` | Fase 0.0 y 0.1 | `F0-AGT-02` | `F0-ART-12` | — |
| `F0-E-40` | Fase 0.0 y 0.1 | `F0-AGT-03` | `F0-ART-13` | — |
| `F0-E-41` | Fase 0.0 y 0.1 | `F0-AGT-04` | `F0-ART-14` | — |
| `F0-E-42` | Fase 0.0 y 0.1 | `F0-PRO-12` | `F0-PRO-13` | — |
| `F0-E-43` | Fase 0.0 y 0.1 | `F0-PRO-13` | `F0-PRO-14` | — |
| `F0-E-44` | Fase 0.0 y 0.1 | `F0-INI-02` | `F0-GAT-06` | — |
| `F0-E-45` | Fase 0.0 y 0.1 | `F0-GAT-06` | `F0-PRO-10` | — |
| `F0-E-46` | Fase 0.0 y 0.1 | `F0-PRO-10` | `F0-SUB-02` | — |
| `F0-E-47` | Fase 0.0 y 0.1 | `F0-SUB-02` | `F0-PRO-11` | — |
| `F0-E-48` | Fase 0.0 y 0.1 | `F0-PRO-11` | `F0-ART-15` | — |
| `F0-E-49` | Fase 0.0 y 0.1 | `F0-ART-15` | `F0-GAT-07` | — |
| `F0-E-50` | Fase 0.0 y 0.1 | `F0-GAT-07` | `F0-SUB-03` | — |
| `F0-E-51` | Fase 0.0 y 0.1 | `F0-SUB-03` | `F0-ART-16` | Bucle R2 |
| `F0-E-52` | Fase 0.0 y 0.1 | `F0-ART-16` | `F0-SUB-03` | — |
| `F0-E-53` | Fase 0.0 y 0.1 | `F0-SUB-03` | `F0-GAT-08` | — |
| `F0-E-54` | Fase 0.0 y 0.1 | `F0-GAT-08` | `F0-ART-17` | — |
| `F0-E-55` | Fase 0.0 y 0.1 | `F0-ART-17` | `F0-PRO-15` | — |
| `F0-E-56` | Fase 0.0 y 0.1 | `F0-PRO-15` | `F0-SUB-04` | — |
| `F0-E-57` | Fase 0.0 y 0.1 | `F0-SUB-04` | `F0-ART-22` | — |
| `F0-E-58` | Fase 0.0 y 0.1 | `F0-LOP-04` | `F0-ART-24` | — |
| `F0-E-59` | Fase 0.0 y 0.1 | `F0-ART-25` | `F0-PRO-17` | — |
| `F0-E-60` | Fase 0.0 y 0.1 | `F0-ART-26` | `F0-PRO-17` | — |
| `F0-E-61` | Fase 0.0 y 0.1 | `F0-PRO-17` | `F0-LOP-05` | — |
| `F0-E-62` | Fase 0.0 y 0.1 | `F0-LOP-05` | `F0-PRO-17` | — |
| `F0-E-63` | Fase 0.0 y 0.1 | `F0-PRO-17` | `F0-ART-27` | — |
| `F0-E-64` | Fase 0.0 y 0.1 | `F0-ART-23` | `F0-PRO-16` | — |
| `F0-E-65` | Fase 0.0 y 0.1 | `F0-PRO-16` | `F0-SUB-06` | — |
| `F0-E-66` | Fase 0.0 y 0.1 | `F0-SUB-06` | `F0-SUB-07` | — |
| `F0-E-67` | Fase 0.0 y 0.1 | `F0-ART-23` | `F0-SUB-07` | Trazabilidad directa |
| `F0-E-68` | Fase 0.0 y 0.1 | `F0-SUB-07` | `F0-GAT-09` | — |
| `F0-E-69` | Fase 0.0 y 0.1 | `F0-GAT-09` | `F0-PRO-18` | — |
| `F0-E-70` | Fase 0.0 y 0.1 | `F0-PRO-18` | `F0-PRO-19` | — |
| `F0-E-71` | Fase 0.0 y 0.1 | `F0-PRO-19` | `F0-GAT-10` | — |
| `F0-E-72` | Fase 0.0 y 0.1 | `F0-GAT-10` | `F0-FIN-01` | — |
