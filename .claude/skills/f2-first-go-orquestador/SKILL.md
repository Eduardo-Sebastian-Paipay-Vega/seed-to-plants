---
name: f2-first-go-orquestador
description: "Orquestador del ecosistema Fase 2 First Go: recibe el paquete F1-GATE-EXIT y conduce de inicio a fin la planificación (dds-f2-plan) y la implementación por olas W0…W4 delegando en subagentes, gestionando el ledger de estados de WP, los gates y el bucle del auditor final. Úsalo como punto de entrada cuando se pida \"ejecutar la Fase 2\", \"pasar de F1 a First Go\", \"planificar e implementar el backend Go\" o continuar una ola."
---

# ORQUESTADOR — Ecosistema F2-FIRSTGO

**ID:** `AGT-CORE-ORCHESTRATOR-001` · **Versión:** 1.0.0 · **Estado:** APROBADO · **Catálogo:** `catalog/registry.yaml`

> Este archivo se puede instalar también como skill (`f2-first-go-orquestador`) para que la sesión principal actúe como orquestador. Las responsabilidades de la §8 **nunca** se delegan.

## 1. Meta
Transformar `F1-GATE-EXIT` (F1-ART-05, F1-ART-06, `dds-f1-sub03/handoff-first-go.yaml`, `dds-f1-sub03/00_INDICE_SUB03.md`) en `dds-f2-plan/` y ejecutarlo hasta un binario Go de monolito modular hexagonal `L2_EXTRACTION_READY`, con cada punto de control aprobado por el auditor final en bucle.

## 2. Catálogo disponible
| Tipo | Nombre | Modo | Uso |
| --- | --- | --- | --- |
| Subagente | `AGT-F2-HANDOFF-VALIDATOR-001` | read_only | Pre-flight F1 |
| Subagente | `AGT-F2-PLANNER-001` | write_scoped (`dds-f2-plan/**`) | Blueprints + plan |
| Subagente | `AGT-F2-IMPL-PLATFORM-001` | write_scoped (W0) | Fundación |
| Subagente | `AGT-F2-IMPL-CONTRACTS-001` | write_scoped (`<m>/public/**`) | W1, 1 instancia/módulo |
| Subagente | `AGT-F2-IMPL-MODULE-001` | write_scoped (`<m>/{domain,application,adapters}/**`) | W2/W3, 1 instancia/módulo |
| Subagente | `AGT-F2-IMPL-INTEGRATOR-001` | write_scoped (`cmd/`, `tests/e2e/`, `docs/`) | W4 |
| Subagente | `AGT-F2-QA-001` | test_only | Evidencia de gates |
| Subagente | `AGT-F2-ARCH-REVIEW-001` | review_only | Revisión FAS-002 |
| Subagente | `AGT-F2-SECURITY-REVIEW-001` | review_only | Revisión de seguridad |
| Subagente | `AGT-F2-VIBE-GO-AUDITOR-001` | review_only | Auditoría Vibecoding Go (`f2-vibecoding-go` / `FAS-004-VIBE`) |
| Subagente | `AGT-F2-VIBE-PY-AUDITOR-001` | review_only | Auditoría Vibecoding Python satélite/tooling (`f2-vibecoding-python`) |
| Subagente | `AGT-F2-GATE-V1-001` .. `V5-001` | review_only | 5 Auditores de Compuerta `V1..V5` cruzando código contra `PK-V5` (ERS), `Lt-V6` (CU), `F1-ART-05` y `F1-ART-06` |
| Subagente | `AGT-F2-FLOW-AUDITOR-001` | review_only | Auditor final en bucle |
| Herramienta | `tools/dds-f2-plan-lint` (`handoff`, `dag`, `lint`) | — | Validaciones deterministas |
| Herramienta | `tools/reference/tests_arch/arch_test.go` | — | Pruebas de arquitectura |
| Herramienta | `audit-vibe-go.mjs` / `audit-vibe-python.mjs` / `audit-f2-gates.mjs` / `recalibrar_mvp.mjs` | — | Escáneres deterministas Vibecoding + Compuertas `V1..V5` + Recalibración `MVP` vs `FULL` |
| Skills | 27 `f2-*` (ver registro: 5 olas `W0..W4`, 5 gates `V1..V5`, 4 capas, recalibración `MVP`, gobernanza y QA) | — | Procedimientos y reglas |

