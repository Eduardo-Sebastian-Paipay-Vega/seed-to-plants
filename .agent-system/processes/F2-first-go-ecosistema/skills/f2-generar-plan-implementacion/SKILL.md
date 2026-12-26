---
name: f2-generar-plan-implementacion
description: "Genera el Plan de Implementación Progresivo de Fase 2 First Go (FAS-003) en dds-f2-plan/: orden topológico del DAG, olas W0 Fundación, W1 Contratos, W2 DAG nivel 0, W3 DAG niveles 1..N, W4 Cableado E2E y cierre, paquetes de trabajo WP Inside-Out con trazabilidad 1:1 RF/CU/ADR, exit gates y verification_cmd. Úsala cuando haya que planificar, re-planificar, ampliar o corregir el plan de implementación a gran escala de un sistema Go con varios módulos."
---

# Generar el plan de implementación progresivo (W0..W4)

**ID:** SKL-F2-006 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-05 (FAS-003 §1–§7) = IN-06 = IN-07; IN-03 §2.3; IN-04 §3 · **Necesidades:** NEC-003

## Propósito y función
Transforma blueprints aprobados + DAG en un plan **máquina-legible y determinista**: misma entrada → mismo plan. Modelo mental: *primero cimiento y guardrails, luego contratos, después núcleo sin dependencias y finalmente integración por niveles del DAG*.

