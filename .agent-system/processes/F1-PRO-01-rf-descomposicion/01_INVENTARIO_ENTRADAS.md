---
id: "GEN-F1RF-01"
nombre: "Inventario de entradas"
version: "1.0.0"
fase_generador: "E1"
generado_por: "dds-creador-skills-subagentes (DDS-GEN-001 v1.0.0)"
fecha: "2026-12-26"
consumidor: "02_REGISTRO_NORMATIVO.md"
---

# 01 · Inventario de entradas (E1)

## 1. Archivos y secciones procesadas

| ID | Archivo / fuente | Sección | Clase(s) | ID propio | Versión / estado | Dependencias declaradas | Fuerza |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IN-01 | Guía metodológica: Descomposición de Requisitos Funcionales (RFs) | Documento completo | `MET` + `STD` + `MEC` + `PLT` | — (alineada a NDF Fases 8 y 9) | 1.0 | ISO/IEC/IEEE 29148:2018, 15288:2023 | Normativa |
| IN-01.00 | ″ | Principio rector | `FND` local | — | — | — | Normativa |
| IN-01.01 | ″ | §1 Propósito | `MET` | — | — | — | Orientativa |
| IN-01.02 | ″ | §2 Estándares | `CTX` | ISO 29148 / 15288 | Orientativos (no implican conformidad) | — | Contextual |
| IN-01.03 | ″ | §3 Jerarquía de granularidad y trazabilidad | `STD` (estructura) | NEED→OBJ→FUN→RF-H→RF→ACC/TEST | — | — | Normativa |
| IN-01.04 | ″ | §4 Proceso paso a paso (Pasos 1–6) | `MEC` + `STD` | — | — | — | Normativa |
| IN-01.05 | ″ | §5 Criterios de calidad (8) | `STD` | ISO 29148 | — | — | Normativa |
| IN-01.06 | ″ | §6 Antipatrones (5) | `STD` (prohibiciones) | — | — | — | Normativa |
| IN-01.07 | ″ | §7 Plantilla operativa | `PLT` | — | — | — | Normativa (formato) |
| IN-01.08 | ″ | §8 Ejemplo práctico (NEED-010/FUN-010) | `PLT` (ejemplo) | — | — | — | Orientativa |
| IN-01.09 | ″ | §9 Quality Gate G-RF | `STD` (gate) | G-RF | — | — | Normativa |
| IN-02 | Mensaje del usuario: paquete principal `/dds-baseline-f0/` | `DDS_FINAL_RESUMEN.md`, `baseline-fase-0.yaml`, `indice-entregables-fase-0.csv`, `handoff-sdd.yaml` | `REQ` + `CTX` (contrato de arranque) | F1-INI-01 / F1-GATE-00 | Gates G0..G4 = APROBADO \| APROBADO_CON_OBSERVACIONES | Fase 0 completa | Normativa (gate de entrada) |
| IN-03 | Mensaje del usuario: paquetes upstream | `docs/discovery/`, `docs/dds/00-gobernanza/`, `/pk-v3/`, DOC-002, `F0-SUB-06-pov-roles/outputs/`, `/pk-v4/`, `/pk-v4/unicornio/`, `/pk-v4/auditoria-final/` | `REQ` + `CTX` + `STD` (glosario, exclusiones, límites) | F1-PRO-01, F1-SUB-01, `domain-manifest.yaml` | Ver detalle §2 | IN-02 | Normativa (fuentes de datos) |
| IN-04 | Mensaje del usuario: finalidad | "un .md por cada RF (50 RF → 50 .md), solo la descomposición, para armar información de fases siguientes" | `REQ` (instrucción explícita) | — | — | — | **Máxima** (precedencia 1) |
| IN-05 | DDS-FND-001 Filosofía fundacional (presente en la conversación) | §2–§8 | `FND` | DDS-FND-001 | 1.0.0 propuesta fundacional | — | Normativa |
| IN-06 | Arquitectura y especificación de Subagentes (presente en la conversación) | §3, §5, §6, §9, §10, §13, §15 | `AGT` | — | 1.0.0 base reutilizable | — | Normativa (meta-especificación de agentes) |