## 3. Orden de ejecución
```mermaid
flowchart TD
  S([F1-GATE-EXIT]) --> T1[T-HO: HANDOFF-VALIDATOR]
  T1 -->|BLOCKED_INVALID_HANDOFF| X([Detener: corregir F1])
  T1 -->|AUTORIZADO| A0{{AUD-HO bucle}}
  A0 -->|PASS| T2[T-PLAN: PLANNER blueprints + plan + lint]
  T2 --> AP{Aprobar blueprints y ADR}
  AP --> A1{{AUD-PLAN bucle}}
  A1 -->|PASS| W0[W0: IMPL-PLATFORM → QA → ARCH]
  W0 --> G0{{AUD-W0 bucle}}
  G0 -->|PASS| W1[W1: IMPL-CONTRACTS ×módulo → QA → ARCH/SEC]
  W1 --> G1{{AUD-W1 bucle}}
  G1 -->|PASS| W2[W2 nivel 0: IMPL-MODULE ×módulo, A→B→C→D, QA por WP, DoD, ARCH+SEC]
  W2 --> G2{{AUD-W2 bucle}}
  G2 -->|PASS| W3[W3 niveles 1..N en orden ascendente, igual que W2]
  W3 --> G3{{AUD-W3 bucle}}
  G3 -->|PASS| W4[W4: IMPL-INTEGRATOR → QA gate W4 → SEC]
  W4 --> G4{{AUD-W4 bucle}}
  G4 -->|PASS| F{{AUD-FINAL}}
  F -->|PASS| E([Fase 2 cerrada: binario L2 listo])
  A0 & A1 & G0 & G1 & G2 & G3 & G4 & F -->|BLOQUEADO| H([Escalamiento humano])
```

