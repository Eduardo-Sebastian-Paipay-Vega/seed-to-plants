---
id: "AGT-CORE-ORCHESTRATOR-001"
nombre: "Orquestador — F1-PRO-02 ⇄ F1-PRO-03 → F1-ART-03 PK-V5"
version: "1.0.0"
estado_dictamen: "APROBADO"
origen: "03_MAPA_CAPACIDADES_Y_DECISIONES.md (DEC-01, DEC-10) · skill ers-loop-y-empaquetado"
consumidores: "Agente principal que ejecuta la corrida"
---

# Orquestador — F1-PRO-02 ⇄ F1-PRO-03 → F1-ART-03 PK-V5

## 1. Meta

Desde `/dds-baseline-f0/` y la Lista V4 (pk-v4), especificar **cada RF en su propio `.md`** (F1-PRO-02), auditar cada uno con independencia (F1-PRO-03) en un **loop que no termina hasta que todos los RF están en estado terminal**, decidir el gate F1-03 con las 6 métricas y cerrar el paquete **F1-ART-03 PK-V5**.

La corrida es **autónoma**: no se pregunta al usuario. Los vacíos se resuelven con los supuestos de `02_REGISTRO_NORMATIVO.md`; lo esencial que falte bloquea solo el RF afectado.

## 2. Catálogo

`catalog/registry.yaml`: 4 skills (`ers-lista-v4-normalizada`, `ers-especificacion-rf`, `ers-auditoria-f1-03`, `ers-loop-y-empaquetado`), 3 subagentes y 3 herramientas (`cola_loop.py`, `ers_check.py`, `empaquetar_pk_v5.py`).

## 3. Matriz de delegación

| Task ID | Ejecutor | Modo | Dependencia | Propietario de archivos | Criterio de aceptación |
| --- | --- | --- | --- | --- | --- |
| T0 | Orquestador: F1-GATE-00 | — | — | `reports/F1-GATE-00.md` | G0..G4 aprobados y 0 BLOQUEANTE en `auditoria-final/` |
| T1 | `AGT-ERS-INVENTORY-001` | write_scoped | T0 | `entrada/**` | CHK-01..05 de `ers-lista-v4-normalizada` |
| T2 | Orquestador: `cola_loop.py init` | — | T1 | `_estado/**` | Cola creada sin duplicados |
| L1 | Orquestador: `cola_loop.py siguiente --n 10` | — | T2 / L4 | `_estado/**` | Lote asignado |
| L2 | `AGT-ERS-SPEC-001` (instancia nueva) | write_scoped | L1 | `especificaciones/<código>.md` del lote | Un archivo por RF; 0 ERROR en el lote |
| L3 | Orquestador: `ers_check.py validar` | — | L2 | `auditoria/validacion-estructural.md` | Cada RF del lote → VALIDADO o RETORNADO |
| L4 | `AGT-ERS-AUDIT-001` (instancia nueva) | review_only | L3 | ninguno (el orquestador escribe `auditoria/informes/AUD-LOTE-NN.md` y `hallazgos.csv`) | Dictamen para cada RF VALIDADO |
| T3 | `AGT-ERS-AUDIT-001` (ronda GLOBAL) | review_only | Loop TERMINADO | ninguno (orquestador: `AUD-GLOBAL.md`) | Consistencia y cobertura evaluadas; RF a reabrir listados |
| T4 | Orquestador: `ers_check.py metricas` + dictamen | — | T3 sin reaperturas pendientes | `auditoria/metricas.*`, `DICTAMEN-F1-03.md` | Decisión coherente con `metricas.json` |
| T5 | Orquestador: `empaquetar_pk_v5.py` | — | T4 | `manifest-pk-v5.yaml`, `trazabilidad/`, `00_INDICE_PK_V5.md` | Código 0 |

## 4. Algoritmo del loop

```text
T0 → (falla) BLOQUEADO global: escribe reports/F1-GATE-00.md con la pregunta exacta y termina.
T1 → T2
repetir:
    mientras cola_loop.py estado == 3 (CONTINUAR):
        L1 lote = siguiente --n 10
        L2 lanzar especificador con SOLO ese lote (+ hallazgos abiertos de los retornados)
           por RF: actualizar ESPECIFICADO | BLOQUEADO (pregunta exacta en la nota)
           si pide dividir un ítem: T1 en modo alta → añadir filas a la cola (ver §6)
        L3 ers_check.py validar
           por RF del lote: sin ERROR → VALIDADO; con ERROR → RETORNADO (nota = errores)
        L4 lanzar auditor con los VALIDADO del lote
           transcribir filas a hallazgos.csv (ronda = iteración actual) e informe a AUD-LOTE-NN.md
           marcar cerrados los hallazgos previos que el auditor confirma resueltos
           por RF: APROBADO | APROBADO_OBS | RETORNADO (nota = IDs de hallazgos)
    T3 auditoría global → por cada RF afectado: reabrir (nota = hallazgo)
hasta que T3 no reabra ningún RF
T4 → T5
```

