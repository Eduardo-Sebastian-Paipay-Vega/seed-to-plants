---
id: "FAS-002"
slug: "arquitectura-monolito-modular-hexagonal-go"
titulo: "Regla Obligatoria de Arquitectura: Monolito Modular Hexagonal con Contratos Explícitos (Nivel 2 Extraction-Ready en Go)"
categoria: "fase-proceso"
categoria_secundaria: "api-contrato"
variante_objetivo: "Monolito Modular Hexagonal Extraction-Ready (Nivel 2) en Go"
version: "1.0.0"
estado: "vigente-obligatoria"
fecha_actualizacion: "2026-12-25"
alcance_proyecto: "Estándar arquitectónico obligatorio — Fase 1, First Go y toda skill/subagente backend Go"
fuente_canonica: "c:/Users/HP/Downloads/arquitectura_monolito_modular_hexagonal_en_go.md"
dependencias:
  - "Fase 0 (/dds-baseline-f0/)"
  - "Fase 1 (f1-preparacion-ejecucion)"
relacionados:
  - "FAS-001-PLAN-INJ (regla-planeacion-fas-001-plan-inj.md)"
  - "go-hexagonal-auditor"
  - "f1-preparacion-ejecucion"
  - "dds-skill-auditor"
  - "backend-architect"
---

# Regla Arquitectónica Obligatoria — `FAS-002` (Go Backend First · Nivel 2 Extraction-Ready)

> **"Despliegue unificado, acoplamiento cero."**  
> Todo backend Go diseñado en **`Fase 1`** o implementado en **`First Go`** **DEBE** cumplir esta arquitectura desde el primer módulo. La extracción a microservicios se difiere hasta que métricas reales la justifiquen (`L3_MICROSERVICE`).

## 1. Estructura Canónica de Repositorio y Módulo

```text
cmd/server/                         # Composition Root (wiring único de módulos)
internal/
├── platform/                       # Infraestructura transversal sin negocio (database, messaging, observability, security)
└── modules/
    └── <module_id>/                # ^[a-z][a-z0-9_]{2,31}$
        ├── public/                 # Frontera contractual pública (interfaces, DTOs puros, eventos, errores)
        ├── domain/                 # Entidades, VOs, agregados, invariantes (Go stdlib only)
        ├── application/
        │   ├── commands/           # Mutaciones de estado (1 archivo por CU de escritura)
        │   ├── queries/            # Consultas (1 archivo por CU de lectura)
        │   └── ports/              # Puertos inbound/outbound (interfaces)
        └── adapters/
            ├── inbound/            # HTTP/gRPC/CLI handlers, fachada contrato local, listeners
            └── outbound/           # Repos PostgreSQL (schema propio), Redis, Outbox, clientes <otro>/public
tests/
└── arch/                           # Suite de pruebas arquitectónicas automatizadas en CI
```

## 2. Reglas Normativas Obligatorias (`R-01` .. `R-12` — RFC 2119)

