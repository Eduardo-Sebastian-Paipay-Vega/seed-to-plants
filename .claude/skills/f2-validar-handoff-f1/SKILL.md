---
name: f2-validar-handoff-f1
description: "Pre-flight gate de entrada a Fase 2 First Go: verifica el sello F1-GATE-EXIT (handoff-first-go.yaml + 00_INDICE_SUB03.md con 6/6 PASS y READY_FOR_PHASE_2), la integridad de F1-ART-05 (RF) y F1-ART-06 (CU) y que no exista código productivo previo; si algo falla emite BLOCKED_INVALID_HANDOFF. Úsala antes de planificar o implementar cualquier cosa de Fase 2 y en cada re-auditoría del flujo."
---

# Validar handoff F1 → F2 (Pre-Flight Gate)

**ID:** SKL-F2-004 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-05 §1.3, R-01, CHK-01; IN-08.01 · **Necesidades:** NEC-001

## Propósito y función
Transforma el paquete congelado de Fase 1 en una **autorización de planificación** (`AUTORIZADO_PARA_PLANIFICAR`) o en un **bloqueo** (`BLOCKED_INVALID_HANDOFF`) con la lista exacta de fallos. Nada de F2 empieza sin esta autorización.

## Cuándo usarla / cuándo no
- **Usar:** paso 1 del algoritmo de planificación; inicio de cada ciclo del auditor de flujo; cuando cambie cualquier artefacto de F1.
- **No usar:** para validar el plan ya generado (→ `f2-auditoria-flujo-loop` + `dds-f2-plan-lint lint`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| `dds-f1-sub03/handoff-first-go.yaml` | YAML | F1-GATE-EXIT | Sí |
| `dds-f1-sub03/00_INDICE_SUB03.md` | MD | F1-GATE-EXIT | Sí |
| `F1-ART-05 — PK - implementación -- RF` | MD/YAML | F1 | Sí |
| `F1-ART-06 — PK - implementación -- CU` | MD/YAML | F1 | Sí |
| Raíz del repositorio destino | carpeta | proyecto | Sí |
| `audit-fase1-outputs.mjs` | script | F1 | Opcional (SUP-001) |

## Procedimiento
1. **Sello (herramienta):** `dds-f2-plan-lint handoff -handoff dds-f1-sub03/handoff-first-go.yaml -index dds-f1-sub03/00_INDICE_SUB03.md -art05 <ruta> -art06 <ruta> -repo . -format md` → checks H01–H07. Código de salida 4 = bloqueo inmediato.
2. **Re-ejecución opcional del auditor F1:** si `audit-fase1-outputs.mjs` existe, ejecutarlo en solo lectura; cualquier resultado ≠ `6/6 PASS` → bloqueo (SUP-001). No modificar nada de F1.
3. **Integridad de F1-ART-05** (inspección): cada `RF` tiene `module_id` asignado; existe el DAG entre módulos (`outbound_dependencies`); cada `ADR-XXX` está en estado resuelto/aceptado; existe propuesta Go-First y hoja de ruta L2/L3.
4. **Integridad de F1-ART-06** (inspección): cada `CU` referencia exactamente un `RF` de F1-ART-05 y viceversa todo RF tiene ≥1 CU (1:1 RF↔conjunto de CU); cada CU clasificado `command`/`query` (si falta, aplicar REG-112 y registrarlo como observación, no como inferencia silenciosa); puertos `inbound`/`outbound` declarados; `db_schema` aislado ≠ `public`; matriz de pruebas presente.
5. **Ciclos:** comprobar que el DAG declarado no tiene ciclos (si el planificador ya generó `f1-index.yaml`, usar `dds-f2-plan-lint dag`; exit 3 = `ERR_CYCLIC_DAG`).
6. **Cero código productivo** (SUP-002): sin `go.mod`, `*.go`, `*.py`, `*.rs` fuera de `dds-*`, `docs/`, `.dds/`, `.git/`, `.claude/`.
7. **Dictamen:** si cualquier check falla → `BLOCKED_INVALID_HANDOFF` con la lista de fallos y la acción para F1; si todo pasa → `AUTORIZADO_PARA_PLANIFICAR`.

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-085 | `FAS003/R-01`: sello con `audit_result = "6/6 PASS"` (emitido por `audit-fase1-outputs.mjs`) y estado exacto `READY_FOR_PHASE_2`; si no → abortar con `BLOCKED_INVALID_HANDOFF`. | OBL | H02, H03, H04 |
| REG-086 | Pre-flight: F1-ART-05 con todo RF asignado a módulo, DAG sin ciclos y ADR resueltos; F1-ART-06 1:1 con F1-ART-05 y 0 esquemas `public`; 0 líneas de código productivo previas. | OBL | Pasos 3–6, H07 |
| REG-110 | Ciclos en el DAG = 0; si hay → abortar y corregir F1-ART-05 (`ERR_CYCLIC_DAG`). | OBL | Paso 5 |
| REG-112 | CU sin clasificar: `command` si muta estado o emite eventos; `query` si solo lee. | OBL | Paso 4 |
| REG-018 | Ningún `db_schema` es `public`. | OBL | Paso 4 |
| REG-123 | Entradas exactas: F1-ART-05, F1-ART-06, `dds-f1-sub03/handoff-first-go.yaml`, `dds-f1-sub03/00_INDICE_SUB03.md`. | OBL | H01, H04–H06 |
| SUP-001…003 | Se confía en el sello (re-ejecución opcional); cero código = ausencia de fuentes; campos `state`/`status` y `audit_result` aceptados; ausencia → bloqueo. | — | H02–H07 |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-HO-01 | `reports/subagents/HANDOFF_REPORT.md` | Informe de verificación | `.md` | Orquestador, planificador, auditor de flujo |

```markdown
# HANDOFF_REPORT — <fecha ISO-8601>
Estado: AUTORIZADO_PARA_PLANIFICAR | BLOCKED_INVALID_HANDOFF
## Resultado de dds-f2-plan-lint handoff (tabla H01–H07)
## Integridad F1-ART-05 | ID | Check | Resultado | Evidencia (archivo:línea) |
## Integridad F1-ART-06 | ID | Check | Resultado | Evidencia |
## Inventario extraído: n.º módulos, RF, CU (command/query), ADR
## Fallos y acción requerida en F1 (si BLOCKED)
```

## Verificación
- [ ] CHK-01 (REG-085): H02 y H03 en PASS.
- [ ] CHK-02 (REG-086): 100 % RF con módulo, 1:1 CU↔RF, ADR resueltos, 0 `public`.
- [ ] CHK-03 (REG-110): DAG acíclico.
- [ ] CHK-04 (REG-086/SUP-002): H07 PASS.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Sello correcto pero paquetes desalineados | Pasos 3–4 obligatorios aunque H01–H04 pasen | Cualquier desalineación → bloqueo |
| Modificar F1 para "arreglarlo" | Modo solo lectura | Necesidad de cambio → escalar a F1 |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f1-sub03/handoff-first-go.yaml` (con frontmatter/claves `state` y `audit_result`) y `dds-f1-sub03/00_INDICE_SUB03.md` → Salida `reports/subagents/HANDOFF_REPORT.md` (alimenta `dds-f2-plan/inputs/f1-index.yaml`).
- **Reglas RFC 2119:** El validador DEBE operar en modo solo lectura sobre los artefactos de Fase 1 y DEBE abortar con `BLOCKED_INVALID_HANDOFF` ante cualquier check `H01..H07` fallido. El validador NO DEBE modificar archivos de F1 ni aceptar `db_schema: public`.
- **Tabla de Ambigüedad Cero:**
  | Dato ausente o dudoso | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | `CU` sin clasificar `command`/`query` | Inferir en silencio sin dejar rastro | Clasificar según `REG-112` y anotar observación en `reports/subagents/HANDOFF_REPORT.md` |
  | Existen `*.go` previos en la raíz | Ignorarlos y autorizar | Fallar `H07` (`BLOCKED_INVALID_HANDOFF`) |
- **Trío de ejemplos:**
  - *Caso válido:* `audit_result: "6/6 PASS"`, `state: "READY_FOR_PHASE_2"`, DAG acíclico y `0` archivos productivos → `AUTORIZADO_PARA_PLANIFICAR`.
  - *Caso borde:* `audit-fase1-outputs.mjs` no está presente en el repo destino, pero el sello `dds-f1-sub03/handoff-first-go.yaml` y la inspección 1:1 `RF↔CU` pasan → `AUTORIZADO_PARA_PLANIFICAR` con nota `SUP-001`.
  - *Caso inválido:* `state: "IN_REVIEW"` o módulo con `db_schema: "public"` → `BLOCKED_INVALID_HANDOFF` (exit 4).

## Trazabilidad
Origen: IN-05 §1.3, IN-08.01 · REG-018, 085, 086, 110, 112, 123 · Herramienta: `tools/dds-f2-plan-lint` (`handoff`, `dag`) · **Handoff y siguiente paso:** alimenta a `AUD-HO` (`f2-auditoria-flujo-loop`) y desbloquea `f2-blueprint-modulo-11d` (`AGT-F2-PLANNER-001`).
