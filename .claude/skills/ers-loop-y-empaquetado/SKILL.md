---
name: ers-loop-y-empaquetado
description: Ejecuta el loop F1-PRO-02 ⇄ F1-PRO-03 con cola persistente (no termina hasta procesar todos los RF, reanudable, máximo 3 retornos) y cierra el paquete F1-ART-03 PK-V5 con manifiesto y hash. Úsala para orquestar la especificación masiva de RF.
---

# Loop F1-PRO-02 ⇄ F1-PRO-03 y cierre del paquete PK-V5

**ID:** SKL-ERS-LOOP-001 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** NDF-F1-02-03 §1, §4.3 · instrucción del usuario · **Necesidades:** NEC-04, NEC-07

## Propósito y función

Especificar 50 RF es largo. Si depende de la memoria de una conversación, se corta a mitad, se repiten RF o se dan por terminados lotes que nadie auditó. Esta skill pone el estado del proceso **fuera** de la conversación (`_estado/cola.csv`), en una máquina de estados con transiciones válidas, para que:

- el loop **no termine** mientras haya un RF no terminal (REG-048);
- cualquier corte se **reanude** donde quedó;
- cada RF tenga un número **acotado** de retornos (3), lo que garantiza que el loop termina;
- el cierre **confirme que existe** cada artefacto declarado (REG-049) y selle el paquete con hash.

## Cuándo usarla / cuándo no

- **Usar:** la usa el orquestador para toda la corrida F1-PRO-02/03.
- **No usar:** para escribir o auditar fichas (las skills correspondientes).

## Entradas

| Entrada | Origen | Obligatoria |
| --- | --- | --- |
| `entrada/lista-v4.csv` con `rf_codigos` asignados | `AGT-ERS-INVENTORY-001` | Sí |
| F1-GATE-00 aprobado | Orquestador (T0) | Sí |

## Máquina de estados

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE
    PENDIENTE --> EN_PROCESO: siguiente
    EN_PROCESO --> ESPECIFICADO: ficha escrita
    EN_PROCESO --> PENDIENTE: reanudar (corte)
    ESPECIFICADO --> VALIDADO: ers_check sin ERROR
    ESPECIFICADO --> RETORNADO: ERROR estructural
    VALIDADO --> APROBADO: 0 hallazgos abiertos
    VALIDADO --> APROBADO_OBS: solo Menores
    VALIDADO --> RETORNADO: Crítico o Mayor
    RETORNADO --> EN_PROCESO: siguiente (iteración +1)
    RETORNADO --> ESCALADO: iteración > 3
    APROBADO --> RETORNADO: reabrir (auditoría global)
    APROBADO_OBS --> RETORNADO: reabrir
    PENDIENTE --> BLOQUEADO: fuente ausente
    APROBADO --> [*]
    APROBADO_OBS --> [*]
    ESCALADO --> [*]
    BLOQUEADO --> [*]
    DESCARTADO --> [*]
```

Terminales: `APROBADO`, `APROBADO_OBS`, `ESCALADO`, `BLOQUEADO`, `DESCARTADO`.

## Procedimiento

```text
T0  F1-GATE-00 (orquestador) ── falla ─► BLOQUEADO global, fin
T1  Inventario → entrada/lista-v4.csv + catalogo-modulos.yaml
T2  cola_loop.py init
LOOP mientras `cola_loop.py estado` devuelva código 3 (CONTINUAR):
  L1  cola_loop.py siguiente --n 10            → lote (PENDIENTE primero, luego RETORNADO)
  L2  AGT-ERS-SPEC-001 especifica el lote      → actualizar ESPECIFICADO (o BLOQUEADO)
  L3  ers_check.py validar                     → por RF: VALIDADO o RETORNADO (nota = errores)
  L4  AGT-ERS-AUDIT-001 audita los VALIDADO    → hallazgos.csv (ronda N) + AUD-LOTE-NN.md
      → por RF: APROBADO | APROBADO_OBS | RETORNADO (nota = IDs de hallazgos)
  L5  Si la sesión se corta: al volver, cola_loop.py reanudar y seguir en L1