| ID | Nivel | Regla exacta (alineada 1:1 con `FAS-002` §5.3) | Verificación |
| :---: | :---: | :--- | :--- |
| **`R-01`** | `DEBE` | Cada módulo encapsula su lógica en `domain/`, `application/{commands,queries,ports}` y `adapters/{inbound,outbound}`, exponiendo a otros únicamente `public/`. | `validate-fas002.mjs` (`ERR_MISSING_LAYER`) |
| **`R-02`** | `DEBE` | Todo `CU` y `RF` asignado a un módulo se implementa como `command` o `query` trazable por `CU-XXX` / `RF-XXX` (`^RF-[0-9]{2,4}$`). | `validate-fas002.mjs` (`ERR_MISSING_RF_TRACE` / `ERR_INVALID_RF_ID`) |
| **`R-03`** | `DEBE` | Toda comunicación síncrona entre módulos recibe `context.Context` como primer parámetro y usa exclusivamente DTOs de `public/`. | `validate-fas002.mjs` (`ERR_MISSING_CTX`) |
| **`R-04`** | `DEBE` | Cada módulo con persistencia es propietario exclusivo de un `db_schema` PostgreSQL (`db_schema == module_id`, `^[a-z][a-z0-9_]{2,31}$`, prohibidos `public`, `shared`, `common`) y sus migraciones en `adapters/outbound/postgres/migrations/`. | `validate-fas002.mjs` (`ERR_PUBLIC_DB_SCHEMA`) |
| **`R-05`** | `DEBE` | El repositorio incluye pruebas automatizadas en `tests/arch/` verificando dependencias hexagonales y aislamiento en CI. | `validate-fas002.mjs --repo` (`ERR_MISSING_TESTS_ARCH`) |
| **`R-06`** | `NO DEBE` | Ningún módulo ejecuta SQL (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `JOIN`) sobre tablas del `db_schema` de otro módulo. | Revisión / `tests/arch/` |
| **`R-07`** | `NO DEBE` | `domain/` no importa librerías de BD (`database/sql`, `pgx`, ORMs), HTTP (`net/http`, `gin`, `fiber`, `echo`), ni paquetes `adapters/`, `application/` o `platform/`. | `validate-fas002.mjs` (`ERR_DOMAIN_INFRA_IMPORT`) |
| **`R-08`** | `NO DEBE` | Ningún módulo importa `domain/`, `application/` ni `adapters/` de otro módulo; solo `<otro_modulo>/public`. | `validate-fas002.mjs` (`ERR_CROSS_MODULE_INTERNAL_IMPORT`) |
| **`R-09`** | `NO DEBE` | El grafo `outbound_dependencies` entre módulos no contiene ciclos (`A -> B -> A` ni `A -> A`). | `validate-fas002.mjs` (`ERR_DAG_CYCLE`) |
| **`R-10`** | `NO DEBE` | Un contrato `public/` o frontera satélite no expone entidades internas de dominio, tags `gorm:` / `db:` / `sql:` ni memoria compartida (`cgo`/FFI sin ADR; solo `grpc`, `http_rest`, `mcp`, `cli_stdio`). | `validate-fas002.mjs` (`ERR_PUBLIC_DB_TAG` / `ERR_SHARED_MEMORY`) |
| **`R-11`** | `DEBERÍA` | Operaciones multi-módulo sin respuesta inmediata usan Eventos de Integración (`<module_id>.<evento>.v<N>`) con patrón Outbox transaccional (`<db_schema>.outbox_events`), idempotencia y DLQ. | Revisión / `validate-fas002.mjs` (`ERR_INVALID_EVENT_NAME`) |
| **`R-12`** | `PUEDE` | En `L1_ENCAPSULATED` y `L2_EXTRACTION_READY` se puede compartir instancia física PostgreSQL manteniendo esquemas y permisos aislados. | Operación / ADR |

## 3. Enums, Límites Cuantitativos y Ambigüedad Cero

