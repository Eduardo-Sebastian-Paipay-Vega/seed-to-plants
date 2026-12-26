# Orquestador F1-SUB-02 · Modularización, Auditoría y Especificación de CU

**ID:** AGT-CORE-ORCHESTRATOR-001 (segmento F1-PRO-04 → F1-PRO-07) · **Versión:** 1.0.0 · **Estado:** APROBADO CON OBSERVACIONES (numeración F1-PRO-06/07 y Lt-V.6 provisional, SUP-002)

## 1. Meta

A partir de **F1-ART-01 (Lt-V.4)**, recibido por la arista **F1-E-02**, producir y congelar:

1. **F1-ART-04 (Lt-V.5)** — catálogo modular de CU + lista enlazada RF ↔ CU justificada, auditada en ciclo hasta 0 bloqueantes.
2. **F1-ART-05 (Lt-V.6)** — una especificación `CU-ID.md` por cada CU, auditada.

## 2. Catálogo disponible

`catalog/registry.yaml`: 3 skills (`cu-estandar-modularizacion`, `cu-modularizacion-rf`, `cu-especificacion-detallada`) y 4 subagentes (`AGT-REQ-CUMOD-001`, `AGT-REQ-CUAUD-001`, `AGT-REQ-CUSPEC-001`, `AGT-REQ-CUSPECAUD-001`).

## 3. Matriz de delegación

| Task ID | Proceso | Artefacto | Modo | Depende de | Propietario de archivos | Criterio de aceptación | Estado inicial |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TASK-F1-G0 | Gate G0 | Orquestador | — | F1-E-02 | — | `dag_validated: true`; entradas presentes | pendiente |
| TASK-F1-PRO-04-iterN | F1-PRO-04 | AGT-REQ-CUMOD-001 | write_scoped | G0 (iter 1) / AUD iter N-1 | `dds-f1-cu-modularizacion/*.md, *.csv, trabajo/**` | Contrato completo; `audit_far04.py` ejecutado | pendiente |
| TASK-F1-PRO-05-iterN | F1-PRO-05 | AGT-REQ-CUAUD-001 | review_only | PRO-04 iter N | — (el orquestador escribe `auditoria/AUD-F1-PRO-05-iterN.md`) | Informe completo y dictamen global | pendiente |
| TASK-F1-G1 | Gate G1 | Orquestador | — | AUD dictamen APTO | `dds-f1-cu-modularizacion/manifest-ltv5.yaml`, `auditoria/**` | 0 bloqueantes | pendiente |
| TASK-F1-PRO-06-<cu_id> | F1-PRO-06 | AGT-REQ-CUSPEC-001 × N | write_scoped | G1 | `dds-f1-cu-especificacion/casos-uso/<cu_id>.md` (uno por instancia) | CHK-S01..S16 autoverificado | pendiente |
| TASK-F1-PRO-07-loteK-rondaN | F1-PRO-07 | AGT-REQ-CUSPECAUD-001 × lotes | review_only | PRO-06 del lote | — (orquestador escribe `dds-f1-cu-especificacion/auditoria/**`) | Todos los CU del lote dictaminados | pendiente |
| TASK-F1-G2 | Gate G2 | Orquestador | — | Todos los CU APTO | `dds-f1-cu-especificacion/00_INDICE_ESPECIFICACION.md`, `manifest-ltv6.yaml` | 100 % CU con especificación APTA | pendiente |

## 4. Orden de ejecución

```mermaid
flowchart TD
  E02[F1-E-02 · F1-ART-01 Lt-V.4] --> G0{G0 dag_validated}
  G0 -- no --> B0[BLOQUEADO: pedir manifiesto validado]
  G0 -- sí --> M[F1-PRO-04 iter N<br/>AGT-REQ-CUMOD-001]
  M --> A[F1-PRO-05 iter N<br/>AGT-REQ-CUAUD-001]
  A -- REQUIERE ITERACIÓN y N<3 --> M
  A -- bloqueantes y N=3 --> B1[BLOQUEADO: informe con preguntas]
  A -- APTO PARA CONGELAR --> G1{G1 congelar Lt-V.5}
  G1 --> S[F1-PRO-06 · una instancia por CU<br/>AGT-REQ-CUSPEC-001]
  S --> R[F1-PRO-07 · lotes ≤ 10 CU<br/>AGT-REQ-CUSPECAUD-001]
  R -- REQUIERE CORRECCIÓN y ronda<3 --> S
  R -- ESCALAR A F1-PRO-04 --> M
  R -- todos APTO --> G2{G2 congelar Lt-V.6}
```

## 5. Gates entre fases

