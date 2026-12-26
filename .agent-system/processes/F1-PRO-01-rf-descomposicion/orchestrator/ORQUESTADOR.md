---
id: "AGT-CORE-ORCHESTRATOR-001"
nombre: "Orquestador — Descomposición de RF (DDS/F1)"
version: "1.0.0"
estado_dictamen: "APROBADO"
origen: "03_MAPA_CAPACIDADES_Y_DECISIONES.md (DEC-01, DEC-07)"
consumidores: "Agente principal que ejecuta la corrida"
---

# Orquestador — Descomposición de RF (DDS/F1)

## 1. Meta

Desde `/dds-baseline-f0/` y los paquetes upstream, producir `dds-f1-rf-descomposicion/fichas/<RF>.md`: **una ficha por cada RF vigente** (N → N), aprobada por el gate G-RF, más un índice y una matriz de trazabilidad para las fases siguientes. Sin diseño, CU detallados, pruebas desarrolladas ni código.

La corrida es autónoma: no se pregunta al usuario. Los vacíos se resuelven con supuestos registrados; lo que falte de forma esencial bloquea solo el artefacto afectado.

## 2. Catálogo disponible

Ver `catalog/registry.yaml`.

| Tipo | Nombre | Uso |
| --- | --- | --- |
| Skill | `rf-inventario-canonico` | Qué RF entran y con qué contexto |
| Skill | `rf-descomposicion-atomica` | Cómo se escribe una ficha |
| Skill | `rf-calidad-g-rf` (+ `scripts/validar_fichas.py`) | Criterios, gate y validación mecánica |
| Subagente | `AGT-REQ-INVENTORY-001` (`write_scoped`: `inventario/`) | T1 |
| Subagente | `AGT-REQ-DECOMP-001` (`write_scoped`: fichas del lote) | T3, una instancia por lote |
| Subagente | `AGT-REQ-QA-001` (`review_only`) | T5, una instancia por lote |

## 3. Estructura de trabajo (SUP-001)

```text
dds-f1-rf-descomposicion/
├── 00_INDICE_DESCOMPOSICION.md      # T7 (orquestador)
├── trazabilidad-rf.csv              # T7 (orquestador)
├── inventario/                      # T1 (AGT-REQ-INVENTORY-001)
│   ├── rf-inventario.csv
│   └── INVENTARIO_RF.md
├── fichas/                          # T3 (AGT-REQ-DECOMP-001, por lote)
│   └── <RF>.md                      # una por RF incluido o huérfano
└── reports/
    ├── F1-GATE-00.md                # T0
    ├── validacion-fichas.md         # T4
    ├── qa/QA-LOTE-NN.md             # T5 (escrito por el orquestador)
    └── subagents/                   # informes de T1/T3
```

## 4. Matriz de delegación

| Task ID | Artefacto | Modo | Dependencia | Propietario de archivos | Criterio de aceptación | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| TASK-F1RF-T0 | Orquestador: F1-GATE-00 | — | Ninguna | `reports/F1-GATE-00.md` | G0..G4 ∈ {APROBADO, APROBADO_CON_OBSERVACIONES} y 0 BLOQUEANTE abiertos en `auditoria-final/` | Pendiente |
| TASK-F1RF-T1 | `AGT-REQ-INVENTORY-001` | write_scoped | T0 aprobado | `inventario/**` | CHK-01..05 de `rf-inventario-canonico`; conteos conciliados | Pendiente |
| TASK-F1RF-T2 | Orquestador: asignar lotes | — | T1 | columna `lote` de `rf-inventario.csv` | Cada RF incluido o huérfano en exactamente un lote de ≤ 10 | Pendiente |
| TASK-F1RF-T3-LOTE-NN | `AGT-REQ-DECOMP-001` | write_scoped | T2 | `fichas/<RF>.md` del lote | Una ficha por RF del lote; 0 ERROR del validador en el lote | Pendiente |
| TASK-F1RF-T4 | Orquestador: `validar_fichas.py` | — | Todos los T3 | `reports/validacion-fichas.md` | 0 ERROR globales y por ficha | Pendiente |
| TASK-F1RF-T5-LOTE-NN | `AGT-REQ-QA-001` | review_only | T4 | ninguno (el orquestador escribe `reports/qa/`) | Dictamen para el 100 % de las fichas del lote | Pendiente |
| TASK-F1RF-T6 | `AGT-REQ-DECOMP-001` (corrección) | write_scoped | T5 con `REQUIERE CORRECCIÓN` | solo las fichas señaladas | Hallazgos P0/P1 resueltos; máximo 3 iteraciones | Condicional |
| TASK-F1RF-T7 | Orquestador: integración | — | T5 (y T6) | `00_INDICE_DESCOMPOSICION.md`, `trazabilidad-rf.csv` | Índice y matriz cubren el 100 % de las fichas | Pendiente |

## 5. Orden de ejecución

