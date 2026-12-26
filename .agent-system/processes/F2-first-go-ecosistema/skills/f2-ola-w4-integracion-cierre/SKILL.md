---
name: f2-ola-w4-integracion-cierre
description: "Construye la Ola W4 (Cableado E2E, Hardening y Cierre) de Fase 2 First Go: composition root completo en cmd/server/main.go inyectando módulos solo vía public/, timeouts, circuit breakers, OpenTelemetry, pruebas End-to-End de flujos críticos, revisión de ADR, línea base de métricas y binario listo para despliegue. Úsala para cualquier WP-W4-* o cuando haya que ensamblar y cerrar el sistema completo."
---

# Ola W4 — Cableado E2E, Hardening y Cierre (`FAS-003-W4`)

**ID:** SKL-F2-013 · **Versión:** 1.1.0 · **Estado:** APROBADO · **Estándar detallado:** [`references/estandar-w4-fas003.md`](references/estandar-w4-fas003.md) · **Gate de salida:** `V5` (`f2-gate-v5-cierre-e2e-rf-cu`)

## Propósito y función
Ensambla todos los módulos en **5 subfases atómicas (`W4.1..W4.5`)** (`cmd/server/{main.go,app.go}` con `Bootstrap`/`Run`/`Shutdown` e inyección manual explícita vía `public/`), conecta el `Outbox Dispatcher` (`SKIP LOCKED` + `FAILED_DLQ`), activa la cadena de 6 middlewares de hardening HTTP + `/ready` (`503`), ejecuta pruebas de resiliencia y E2E reales (`tests/e2e/{harness_test,critical_flows_test}.go`), pasa `govulncheck` + `gosec` + `-race` + `tests/arch` y emite **`docs/phase2-closure/handoff-phase2-exit.yaml`** (`F2-GATE-EXIT`). Todos los parámetros de runtime (`HTTP_*_TIMEOUT_SEC`, `HTTP_MAX_BODY_BYTES`, `RATE_LIMIT_*`, `OUTBOX_*`, `SHUTDOWN_TIMEOUT_SEC=20`) y reglas `W4-R01..W4-R06` están en [`references/estandar-w4-fas003.md`](references/estandar-w4-fas003.md).

## Cuándo usarla / cuándo no
- **Usar:** WP de W4 (`bootstrap`, `e2e`, `platform`), con W3 en `PASS`.
- **No usar:** para modificar lógica de módulos (reabrir el WP del módulo vía orquestador).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| Todos los módulos con DoD `PASS` | Go + informes | W2/W3 | Sí |
| Flujos críticos (CU de mayor riesgo/valor) | blueprint / F1-ART-06 | planificador | Sí |
| ADR heredados y nuevos | MD | `docs/adr/` | Sí |