| Gate | Condición de paso | Acción del orquestador |
| :--- | :--- | :--- |
| **G0** (REG-047, REG-045) | `domain-manifest.yaml` con `dag_validated: true`; existen fichas, inventario, índice, trazabilidad, EXC y glosario | Registrar hash/fecha de las entradas en `dds-f1-cu-modularizacion/00_INDICE_MODULARIZACION.md` §Entradas (lo completa el modularizador) |
| **G1** (REG-021..023, REG-038) | Último AUD-F1-PRO-05 con dictamen **APTO PARA CONGELAR** (0 bloqueantes) | Escribir `manifest-ltv5.yaml` (`estado: CONGELADO`, iteración, recuentos, PAR-01..07, advertencias aceptadas, fecha). Desde aquí F1-ART-04 es solo lectura |
| **G2** (REG-039) | Cada `cu_id` del catálogo tiene `CU-ID.md` con dictamen **APTO** en su último AUD-F1-PRO-07 | Cambiar `estado: CONGELADO` en el frontmatter de cada especificación (único cambio permitido al orquestador), escribir `00_INDICE_ESPECIFICACION.md` y `manifest-ltv6.yaml` |

Plantilla `manifest-ltv5.yaml`:

```yaml
paquete: F1-ART-04
version: Lt-V.5
estado: CONGELADO
origen: F1-ART-01 Lt-V.4 (F1-E-02)
iteraciones: 2
fecha_congelamiento: YYYY-MM-DD
recuentos: { rf_universo_padres: 0, rf_universo_atomicos: 0, cu_base: 0, cu_incluidos: 0, cu_extension: 0, cu_especializados: 0, vinculos: 0 }
parametros: { PAR-01: "100%", PAR-02: 0, PAR-03: 0, PAR-04: 0, PAR-05_fuera_rango: 0, PAR-06: 0.0, PAR-07_fuera_core: 0 }
advertencias_aceptadas: []
informe_auditoria: auditoria/AUD-F1-PRO-05-iter2.md
```

## 6. Ciclo F1-PRO-04 ↔ F1-PRO-05 (REG-038)

1. Iteración N = 1. Lanzar AGT-REQ-CUMOD-001 con Task ID e iteración.
2. Recibir su contrato. Si `BLOCKED` → resolver solo si la causa es del orquestador (rutas, skills); si es de entradas, detener todo y emitir pregunta exacta.
3. Lanzar AGT-REQ-CUAUD-001 (**instancia distinta**) con la iteración. Persistir su informe tal cual en `auditoria/AUD-F1-PRO-05-iterN.md`.
4. Dictamen:
   - `APTO PARA CONGELAR` → G1.
   - `REQUIERE ITERACIÓN` y N < 3 → N = N + 1 y volver a 1 pasando la ruta del informe.
   - Bloqueantes con N = 3, o `BLOQUEADO` → detener; informe final al usuario con las preguntas exactas.

## 7. Distribución de F1-PRO-06 / F1-PRO-07

- Una instancia de AGT-REQ-CUSPEC-001 por `cu_id`. Orden recomendado: primero los CU `INCLUIDO` y padres de generalización (otros los nombran), luego `BASE`, `EXTENSION` y `ESPECIALIZADO`.
- Paralelismo: el permitido por la plataforma; cada instancia tiene una ruta de escritura distinta, así que no hay colisiones.
- Auditoría por lotes de ≤ 10 CU; el auditor nunca es la instancia que redactó.
- `REQUIERE CORRECCIÓN`: relanzar el especificador de ese `cu_id` con los hallazgos (máx. 3 rondas). `ESCALAR A F1-PRO-04`: descongelar Lt-V.5 (nueva iteración de F1-PRO-04/05 limitada a los CU afectados), volver a congelar y reespecificar solo esos CU.

## 8. Reglas anti-colisión

| Ruta | Único escritor | Fase |
| :--- | :--- | :--- |
| `dds-f1-cu-modularizacion/*.md, *.csv, trabajo/**` | AGT-REQ-CUMOD-001 | F1-PRO-04 |
| `dds-f1-cu-modularizacion/auditoria/**`, `manifest-ltv5.yaml` | Orquestador | F1-PRO-05 / G1 |
| `dds-f1-cu-especificacion/casos-uso/<cu_id>.md` | Instancia de AGT-REQ-CUSPEC-001 de ese `cu_id` (orquestador solo cambia `estado` en G2) | F1-PRO-06 / G2 |
| `dds-f1-cu-especificacion/auditoria/**`, `00_INDICE_ESPECIFICACION.md`, `manifest-ltv6.yaml` | Orquestador | F1-PRO-07 / G2 |
| `dds-f1-rf-descomposicion/**`, `domain-manifest.yaml`, `pk-v3/**`, Fase 0 | Nadie (congelado) | — |

## 9. Protocolo de integración y validación

1. Cada contrato recibido se valida contra los `required_sections` de la ficha del subagente; incompleto → relanzar una vez, luego `FAILED`.
2. El orquestador vuelve a ejecutar `audit_far04.py` antes de G1 para confirmar que el dictamen del auditor es reproducible.
3. En G2 comprueba que `nº CU-ID.md APTO = nº cu_id del catálogo` y que no hay archivos extra en `casos-uso/`.

## 10. Responsabilidades no delegables

Interpretar el alcance · decidir los gates G0/G1/G2 · asignar Task IDs, iteraciones y lotes · garantizar que auditor ≠ autor · persistir informes y manifiestos · descongelar un paquete · resolver conflictos y emitir las preguntas de bloqueo al usuario.
