# 03 · Mapa de Capacidades y Decisiones — F1-SUB-02

**Generado por:** DDS-GEN-001 v1.0.0 · **Fecha:** 2026-12-26 · **Estado:** APROBADO

## 1. Meta del ecosistema (P1)

Transformar el paquete congelado **F1-ART-01 (Lt-V.4)** en:

1. **F1-ART-04 (Lt-V.5)** — catálogo modular de Casos de Uso con la lista enlazada RF ↔ CU justificada y auditada en ciclo (F1-PRO-04 ↔ F1-PRO-05), con cobertura bidireccional total.
2. **F1-ART-05 (Lt-V.6)** — un archivo de especificación detallada por cada CU (F1-PRO-06), auditado de forma independiente (F1-PRO-07). *(IDs provisionales: SUP-002.)*

## 2. Necesidades

| NEC | Necesidad | Origen | Quién la requiere | Problema que resuelve |
| :--- | :--- | :--- | :--- | :--- |
| NEC-001 | Agrupar el 100 % de los RF incluidos en CU de granularidad uniforme, con justificación normativa por vínculo. | IN-00; REG-001..020, REG-036/037 | F1-SUB-02, fases de diseño posteriores | Evita CU fragmentados (uno por validación) o monolíticos (uno por módulo). |
| NEC-002 | Verificar objetivamente la modularización y repetir hasta cero bloqueantes. | IN-00; REG-021..035, REG-038 | Orquestador / gate de congelamiento Lt-V.5 | Impide congelar un catálogo con RF sin cubrir o CU sin respaldo. |
| NEC-003 | Especificar cada CU en un archivo propio, detallado y estándar. | IN-00; REG-039, REG-051..060 | Subagentes de fases siguientes (diseño, pruebas) | Cada consumidor trabaja un CU sin cargar todo el catálogo. |
| NEC-004 | Verificar las especificaciones de forma independiente del autor. | P-06 Verificabilidad (DDS-FND-001); REG-051..060 [INF] | Gate de congelamiento Lt-V.6 | El autor no se audita a sí mismo. |
| NEC-005 | Coordinar orden, ciclo, congelamiento y propiedad de archivos. | IN-00; REG-038, REG-045, REG-047 | Ecosistema completo | Evita colisiones de escritura y avances sin gate. |

## 3. Capacidades (P2)

| CAP | Nombre | NEC | REG principales | Entradas | Salidas | Naturaleza | Escritura | Indep. | Contexto | Frec. | Riesgo |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CAP-001 | Aplicar el estándar de modularización y auditoría de CU | 001, 002 | 001–035, 040–050 | IN-01 | Criterios + checklist | análisis | No | Sí | bajo | recurrente | bajo |
| CAP-002 | Construir el catálogo modular de CU y el FAR04 Lt-V.5 | 001 | 001–020, 036–050 | IN-02..IN-08 | F1-ART-04 | diseño | Sí (`dds-f1-cu-modularizacion/`) | Sí | alto | recurrente (por iteración) | medio |
| CAP-003 | Calcular PAR-01..07, ciclos, nomenclatura y cierre de listas | 002 | 021–028, 032, 040, 048, 049 | CSV de F1-ART-04 + IN-03/05/06 | Informe JSON/MD de métricas | operación atómica | No | Sí | bajo | recurrente | bajo |
| CAP-004 | Auditar la modularización (checklist A/B/C + métricas) | 002 | 021–035, 040–050 | F1-ART-04, salida de CAP-003 | Informe AUD-F1-PRO-05 | verificación | No | Sí | alto | recurrente | medio |
| CAP-005 | Especificar un CU en detalle | 003 | 041–046, 050–060 | F1-ART-04 congelado + fichas RF del CU | `CU-ID.md` | diseño | Sí (un archivo) | Sí (paralelo por CU) | medio | 1 por CU | medio |
| CAP-006 | Auditar especificaciones de CU | 004 | 025, 033, 034, 051–060 | `CU-ID.md` + fichas RF + F1-ART-04 | Informe AUD-F1-PRO-07 | verificación | No | Sí (paralelo por lote) | medio | 1 por lote | medio |
| CAP-007 | Validar formato de IDs y nombres de CU | 002 | 028 | Catálogo | Hallazgos | operación atómica | No | Sí | bajo | recurrente | bajo |
| CAP-008 | Orquestar el ciclo, congelar paquetes, persistir informes e índices | 005 | 038, 045, 047 | Todo | Índices, manifiestos, dictámenes | coordinación | Sí (índices/informes) | No | medio | puntual | alto |
| CAP-009 | Dibujar el diagrama de CU por módulo | 001 | 010, 013, 014, 019 | Catálogo + relaciones | Bloque mermaid | operación atómica | Sí (dentro del FAR04) | No | bajo | recurrente | bajo |