## Procedimiento
1. **Composition root** `cmd/server/main.go` (único punto de cableado, REG-024): por cada módulo en orden del DAG: pool `pgx` con `role_<m>` (REG-070) → repositorios → relay outbox → handlers de CU → `Facade`; el consumidor recibe la **interfaz** `<dep>/public.<Dep>ContractV1` del proveedor a través de su `…_client` (REG-067, REG-008); `Register` de HTTP y suscripción de listeners.
2. **Resiliencia**: `timeout_ms` por contrato (100..30000, defecto 3000, REG-015); en `in_process` basta `context.WithTimeout`; *circuit breakers* solo para llamadas remotas (satélites/externos) (REG-067); apagado ordenado.
3. **Observabilidad** (REG-067, REG-075): logs estructurados con enmascarado de PII, métricas por módulo, trazas OpenTelemetry propagadas con `correlation_id`; auditoría inmutable de comandos críticos (quién, qué, cuándo, resultado).
4. **E2E** en `tests/e2e/` (`//go:build e2e`, SUP-013): por cada flujo crítico, HTTP → CU → otro módulo vía `public` → persistencia + outbox → evento → consumidor idempotente (flujo de 7 pasos, REG-031); incluir doble entrega, timeout y acceso denegado.
5. **Hardening**: `gosec ./...` y `go vet ./...` limpios; secretos solo por entorno (REG-076); revisar que ningún módulo tenga profundidad síncrona > 3 (REG-014).
6. **ADR y métricas base** (REG-118): revisar cada `ADR-XXX` (vigente/obsoleto) y producir `docs/metrics-baseline.md` con `f2-decision-evolucion-l3`; registrar candidatos L3/Python/Rust sin implementarlos (REG-114).
7. **Exit gate W4** (REG-092): `go test -race ./... && go test -tags=integration ./... && go test -tags=e2e ./tests/e2e/... && go test ./tests/arch/... && go build -o bin/server ./cmd/server` — todo verde.

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-092 | Cableado final, E2E, observabilidad, ADR y métricas; gate: suite 100 % + binario. | OBL | Gate |
| REG-024 | `cmd/server/main.go` único punto de cableado. | OBL | Grep |
| REG-067 | Inyección entre módulos solo vía interfaces `public/`; timeouts, circuit breakers (remotos), logs/métricas/OTel. | OBL | Revisión de `main.go` |
| REG-008 | Ningún módulo recibe tipos internos de otro. | OBL | `tests/arch` |
| REG-015 | `timeout_ms` 100..30000 (defecto 3000). | OBL | Revisión |
| REG-014 | Profundidad síncrona ≤ 3. | OBL | Revisión de E2E/trazas |
| REG-031 | Flujo inter-módulo completo probado E2E. | OBL | `tests/e2e` |
| REG-070 | Un pool por rol de módulo. | OBL | Revisión |
| REG-075 | Logs con enmascarado y auditoría de comandos críticos. | OBL | Prueba |
| REG-076 | Secretos solo por entorno/*Secret Manager*. | OBL | `gosec` |
| REG-114 / REG-118 | Revisión de ADR, métricas base y candidatos de disparador. | OBL | `docs/metrics-baseline.md` |
| REG-108 | En W4 un WP puede tocar varios módulos solo para cableado/E2E (excepción de FAS-003). | OBL | Diff limitado a `cmd/`, `tests/e2e/`, `docs/` |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-W4-01 | `cmd/server/main.go` completo | Código | Go | Despliegue |
| OUT-W4-02 | `tests/e2e/**` | Pruebas E2E | Go | QA |
| OUT-W4-03 | `docs/metrics-baseline.md`, `docs/adr/*` revisados | Registro / ADR | MD | Orquestador |
| OUT-W4-04 | `reports/subagents/<TASK-ID>.md` + `RELEASE_NOTES_F2.md` (módulos, versiones de contrato, gates superados) | Informe | MD | Orquestador, auditor |

## Verificación
- [ ] CHK-01 (REG-092): exit gate W4 verde con evidencia.
- [ ] CHK-02 (REG-024, REG-067): `main.go` solo usa `public/` entre módulos.
- [ ] CHK-03 (REG-031): un E2E por flujo crítico incluyendo idempotencia.
- [ ] CHK-04 (REG-118): baseline y revisión de ADR completas.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Arreglar lógica de módulo desde W4 | Prohibido; reabrir WP del módulo | Diff fuera de `cmd/`, `tests/e2e/`, `docs/` → escalar |
| E2E frágiles | Datos sembrados por módulo vía sus propias migraciones de prueba | Flaky → `BLOCKED` |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/waves/W4_integracion_cierre.yaml` y `dds-f2-plan/state/wp-status.yaml` (`W3` en `PASS`, con frontmatter/dependencias de ADR) → Salida `cmd/server/main.go`, `tests/e2e/`, `docs/metrics-baseline.md` y `RELEASE_NOTES_F2.md`.
- **Reglas RFC 2119:** `cmd/server/main.go` DEBE ser el único punto de cableado entre módulos inyectando exclusivamente interfaces `public/` con `role_<m>` aislado (`REG-024`/`REG-067`). El integrador NO DEBE editar código interno de `internal/modules/` durante `W4` ni cerrar sin `unit + integration + e2e + arch` al `100 %`.
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Fallo E2E por bug interno en un módulo | Parchear `internal/modules/<m>/` desde `W4` | Escalar al orquestador para reabrir el WP del módulo en `dds-f2-plan/state/wp-status.yaml` |
  | Contrato sin `timeout_ms` explícito | Dejar llamada sin timeout | Aplicar `context.WithTimeout` con `3000 ms` por defecto (`REG-015`) |
- **Trío de ejemplos:**
  - *Caso válido:* `cmd/server/main.go` cablea módulos en orden DAG, `tests/e2e` valida flujo de 7 pasos + doble entrega idempotente, `docs/metrics-baseline.md` queda sellado y `bin/server` compila limpio.
  - *Caso borde:* Llamada *in-process* usa `context.WithTimeout` sin *circuit breaker*, mientras que el adaptador remoto hacia satélite externo activa *circuit breaker* + timeout.
  - *Caso inválido:* `main.go` instancia un repositorio interno de `sales` para inyectarlo en `reports` o un flujo síncrono encadena `4` saltos entre módulos (`REG-014`) → bloqueado en `V5`.

## Trazabilidad
Origen: IN-05 W4, IN-03, IN-04 Paso 7 · REG-008, 014, 015, 024, 031, 067, 070, 075, 076, 092, 108, 114, 118 · **Handoff y siguiente paso:** alimenta la compuerta final `V5` (`AUD-W4` + `AUD-FINAL`) y entrega `F2-FIN-01` (`BACKEND COMPLETO`).