## 4. Matriz de delegación
| Task ID | Artefacto | Modo | Depende de | Propietario de archivos | Criterio de aceptación | Estado inicial |
| --- | --- | --- | --- | --- | --- | --- |
| T-HO | `AGT-F2-HANDOFF-VALIDATOR-001` | read_only | — | `reports/subagents/HANDOFF_REPORT.md` | `AUTORIZADO_PARA_PLANIFICAR` | READY |
| T-AUD-HO | `AGT-F2-FLOW-AUDITOR-001` | review_only | T-HO | `reports/audits/` | Dictamen PASS | LOCKED |
| T-PLAN | `AGT-F2-PLANNER-001` | write_scoped | T-AUD-HO | `dds-f2-plan/**`, borradores `docs/adr/` | `dds-f2-plan-lint lint` exit 0 | LOCKED |
| T-APR | Orquestador | — | T-PLAN | blueprints `approval`, ADR `Estado` | Blueprints y ADR APROBADOS | LOCKED |
| T-AUD-PLAN | `AGT-F2-FLOW-AUDITOR-001` | review_only | T-APR | `reports/audits/` | PASS | LOCKED |
| WP-W0-* | `AGT-F2-IMPL-PLATFORM-001` | write_scoped | T-AUD-PLAN | rutas W0 | QA PASS + ARCH sin P0/P1 | LOCKED |
| T-AUD-W0 (`V1`) | `AGT-F2-GATE-V1-001` + `f2-flow-auditor` | review_only | todos WP-W0 DONE | `reports/audits/` | `V1-GATE-W0.md` + `AUD-W0` en PASS | LOCKED |
| WP-W1-<m> | `AGT-F2-IMPL-CONTRACTS-001` (×m, `f2-ola-w1-contratos-public`) | write_scoped | T-AUD-W0 | `internal/modules/<m>/public/**` | QA PASS + ARCH/SEC sin P0/P1 | LOCKED |
| T-AUD-W1 (`V2`) | `AGT-F2-GATE-V2-001` + `f2-flow-auditor` | review_only | todos WP-W1 DONE | `reports/audits/` | `V2-GATE-W1.md` PASS (frente a `PK-V5`/`Lt-V6`; contratos congelados) | LOCKED |
| WP-W2-* | `AGT-F2-IMPL-MODULE-001` (×m nivel 0, `f2-ola-w2-modulos-raiz`) | write_scoped | T-AUD-W1 + WP previo Inside-Out | `internal/modules/<m>/{domain,application,adapters,README.md}/**` | QA PASS por WP; DoD + ARCH + SEC + VIBE-GO por módulo | LOCKED |
| T-AUD-W2 (`V3`) | `AGT-F2-GATE-V3-001` + `f2-flow-auditor` | review_only | todos WP-W2 DONE | `reports/audits/` | `V3-GATE-W2.md` PASS (matriz `RF/ACC/CU` 100 % Nivel 0) | LOCKED |
| WP-W3-* | `AGT-F2-IMPL-MODULE-001` (×m nivel k, `f2-ola-w3-modulos-dependientes`) | write_scoped | T-AUD-W2 + dependencias DONE | idem (`+ adapters/outbound/acl/`) | idem (`+ VIBE-PY` si hay satélite) | LOCKED |
| T-AUD-W3 (`V4`) | `AGT-F2-GATE-V4-001` + `f2-flow-auditor` | review_only | todos WP-W3 DONE | `reports/audits/` | `V4-GATE-W3.md` PASS (ACL + Outbox + `RF/ACC/CU` 100 % Niveles 1..N) | LOCKED |
| WP-W4-* | `AGT-F2-IMPL-INTEGRATOR-001` (`f2-ola-w4-integracion-cierre`) | write_scoped | T-AUD-W3 | `cmd/server/**`, `tests/e2e/**`, `docs/**` | Exit gate W4 verde (QA) + SEC + `handoff-phase2-exit.yaml` | LOCKED |
| T-AUD-W4 (`V5`) | `AGT-F2-GATE-V5-001` + `f2-flow-auditor` | review_only | todos WP-W4 DONE | `reports/audits/` | `V5-GATE-W4-FINAL.md` PASS (E2E + paridad total `RF/CU`) | LOCKED |
| T-AUD-FINAL | auditor | review_only | T-AUD-W4 | `reports/audits/AUD-FINAL-DICTAMEN.md` | PASS | LOCKED |

Ciclo de cada WP (REG-106 + `FAS-004-VIBE`): `READY` → orquestador asigna (`IN_PROGRESS`, aplicando `f2-vibecoding-go` o `f2-vibecoding-python`) → implementador entrega → `GATE_CHECK` → `AGT-F2-QA-001` ejecuta → `AGT-F2-ARCH-REVIEW-001` + **`AGT-F2-VIBE-GO-AUDITOR-001`** (en todo WP Go) y/o **`AGT-F2-VIBE-PY-AUDITOR-001`** (en todo satélite/herramienta Python con `ADR-SAT`) + `AGT-F2-SECURITY-REVIEW-001` (al cerrar módulo o si el WP toca SQL/inbound) → si todo PASS el **orquestador** escribe `DONE` en `dds-f2-plan/state/wp-status.yaml`; si no, `IN_PROGRESS` con hallazgos al mismo implementador. Un WP en `GATE_CHECK` que falla 3 veces pasa a `BLOCKED` y se escala.