- **`maturity_level`:** `L1_ENCAPSULATED` | **`L2_EXTRACTION_READY`** *(default)* | `L3_MICROSERVICE` *(estados operativos: `EXTRACTION_IN_PROGRESS`, `ARCH_VIOLATION`)*
- **`transport_mode`:** **`in_process`** *(default en L1/L2; **prohibido en `L3_MICROSERVICE`**)* | `http_rest` | `grpc` | `async_event`
- **`module_id` / `db_schema`:** `^[a-z][a-z0-9_]{2,31}$` (únicos; `db_schema == module_id`; prohibidos `"public"`, `"shared"`, `"common"`)
- **`contract_version`:** `^v[1-9][0-9]*$` *(default `v1`)*
- **`event_name`:** `^[a-z][a-z0-9_]{2,31}\.[a-z][a-z0-9_]*\.v[1-9][0-9]*$` *(idempotencia + DLQ)*
- **`timeout_ms`:** entero `[100, 30000]` *(default `3000`, recomendado `1000..3000`)*
- **Satélites (`Python`/`Rust`):** estrictamente detrás de un puerto Go en `adapters/outbound/` con `adr_ref` y protocolo explícito (`grpc`, `http_rest`, `mcp`, `cli_stdio`); prohibido `domain/`/`db_schema` propio o `cgo`/FFI sin ADR.
- **Disparadores obligatorios de `ADR-XXX` (`FAS-002-INJ` §5):** (1) satélite `Python`/`Rust`, (2) router HTTP distinto de `net/http` (`Go 1.22+`), (3) broker Outbox externo (`NATS`/`RabbitMQ`/`Kafka`), (4) transición `L2 → L3` (picos CPU/mem `> 3x`, autonomía de despliegue o SLA incompatible).
- **Compuertas bloqueantes de `F1-E-17` (`ARCH_VIOLATION`):** `F1-PRO-03/05/06` (`/dds-skill-auditor` + integridad `PK-V5 ↔ Lt-V5`), `F1-PRO-07` (`validate-f1.mjs`) y `F1-PRO-09` (`validate-fas002.mjs` + `tests/arch/`).
- **Cardinalidades duras:** `rf_ids >= 1` (`^RF-[0-9]{2,4}$`), `use_cases` en `1..50` (`command` | `query`), métodos por interfaz pública en `0..20` (ISP), profundidad síncrona inter-módulo `<= 3` saltos.
- **Anti-patrón prohibido:** prohibido crear paquetes `shared/domain` con entidades de negocio cruzadas.
- **Fallback HTTP por defecto (§5.4):** `net/http` estándar de Go (`1.22+`) en `adapters/inbound/http` hasta definir otro estándar de router en `ADR-001`.
- **Fallback síncrono vs asíncrono (§5.4):** llamada síncrona vía `public/` para consultas (`query`) y evento Outbox para reacciones a comandos (`command`).

## 4. Integración Automática y Regla Transversal Documental (`R-DOC-FAS002`)

**Regla primordial:** **TODO artefacto documental** que se construya para el sistema (no solo el código ni solo `F1-ART-04`/`F1-ART-06`) **DEBE** redactarse y estructurarse bajo el enfoque de **`FAS-002`** (*Bounded Contexts*, `module_id`, separación `command`/`query`, frontera `public/`, `db_schema` aislado, `context.Context`, eventos Outbox y `L2_EXTRACTION_READY`).

| Artefacto documental | Cómo debe alinearse obligatoriamente a `FAS-002` |
| :--- | :--- |
| **`F1-ART-01` (Inventario)** | Agrupa cada funcionalidad por `module_id` (*Bounded Context*), evitando módulos `core`/`shared` gigantes. |
| **`F1-ART-02` (Funciones/Subfunciones)** | Clasifica cada `RF`/`CU` como `command` (escritura) o `query` (lectura), listando `inbound_port` y `outbound_ports`. |
| **`F1-ART-03` (Lenguajes)** | Trata `Python`/`Rust` únicamente como adaptadores `outbound/` detrás de un puerto Go; nunca dueños de `domain/` ni `db_schema`. |
| **`F1-ART-04` (Módulos)** | `module_spec` exacto con `public/`, `domain/`, `application/{commands,queries,ports}`, `adapters/{inbound,outbound}`, `tests/arch/` y DAG acíclico. |
| **`F1-ART-05` (Ejecución)** | Traza cada flujo en la secuencia hexagonal real (`inbound` → `app/CU` → `outbound/port` → `public/` de otro módulo → `db_schema` / Outbox). |
| **`F1-ART-06` (Contratos)** | Define interfaces `public/` versionadas (`^v[1-9][0-9]*$`), `context.Context`, DTOs sin tags `db:`/`gorm:`, `timeout_ms [100, 30000]` y eventos `async_event`. |
| **`F1-ART-07` (Datos y estados)** | Asigna propiedad exclusiva de tablas por `db_schema != "public"` y prohíbe `JOIN` o escrituras SQL cruzadas entre módulos. |
| **`F1-ART-08` (ADRs)** | Documenta `net/http` (fallback `Go 1.22+`) u otro router, broker Outbox, satélites `Python`/`Rust` y cualquier transición `L2 → L3`. |
| **`F1-ART-09` (Plan `First Go`)** | Ordena la implementación por módulos DAG empezando por `cmd/server`, `internal/platform/`, `tests/arch/` y contratos `public/`. |
| **`F1-ART-10` (Pruebas y DoD)** | Incluye unit tests de `domain/` sin BD, contract tests de `public/`, checks de `tests/arch/` y `validate-fas002.mjs`. |

