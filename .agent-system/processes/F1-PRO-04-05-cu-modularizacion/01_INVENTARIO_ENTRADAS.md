# 01 · Inventario de Entradas — F1-SUB-02 (F1-PRO-04 → F1-PRO-07)

**Generado por:** DDS-GEN-001 v1.0.0 · **Fecha:** 2026-12-26 · **Estado:** APROBADO

## 1. Archivos y secciones procesadas

| ID entrada | Archivo / fuente | Sección | Clase(s) | ID propio | Versión / estado | Dependencias declaradas | Fuerza |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| IN-00 | Mensaje del usuario (2026-12-26) | Instrucción completa | REQ + MET | — | Vigente | IN-01, IN-02..IN-08 | **Normativa (precedencia 1)** |
| IN-01 | `estándares_y_mecanismos_para_f1_pro_04_y_f1_pro_05.md` | Archivo completo | STD + MEC | NDF Fase 2/3 | Fuentes verificadas 2026-12-26 | STD-001..STD-006 | Normativa |
| IN-01.01 | ídem | §1 Inventario de estándares | CTX | STD-001..006 | — | — | Contextual |
| IN-01.02 | ídem | §2.1 Regla maestra de granularidad (EBP) | STD | — | — | STD-005, STD-003 | Normativa |
| IN-01.03 | ídem | §2.2 Reglas de cardinalidad RF→CU | STD + MEC | — | — | STD-005 | Normativa |
| IN-01.04 | ídem | §2.3 Operadores UML 2.5.1 | STD | — | — | STD-002 | Normativa |
| IN-01.05 | ídem | §2.4 Algoritmo F1-PRO-04 (6 pasos) | MEC | F1-PRO-04 | — | IN-01.02..04 | Normativa |
| IN-01.06 | ídem | §3.1 Métricas PAR-01..PAR-07 | STD | PAR-01..07 | — | STD-001/002/005/006 | Normativa |
| IN-01.07 | ídem | §3.2 Checklist F1-PRO-05 (A, B, C) | STD (CHK) | F1-PRO-05 | — | IN-01.02..06 | Normativa |
| IN-01.08 | ídem | §4 Registro de fuentes SRC-0001..0005 | CTX | SRC-* | — | — | Contextual |
| IN-02 | `dds-f1-rf-descomposicion/fichas/RF-XXX.md` (paquete F1-ART-01 Lt-V.4) | Una ficha por RF vigente | REQ | RF-XXX, RF-XXX.N, ACC-XXX.N | Congelado (F1-E-02) | F1-PRO-01 | Normativa (dato de entrada) |
| IN-03 | `dds-f1-rf-descomposicion/inventario/rf-inventario.csv` | Lista cerrada de RF y actores | REQ | — | Congelado | F1-PRO-01 | Normativa |
| IN-04 | `dds-f1-rf-descomposicion/00_INDICE_DESCOMPOSICION.md` + `trazabilidad-rf.csv` | Índice y trazabilidad a Fase 0 | REQ + CTX | — | Congelado | F1-PRO-01 (T7) | Normativa |
| IN-05 | `domain-manifest.yaml` | ubiquitous_glossary, module_id, db_schema, tipo, dependencias_rf, trazabilidad_fase0, dag_validated | ARQ + STD | R-LTV4-01..02 (FAS-001-PLAN-INJ §3) | Congelado en F1-E-02 | — | Normativa |
| IN-06 | `pk-v3/traceability/EXC-wont-have.yaml` | Exclusiones | STD (NO_DEBE) | EXC-* | Solo lectura, Fase 0 | — | Normativa |
| IN-07 | `pk-v3/DOC-001-glosario.yaml` | Glosario Fase 0 | CTX + STD | DOC-001 | Solo lectura | — | Normativa para terminología |
| IN-08 | `DOC-002` / `F0-SUB-06` | Roles, hot-paths, reglas de negocio RL | REQ + CTX | RL-*, hot-paths | Solo lectura | — | Normativa (dato) |
| IN-09 | Skill DDS-GEN-001 §6 (línea base de subagentes) | Ficha de 25 campos, modos, contrato | AGT (línea base) | — | 1.0.0 | — | Precedencia 8 (no llegó documento AGT) |
| IN-10 | Contexto previo del ecosistema DDS | DDS-FND-001; F1-PRO-02/03 → F1-ART-03 PK-V5 | FND (resumen) + CTX | DDS-FND-001 | — | — | Principios P-01..P-12 |

## 2. Observaciones de inventario

- **OBS-IN-01.** IN-02..IN-08 no se adjuntaron a esta ejecución: el usuario declaró su estructura. Los artefactos generados los tratan como entradas de ejecución (las leerán los subagentes en el repositorio del proyecto), no como fuente normativa adicional. Sus columnas exactas no se conocen → ver `SUP-003`.
- **OBS-IN-02.** IN-01 no contiene un estándar de **especificación detallada de CU** (solo menciona estructura BABOK y niveles de Cockburn). El proceso pedido por el usuario en IN-00 se cubre con `VAC-001` / `SUP-005` a partir de STD-002, STD-004 y STD-005.
- **OBS-IN-03.** No llegó un documento `AGT`: se usa la línea base IN-09.