## 4. Decisiones (P3)

| DEC | CAP | Filtro | Puntuación S / A | Decisión | Artefacto |
| :--- | :--- | :--- | :--- | :--- | :--- |
| DEC-001 | CAP-001 | — | S = 2 (reutilizable por constructor y auditor) + 2 (normativo) + 1 (recurrente) = **5** · A = **0** | **Skill de estándar** | `cu-estandar-modularizacion` (SKL-F1-CU-001) |
| DEC-002 | CAP-002 | — | S = 2 (procedimiento) + 1 (recurrente) = **3** · A = 2 (contexto grande: todas las fichas) + 2 (escritura acotada) + 1 (entregable) = **5** | **Subagente `write_scoped` + Skill** | `AGT-REQ-CUMOD-001` + `cu-modularizacion-rf` (SKL-F1-CU-002) |
| DEC-003 | CAP-003 | **F2** (determinista, sin juicio) | — | **Herramienta** dentro de SKL-F1-CU-001 | `skills/cu-estandar-modularizacion/scripts/audit_far04.py` |
| DEC-004 | CAP-004 | — | S = **1** · A = 2 (independencia) + 2 (contexto) + 2 (solo lectura) + 1 (entregable) = **7** | **Subagente `review_only`** + SKL-F1-CU-001 | `AGT-REQ-CUAUD-001` |
| DEC-005 | CAP-005 | — | S = 2 + 2 + 1 = **5** · A = 2 (paralelo) + 2 (aislar contexto) + 2 (escritura de un archivo) + 1 = **7** | **Subagente `write_scoped` + Skill** | `AGT-REQ-CUSPEC-001` + `cu-especificacion-detallada` (SKL-F1-CU-003) |
| DEC-006 | CAP-006 | — | S = **1** · A = 2 + 2 (paralelo por lote) + 2 + 1 = **7** | **Subagente `review_only`** + SKL-F1-CU-003 | `AGT-REQ-CUSPECAUD-001` |
| DEC-007 | CAP-007 | **F3** (cubierta por CAP-003) | — | **No crear** (fusionada en el script) | — |
| DEC-008 | CAP-008 | **F1** (integración, gates, aprobación) | — | **Orquestador** | `orchestrator/ORQUESTADOR.md` |
| DEC-009 | CAP-009 | **F4** (≤ 3 pasos, sin riesgo) | — | **No crear**; paso 5 de SKL-F1-CU-002 | — |

**Validación situacional (Paso 3):** estándar compartido → skill (DEC-001 ✔); checklist comprobado por quien no hizo el trabajo → `review_only` (DEC-004, DEC-006 ✔); construcción con formato fijo y rutas propias → `write_scoped` + skill (DEC-002, DEC-005 ✔); validación determinista → herramienta (DEC-003 ✔); coordinación → orquestador (DEC-008 ✔). Sin excepciones.

## 5. Diagrama del ecosistema

```mermaid
flowchart LR
  IN[F1-ART-01 Lt-V.4<br/>fichas RF + inventario +<br/>domain-manifest + Fase 0] --> G0{Gate G0<br/>dag_validated = true}
  G0 -->|sí| P04[F1-PRO-04<br/>AGT-REQ-CUMOD-001<br/>skill cu-modularizacion-rf]
  G0 -->|no| BLK[BLOCKED]
  P04 --> FAR[F1-ART-04 borrador<br/>Lt-V.5]
  FAR --> P05[F1-PRO-05<br/>AGT-REQ-CUAUD-001<br/>+ audit_far04.py]
  P05 -->|bloqueantes > 0<br/>iter ≤ 3| P04
  P05 -->|bloqueantes = 0| G1{Gate G1<br/>congelar Lt-V.5}
  G1 --> P06[F1-PRO-06<br/>AGT-REQ-CUSPEC-001 × N CU<br/>skill cu-especificacion-detallada]
  P06 --> P07[F1-PRO-07<br/>AGT-REQ-CUSPECAUD-001]
  P07 -->|No Cumple| P06
  P07 -->|todo Cumple| G2{Gate G2<br/>congelar Lt-V.6}
  STD[(skill cu-estandar-modularizacion)] -.-> P04 & P05
  SPEC[(skill cu-especificacion-detallada)] -.-> P06 & P07
```
