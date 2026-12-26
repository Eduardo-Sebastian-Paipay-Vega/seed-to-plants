---
id: "GEN-F1P23-01"
nombre: "Inventario de entradas — F1-PRO-02/03"
version: "1.0.0"
fase_generador: "E1"
generado_por: "dds-creador-skills-subagentes (DDS-GEN-001 v1.0.0)"
fecha: "2026-12-26"
consumidor: "02_REGISTRO_NORMATIVO.md"
---

# 01 · Inventario de entradas (E1)

| ID | Fuente | Sección | Clase(s) | ID propio | Versión / estado | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| IN-01 | Estándar operativo F1-PRO-02 → F1-PRO-03 (ERS y auditoría) | Documento completo | `MET` + `STD` + `MEC` + `PLT` | NDF-F1-02-03 | 1.0 · 2026-12-26 · "Parcialmente definido" (estructura de la Lista V4 pendiente) | Normativa |
| IN-01.1 | ″ | §1 Flujo PRO-02 → PRO-03 | `MET` | — | — | Normativa |
| IN-01.2 | ″ | §2 Marco normativo (ISO 29148, ISO 25010, INCOSE, EARS, ISO 19011) | `CTX` | STD-001…005 | Adoptadas, recomendadas u orientativas | Contextual |
| IN-01.3 | ″ | §3.1 Contrato de entrada (Lista V4) | `STD` (gate) | — | — | Normativa |
| IN-01.4 | ″ | §3.2 Codificación `RF-[MOD]-[SUB]-[NNN]` | `STD` (formato) | — | — | Normativa |
| IN-01.5 | ″ | §3.3 Ficha estándar (6 secciones, 17 campos) | `STD` + `PLT` | — | — | Normativa |
| IN-01.6 | ″ | §3.4 Sintaxis EARS (5 patrones) y regla de vocabulario | `STD` | STD-004 | — | Normativa |
| IN-01.7 | ″ | §3.5 Matriz de rutas RP / RA / RE-01..03 | `STD` + `PLT` | — | — | Normativa |
| IN-01.8 | ″ | §4.1 Siete dimensiones de auditoría | `STD` | STD-001 | — | Normativa |
| IN-01.9 | ″ | §4.2 Seis métricas con fórmula y umbral | `STD` (límites) | IC_V4, ICE, TAL, ICRE, IV, DDE | — | Normativa |
| IN-01.10 | ″ | §4.3 Severidades y decisión del gate | `STD` (gate) | Quality Gate F1-03 | — | Normativa |
| IN-01.11 | ″ | §5 Ejemplo RF-AUT-USR-001 | `PLT` (ejemplo) | — | — | Orientativa |
| IN-01.12 | ″ | §6 Pendientes QST-001…003 | `CTX` (vacíos) | QST-001, 002, 003 | Abiertos | Contextual |
| IN-02 | Mensaje del usuario: paquete `/dds-baseline-f0/` | 4 archivos de arranque | `REQ` + `CTX` | F1-INI-01 / F1-GATE-00 | G0..G4 | Normativa (gate) |
| IN-03 | Mensaje del usuario: paquetes upstream | discovery, gobernanza, pk-v3, DOC-002, POV, pk-v4, unicornio, auditoría final | `REQ` + `STD` + `CTX` | — | — | Normativa (fuentes de datos) |
| IN-04 | Mensaje del usuario: instrucción F1-PRO-02/03 | "Una especificación .md por RF (50 → 50), en loop hasta terminar todos; F1-PRO-03 audita que PRO-02 funciona y confirma que cada artefacto existe; al final, F1-ART-03 PK-V5 (paquete)" | `REQ` (instrucción explícita) | — | — | **Máxima** (precedencia 1) |
| IN-05 | DDS-FND-001 (presente en la conversación) | §2–§8 | `FND` | DDS-FND-001 | 1.0.0 | Normativa |
| IN-06 | Arquitectura y especificación de Subagentes (presente en la conversación) | §3, §5, §6, §10, §15 | `AGT` | — | 1.0.0 | Normativa |
| IN-07 | Ecosistema previo de descomposición de RF (`dds-f1-rf-descomposicion/`) | Fichas `RF-XXX.md` | `CTX` | DESC-RF-* | Si existe | Orientativa (insumo opcional) |

**No aplicados:** FAS-002 y la arquitectura políglota (son diseño; F1-PRO-02 especifica *qué*, no *cómo*).
