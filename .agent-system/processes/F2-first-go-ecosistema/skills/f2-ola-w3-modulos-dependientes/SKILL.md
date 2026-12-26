---
name: f2-ola-w3-modulos-dependientes
description: "Construye y estandariza la Ola W3 (Módulos Dependientes · DAG Nivel 1..N, FAS-003-W3) de Fase 2 First Go: ejecución incremental nivel por nivel k=1..N con Anti-Corruption Layer (adapters/outbound/acl/ importando solo <dep>/public con acl_timeout_ms), Transactional Outbox atómico (WithinTransaction + Enqueue), consumidores idempotentes (<db_schema>.processed_events) y cero SQL cruzado. Úsala para ejecutar o revisar cualquier WP-W3-*."
---

# Ola W3 — Módulos Dependientes (`DAG Nivel 1..N` · `FAS-003-W3`)

**ID:** `SKL-F2-020` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Estándar detallado:** [`references/estandar-w3-fas003.md`](references/estandar-w3-fas003.md) · **Gate de salida:** `V4` (`f2-gate-v4-dependientes-rf-cu`)

## 1. Propósito y Contrato Entrada → Salida
Construye progresivamente los módulos con `dag_level >= 1` (`k = 1, 2, ..., N`) bajo la variante canónica **`V1: Incremental por Niveles Topológicos (Híbrido public/ + Outbox)`**. Ningún módulo de nivel `k` inicia mientras algún módulo en sus `upstream_modules` (`0..k-1`) no esté en `PASS` (`ERR_UPSTREAM_NOT_READY`).

- **Entrada:** `dds-f2-plan/waves/W3_dag_nivel_1_n.yaml`, `dds-f2-plan/dag-execution-order.yaml`, `dds-f2-plan/blueprints/inventory.module_blueprint.yaml` (con frontmatter/dependencias `upstream_modules`) y `F1-ART-05` / `F1-ART-06`.
- **Salida:** `internal/modules/<mod_k>/{domain,application,adapters}/**` (incluyendo `adapters/outbound/acl/` y `<db_schema>.processed_events`) + reportes `reports/subagents/WP-W3-001.md` y `reports/subagents/DOD-orders.md`.

## 2. Reglas Normativas y Límites Duros (`FAS-003-W3` + `FAS-002`)

1. **`W3-R01` (`DEBE` — Avance topológico por nivel `k`):** `dag_level` ∈ `[1, 10]`, `upstream_modules` ∈ `[1, 8]` (rec. `1..3`), todos con `dag_level < k` y en `PASS`. El nivel `k+1` permanece bloqueado (`PENDING_UPSTREAM`) hasta lograr `LEVEL_PASS` en `W3.5` del nivel `k`.
2. **`W3-R02` (`DEBE` — Anti-Corruption Layer obligatoria):** solo `adapters/outbound/acl/` DEBE importar `internal/modules/<dep>/public`, aplicando `acl_timeout_ms` (`100..5000` ms, defecto `1000` ms) y traduciendo DTOs/errores externos al puerto local. `domain/` NO DEBE importar `<dep>/public` (*Leaky Domain*).
3. **`W3-R03` (`DEBE` — Atomicidad Outbox e Idempotencia):** toda mutación que emita eventos DEBE persistir estado local y `outbox.Enqueue` dentro de la misma `TxManager.WithinTransaction` (sin llamadas de red abiertas dentro de la transacción SQL). Todo consumidor DEBE verificar/registrar `event_id` en `<db_schema>.processed_events` (`IdempotencyStore.MarkIfNotProcessed`, `idempotency_ttl_hours: 24..720`, defecto `168`).
4. **`W3-R04` (`NO DEBE` — Cero bypass SQL ni ciclos):** `0` `SELECT/INSERT/UPDATE/DELETE/JOIN/REFERENCES` a otros `db_schema` o a `public`; profundidad de llamadas síncronas `<= 3` saltos (`REG-014`).

## 3. Tabla de Ambigüedad Cero y Trío de Ejemplos

| Dato faltante o ambiguo | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| Falta método en `<dep>/public` de nivel `< k` | Inventar firma o importar `<dep>/domain` | Detener WP y escalar al orquestador para versionar/reabrir `W1` |
| No se indica `integration_mode` ni `acl_timeout_ms` | Todo síncrono sin timeout (`context.Background()`) | Usar `integration_mode: "hybrid"` y `acl_timeout_ms: 1000` propagando `ctx` |
| Consumidor de eventos sin `idempotency_ttl_hours` | Omitir tabla `processed_events` | Crear `<db_schema>.processed_events` con `idempotency_ttl_hours: 168` |

- **Caso A (Válido):** Módulo `orders` (`dag_level: 1`, `upstream_modules: ["catalog", "customers"]`, `db_schema: "orders"`), consume `catalog/public` vía `adapters/outbound/acl/` (`1000` ms), emite `orders.order_created.v1` en `WithinTransaction` y pasa prueba de doble entrega + `tests/arch` (`>= 80 %` cobertura).
- **Caso B (Borde):** Módulo `audit_reporting` (`dag_level: 3`, `integration_mode: "async_outbox"`, `publishes_events: []`) que solo suscribe eventos con `processed_events` (`720` h) sin llamadas síncronas salientes.
- **Caso C (Inválido):** Módulo en `W3` con `dag_level: 0`, `db_schema: "public"`, `acl_timeout_ms: 15000`, `domain/` importando `customers/public` o `SELECT * FROM catalog.products` → `FAIL` en `V4`.

## 4. Checklist Binario y Handoff

- [ ] `CHK-01`: `dag_level == k >= 1` y `100 %` de `upstream_modules` en `PASS` antes de codificar (`W3-R01`).
- [ ] `CHK-02`: `adapters/outbound/acl/` aísla `<dep>/public` con `acl_timeout_ms` (`100..5000` ms) y `domain/` permanece `100 %` `stdlib` (`W3-R02`).
- [ ] `CHK-03`: Persistencia + `outbox.Enqueue` en la misma transacción y doble entrega probada sobre `<db_schema>.processed_events` (`W3-R03`).
- [ ] `CHK-04`: `0` consultas/FK a esquemas ajenos, cobertura `>= 80 %`, `go test -race` y `tests/arch` en `PASS` (`W3-R04`).

**Handoff y siguiente paso:** al cerrar cada nivel `k` y el nivel final `N`, entrega evidencia a la compuerta auditora **`V4`** (`f2-gate-v4-dependientes-rf-cu` / `AGT-F2-GATE-V4-001`) para habilitar `f2-ola-w4-integracion-cierre`.