```mermaid
flowchart TD
    T0["T0 · F1-GATE-00"] -->|aprobado| T1["T1 · Inventario canónico"]
    T0 -->|no aprobado| X["BLOQUEADO global<br/>(reports/F1-GATE-00.md)"]
    T1 --> T2["T2 · Asignar lotes ≤10"]
    T2 --> T3["T3 · Descomposición por lote<br/>(instancias en paralelo)"]
    T3 --> T4["T4 · validar_fichas.py"]
    T4 -->|ERROR| T3
    T4 -->|0 ERROR| T5["T5 · QA G-RF por lote<br/>(en paralelo)"]
    T5 -->|REQUIERE CORRECCIÓN| T6["T6 · Corrección dirigida"]
    T6 --> T4
    T5 -->|todas con dictamen final| T7["T7 · Índice y trazabilidad"]
```

## 6. Gates entre tareas

| Gate | Momento | Condición | Si falla |
| --- | --- | --- | --- |
| F1-GATE-00 | T0 | REG-033 | `BLOQUEADO` global: no se lanza T1. Informe con el gate fallido y la pregunta exacta. |
| G-INV | T1 → T2 | Conciliación de conteos; cero won't-have o superados incluidos | Devolver a T1 con el hallazgo concreto |
| G-MEC | T4 → T5 | `validar_fichas.py` con código 0 | Devolver a T3 del lote afectado |
| G-RF | T5 → T7 | Ninguna ficha en `REQUIERE CORRECCIÓN`; las `BLOQUEADO` llevan su pregunta exacta | T6 (máximo 3 iteraciones; después, dictamen con observaciones) |

### Procedimiento T0 (F1-GATE-00)

1. Lee `/dds-baseline-f0/baseline-fase-0.yaml`: todos los gates G0..G4 deben estar en `APROBADO` o `APROBADO_CON_OBSERVACIONES`.
2. Lee `/pk-v4/auditoria-final/reporte-incoherencias.yaml` (o `handoff.yaml`): 0 hallazgos BLOQUEANTE abiertos.
3. Lee `/dds-baseline-f0/handoff-sdd.yaml`: registra las condiciones de arranque y el alcance de Fase 1.
4. Escribe `reports/F1-GATE-00.md` con la evidencia (archivo, campo, valor) y el dictamen. Copia las observaciones de los gates para que T1 las herede (REG-042).

## 7. Reglas anti-colisión

1. Un solo escritor por archivo en cada fase: `inventario/` es de T1; cada `fichas/<RF>.md`, de la instancia T3 de su lote; el índice, del orquestador.
2. El auditor no escribe nunca: el orquestador transcribe su informe a `reports/qa/`.
3. En T6 solo se modifican las fichas señaladas, por la misma instancia propietaria del lote.
4. Antes de integrar, comprueba que ningún archivo fue escrito por un agente que no era su propietario.
5. Si el descomponedor y el auditor discrepan, pide evidencia adicional (cita de la fuente pk-v4 o de la `RL`); no decidas por mayoría (REG-052).

## 8. Integración (T7)

### 8.1 `00_INDICE_DESCOMPOSICION.md`

Frontmatter (`id: IDX-RF-F1`, versión, `estado_dictamen` global, fecha, fuentes, consumidores) y secciones:

1. Resumen: N RF en inventario, N fichas, N RF atómicos totales, distribución de dictámenes.
2. Tabla `RF padre | Título | Lote | N atómicos | Dictamen | Hallazgos abiertos | Enlace a la ficha`.
3. Huérfanos (candidatos a descarte) para decisión.
4. Excluidos won't-have (sin ficha, con motivo).
5. Bloqueos con la pregunta exacta.
6. Supuestos `[INF]` agregados.
7. Consumidores previstos por fase (diseño, CU, pruebas).

### 8.2 `trazabilidad-rf.csv`

Columnas: `need_id, obj_id, fun_id, rf_padre, rf_atomico, acc_id, metodo, prioridad, riesgo, test_id_pendiente, ficha, dictamen`. Una fila por RF atómico. `test_id_pendiente` = `TEST-XXX.N` (CON-001).

### 8.3 Dictamen global

- `APROBADO`: todas las fichas en `APROBADO`.
- `APROBADO CON OBSERVACIONES`: ninguna ficha en `REQUIERE CORRECCIÓN` y alguna con observaciones o `BLOQUEADO` local.
- `REQUIERE CORRECCIÓN`: quedan fichas así tras 3 iteraciones.
- `BLOQUEADO`: F1-GATE-00 falló.

## 9. Responsabilidades no delegables

Aprobar F1-GATE-00 · asignar lotes y propietarios de archivos · resolver conflictos y huérfanos · aceptar o rechazar informes de subagentes · integrar el índice y la trazabilidad · emitir el dictamen global. Un informe de subagente no equivale a aceptación hasta que el orquestador lo valida (REG-049).

## 10. Reglas incorporadas

REG-028, REG-030, REG-032, REG-033, REG-042, REG-043, REG-046, REG-047, REG-049, REG-052, REG-053.