FIN LOOP (TERMINADO)
T3  Auditoría global → reabrir RF afectados → si se reabrió alguno, volver al LOOP
T4  ers_check.py metricas → metricas.json + DICTAMEN-F1-03.md
T5  empaquetar_pk_v5.py → manifest-pk-v5.yaml + matriz-v4-rf-acc.csv + 00_INDICE_PK_V5.md
```

Comandos (`<pk>` = `F1-ART-03-PK-V5`):

```bash
python3 scripts/cola_loop.py init       --lista <pk>/entrada/lista-v4.csv --cola <pk>/_estado/cola.csv
python3 scripts/cola_loop.py siguiente  --cola <pk>/_estado/cola.csv --n 10
python3 scripts/cola_loop.py actualizar --cola <pk>/_estado/cola.csv --rf RF-AUT-USR-001 --estado VALIDADO --nota "…"
python3 scripts/cola_loop.py estado     --cola <pk>/_estado/cola.csv      # 0 = TERMINADO, 3 = CONTINUAR
python3 scripts/cola_loop.py reanudar   --cola <pk>/_estado/cola.csv
python3 scripts/cola_loop.py reabrir    --cola <pk>/_estado/cola.csv --rf RF-… --nota "HAL-…"
python3 scripts/empaquetar_pk_v5.py     --paquete <pk>
```

### Reglas del loop

1. **Nunca declares la corrida terminada** sin que `estado` devuelva `TERMINADO` (código 0). La decisión es del script, no de la memoria de la conversación.
2. **No edites `cola.csv` a mano.** Todas las transiciones pasan por el script, que rechaza las inválidas y lleva la bitácora `_estado/bitacora-loop.md`.
3. **Contexto limpio por lote:** cada lote va a una instancia nueva del especificador y del auditor, con solo los RF del lote. Así el orquestador no acumula 50 fichas en su contexto.
4. **Retornos acotados:** el 4.º retorno pasa automáticamente a `ESCALADO`. El RF queda en el paquete con sus hallazgos abiertos, que pesan en el gate.
5. **Dividir un ítem compuesto (AMB-002):** si el especificador lo señala, el orquestador asigna códigos nuevos en `lista-v4.csv` y en el catálogo, y añade las filas a la cola. Ningún código existente se reutiliza ni se renombra.

## Reglas incorporadas

| REG | Regla verificable | Fuerza |
| --- | --- | --- |
| REG-001 | Flujo V4 → PRO-02 → PRO-03 → retorno o línea base. | obligatoria |
| REG-005 | Códigos únicos: `init` rechaza duplicados. | obligatoria |
| REG-029, REG-047 | Matriz V4 ↔ RF ↔ ACC en el paquete. | obligatoria |
| REG-041 | Archivo por RF: `empaquetar` falla si falta uno. | obligatoria |
| REG-044 | NO CONFORME ⇒ RETORNADO con hallazgos en la nota. | obligatoria |
| REG-048 | Loop hasta que no quede ningún no terminal; reanudable. | obligatoria |
| REG-049 | Confirmación de existencia + SHA-256 por archivo. | obligatoria |
| REG-050 | Paquete F1-ART-03 PK-V5 con especificaciones, matriz, auditoría, manifiesto e índice. | obligatoria |
| REG-051 | F1-GATE-00 antes de T1. | obligatoria |
| REG-061, REG-067 | Escritura atómica de la cola; no destruir estado (`init` no sobrescribe). | obligatoria |

## Artefactos de salida — estructura del paquete F1-ART-03 PK-V5

```text
F1-ART-03-PK-V5/
├── 00_INDICE_PK_V5.md            # índice de la ERS (dictamen, conteos, métricas, enlaces)
├── manifest-pk-v5.yaml           # ID, versión, dictamen, línea base sí/no, conteos, métricas, SHA-256 por archivo
├── entrada/                      # lista-v4.csv, catalogo-modulos.yaml, LISTA_V4_NORMALIZADA.md
├── especificaciones/             # RF-MOD-SUB-NNN.md (uno por RF)
├── auditoria/                    # validacion-estructural.md, hallazgos.csv, informes/, metricas.*, DICTAMEN-F1-03.md
├── trazabilidad/                 # matriz-v4-rf-acc.csv
├── reports/                      # F1-GATE-00.md, informes de subagentes
└── _estado/                      # cola.csv, bitacora-loop.md
```

`linea_base_requisitos: true` solo si el dictamen es APROBADO o APROBADO CON OBSERVACIONES.

## Verificación

- [ ] CHK-01: `cola_loop.py estado` devuelve 0.
- [ ] CHK-02: `empaquetar_pk_v5.py` devuelve 0.
- [ ] CHK-03: `manifest-pk-v5.yaml` lista cada especificación con su hash.
- [ ] CHK-04: N filas con archivo en la matriz = N especificaciones.

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Corte de sesión a mitad | Cola persistente + `reanudar` | — |
| Loop infinito por un RF imposible | Máximo 3 retornos → ESCALADO | — |
| Estado corrupto | Escritura atómica (archivo temporal + reemplazo) | `init` sobre una cola existente → se niega |
| Contexto saturado del orquestador | Un lote por instancia de subagente | — |

## Trazabilidad

Origen: NDF-F1-02-03 §1, §4.3 · IN-04 · REG-001, 005, 029, 041, 044, 047…051, 061, 067 · Consumidores: orquestador · Dependencias: `ers-auditoria-f1-03` (métricas).

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-PK5-01 (`DEBE`):** mantener el estado en `_estado/cola.csv` vía `scripts/cola_loop.py` y NO cerrar el paquete hasta que `estado` reporte `TERMINADO`.
- **R-PK5-02 (`DEBE`):** empaquetar `F1-ART-03 (PK - V5)` vía `scripts/empaquetar_pk_v5.py` verificando existencia física, SHA-256 y matriz `V4 ↔ RF ↔ ACC`.
- **R-PK5-03 (`NO DEBE`):** NO DEBE ejecutar `init` sobre una cola existente ni cerrar si falta un archivo. *(Tope de retornos: **3** en `cola_loop.py` por `SUP-007` — vs tope global `2` en `FAS-001-PLAN-INJ`; parametrizable al ejecutar).*

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Sesión interrumpida | Reiniciar desde cero | Ejecutar `cola_loop.py reanudar` |
| Hallazgo global sobre RF aprobado | Ignorar estado terminal | Usar `cola_loop.py reabrir` (`iteración +1`) |

- **Caso A (Válido):** `no_terminales: 0`, `loop: TERMINADO`, todos los hashes SHA-256 presentes → paquete `F1-ART-03-PK-V5/` cerrado.
- **Caso B (Borde):** `1` RF alcanza tope de retornos → pasa a `ESCALADO` con hallazgos abiertos (el loop termina).
- **Caso C (Inválido):** `loop` abierto o archivo faltante → `empaquetar_pk_v5.py` se niega a cerrar (`exit != 0`).

**Handoff:** `F1-ART-03-PK-V5/` (`manifest-pk-v5.yaml`, `00_INDICE_PK_V5.md`, `matriz-v4-rf-acc.csv`) → barrera *join* **`F1-PRO-06`** (`R-PAR-04`).