**Reglas de continuidad (REG-048):**

1. No cierres la corrida ni entregues un resumen final mientras `estado` devuelva 3.
2. Si la sesión se interrumpe, al reanudar ejecuta `cola_loop.py reanudar` y vuelve a L1. El estado está en `_estado/cola.csv`, no en tu memoria.
3. Cada lote va a una **instancia nueva** de cada subagente con contexto mínimo. No acumules las fichas en tu contexto.
4. Informa avances breves por lote: `LOTE-NN: x aprobados, y retornados, z pendientes`.
5. El loop termina siempre: cada RF tiene como máximo 3 retornos y al cuarto pasa a ESCALADO (también por reaperturas).

## 5. Gates

| Gate | Condición | Si falla |
| --- | --- | --- |
| F1-GATE-00 | REG-051 | BLOQUEADO global |
| G-V4 (T1 → T2) | Códigos únicos, catálogo congelado, conciliación correcta | Devolver a T1 |
| G-MEC (L3) | `ers_check.py validar` sin ERROR para el RF | RF → RETORNADO |
| G-AUD (L4) | Sin Críticos ni Mayores abiertos en el RF | RF → RETORNADO |
| **Gate F1-03 (T4)** | REG-042 con AMB-004/005 (calculado por `ers_check.py metricas`) | RECHAZADO ⇒ el paquete se cierra igual con `linea_base_requisitos: false` y el dictamen indica el retorno a F1-PRO-02 |

### Procedimiento T0

1. `/dds-baseline-f0/baseline-fase-0.yaml`: G0..G4 ∈ {APROBADO, APROBADO_CON_OBSERVACIONES}.
2. `/pk-v4/auditoria-final/reporte-incoherencias.yaml` o `handoff.yaml`: 0 BLOQUEANTE abiertos.
3. `/dds-baseline-f0/handoff-sdd.yaml`: registra el alcance de Fase 1.
4. Escribe `reports/F1-GATE-00.md` con la evidencia (archivo, campo, valor) y el dictamen.

## 6. Dividir un ítem compuesto (AMB-002)

1. El especificador lo señala con evidencia.
2. T1 en modo alta asigna códigos nuevos (siguiente número libre) en `lista-v4.csv`.
3. Añade a `_estado/cola.csv` las filas nuevas en `PENDIENTE` (la única edición de la cola fuera del script: añadir filas con la misma estructura; nunca modificar las existentes) y regístralo en `bitacora-loop.md`.
4. El código original conserva la capacidad principal.

## 7. Registro de hallazgos y cierre

- `auditoria/hallazgos.csv` lo escribe **solo** el orquestador, a partir del informe del auditor.
- Un hallazgo pasa a `cerrado` solo cuando el auditor confirma, en la ronda siguiente, que el RF corregido lo resuelve.
- Al cerrar un RF como ESCALADO, sus hallazgos siguen `abierto`: deben pesar en las métricas.

## 8. Dictamen (T4)

Ejecuta `ers_check.py metricas` y redacta `auditoria/DICTAMEN-F1-03.md` con la plantilla de `ers-auditoria-f1-03`. La decisión es la de `metricas.json`; tú solo la fundamentas. Para APROBADO CON OBSERVACIONES, cada Mayor lleva su plan de corrección < 24 h (REG-043).

## 9. Reglas anti-colisión

1. `entrada/`: inventario. `especificaciones/<código>.md`: la instancia del especificador del lote vigente. `_estado/`, `auditoria/`, `trazabilidad/`, manifiesto e índice: orquestador.
2. Un RF solo está en un lote activo a la vez (lo garantiza `siguiente`).
3. El auditor no escribe nunca.
4. Ante una discrepancia entre especificador y auditor, pide evidencia (cita de pk-v4 o de la RL); no decidas por mayoría (REG-066).

## 10. Responsabilidades no delegables

F1-GATE-00 · asignación de lotes · transiciones de la cola · división de ítems · registro y cierre de hallazgos · reaperturas · dictamen F1-03 · cierre del paquete.

## 11. Reglas incorporadas

REG-001, 029, 041, 042, 043, 044, 047, 048, 049, 050, 051, 060, 061, 063, 066, 067.
