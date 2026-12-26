---
name: f2-ola-w0-fundacion
description: "Construye la Ola W0 (Fundación y Guardrails) de Fase 2 First Go: go.mod, esqueleto cmd/server con /health, internal/platform (config, clock, observability, database, security con ActorContext, messaging/outbox base), migrador SQL por esquema con roles PoLP y la suite tests/arch. Úsala para ejecutar cualquier WP-W0-*, o cuando falte o falle la base del repositorio o las pruebas de arquitectura."
---

# Ola W0 — Fundación y Guardrails (`FAS-003-W0`)

**ID:** SKL-F2-007 · **Versión:** 1.1.0 · **Estado:** APROBADO · **Estándar detallado:** [`references/estandar-w0-fas003.md`](references/estandar-w0-fas003.md) · **Gate de salida:** `V1` (`f2-gate-v1-fundacion`)

## Propósito y función
Deja el repositorio con una base inmutable en **5 subfases atómicas (`W0.1..W0.5`)** y una red de seguridad automática: **ninguna línea de negocio entra antes** de que `tests/arch` esté operativo y meta-verificado contra un caso negativo (`REG-093`, `W0-R01..W0-R06`). Produce la plataforma técnica transversal (`config` fail-fast, `clock`, `observability` `slog`, `database` `NewPool`/`TxManager.WithinTransaction`/`MigrateSchema` con `role_<m>`, `security` `ActorContext`, `outbox.Enqueuer` y `httpserver` `/health`+`/ready`) con `0` código en `internal/modules/`. Consulta todos los parámetros (`APP_ENV`, `HTTP_PORT`, `DATABASE_URL`, `DB_MAX_OPEN_CONNS`, `SHUTDOWN_TIMEOUT_SEC`, `schema_isolation_mode: strict_per_module`) y firmas Go en [`references/estandar-w0-fas003.md`](references/estandar-w0-fas003.md).