## Cuándo usarla / cuándo no
- **Usar:** después de `f2-validar-handoff-f1` (autorizado) y `f2-blueprint-modulo-11d`; al corregir hallazgos del auditor sobre el plan.
- **No usar:** para ejecutar WP (→ skills de ola/capa) ni para auditar (→ `f2-auditoria-flujo-loop`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| `reports/subagents/HANDOFF_REPORT.md` = `AUTORIZADO_PARA_PLANIFICAR` | MD | validador | Sí |
| `dds-f2-plan/inputs/f1-index.yaml` | YAML | `f2-blueprint-modulo-11d` | Sí |
| Blueprints aprobados por módulo | YAML | idem | Sí |
| ADR de F1-ART-05 | MD | F1 | Si existen |

## Procedimiento (algoritmo FAS-003 §4.1, REG-105)
1. **Validar sello**: confirmar `HANDOFF_REPORT` autorizado; si no → abortar `BLOCKED_INVALID_HANDOFF` (REG-085).
2. **DAG**: `dds-f2-plan-lint dag -index dds-f2-plan/inputs/f1-index.yaml > dds-f2-plan/dag-execution-order.yaml` (Kahn por niveles, desempate alfabético). Exit 3 → `ERR_CYCLIC_DAG`: abortar y pedir corrección de F1-ART-05 (REG-110). Nivel máximo 10.
3. **W0 Fundación y Guardrails** (`waves/W0_fundacion.yaml`): como mínimo
   - `WP-W0-001` `platform`: `go.mod`, esqueleto `cmd/server/main.go` con `/health`, `internal/platform/{config,clock,observability,database,security,messaging}` y bus/outbox base.
   - `WP-W0-002` `arch_tests`: `tests/arch/` operativo (referencia en `tools/reference/tests_arch/`) — **antes** de cualquier código en `internal/modules/` (REG-093).
   - `WP-W0-003` `platform`: migrador por esquema (`<schema>.schema_migrations`, bootstrap de esquema + `role_<modulo>`, SUP-004/SUP-010).
   - `exit_gate: "go test ./tests/arch/... && go build ./cmd/server"` + `/health` + migrador crea esquemas aislados.
4. **W1 Contratos** (`waves/W1_contratos.yaml`): exactamente **1 WP por módulo** `layer_target: public` con `contract.go`, `dto.go`, `errors.go`, `events.go` (REG-117); `dag_level` = nivel del módulo; depende de `WP-W0-002`.
5. **W2 (nivel 0) y W3 (niveles 1..N)**: por nivel ascendente y, dentro del nivel, alfabético o en paralelo con WP separados (REG-111); por módulo 4 WP *Inside-Out* encadenados por `depends_on_wp`: A `domain` → B `application` → C `outbound` → D `inbound` (REG-096). `outbound` puede omitirse solo si el módulo no persiste ni integra (REG-023). Cada WP: 1 módulo (REG-108), 1..5 CU (rec. 1..3; dividir si >5 — REG-107); cada CU aparece en **un único** WP `application` (archivo `cuNNN_*.go`). El primer WP de un módulo de nivel `k` depende del WP W1 propio y la ola W2/W3 anterior cerrada (REG-099).
6. **W4 Cableado E2E y cierre** (`waves/W4_integracion_cierre.yaml`): `bootstrap` (composition root completo, timeouts, circuit breakers, OTel), `e2e` (flujos críticos en `tests/e2e/`), `platform` (hardening/observabilidad), revisión de todos los ADR y `docs/metrics-baseline.md` (REG-118). `exit_gate` = `unit + integration + e2e + arch` 100 % PASS + `go build ./cmd/server`.
7. **Cobertura 100 %** (REG-119): todo RF, CU y ADR en ≥1 WP. Emitir `implementation-plan.yaml` (consolidado), los 5 `waves/*.yaml` (mismos WP, por ola), `00_INDICE_PLAN_F2.md` y `state/wp-status.yaml` inicial (todos `LOCKED` salvo `WP-W0-001` = `READY`).
8. **Lint**: `dds-f2-plan-lint lint -plan dds-f2-plan/implementation-plan.yaml -index dds-f2-plan/inputs/f1-index.yaml -dir dds-f2-plan -format md`. Exit ≠ 0 → corregir y repetir (máx. 3 iteraciones; luego `BLOCKED`).

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-085 | Plan solo con sello `6/6 PASS` + `READY_FOR_PHASE_2`; si no `BLOCKED_INVALID_HANDOFF`. | OBL | L03 |
| REG-087 | 5 olas `W0..W4` secuenciales; ninguna inicia sin `PASS` del *exit gate* anterior. | OBL | L05 + ledger |
| REG-088 | Contenido y gate de W0 (ver paso 3). | OBL | L12 + gate |
| REG-089 | W1 crea `public/` de **todos** los módulos; gate: compilan, `ctx`, sin entidades, `tests/arch`. | OBL | L15 + gate |
| REG-090 | W2 = módulos `outbound_dependencies: []` completos; gate: 100 % RF/CU nivel 0 verdes y migraciones aplicadas. | OBL | L13 + gate |
| REG-091 | W3 = niveles `k=1..N` con clientes a `<otro>/public` y Outbox; gate: sin `JOIN` cruzados, Outbox idempotente probado, `tests/arch` verde. | OBL | L13 + gate |
| REG-092 | W4: cableado final, E2E, observabilidad, ADR, métricas base; gate: suite 100 % + binario. | OBL | Gate |
| REG-093 | `FAS003/R-02`: `tests/arch` en W0 antes de cualquier código en `internal/modules/`. | OBL | L12 |
| REG-094 | `FAS003/R-03`: trazabilidad 1:1 en `rf_refs`/`cu_refs`. | OBL | L09, L17 |
| REG-095 | `FAS003/R-04`: `dag_level` ascendente. | OBL | L13 |
| REG-096 | `FAS003/R-05`: *Inside-Out* domain→application→outbound→inbound. | OBL | L11, L14 |
| REG-097 | `FAS003/R-06`: `language_target: "go"`. | OBL | L07 |
| REG-098 | `FAS003/R-07`: un WP no mezcla módulos ni infraestructura con `domain/`. | OBL | L11 |
| REG-099 | `FAS003/R-08`: nivel `k` no inicia sin `public/` de dependencias congelado y probado. | OBL | Orden de olas + ledger |
| REG-100 | `FAS003/R-09`: sin Python/Rust sin ADR aprobado con límite medible. | OBL | L07 |
| REG-101 | `FAS003/R-10`: `DONE` solo con `verification_cmd` + `go test ./tests/arch/...` verdes. | OBL | L18 + ledger |
| REG-102 | Estructura exacta `dds-f2-plan/` (8 archivos). | OBL | L01 |
| REG-103 | Regex/enums: `plan_id ^PLN-F2-[0-9]{3}$`, `wp_id ^WP-W[0-4]-[0-9]{3}$` único, `dag_level 0..10`, `layer_target` (9 valores), `rf_refs` (`RF-NNN` o `RF-MOD-SUB-NNN`, no vacío W2/W3), `cu_refs` (`CU-NNN` o `CU-MOD-NNN`), `adr_refs` (`ADR-NNN` o `ADR-SAT-NNN`), `depends_on_wp` solo previos, `verification_cmd` obligatorio. | OBL | L02, L06–L10 |
| REG-104 | Esquema de `implementation-plan.yaml` (plantilla abajo). | OBL | L03, L04, L07 |
| REG-105 | Algoritmo de 7 pasos (este procedimiento). | OBL | Artefactos de cada paso |
| REG-106 | Máquina de estados WP (ver `state/wp-status.yaml`). | OBL | Ledger |
| REG-107 | CU por WP: mín. 1 (W2/W3), rec. 1..3, **máx. duro 5**. | OBL | L09 |
| REG-108 | 1 módulo por WP (excepto W4). | OBL | L11 |
| REG-109 | Cobertura `domain/`+`application/` ≥ 80 % (rec. 90 %+) antes de `DONE`. | OBL | En `verification_cmd`/QA |
| REG-110 | 0 ciclos; si hay → abortar. | OBL | Paso 2 |
| REG-111 | Empate de nivel: alfabético o paralelo en WP separados. | OBL | `dag` |
| REG-112 | CU sin tipo: `command` si muta/emite; `query` si lee. | OBL | L17 |
| REG-113 | `verification_cmd` por defecto: `go test -race ./internal/modules/<module_id>/... && go test ./tests/arch/...`. | OBL | L18 |
| REG-114 | Python/Rust en tarea estándar → `go` + candidato a disparador. | OBL | `candidatos-disparador.md` |
| REG-115 | Prohibidos: Big Bang sin W0, capas globales (dominio de todos los módulos antes de un flujo), fuga políglota. | OBL | Revisión |
| REG-116 | El plan cumple CHK-01…CHK-07 de FAS-003. | OBL | Lint + auditor |
| REG-117 | W1: 1 WP por módulo con 4 archivos de `public/`. | OBL | L15 |
| REG-118 | W4 revisa ADR y registra métricas base. | OBL | WP de W4 |
| REG-119 | 100 % RF, CU y ADR asignados. | OBL | L17 |
| REG-034 | Nivel objetivo L2 (árbol FAS-002 §2.3). | OBL | L04 |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-PL-01 | `dds-f2-plan/00_INDICE_PLAN_F2.md` | Resumen ejecutivo + mapa de olas + matriz RF/CU→WP | MD | Humanos, orquestador |
| OUT-PL-02 | `dds-f2-plan/implementation-plan.yaml` | Plan maestro | YAML | Orquestador, lint, auditor |
| OUT-PL-03 | `dds-f2-plan/dag-execution-order.yaml` | Orden topológico | YAML | Planificador, auditor |
| OUT-PL-04 | `dds-f2-plan/waves/W0_fundacion.yaml` … `W4_integracion_cierre.yaml` | Paquetes por ola | YAML | Ejecutores |
| OUT-PL-05 | `dds-f2-plan/state/wp-status.yaml` (inicial; luego solo orquestador, SUP-006) | Ledger | YAML | Orquestador |

```yaml
# OUT-PL-02 — implementation-plan.yaml
schema_version: "1.0.0"
plan_id: "PLN-F2-001"
source_handoff:
  file: "dds-f1-sub03/handoff-first-go.yaml"
  audit_script: "audit-fase1-outputs.mjs"
  audit_result: "6/6 PASS"
  state: "READY_FOR_PHASE_2"
  artefacts: { rf_package: "F1-ART-05", cu_package: "F1-ART-06" }
architecture_target: { standard: "FAS-002", maturity_level: "L2_EXTRACTION_READY", language_policy: "GO_FIRST" }
waves:
  - wave_id: "W0"
    name: "Fundación y Guardrails"
    exit_gate: "go test ./tests/arch/... && go build ./cmd/server"
    work_packages:
      - wp_id: "WP-W0-001"
        title: "Inicializar repositorio Go, platform base y /health"
        module_id: "platform"
        dag_level: 0
        layer_target: "platform"
        language_target: "go"
        rf_refs: []
        cu_refs: []
        adr_refs: ["ADR-001"]
        depends_on_wp: []
        deliverables: ["go.mod", "cmd/server/main.go", "internal/platform/"]
        verification_cmd: "go build ./cmd/server"
  # W1..W4 con la misma forma
```

```yaml
# OUT-PL-05 — state/wp-status.yaml (máquina REG-106)
plan_id: "PLN-F2-001"
waves: { W0: "ACTIVE", W1: "LOCKED", W2: "LOCKED", W3: "LOCKED", W4: "LOCKED" }   # ACTIVE|LOCKED|GATE_CHECK|PASS
work_packages:
  WP-W0-001: { state: "READY", owner: null, attempts: 0, evidence: null }        # LOCKED|READY|IN_PROGRESS|GATE_CHECK|BLOCKED|DONE
transitions_allowed:
  LOCKED: [READY]
  READY: [IN_PROGRESS]
  IN_PROGRESS: [GATE_CHECK, BLOCKED]
  GATE_CHECK: [DONE, IN_PROGRESS]
  BLOCKED: [IN_PROGRESS]
  DONE: []
```

`00_INDICE_PLAN_F2.md`: identificación del plan y del sello · diagrama mermaid de olas · tabla de niveles del DAG · tabla `RF | CU | tipo | módulo | WP application | WP de pruebas` · tabla de ADR→WP · gates de cada ola · supuestos aplicados.

## Verificación (CHK de FAS-003 §7.2)
- [ ] CHK-01 (REG-085): sello validado (`6/6 PASS`, `READY_FOR_PHASE_2`).
- [ ] CHK-02 (REG-093, REG-088): W0 construye `internal/platform/`, migrador por esquema y `tests/arch/` antes de módulos.
- [ ] CHK-03 (REG-094, REG-119): 100 % RF/CU (y ADR) mapeados 1:1.
- [ ] CHK-04 (REG-095, REG-110): `dag-execution-order.yaml` acíclico y niveles ascendentes.
- [ ] CHK-05 (REG-096, REG-098): sin mezcla de módulos ni saltos *Inside-Out*.
- [ ] CHK-06 (REG-097, REG-100): todo `go` o ADR aprobado.
- [ ] CHK-07 (REG-101, REG-113): cada WP y ola con `verification_cmd`/`exit_gate` determinista.
- [ ] `dds-f2-plan-lint lint` exit 0.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Plan "a mano" divergente del DAG | `dag` + lint obligatorios | Lint ≠ 0 tras 3 iteraciones → `BLOCKED` |
| WP gigantes (>5 CU) | Dividir (REG-107) | — |
| Implementación por capas globales | Módulo completo antes del siguiente nivel (REG-115) | Detectado → re-planificar |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `reports/subagents/HANDOFF_REPORT.md` y `dds-f2-plan/inputs/f1-index.yaml` (con frontmatter/dependencias del DAG) → Salida `dds-f2-plan/implementation-plan.yaml`, `dds-f2-plan/dag-execution-order.yaml`, `dds-f2-plan/00_INDICE_PLAN_F2.md` y `dds-f2-plan/state/wp-status.yaml`.
- **Reglas RFC 2119:** El plan DEBE estructurar `W0..W4` en orden topológico estricto con secuencia *Inside-Out* (`domain → application → outbound → inbound`) y `dds-f2-plan-lint lint` en exit `0`. Un WP NO DEBE mezclar módulos, superar `5` CU (`REG-107`) ni omitir `verification_cmd`.
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Empate de módulos en el mismo `dag_level` | Orden arbitrario no reproducible | Desempatar alfabéticamente por `module_id` (`REG-111`) |
  | Módulo con `> 5` CU en `application` | Agrupar todos en un mega-WP | Dividir en múltiples WP de `1..3` CU (`máx. 5`, `REG-107`) |
- **Trío de ejemplos:**
  - *Caso válido:* Plan `PLN-F2-001` con `W0..W4`, `WP-W0-002` (`arch_tests`), `100 %` de RF/CU/ADR cubiertos y `dds-f2-plan-lint lint` exit `0`.
  - *Caso borde:* Módulo puro de cálculo sin persistencia ni integraciones salientes que encadena `domain → application → inbound` omitiendo `outbound` (`REG-023`).
  - *Caso inválido:* WP en `W2` de un módulo con `dag_level: 1` o `depends_on_wp` apuntando a un WP posterior → `FAIL` en `L10`/`L13`.

## Trazabilidad
Origen: IN-05/06/07, IN-03 §2.3, IN-04 §3 · REG-034, 085, 087…119 · Herramienta: `tools/dds-f2-plan-lint` (`dag`, `lint`) · **Handoff y siguiente paso:** alimenta la auditoría `AUD-PLAN` (`f2-auditoria-flujo-loop`) y la ejecución secuencial de olas desde `f2-ola-w0-fundacion`.
