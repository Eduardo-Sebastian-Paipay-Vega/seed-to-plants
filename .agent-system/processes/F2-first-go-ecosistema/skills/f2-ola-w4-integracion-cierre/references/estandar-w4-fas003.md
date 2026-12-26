# Referencia Normativa Detallada — `FAS-003-W4` (`W4: Cableado E2E, Hardening y Cierre`)

> **Armonización con `dds-f2-first-go-ecosistema` (`FAS-002` + `FAS-003`):** integra todos los parámetros de planificación y runtime hardening, las 5 subfases `W4.1..W4.5`, la cadena de 6 middlewares HTTP, el `Outbox Dispatcher` con `SKIP LOCKED`, el harness E2E, las firmas Go y el artefacto de salida `docs/phase2-closure/handoff-phase2-exit.yaml`.

## 1. Parámetros de Planificación y Hardening Runtime (`W4`)

### 1.1 Parámetros de Planificación (compatibles con `dds-f2-plan-lint`)
- `wave_id`: `"W4"` · `wp_id`: `^WP-W4-[0-9]{3}$` (`WP-W4-001..005`).
- `module_id`: `"bootstrap"` o `"platform"` en `implementation-plan.yaml` (con rol de subfase `composition_root`, `outbox_dispatcher`, `e2e`, `hardening`, `release`).
- `layer_target`: `"bootstrap"` | `"e2e"` | `"platform"`.
- `di_strategy`: `"explicit_manual_di"` (cero contenedores de reflexión mágica).
- `e2e_db_mode`: `"ephemeral_postgres"` (PostgreSQL real/efímero con roles `role_<m>`, cero mocks de repositorios internos).
- `security_gate`: `"blocking"` (`data races`, `gosec` o `govulncheck` bloquean el cierre).

### 1.2 Parámetros Obligatorios de Hardening en Runtime
| Variable de entorno | Tipo | Default | Propósito |
| :--- | :--- | :--- | :--- |
| `HTTP_READ_HEADER_TIMEOUT_SEC` | `int` | `5` | Mitigación *Slowloris*. |
| `HTTP_READ_TIMEOUT_SEC` | `int` | `15` | Tiempo máximo de lectura de petición. |
| `HTTP_WRITE_TIMEOUT_SEC` | `int` | `30` | Tiempo máximo de escritura de respuesta. |
| `HTTP_IDLE_TIMEOUT_SEC` | `int` | `60` | Tiempo máximo de conexiones *keep-alive* inactivas. |
| `HTTP_MAX_BODY_BYTES` | `int64` | `1048576` (`1 MB`) | Límite estricto de payload (`413 Payload Too Large`). |
| `RATE_LIMIT_RPS` | `float` | `50.0` | Peticiones/seg por IP o cliente (`429` + `Retry-After`). |
| `RATE_LIMIT_BURST` | `int` | `100` | Ráfaga máxima en *token bucket*. |
| `OUTBOX_POLL_INTERVAL_MS` | `int` | `500` | Intervalo de sondeo del `Outbox Dispatcher`. |
| `OUTBOX_BATCH_SIZE` | `int` | `50` | Lote máximo por ciclo con `SELECT ... FOR UPDATE SKIP LOCKED`. |
| `OUTBOX_MAX_RETRIES` | `int` | `5` | Reintentos con *backoff* exponencial antes de `FAILED_DLQ`. |
| `SHUTDOWN_TIMEOUT_SEC` | `int` | `20` | Ventana total para drenar HTTP → Outbox Dispatcher → pool PostgreSQL. |

## 2. Subfases Atómicas (`W4.1` → `W4.5`) y Firmas Mínimas Go

1. **`W4.1` (`WP-W4-001` — Composition Root `cmd/server/{main.go,app.go}`):** `Bootstrap(ctx, cfg) (*App, error)`, `(*App).Run(ctx) error`, `(*App).Shutdown(ctx) error`. Orden de arranque: `Config -> Logger -> DB Pool -> Migraciones por esquema -> Módulos DAG Nivel 0 -> Módulos DAG 1..N (solo vía public/) -> Outbox Dispatcher -> HTTP Server`. Apagado en orden estrictamente inverso.
2. **`W4.2` (`WP-W4-002` — Outbox Dispatcher `internal/platform/outbox/dispatcher.go`):** `Start(ctx) error` + `RegisterHandler(eventType, h)` con `SKIP LOCKED`, *backoff* exponencial, `FAILED_DLQ` e idempotencia.
3. **`W4.3` (`WP-W4-003` — Suite E2E `tests/e2e/{harness_test.go,critical_flows_test.go}`):** `NewTestEnv(t) *TestEnv` con PostgreSQL efímero, `127.0.0.1:0` y verificación síncrona + asíncrona Outbox.
4. **`W4.4` (`WP-W4-004` — Hardening HTTP y Resiliencia):** `middleware.Chain` en orden fijo: `RecoveryMiddleware` → `RequestIDMiddleware` → `SecurityHeadersMiddleware` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`) → `RateLimitMiddleware` → `MaxBodyBytesMiddleware` → `AccessLogMiddleware`; `CheckReadiness(ctx)` en `/ready` devolviendo `503` si cae PostgreSQL/Outbox o durante `SIGTERM`.
5. **`W4.5` (`WP-W4-005` — Auditoría Final y Cierre `F2-GATE-EXIT`):** `CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o bin/server ./cmd/server`, `go test -race -count=1 ./...`, `go test -v ./tests/arch/...`, `go test -race -tags=e2e -v ./tests/e2e/...`, `go vet ./...`, `govulncheck ./...`, `gosec ./...`, `docs/metrics-baseline.md`, `RELEASE_NOTES_F2.md` y **`docs/phase2-closure/handoff-phase2-exit.yaml`**.