## Cuándo usarla / cuándo no
- **Usar:** WP de `W0` (`layer_target` `platform`, `arch_tests`, `bootstrap`).
- **No usar:** para código de módulos (→ `f2-capa-*`) ni para el cableado final (→ `f2-ola-w4-integracion-cierre`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| WP-W0-* de `waves/W0_fundacion.yaml` | YAML | planificador | Sí |
| `module_id`/`db_schema` de todos los módulos (para bootstrap de esquemas) | YAML | `inputs/f1-index.yaml` | Sí (WP-W0-003) |
| ADR de plataforma heredados | MD | F1 | Si existen |

## Procedimiento
1. **`go.mod`** con Go ≥ 1.22 (router `net/http` con patrones de método, REG-027). Dependencias mínimas: `github.com/jackc/pgx/v5` (REG-061), OpenTelemetry. Otra dependencia estructural → ADR.
2. **Esqueleto `cmd/server/main.go`**: carga config solo desde entorno/*Secret Manager* (REG-076), logger estructurado, `GET /health` (200 `{"status":"ok"}`), apagado ordenado con `context`. Sin cablear módulos todavía (REG-024: el cableado de módulos se hace en W4).
3. **`internal/platform/`** (solo técnico, REG-025):
   - `config/` (lectura tipada de entorno, sin valores por defecto para secretos),
   - `clock/` (interfaz `Clock` para pruebas deterministas),
   - `observability/` (logs estructurados con enmascarado de PII/secretos — REG-075; métricas; trazas OTel),
   - `database/` (fábrica de pools `pgx` **por rol**: cada módulo recibirá su pool con `role_<modulo>`, REG-070; `migrate/` ver paso 4),
   - `security/` (autenticación JWT/OAuth2/mTLS como middleware que inyecta `ActorContext{UserID, TenantID, Roles}` en `context.Context`; sin autorización de negocio — REG-072),
   - `messaging/` (bus en proceso con interfaz `Publisher/Subscriber`, reintento exponencial y DLQ; tipos base de evento con `event_id`, `correlation_id`, `occurred_at`, firma/validación de metadatos — REG-031, REG-074; **no lee tablas de módulos**, SUP-009).
4. **Migrador por esquema** (`internal/platform/database/migrate`, SUP-004/SUP-010): recorre `internal/modules/<m>/adapters/outbound/postgres/migrations/` (SUP-014), aplica `NNNN_*.up.sql` en orden y registra en `<m>.schema_migrations` (REG-059). El bootstrap genérico por módulo ejecuta, con credencial administrativa **solo en tiempo de migración**:
   ```sql
   CREATE SCHEMA IF NOT EXISTS <m>;
   CREATE ROLE role_<m> LOGIN PASSWORD :'pwd_from_env';   -- o rol sin login + SET ROLE
   REVOKE ALL ON SCHEMA public FROM role_<m>;
   GRANT USAGE, CREATE ON SCHEMA <m> TO role_<m>;
   ALTER DEFAULT PRIVILEGES IN SCHEMA <m> GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO role_<m>;
   CREATE TABLE IF NOT EXISTS <m>.schema_migrations (version BIGINT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now());
   ```
   Prohibido el esquema `public` para tablas de negocio (REG-018). Ningún rol de módulo recibe permisos en otro esquema (REG-006).
5. **`tests/arch/`**: copiar `tools/reference/tests_arch/arch_test.go` a `tests/arch/arch_test.go` (solo stdlib). Cubre REG-001/023 (estructura de módulos iniciados), REG-003/016, REG-007, REG-008/013, REG-009, REG-010, REG-025, REG-029, REG-049. Debe pasar en verde con `internal/modules/` vacío.
6. **CI**: pipeline que ejecuta en cada PR `go vet ./...`, `go test -race ./...`, `go test ./tests/arch/...` y `gosec ./...` (REG-005, REG-082); `ARCH_VIOLATION` bloquea merge (REG-032).
7. **Exit gate W0**: `go test ./tests/arch/... && go build ./cmd/server`; arrancar el binario y comprobar `GET /health` = 200; ejecutar el migrador contra una BD de prueba con un módulo ficticio y comprobar que crea su esquema y rol aislados (REG-088).

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-088 | W0 = `go.mod`, esqueleto `cmd/server`, `internal/platform/` (DB, logger, config, clock, outbox base), migrador por esquema, `tests/arch/`; gate: arch verde, `/health`, esquemas aislados. | OBL | Paso 7 |
| REG-093 | `FAS003/R-02`: `tests/arch/` operativo antes de cualquier código en `internal/modules/`. | OBL | Orden WP-W0-002 |
| REG-005 | `FAS002/R-05`: `tests/arch/` en cada CI. | OBL | Pipeline |
| REG-024 | `cmd/server/main.go` único punto de cableado. | OBL | Revisión |
| REG-025 | `platform/` solo técnico; sin `shared/domain`. | OBL | TestPlatformAndNoSharedKernel |
| REG-027 | `net/http` Go 1.22+ por defecto. | OBL | `go.mod` |
| REG-059 | `CREATE SCHEMA <m>`, migraciones independientes, `<m>.schema_migrations`. | OBL | Prueba del migrador |
| REG-070 | `role_<m>` con permisos solo en su esquema y `REVOKE ALL ON SCHEMA public`. | OBL | Prueba con el rol |
| REG-072 | AuthN en `platform/security` inyecta `ActorContext` en `ctx`; authZ en `application/`. | OBL | Prueba de middleware |
| REG-074 | Metadatos de evento con `event_id`, `correlation_id`, firma/validación. | OBL | Tipos base de `messaging` |
| REG-075 | Logs con enmascarado de PII/secretos. | OBL | Prueba del logger |
| REG-076 | 0 secretos en código; solo entorno/*Secret Manager*. | OBL | `gosec` + grep |
| REG-081 | Pruebas de arquitectura: 0 imports ilegales, 0 infra en `domain/`, DAG. | OBL | `go test ./tests/arch/...` |
| REG-082 | SAST `gosec` en CI. | OBL | Pipeline |
| REG-031 | Despacho asíncrono con reintento exponencial y DLQ. | OBL | Pruebas del bus |
| REG-032 | `ARCH_VIOLATION` bloquea merge. | OBL | CI |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-W0-01 | `go.mod`, `cmd/server/main.go`, `internal/platform/**` | Código | Go | W1–W4 |
| OUT-W0-02 | `tests/arch/arch_test.go` | Código de verificación | Go | CI, QA |
| OUT-W0-03 | `.ci/` o `.github/workflows/ci.yml` (según repo) | Configuración | YAML | CI |
| OUT-W0-04 | `reports/subagents/<TASK-ID>.md` | Informe de cambios (contrato estándar) | MD | Orquestador |

## Verificación
- [ ] CHK-01 (REG-093): `tests/arch` verde con `internal/modules/` vacío, antes de W1.
- [ ] CHK-02 (REG-088): `go build ./cmd/server` y `/health` = 200.
- [ ] CHK-03 (REG-059, REG-070): migrador crea `<m>` + `role_<m>` + `<m>.schema_migrations`; el rol no lee `public` ni otro esquema.
- [ ] CHK-04 (REG-025): `platform/` sin imports de `internal/modules/`.
- [ ] CHK-05 (REG-076, REG-082): `gosec` sin hallazgos de secretos.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Credencial admin persistente en runtime | Solo en migración, desde entorno | Detectada en runtime → bloquear |
| Lógica de negocio en `platform/` | REG-025 + revisión | Detectada → mover a módulo |
| `tests/arch` permisivo | Probar con fixture inválido (debe fallar) | Fixture inválido pasa → corregir test |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/waves/W0_fundacion.yaml` y `dds-f2-plan/inputs/f1-index.yaml` (con frontmatter/dependencias de plataforma) → Salida `cmd/server/main.go`, `tests/arch/arch_test.go`, `.github/workflows/ci.yml` y `reports/subagents/WP-W0-001.md`.
- **Reglas RFC 2119:** La ola `W0` DEBE dejar operativo `tests/arch/arch_test.go` antes de escribir cualquier archivo en `internal/modules/` (`REG-093`). `internal/platform/` NO DEBE contener lógica de dominio, paquetes `shared/domain` ni secretos literales en código (`REG-076`).
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | No se especifica framework HTTP | Instalar Gin/Fiber/Echo por costumbre | Usar `net/http` estándar de Go `1.22+` (`REG-027`) |
  | Secreto o DSN requerido en arranque | Fijar valor por defecto en código | Exigir variable de entorno/*Secret Manager* y fallar rápido si falta (`REG-076`) |
- **Trío de ejemplos:**
  - *Caso válido:* `W0` entrega `cmd/server/main.go` con `/health` `200`, migrador PoLP por esquema y `go test ./tests/arch/...` en `PASS` (además de fallar ante fixture inválido).
  - *Caso borde:* Repositorio sin módulos iniciados (`internal/modules/` vacío) donde `tests/arch` corre en verde y valida ausencia de `internal/shared`.
  - *Caso inválido:* `platform/security` importa un módulo de negocio o mantiene credenciales de superusuario PostgreSQL en runtime → bloqueado.

## Trazabilidad
Origen: IN-05 W0, IN-03 §3, IN-04 §4–§5 · REG-005, 024, 025, 027, 031, 032, 059, 070, 072, 074, 075, 076, 081, 082, 088, 093 · Herramienta: `tools/reference/tests_arch/arch_test.go` · **Handoff y siguiente paso:** alimenta la compuerta `V1` (`AUD-W0`) y habilita `f2-ola-w1-contratos-public`.
