---
name: f2-auditoria-flujo-loop
description: "Auditoría final e independiente del flujo completo de Fase 2 First Go que opera en bucle (auditar → hallazgos → corrección por el dueño → re-auditar) en cada punto de control: handoff F1, plan dds-f2-plan, exit gates de W0…W4 y cierre final; verifica sello, lint del plan, ledger de estados, evidencia de QA, revisiones de arquitectura y seguridad, trazabilidad RF/CU/ADR y DoD, y emite un dictamen PASS/FAIL/BLOCKED. Úsala antes de abrir cualquier ola, antes de declarar terminada la Fase 2 y siempre que se pida auditar el flujo o el plan."
---

# Auditoría del flujo F2-FIRSTGO en bucle

**ID:** SKL-F2-016 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-08.02 (auditor final en loop), IN-05 §2, §4.3, §7.2; IN-03 §8.3; IN-04 §7.2 · **Necesidades:** NEC-013

## Propósito y función
Es la última línea de defensa: re-verifica de forma independiente (sin haber hecho el trabajo) que cada punto de control del flujo cumple **todas** sus reglas, y no deja avanzar hasta `PASS`. No corrige: produce hallazgos accionables con dueño, y vuelve a auditar tras cada corrección hasta `PASS` o hasta agotar el límite de iteraciones (SUP-007 → `BLOCKED` con escalamiento humano).

## Cuándo usarla / cuándo no
- **Usar:** en los 8 puntos de control `AUD-HO`, `AUD-PLAN`, `AUD-W0`…`AUD-W4`, `AUD-FINAL`; a petición del orquestador.
- **No usar:** para revisar un WP aislado durante la ola (→ `AGT-F2-ARCH-REVIEW-001`, `AGT-F2-SECURITY-REVIEW-001`) ni para ejecutar pruebas (→ QA).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| Punto de control a auditar y número de iteración | parámetro | orquestador | Sí |
| `dds-f1-sub03/*`, F1-ART-05, F1-ART-06 | MD/YAML | F1 | Sí |
| `dds-f2-plan/**` (plan, olas, DAG, blueprints, `inputs/f1-index.yaml`, `state/wp-status.yaml`) | YAML/MD | planificador / orquestador | Desde `AUD-PLAN` |
| Informes `reports/subagents/*` (HANDOFF, QA, DOD, SEC, ARCH, VIBE-GO, VIBE-PY, cambios) | MD | subagentes | Desde `AUD-W0` |
| Informes de auditorías previas `reports/audits/*` | MD | este auditor | Si iteración > 1 |

## Protocolo de bucle
```mermaid
stateDiagram-v2
  [*] --> AUDITANDO
  AUDITANDO --> PASS: 0 hallazgos P0/P1
  AUDITANDO --> REQUIERE_CORRECCION: ≥1 P0/P1 y iteración < 4
  REQUIERE_CORRECCION --> AUDITANDO: orquestador asigna correcciones al dueño y re-invoca (iteración + 1)
  AUDITANDO --> BLOQUEADO: iteración = 4 con P0/P1, o falta información esencial
  PASS --> [*]
  BLOQUEADO --> [*]: escalamiento humano
```
1. **Iteración 1..3** de corrección permitidas por punto de control (la auditoría inicial + 3 re-auditorías). En la 4.ª auditoría con P0/P1 abiertos → `BLOQUEADO` (SUP-007).
2. Cada hallazgo tiene **dueño** (subagente que debe corregir), **criterio de cierre** verificable y **REG**.
3. En re-auditoría se verifican **todos** los checks de nuevo (no solo los fallidos) para detectar regresiones; se marca cada hallazgo previo como `CERRADO`, `ABIERTO` o `REGRESIÓN`.
4. `PASS` del punto de control es condición para que el orquestador abra la ola siguiente (REG-087) o declare cerrada la Fase 2.
5. Prioridades: **P0** viola seguridad, aislamiento de datos, sello o regla `NO_DEBE`; **P1** viola regla `DEBE`/`GATE`/`LIMITE`; **P2** recomendación o evidencia incompleta no bloqueante; **P3** mejora. Solo P0/P1 bloquean.

## Procedimiento por punto de control
Siempre primero: **A0** re-ejecutar `f2-validar-handoff-f1` paso 1 (`dds-f2-plan-lint handoff …`) — si falla, todo es `BLOQUEADO` (REG-085).