1. **`Fase 1` (`/f1-preparacion-ejecucion`):** aplica **`R-DOC-FAS002`** a los **10 artefactos (`F1-ART-01..F1-ART-10`)** y exige **`/go-hexagonal-auditor`** en `F1-G3` y `F1-G5`.
2. **Auditoría DDS (`/dds-skill-auditor`):** toda skill, subagente o documento que produzca artefactos para el backend Go debe declarar alineación con **`FAS-002`** y aprobar `validate-fas002.mjs` cuando aplique.
3. **`First Go`:** todo módulo nuevo nace bajo esta anatomía y bloquea merge ante `ARCH_VIOLATION`.

## 5. Protocolo Obligatorio para Crear Cada Nuevo Módulo Hexagonal

Todo módulo nuevo (en documentación `Fase 1` o código `First Go`) se proyecta a crecimiento futuro y **DEBE** seguir estos 6 pasos en orden:

1. **Declarar *Bounded Context*:** definir `module_id` (`^[a-z][a-z0-9_]{2,31}$`), `maturity_level: "L2_EXTRACTION_READY"` y `rf_ids` (`^RF-[0-9]{2,4}$`). Prohibido crear `core` o `shared/domain`.
2. **Separar `command` vs `query`:** mapear cada `CU` a `application/commands/` (mutación) o `application/queries/` (lectura); prohibido mezclar en un solo `Service`.
3. **Aislar el núcleo (`domain/`):** escribir entidades, *Value Objects*, agregados e invariantes usando **solo stdlib de Go** (cero BD, HTTP, ORMs, `adapters/`, `application/` ni `platform/`).
4. **Definir puertos y frontera `public/`:** crear interfaces en `application/ports/` y exponer en `public/` únicamente contratos versionados (`^v[1-9][0-9]*$`) con `context.Context`, DTOs puros (cero tags `db:`/`gorm:`), máx. `20` métodos ISP y `timeout_ms` en `[100, 30000]`.
5. **Aislar persistencia e integración (`adapters/`):** asignar `db_schema` propio (`!= "public"`), prohibir SQL cruzado, cablear clientes hacia `<otro>/public` en `adapters/outbound/` y emitir eventos vía Outbox (`async_event`).
6. **Bloquear con pruebas y auditoría:** añadir reglas en `tests/arch/` y ejecutar `validate-fas002.mjs` (`APROBADO`, cero `ARCH_VIOLATION`) antes de avanzar de gate o hacer merge.

## 6. Checklist Binario (`CHK-01` .. `CHK-06`)

- [ ] `CHK-01` (`R-01`, `R-08`): Capas canónicas completas y cero imports internos entre módulos.
- [ ] `CHK-02` (`R-02`): Todos los `CU` y `RF` mapeados 1:1 en `application/commands/` o `application/queries/`.
- [ ] `CHK-03` (`R-03`, `R-10`): `public/` recibe `context.Context` y solo usa DTOs sin tags `db:` / `gorm:`.
- [ ] `CHK-04` (`R-04`, `R-06`): `db_schema` propio distinto de `"public"` y cero SQL cruzado.
- [ ] `CHK-05` (`R-05`, `R-07`, `R-09`): `domain/` sin infraestructura/platform, DAG acíclico y `tests/arch/` presente en repo.
- [ ] `CHK-06` (Ambigüedad cero): Sin `shared/domain`, límites cuantitativos cumplidos y `L3_MICROSERVICE != in_process`.
