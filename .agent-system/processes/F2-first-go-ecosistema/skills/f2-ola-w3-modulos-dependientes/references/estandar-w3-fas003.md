# Referencia Normativa Detallada — `FAS-003-W3` (`W3: Módulos Dependientes · DAG Nivel 1..N`)

> **Armonización con `dds-f2-first-go-ecosistema` (`FAS-002` + `FAS-003`):** integra la variante canónica **`V1: Ejecución Incremental por Niveles Topológicos del DAG con Aislamiento por Contratos Públicos y Outbox`**, los 12 parámetros de `W3`, las subfases `W3.1..W3.5`, la capa ACL (`adapters/outbound/acl/`), la idempotencia `processed_events` y los límites duros de `FAS-003-W3`.

## 1. Catálogo de 12 Parámetros Estandarizados (`W3`)

| Parámetro | Tipo | Rango / Formato armonizado | Default | Validación (`FAS-003-W3` + `dds-f2-plan-lint`) |
| :--- | :--- | :--- | :--- | :--- |
| `wave_id` | `string` | `"W3"` | `"W3"` | Fijo en `W3` (`entry_gate: V3 / W2 == PASS`). |
| `wp_id` | `string` | `^WP-W3-[0-9]{3}$` (etiqueta lógica `L<k>`) | — | Compatible con `dds-f2-plan-lint` (`L06`) y ordenado por `dag_level` ascendente (`L13`). |
| `module_id` | `string` | `^[a-z][a-z0-9_]{2,31}$` | — | Existe en `dag-execution-order.yaml` (`snake_case`). |
| `dag_level` | `integer` | `1..10` (`rec. 2..4`) | — | `>= 1` y `== max(upstream_modules.dag_level) + 1`. |
| `upstream_modules` | `array<string>` | `1..8` módulos (`rec. 1..3`) | — | Todos con `dag_level < k` y estado `PASS` (`LEVEL_PASS`). |
| `db_schema` | `string` | `^[a-z][a-z0-9_]{2,31}$` (`!= "public"`) | `= module_id` | Esquema exclusivo PostgreSQL con `role_<m>` PoLP. |
| `integration_mode` | `enum` | `sync_public` \| `async_outbox` \| `hybrid` | `"hybrid"` | Lecturas deterministas vía `public/` + ACL; reacciones vía Outbox. |
| `consumes_events` | `array<string>` | `<mod>.<event>.v<N>` (`0..20`) | `[]` | Obliga a crear tabla `<db_schema>.processed_events`. |
| `publishes_events` | `array<string>` | `<mod>.<event>.v<N>` (`0..20`) | `[]` | Publicado vía `TxManager.WithinTransaction` + `outbox.Enqueue`. |
| `acl_timeout_ms` | `integer` | `100..5000` ms (`FAS-002` min `100`, `W3` max `5000`) | `1000` | Cancela `context.Context` y devuelve `ErrUpstreamTimeout`. |
| `idempotency_ttl_hours` | `integer` | `24..720` horas | `168` | Retención en `<db_schema>.processed_events` si consume eventos. |
| `min_coverage_pct` | `integer` | `80..100` % | `80` | Aplicado sobre `domain/` y `application/` (`REG-109`). |

## 2. Anatomía ACL + Outbox y Subfases `W3.1` → `W3.5` por Nivel `k`

- **Anatomía obligatoria de un módulo nivel `k >= 1`:**
  - `domain/`: entidades puras y puertos locales (`type <Dep>Gateway interface { ... }`), **prohibido** importar `<dep>/public` en `domain/` (*Leaky Domain*).
  - `application/{commands,queries,handlers}/`: `1` archivo por `CU`, `TxManager.WithinTransaction` + `outbox.Enqueue`, y handlers de eventos entrantes.
  - `adapters/outbound/acl/`: **único** paquete autorizado a importar `internal/modules/<dep>/public` (`New<Dep>ACL(client, aclTimeout)`), traduciendo DTOs/errores externos al puerto local.
  - `adapters/outbound/postgres/` (o `persistence/`): repositorios en `<db_schema>` + `IdempotencyStore.MarkIfNotProcessed(ctx, eventID)` sobre `<db_schema>.processed_events`.
  - `adapters/inbound/`: `local_facade.go` (`NewPublicService`), handlers `net/http` y `event_subscriber.go`.

- **Subfases por nivel `k = 1..N` (`PENDING_UPSTREAM → IN_PROGRESS → VERIFYING_GATE → LEVEL_PASS`):**
  1. `W3.1`: Pre-flight de `upstream_modules` en `PASS` + migraciones SQL en `<db_schema>` (`outbox_events` / `processed_events`).
  2. `W3.2`: `domain/` puro + `application/` con pruebas unitarias (`>= 80 %`).
  3. `W3.3`: `adapters/outbound/acl/` (hacia `<dep>/public` con `acl_timeout_ms`) + persistencia PostgreSQL con `role_<m>` (y satélites `ADR-SAT` si existen).
  4. `W3.4`: `adapters/inbound/` (`local_facade.go`, HTTP, suscriptores idempotentes) + constructores `Register`/`Wire` listos para integración de nivel y `W4`.
  5. `W3.5`: Gate de nivel `k` (`go test -race`, integración `k` contra `0..k-1`, prueba de doble entrega Outbox y `go test -v ./tests/arch/...`). Solo tras `LEVEL_PASS` de `k` se habilita `k + 1`.