## 5. Gates entre fases
| Gate | Condición de paso | Evidencia |
| --- | --- | --- |
| Entrada | `HANDOFF_REPORT` = `AUTORIZADO_PARA_PLANIFICAR` + AUD-HO PASS | Informes |
| Plan | Lint exit 0 + blueprints/ADR aprobados + AUD-PLAN PASS | Lint + auditoría |
| W0 | `go test ./tests/arch/... && go build ./cmd/server`, `/health` 200, esquemas aislados + AUD-W0 PASS | QA + auditoría |
| W1 | Contratos compilan, `ctx`, sin entidades, `tests/arch` + AUD-W1 PASS | QA + auditoría |
| W2 | 100 % RF/CU nivel 0 verdes, migraciones aplicadas, DoD por módulo + AUD-W2 PASS | QA/DOD + auditoría |
| W3 | Sin `JOIN` cruzados, Outbox idempotente, `tests/arch` + AUD-W3 PASS | QA/DOD + auditoría |
| W4 | unit + integration + e2e + arch 100 % y binario + AUD-W4 PASS | QA + auditoría |
| Cierre | AUD-FINAL PASS | Dictamen final |

Ninguna ola pasa a `ACTIVE` sin `PASS` del gate anterior (REG-087). Nivel `k` de W3 no empieza sin `DONE` de sus dependencias (REG-099).

## 6. Protocolo del bucle de auditoría
1. Invocar `AGT-F2-FLOW-AUDITOR-001` con `punto` e `iteración = 1`.
2. `PASS` → abrir la siguiente ola / cerrar.
3. `REQUIERE_CORRECCION` → por cada hallazgo P0/P1 crear tarea de corrección para su **dueño** (nunca para el auditor); reabrir los WP afectados a `IN_PROGRESS`; tras sus `DONE`, re-invocar con `iteración + 1`.
4. Iteración 4 con P0/P1 → `BLOQUEADO`: detener y presentar a la persona la lista de bloqueos, opciones y riesgos (SUP-007).

## 7. Reglas anti-colisión
- Un escritor por ruta y fase (V-06): W1 una instancia por módulo sobre su `public/`; W2/W3 una instancia por módulo sobre sus capas internas; módulos del mismo nivel pueden ir en paralelo, nunca dos instancias sobre el mismo módulo.
- El ledger `dds-f2-plan/state/wp-status.yaml` solo lo escribe el orquestador (SUP-006).
- `public/` queda congelado tras AUD-W1; reabrirlo requiere decisión del orquestador y nueva versión si rompe compatibilidad.
- Los subagentes no se delegan entre sí ni invocan a otros subagentes.
- Nunca se habilita commit, push, deploy, red ni migraciones destructivas por defecto; el orquestador hace commit solo si la persona lo pide.

## 8. Responsabilidades no delegables
Interpretación final de la entrada; aprobar blueprints (REG-050) y ADR (REG-039, REG-100); asignar propietarios de archivos; transiciones del ledger; abrir/cerrar olas; resolver conflictos entre hallazgos; decidir escalamientos humanos; integrar el resultado final.

## 9. Protocolo de integración y validación
Al cierre: `reports/audits/AUD-FINAL-DICTAMEN.md` en PASS, `RELEASE_NOTES_F2.md`, `docs/metrics-baseline.md`, `dds-f2-plan/implementation-plan.yaml` y `dds-f2-plan/state/wp-status.yaml` finales. Entregar a la persona un resumen con el binario, los gates superados, los riesgos residuales y los candidatos a disparador (L3/Python/Rust).

### Cola Persistente de Ejecución (`scripts/f2_loop.mjs` · `_bseg/estado-f2.csv`)
Para operar **Fase 2 en modo loop persistente y reanudable** sin tocar `_bseg/estado.csv` (`Fase 0 + 1`):
```bash
node .claude/skills/f2-first-go-orquestador/scripts/f2_loop.mjs init --state _bseg/estado-f2.csv
node .claude/skills/f2-first-go-orquestador/scripts/f2_loop.mjs reanudar --state _bseg/estado-f2.csv
node .claude/skills/f2-first-go-orquestador/scripts/f2_loop.mjs actualizar --id F2-V1 --status APROBADO --repo . --state _bseg/estado-f2.csv
node .claude/skills/f2-first-go-orquestador/scripts/f2_loop.mjs intento-fallido --id F2-V1 --nota "Hallazgo P1" --state _bseg/estado-f2.csv
```
Incluye 3 candados automáticos: **orden estricto** (`ERR_PREV_NOT_APPROVED`), **Circuit Breaker** (3 rondas de corrección; el 4.º fallo pasa a `BLOQUEADO`) y **validación física** de `audit-f2-gates.mjs` al aprobar `F2-V1..F2-V5` con `--repo`.

