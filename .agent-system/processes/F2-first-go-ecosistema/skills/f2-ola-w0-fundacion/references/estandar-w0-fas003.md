# Referencia Normativa Detallada — `FAS-003-W0` (`W0: Fundación y Guardrails`)

> **Armonización con `dds-f2-first-go-ecosistema` (`FAS-002` + `FAS-003`):** consolida todos los parámetros de planificación y runtime, las 5 subfases `W0.1..W0.5`, las reglas `W0-R01..W0-R06` y las firmas mínimas obligatorias en Go para `f2-ola-w0-fundacion`.

## 1. Parámetros Estandarizados de Planificación (`waves/W0_fundacion.yaml`)

| Parámetro | Tipo | Valor / Formato | Requerido | Regla `FAS-003-W0` + `dds-f2-plan-lint` |
| :--- | :--- | :--- | :---: | :--- |
| `wave_id` | `enum` | `"W0"` | Sí | Fijo en `W0`. |
| `wp_id` | `string` | `^WP-W0-[0-9]{3}$` | Sí | Único (`WP-W0-001..005`). |
| `module_id` | `enum` | `"platform"` \| `"bootstrap"` | Sí | Prohibido cualquier módulo de negocio en `W0`. |
| `dag_level` | `integer` | `0` | Sí | Nivel base previo al DAG de negocio. |
| `layer_target` | `enum` | `platform` \| `arch_tests` \| `bootstrap` | Sí | Compatible con `dds-f2-plan-lint` (`L11`/`L12`). |
| `go_version` | `string` | `>= 1.22` (rec. `1.24+`) | Sí | Declarado en `go.mod`. |
| `db_engine` | `enum` | `"postgres"` | Sí | Soporte nativo de esquemas aislados y roles PoLP `role_<m>`. |
| `schema_isolation_mode` | `enum` | `"strict_per_module"` | Sí | Prohibido esquema `public` para tablas de negocio. |
| `arch_enforcement` | `enum` | `"blocking"` | Sí | Fallo en `tests/arch/` bloquea build/CI (`ARCH_VIOLATION`). |

## 2. Parámetros de Entorno Runtime (`internal/platform/config`)

| Variable | Tipo | Default | Requerido | Propósito |
| :--- | :--- | :--- | :---: | :--- |
| `APP_ENV` | `string` | `"development"` | Sí | `development`, `test`, `staging`, `production`. |
| `HTTP_PORT` | `int` | `8080` | Sí | Puerto HTTP base (`/health`, `/ready`). |
| `DATABASE_URL` | `string` | Ninguno (*fail-fast*) | Sí | Conexión PostgreSQL (sin secretos por defecto en código, `REG-076`). |
| `DB_MAX_OPEN_CONNS` | `int` | `25` | No | Límite máximo de conexiones abiertas en el pool. |
| `DB_MAX_IDLE_CONNS` | `int` | `5` | No | Conexiones inactivas retenidas en el pool. |
| `LOG_LEVEL` | `enum` | `"info"` | No | `debug`, `info`, `warn`, `error` (`log/slog` con enmascarado PII). |
| `SHUTDOWN_TIMEOUT_SEC` | `int` | `15` | No | Ventana máxima de *graceful shutdown* en `W0` (`20s` en `W4`). |

## 3. Subfases Atómicas (`W0.1` → `W0.5`)

1. **`W0.1` (`WP-W0-001` — Bootstrap):** `go.mod`, `Makefile`, `internal/platform/config` (`Load() (Config, error)` fail-fast), `internal/platform/clock` (`Clock`, `SystemClock`, `FixedClock`), `internal/modules/.gitkeep`.
2. **`W0.2` (`WP-W0-002` — Observabilidad, Seguridad AuthN y Servidor Base):** `internal/platform/observability` (`NewLogger(level, env) *slog.Logger` + PII redaction), `internal/platform/security` (`ActorContext{UserID, TenantID, Roles}` en `ctx`), `internal/platform/httpserver` (`NewServer` con `/health` y `/ready`), `cmd/server/main.go` con *graceful shutdown* (`SIGINT`/`SIGTERM`).
3. **`W0.3` (`WP-W0-003` — Persistencia, `TxManager` y Migrador por Esquema):** `internal/platform/database` (`NewPool`, `TxManager.WithinTransaction(ctx, fn)`, `MigrateSchema(ctx, db, schema, fs)` creando `<schema>`, `role_<schema>` PoLP con `REVOKE ALL ON SCHEMA public` y `<schema>.schema_migrations`).
4. **`W0.4` (`WP-W0-004` — Base Outbox/Messaging):** `internal/platform/outbox` (`Enqueuer.Enqueue(ctx, msg)` transaccional, metadatos `event_id`, `correlation_id`, `occurred_at`, reintento exponencial y DLQ).
5. **`W0.5` (`WP-W0-005` — Guardrails `tests/arch/` + Meta-verificación Negativa):** `tests/arch/` (`arch_test.go` / `module_isolation_test.go`, `hexagonal_layers_test.go`, `schema_isolation_test.go`) + prueba negativa comprobada que demuestra fallo real ante un import prohibido.

## 4. Reglas `W0-R01..W0-R06` y Checklist `W0-CHK-01..07`

- `W0-R01` (`DEBE`): `internal/platform/` solo contiene infraestructura transversal agnóstica al dominio.
- `W0-R02` (`NO DEBE`): `internal/platform/` jamás importa `internal/modules/`.
- `W0-R03` (`DEBE`): configuración faltante o inválida aborta al arranque (*fail-fast*).
- `W0-R04` (`DEBE`): migrador SQL crea y versiona por `<db_schema>` aislado (`!= public`).
- `W0-R05` (`DEBE`): `tests/arch/` analiza AST/imports reales de Go y bloquea determinísticamente.
- `W0-R06` (`NO DEBE`): prohibido acoplar frameworks pesados (`gin`, `fiber`, `echo`, `gorm`).
