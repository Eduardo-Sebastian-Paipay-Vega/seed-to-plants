---
name: f2-capa-outbound
description: "Paso C Inside-Out de un módulo Go hexagonal en Fase 2: migraciones SQL del db_schema propio (esquema, rol PoLP, schema_migrations, outbox_events, processed_events), repositorios PostgreSQL con pgx 100% parametrizados, relay de Outbox, clientes adaptadores hacia <otro>/public y hacia satélites, con pruebas de integración. Úsala para cualquier WP con layer_target outbound o cuando toques SQL, migraciones o integraciones salientes."
---

# Paso C — Capa `adapters/outbound/`

**ID:** SKL-F2-011 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-05 §2.2 Paso C; IN-03 R-04, R-06, §4.1; IN-04 Paso 5, §4.2, §5 · **Necesidades:** NEC-008, NEC-010

## Propósito y función
Implementa los puertos de salida del Paso B con tecnología concreta, garantizando propiedad exclusiva de datos y cero accesos cruzados entre esquemas.

## Cuándo usarla / cuándo no
- **Usar:** WP `layer_target: outbound`, tras `DONE` del Paso B.
- **No usar:** para handlers HTTP o listeners (→ `f2-capa-inbound`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| Puertos de `application/ports/` | Go | Paso B | Sí |
| `db_schema`, eventos publicados/consumidos, dependencias | YAML | blueprint | Sí |
| `public/` de los módulos consumidos (congelado) | Go | W1 | Si consume |
| Migrador y fábrica de pools por rol | Go | W0 | Sí |

## Procedimiento
1. **Migraciones** en `adapters/outbound/postgres/migrations/` (SUP-014), `NNNN_desc.up.sql`:
   - `0000_bootstrap` lo aplica el migrador de plataforma (esquema + `role_<m>` + `<m>.schema_migrations`, REG-059, REG-070).
   - Tablas **solo** en `<m>.*` (REG-004, REG-018). Referencias a entidades ajenas como ID primitivo sin FK (`customer_id UUID NOT NULL`) (REG-068).
   - Si publica eventos: `<m>.outbox_events(event_id UUID PK, event_name TEXT, correlation_id UUID, payload JSONB, occurred_at TIMESTAMPTZ, published_at TIMESTAMPTZ NULL, attempts INT)` (REG-060).
   - Si consume eventos: `<m>.processed_events(event_id UUID PRIMARY KEY, processed_at TIMESTAMPTZ)` (REG-066).
2. **Repositorios** en `adapters/outbound/postgres/`: `pgx` con placeholders `$1, $2…`; **prohibido** `fmt.Sprintf`/concatenación en SQL (REG-061); consultas cualificadas `<m>.tabla`; 0 `JOIN`/`SELECT` a otros esquemas (REG-006); mapeo fila→entidad en el adaptador; `pgx.ErrNoRows` se traduce a error de dominio/aplicación (REG-030). `UnitOfWork` con `pgx.Tx` que agrupa agregado + outbox (REG-031).
3. **Relay del Outbox** en `adapters/outbound/outbox/` (SUP-009): lee su propia `outbox_events` con `role_<m>`, publica en el bus de `platform/messaging` y marca `published_at`; reintento exponencial → DLQ.
4. **Clientes a otros módulos** en `adapters/outbound/<otro>_client/`: implementan el puerto local traduciendo a `<otro>/public` (DTO) con `context.WithTimeout(timeout_ms)` (100..30000, defecto 3000), y mapean errores contractuales ajenos a errores locales (REG-062, REG-015, REG-029).
5. **Satélites** (solo con ADR aprobado): adaptador con `timeout_ms`, validación estricta de la respuesta y sin credenciales de BD (REG-063, REG-038, REG-077).
6. **Consultas combinadas**: composición vía puertos/`public` o proyección CQRS local alimentada por eventos; nunca `JOIN` entre esquemas (REG-069).
7. **Pruebas de integración** (`//go:build integration`) contra PostgreSQL real con migraciones del módulo y **conexión con `role_<m>`**: CRUD del repositorio, atomicidad agregado+outbox (rollback), relay, y prueba negativa: `role_<m>` no puede leer otro esquema ni `public` (REG-080, REG-070).
8. **Verificar**: `go test -race -tags=integration ./internal/modules/<m>/adapters/outbound/... && go test ./tests/arch/...` + `gosec ./internal/modules/<m>/...`.

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-004 | Esquema y migraciones exclusivos del módulo. | OBL | Árbol |
| REG-006 | 0 `SELECT/INSERT/UPDATE/DELETE/JOIN` a otros esquemas. | OBL | Grep + prueba con rol |
| REG-018 | `db_schema` ≠ `public`. | OBL | Migraciones |
| REG-059 | `CREATE SCHEMA <m>` + `<m>.schema_migrations`. | OBL | Migración |
| REG-060 | `outbox_events` dentro del esquema propio. | OBL | DDL |
| REG-061 | 100 % SQL parametrizado `pgx` `$1,$2`; sin concatenación. | OBL | `gosec` (G201/G202) + grep |
| REG-062 | `adapters/outbound/<otro>_client/` traduce a `<otro>/public` y mapea errores. | OBL | Revisión |
| REG-063 | Satélite = adaptador con `timeout_ms` y validación. | OBL | Revisión |
| REG-066 | `processed_events` para consumidores idempotentes. | OBL | DDL |
| REG-068 | Sin FK entre esquemas; IDs primitivos. | OBL | Grep `REFERENCES` |
| REG-069 | Sin `JOIN` entre esquemas; composición o CQRS. | OBL | Grep |
| REG-070 | Conexión de runtime con `role_<m>`; sin acceso a `public` ni a otros esquemas. | OBL | Prueba negativa |
| REG-030 | `pgx.ErrNoRows`/errores SQL nunca salen del adaptador. | OBL | Prueba |
| REG-031 | Persistencia + outbox en la misma transacción; despacho con reintento exponencial y DLQ. | OBL | Prueba de integración |
| REG-015 | `timeout_ms` 100..30000 en clientes. | OBL | Revisión |
| REG-038 / REG-077 | Satélites sin credenciales de BD. | OBL | Revisión |
| REG-080 | Integración con migraciones reales, repos y outbox con rol PoLP. | OBL | `-tags=integration` |
| REG-096 / REG-098 | Paso C tras B; solo este módulo. | OBL | Ledger + diff |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-OUT-01 | `adapters/outbound/postgres/{migrations/*.sql, *.go}` | Código + SQL | Go/SQL | Paso D, W4 |
| OUT-OUT-02 | `adapters/outbound/outbox/`, `adapters/outbound/<otro>_client/` | Código | Go | W4 |
| OUT-OUT-03 | Informe con evidencia de integración y prueba negativa de rol | Informe | MD | Orquestador, QA, seguridad |

## Verificación
- [ ] CHK-01 (REG-006, REG-068, REG-069): grep sin referencias a esquemas ajenos.
- [ ] CHK-02 (REG-061): `gosec` sin G201/G202; sin `Sprintf` en SQL.
- [ ] CHK-03 (REG-070, REG-080): prueba negativa de rol verde.
- [ ] CHK-04 (REG-031, REG-060): rollback conjunto agregado+outbox probado.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Migración destructiva | Solo `up` aditivas en F2; destructivas requieren aprobación humana | `DROP`/`TRUNCATE` → escalar |
| Relay de plataforma leyendo esquemas | Relay por módulo (SUP-009) | Detectado → `FAIL` |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/blueprints/inventory.module_blueprint.yaml` (con frontmatter/dependencias `outbound_dependencies`) y `dds-f2-plan/implementation-plan.yaml` → Salida SQL DDL en `adapters/outbound/postgres/migrations/0001_init.up.sql`, repositorios `pgx`, clientes `<otro>_client/` y evidencia en `reports/subagents/WP-W2-003.md`.
- **Reglas RFC 2119:** Todo repositorio DEBE ejecutar consultas `100 %` parametrizadas (`$1, $2`) bajo `role_<m>` sobre su propio `db_schema` (`!= public`) y traducir `pgx.ErrNoRows` a error local. `adapters/outbound/` NO DEBE ejecutar `JOIN`, `SELECT` ni `REFERENCES` hacia tablas de otros esquemas ni concatenar SQL (`fmt.Sprintf`).
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Consulta requiere datos de dos módulos | Hacer `JOIN` directo entre `<m1>.*` y `<m2>.*` | Componer vía cliente `<otro>/public` o mantener proyección CQRS local por eventos (`REG-069`) |
  | Se requiere migración con `DROP` o `TRUNCATE` | Aplicarla automáticamente en `W2`/`W3` | Detenerse y escalar a aprobación humana explícita |
- **Trío de ejemplos:**
  - *Caso válido:* Migración `inventory.products` + `inventory.outbox_events`, repositorio `pgx` parametrizado, rollback conjunto agregado+Outbox y test negativo confirmando que `role_inventory` falla al leer `public` o `sales`.
  - *Caso borde:* Cliente `adapters/outbound/identity_client/` que envuelve `identity/public` con `context.WithTimeout` (`3000 ms`) y traduce `identity/public.ErrUserNotFound` al puerto local.
  - *Caso inválido:* `FOREIGN KEY (user_id) REFERENCES identity.users(id)` o `fmt.Sprintf("SELECT * FROM %s", tbl)` → `FAIL` bloqueante (`REG-068`/`REG-061`).

## Trazabilidad
Origen: IN-05 Paso C, IN-03, IN-04 · REG-004, 006, 015, 018, 030, 031, 038, 059…063, 066, 068…070, 077, 080, 096, 098 · **Handoff y siguiente paso:** alimenta el cierre *Inside-Out* del módulo en `f2-capa-inbound` (Paso D) y la auditoría de seguridad `f2-seguridad-por-diseno`.