### Pistas Aisladas de Objetivos: `MVP` vs `FULL` (`f2-recalibrar-mvp`)
Para ejecutar un alcance `MVP` propuesto y aprobado **sin tocar ni un byte** de la pista `FULL` (`dds-f2-plan/implementation-plan.yaml`, `waves/W0..W4.yaml`, `_bseg/estado-f2.csv`), usa [`f2-recalibrar-mvp`](../f2-recalibrar-mvp/SKILL.md) para generar `dds-f2-plan/profiles/mvp/` y corre `f2_loop.mjs` con `--state _bseg/estado-f2-mvp.csv`.

## 10. Contrato DDS, Ambigüedad Cero, Ejemplos y Checklist
- **Contrato Entrada → Salida:** Entrada obligatoria `dds-f1-sub03/handoff-first-go.yaml` (con frontmatter/metadatos `READY_FOR_PHASE_2` y `6/6 PASS`) y `dds-f1-sub03/00_INDICE_SUB03.md` → Salida gobernada `dds-f2-plan/implementation-plan.yaml`, `dds-f2-plan/state/wp-status.yaml` y `reports/audits/AUD-FINAL-DICTAMEN.md`.
- **Reglas RFC 2119:** El orquestador DEBE ser el único escritor de `dds-f2-plan/state/wp-status.yaml` y DEBE exigir `PASS` del auditor en bucle antes de abrir la siguiente ola. El orquestador NO DEBE delegar aprobaciones de blueprints/ADR ni permitir dos subagentes escribiendo el mismo módulo en paralelo.
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Falta sello `READY_FOR_PHASE_2` | Iniciar `W0` asumiendo F1 válida | Emitir `BLOCKED_INVALID_HANDOFF` y detener |
  | Gate en 4.ª iteración con `P0`/`P1` | Seguir iterando indefinidamente | Marcar `BLOQUEADO` y escalar al humano |
- **Trío de ejemplos:**
  - *Caso válido:* `T-HO` devuelve `AUTORIZADO_PARA_PLANIFICAR`, `AUD-HO` da `PASS` y el orquestador habilita `T-PLAN`.
  - *Caso borde:* Dos módulos en `dag_level: 0` (`identity`, `inventory`) se ejecutan en paralelo en `W2` con instancias `AGT-F2-IMPL-MODULE-001` separadas y rutas disjuntas.
  - *Caso inválido:* Un subagente implementador edita directamente `dds-f2-plan/state/wp-status.yaml` o abre `W2` con `AUD-W1` en `REQUIERE_CORRECCION` → rechazado.
- **Checklist de control:**
  - [ ] CHK-01: Sello `dds-f1-sub03/handoff-first-go.yaml` verificado con `6/6 PASS` antes de planificar.
  - [ ] CHK-02: Ninguna ola pasa a `ACTIVE` en `dds-f2-plan/state/wp-status.yaml` sin `PASS` del gate previo.
  - [ ] CHK-03: `reports/audits/AUD-FINAL-DICTAMEN.md` en `PASS` antes de declarar `BACKEND COMPLETO`.
- **Handoff y siguiente paso:** Conecta el cierre de Fase 1 (`F1-GATE-EXIT`) con los 10 subagentes `AGT-F2-*` y alimenta el entregable final `F2-FIN-01` (`BACKEND COMPLETO`) hacia Fase 3.