| Punto | Checks (además de A0) | REG |
| --- | --- | --- |
| `AUD-HO` | Pasos 3–6 de `f2-validar-handoff-f1` sobre F1-ART-05/06; cero código previo. | 085, 086, 110, 123 |
| `AUD-PLAN` | `dds-f2-plan-lint dag` (exit 0) y `lint -dir dds-f2-plan` (exit 0); CHK-01…07 de FAS-003; blueprints con D1–D11 y `approval: APROBADO`; `dag-execution-order.yaml` = salida de `dag`; `waves/*.yaml` coherentes con `implementation-plan.yaml`; ningún anti-patrón (Big Bang, capas globales, fuga políglota); ledger inicial válido. | 050, 051, 087, 093…105, 107, 108, 110…117, 119 |
| `AUD-W0` | Ledger: todos los WP W0 `DONE` con evidencia QA; `tests/arch` existe, pasa y **falla** con un fixture inválido (prueba de mutación documentada por QA); `/health` 200; migrador crea esquema + `role_<m>` aislados; `platform/` sin negocio; CI con `tests/arch` y `gosec`; 0 código en `internal/modules/` antes del `DONE` de `WP-W0-002`. | 005, 024, 025, 059, 070, 076, 088, 093, 101 |
| `AUD-W1` | 1 WP `public` por módulo `DONE`; 4 archivos; `ctx` primero; ≤20 métodos; sin tags BD ni dominio; eventos `<m>.<e>.v1` con `event_id`/`correlation_id`; pruebas de contrato verdes. | 003, 010, 016, 019, 049, 055, 056, 073, 074, 079, 089, 117 |
| `AUD-W2` | Módulos nivel 0: WP A→B→C→D `DONE` en orden (timestamps del ledger); QA por WP con cobertura ≥80 % y `-race`; DoD por módulo; informes ARCH, SEC y `VIBE-GO` (`f2-vibecoding-go`) sin P0/P1; migraciones aplicadas en su esquema; 1 archivo por CU. | 002, 078…083, 090, 096, 098, 101, 106, 109 |
| `AUD-W3` | Igual que W2 por nivel ascendente; ningún módulo de nivel k iniciado antes del `DONE` de sus dependencias y del congelado de su `public/`; 0 `JOIN`/FK cruzados (grep); Outbox + `processed_events` probados con doble entrega; profundidad síncrona ≤3; informes `VIBE-GO` (y `VIBE-PY` si hay satélite Python con `ADR-SAT`) en `PASS`. | 006, 014, 031, 066, 068, 069, 091, 095, 099 |
| `AUD-W4` | `main.go` único cableado, solo `public/`; E2E de flujos críticos; `gosec ./...` limpio; exit gate W4 completo con exit codes; `metrics-baseline.md` y revisión de ADR; `language_target` todo `go` o ADR aprobado. | 024, 067, 092, 097, 100, 114, 118 |
| `AUD-FINAL` | Cobertura 100 % RF/CU/ADR → WP `DONE`; todos los puntos anteriores en `PASS` en su última iteración; ledger: todas las transiciones legales (REG-106) y ningún WP `DONE` sin evidencia; todos los módulos `L2_EXTRACTION_READY`; binario compilado; riesgos residuales listados. | 083, 087, 092, 094, 101, 106, 116, 119, 120 |

### Verificación del ledger (todas las auditorías desde `AUD-W0`)
- Transiciones solo `LOCKED→READY→IN_PROGRESS→(GATE_CHECK|BLOCKED)`, `GATE_CHECK→(DONE|IN_PROGRESS)`, `BLOCKED→IN_PROGRESS` (REG-106).
- Todo `DONE` referencia un `QA-<WP>` con exit code 0 para `verification_cmd` y `tests/arch` (REG-101).
- Ninguna ola `ACTIVE` mientras la anterior no sea `PASS` (REG-087).
- Un único escritor por ruta y fase (propiedad de archivos del orquestador).

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-121 | Auditor final del flujo en bucle hasta `PASS` o bloqueo. | OBL | Este protocolo |
| REG-085 / REG-086 / REG-123 | Sello y pre-flight válidos en cada auditoría. | OBL | A0 / `AUD-HO` |
| REG-087 | Ninguna ola sin `PASS` de la anterior. | OBL | Ledger |
| REG-116 | CHK-01…07 del plan. | OBL | `AUD-PLAN` |
| REG-106 | Máquina de estados WP respetada. | OBL | Ledger |
| REG-101 | `DONE` con evidencia ejecutada. | OBL | Informes QA |
| REG-083 | DoD por módulo. | OBL | Informes DOD |
| REG-094 / REG-119 | Cobertura 100 % RF/CU/ADR. | OBL | `lint` L17 + ledger |
| REG-120 | Planificación e implementación cubiertas de inicio a fin. | OBL | `AUD-FINAL` |
| Resto | Las REG listadas por punto de control en la tabla anterior, con su forma verificable definida en las skills referenciadas (`f2-validar-handoff-f1`, `f2-generar-plan-implementacion`, `f2-estandar-monolito-hexagonal-go`, `f2-seguridad-por-diseno`, `f2-validacion-y-dod`). | OBL | Por skill |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-AUD-01 | `reports/audits/AUD-<punto>-it<N>-<fecha>.md` | Informe de auditoría | MD | Orquestador |
| OUT-AUD-02 | `reports/audits/AUD-FINAL-DICTAMEN.md` | Dictamen de cierre de Fase 2 | MD | Orquestador, humanos |