## 2. Detalle de fuentes de datos upstream (IN-02 / IN-03)

Estas fuentes **no se procesan en esta generación**: son las entradas en tiempo de ejecución del ecosistema generado. Aquí se registran para definir contratos de entrada.

| ID | Ruta | Artefactos | Rol en la descomposición | Precedencia de datos |
| --- | --- | --- | --- | --- |
| IN-02.1 | `/dds-baseline-f0/DDS_FINAL_RESUMEN.md` | Frontmatter + mapa F0→SDD | Contexto ejecutivo | Contextual |
| IN-02.2 | `/dds-baseline-f0/baseline-fase-0.yaml` | Estado G0..G4, versiones, conteos, observaciones | **Gate de arranque**; observaciones heredables | Normativa |
| IN-02.3 | `/dds-baseline-f0/indice-entregables-fase-0.csv` | Inventario 100 % sin truncamiento | Localizar artefactos; verificar completitud | Normativa |
| IN-02.4 | `/dds-baseline-f0/handoff-sdd.yaml` | Contrato de arranque Fase 1 | Alcance y condiciones de arranque | Normativa |
| IN-03.1 | `docs/discovery/` | `00..14-*.md`, `requisitos-preliminares.csv`, `fuentes-externas/` | Contexto y actores base | Contextual (fuentes-externas puede contener datos personales) |
| IN-03.2 | `docs/dds/00-gobernanza/` | `doc-000-indice-maestro.md`, `doc-001-glosario-canonico.md`, `fas-001-compuertas-calidad.md` | Vocabulario y reglas base | Normativa |
| IN-03.3 | `/pk-v3/` (Gate F5) | `AGENTS.md`, `DOC-000-indice.md`, `DOC-001-glosario.yaml`, `domains/01-rf..04-limites-contratos/`, `EXC-wont-have.yaml`, `trazabilidad-v1-v3.csv` | Estructura RF/CU/RL/límites, glosario, **exclusiones obligatorias** | Normativa (estructura); superada por pk-v4 en contenido |
| IN-03.4 | DOC-002 (`DOC-001-stakeholders/outputs/`) | `registro-maestro.yaml/.md`, `fichas/stk-NNN-slug.md` | Actores verificados y beneficiarios | Normativa (actores) |
| IN-03.5 | `F0-SUB-06-pov-roles/outputs/` (FAS-006) | `pov-maestro.yaml/.md`, `contradicciones-constructivas.md`, `fichas/pov-rol-NNN-*` | Necesidades por rol, hot-paths, fricciones | Normativa (NEED por rol) |
| IN-03.6 | `/pk-v4/` (G3) | `PK_V4_Resumen_Auditoria.md`, `decisiones-agregacion.csv`, `pk-v4-delta.yaml`, `conflictos-resueltos.yaml`, `manifest-pk-v4.yaml` | **Línea base consolidada de RF** | Normativa — máxima en contenido de RF |
| IN-03.7 | `/pk-v4/unicornio/` (F8) | `matriz-cobertura.csv`, `evaluacion-propuestas.csv`, `analisis-impacto-v4.md` | Diferenciadores aprobados post-V4 | Normativa solo para propuestas aprobadas |
| IN-03.8 | `/pk-v4/auditoria-final/` (G4) | `reporte-incoherencias.yaml/.md`, `hallazgos-incoherencias.csv`, `handoff.yaml` | Veredicto final (0 BLOQUEANTE) | Normativa (gate) |

## 3. Entradas presentes en la conversación pero **no aplicadas**

| Documento | Motivo de exclusión |
| --- | --- |
| FAS-002 Monolito modular hexagonal en Go | Define diseño técnico; la guía (IN-01, antipatrón "mezclar diseño") y el usuario (IN-04, "solo descomposición") excluyen decisiones de diseño en esta fase. Se reserva para fases posteriores. |
| Arquitectura backend políglota Go/Rust/Python | Mismo motivo. |