```markdown
# AUD-<punto> — iteración <N>/4 — <fecha ISO-8601>
Dictamen: PASS | REQUIERE_CORRECCION | BLOQUEADO
Entradas auditadas: <rutas + commit>
## Resultado de herramientas (dds-f2-plan-lint handoff/dag/lint: exit codes + tablas)
## Hallazgos
| ID | Prioridad | REG | Hallazgo | Ubicación | Evidencia | Dueño (AGT) | Criterio de cierre | Estado (NUEVO/ABIERTO/CERRADO/REGRESIÓN) |
## Checklist del punto de control (marcas binarias)
## Decisión para el orquestador (abrir siguiente ola | asignar correcciones | escalar)
## Limitaciones y riesgos residuales
```

## Verificación
- [ ] CHK-01 (REG-121): el informe declara iteración N/4 y estado de cada hallazgo previo.
- [ ] CHK-02: cada hallazgo tiene REG, evidencia, dueño y criterio de cierre.
- [ ] CHK-03 (REG-085): A0 ejecutado en todas las auditorías.
- [ ] CHK-04: ningún check marcado PASS sin evidencia (si falta evidencia → P1 "evidencia ausente").
- [ ] CHK-05: el auditor no modificó ningún archivo fuera de `reports/audits/`.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Bucle infinito de correcciones | Máximo 4 auditorías por punto (SUP-007) | 4.ª con P0/P1 → `BLOQUEADO` |
| Auditor que "arregla" | Modo `review_only` | Necesidad de cambio → hallazgo con dueño |
| Re-auditoría parcial que oculta regresiones | Re-ejecutar todos los checks | — |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f1-sub03/handoff-first-go.yaml`, `dds-f2-plan/implementation-plan.yaml` y `dds-f2-plan/state/wp-status.yaml` (con frontmatter/dependencias e informes `reports/subagents/`) → Salida `reports/audits/AUD-FINAL-DICTAMEN.md` y anexo de trazabilidad `reports/audits/AUD-FINAL-DICTAMEN.yaml`.
- **Reglas RFC 2119:** El auditor DEBE operar en modo `review_only`, re-ejecutar `A0` (`dds-f2-plan-lint handoff`) y todos los checks del punto de control en cada iteración para detectar regresiones. El auditor NO DEBE modificar archivos fuera de `reports/audits/` ni permitir más de `3` rondas de corrección (`4.ª` auditoría con `P0`/`P1` → `BLOQUEADO`).
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Un WP figura `DONE` en el ledger pero falta su informe `QA-<WP>` | Asumir que pasó pruebas | Levantar hallazgo `P1` ("evidencia ausente") y devolver `REQUIERE_CORRECCION` |
  | Iteración `4/4` mantiene al menos un `P0` o `P1` abierto | Abrir una `5.ª` iteración automática | Emitir `BLOQUEADO` (`SUP-007`) para escalamiento humano por el orquestador |
- **Trío de ejemplos:**
  - *Caso válido:* `AUD-W2` iteración `1/4` comprueba sello `A0`, orden `A→B→C→D` en `dds-f2-plan/state/wp-status.yaml`, cobertura `>= 80 %`, `DoD` + `ARCH` + `SEC` sin `P0`/`P1` → `PASS`.
  - *Caso borde:* `AUD-W3` iteración `1/4` detecta `1` hallazgo `P1` (falta test de doble entrega en un consumidor), el dueño lo corrige y en iteración `2/4` todos los checks previos y nuevos dan `PASS` (`0` regresiones).
  - *Caso inválido:* Re-auditoría que solo revisa el hallazgo corregido omitiendo `A0`/`tests/arch`, o auditor que edita código Go directamente para que pase el gate → inválido.

## Trazabilidad
Origen: IN-08.02, IN-05, IN-03 §8.3, IN-04 §7.2 · REG-121 + REG de cada punto de control · Herramientas: `dds-f2-plan-lint`, `tests/arch` · **Handoff y siguiente paso:** gobierna los 8 puntos de control (`AUD-HO`, `AUD-PLAN`, `V1..V5`, `AUD-FINAL`) y autoriza en `f2-first-go-orquestador` el paso a la siguiente ola o el sello `F2-FIN-01` (`BACKEND COMPLETO`).
