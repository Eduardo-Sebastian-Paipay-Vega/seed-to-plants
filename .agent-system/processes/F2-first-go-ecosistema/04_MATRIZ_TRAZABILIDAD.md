---
id: "DDS-F2-GEN-TRZ"
titulo: "Matriz de trazabilidad e incorporación — Ecosistema F2-FIRSTGO"
version: "1.0.0"
estado: "APROBADO CON OBSERVACIONES"
fecha: "2026-12-26"
---

# 04 — Matriz de trazabilidad

La matriz de incorporación se calculó automáticamente leyendo los identificadores `REG-NNN` (incluidos rangos `REG-017…022`) presentes en cada `SKILL.md`, cada `agent.yaml` y `ORQUESTADOR.md`. La forma verificable de cada regla está escrita dentro del artefacto, no solo su identificador.

## 1. NEC → CAP → artefacto

| NEC | CAP | Artefacto(s) |
| --- | --- | --- |
| NEC-001 | CAP-001 | `f2-validar-handoff-f1`, `AGT-F2-HANDOFF-VALIDATOR-001`, `dds-f2-plan-lint handoff` |
| NEC-002 | CAP-002 | `f2-blueprint-modulo-11d` (usada por `AGT-F2-PLANNER-001`) |
| NEC-003 | CAP-003, CAP-004, CAP-021, CAP-023 | `f2-generar-plan-implementacion`, `AGT-F2-PLANNER-001`, `dds-f2-plan-lint dag/lint` |
| NEC-004 | CAP-005, CAP-018 | `f2-estandar-monolito-hexagonal-go`, `AGT-F2-ARCH-REVIEW-001` |
| NEC-005 | CAP-006 | `f2-gobernanza-poliglota` |
| NEC-006 | CAP-008, CAP-022 | `f2-ola-w0-fundacion`, `AGT-F2-IMPL-PLATFORM-001`, `tools/reference/tests_arch` |
| NEC-007 | CAP-009 | `f2-ola-w1-contratos-public`, `AGT-F2-IMPL-CONTRACTS-001` |
| NEC-008 | CAP-010…014 | `f2-capa-domain`, `f2-capa-application`, `f2-capa-outbound`, `f2-capa-inbound`, `AGT-F2-IMPL-MODULE-001` |
| NEC-009 | CAP-015 | `f2-ola-w4-integracion-cierre`, `AGT-F2-IMPL-INTEGRATOR-001` |
| NEC-010 | CAP-016 | `f2-seguridad-por-diseno`, `AGT-F2-SECURITY-REVIEW-001` |
| NEC-011 | CAP-017 | `f2-validacion-y-dod`, `AGT-F2-QA-001` |
| NEC-012 | CAP-016, CAP-018 | `AGT-F2-ARCH-REVIEW-001`, `AGT-F2-SECURITY-REVIEW-001` |
| NEC-013 | CAP-019 | `f2-auditoria-flujo-loop`, `AGT-F2-FLOW-AUDITOR-001` |
| NEC-014 | CAP-020 | `orchestrator/ORQUESTADOR.md` |
| NEC-015 | CAP-007 | `f2-decision-evolucion-l3` |

## 2. Matriz de incorporación REG → artefacto

| REG | Enunciado corto | Fuerza | Incorporada en | Estado |
| --- | --- | --- | --- | --- |
| REG-001 | Cada módulo encapsula su lógica en `domain/`, `application/` y `adapters/` y expone a o… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, f2-capa-domain, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion | INCORPORADA |
| REG-002 | Cada `CU`/`RF` del módulo se implementa como **1 archivo** en `application/commands/` (… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, f2-capa-application, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-003 | Toda comunicación síncrona entre módulos recibe `ctx context.Context` como **primer** p… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-CONTRACTS-001, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion, f2-ola-w1-contratos-public | INCORPORADA |
| REG-004 | Todo módulo con persistencia es propietario exclusivo de un `db_schema` y de sus migrac… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, f2-capa-outbound, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-005 | El repositorio incluye `tests/arch/` que verifica la regla de dependencia hexagonal y e… | OBL | AGT-F2-IMPL-PLATFORM-001, AGT-F2-QA-001, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion, f2-validacion-y-dod | INCORPORADA |
| REG-006 | Ningún módulo ejecuta `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `JOIN` sobre tablas de ot… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-outbound, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion, f2-seguridad-por-diseno | INCORPORADA |
| REG-007 | `domain/` no importa `database/sql`, `pgx`, ORMs, `net/http`, `gin`, `fiber`, `echo`, n… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, f2-capa-domain, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion | INCORPORADA |
| REG-008 | Ningún módulo importa `domain/`, `application/` ni `adapters/` de otro módulo; solo `<o… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-INTEGRATOR-001, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion, f2-ola-w4-integracion-cierre | INCORPORADA |
| REG-009 | El grafo de dependencias entre módulos no contiene ciclos (0 ciclos). | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion | INCORPORADA |
| REG-010 | Un contrato `public/` no expone entidades de dominio ni structs con etiquetas de persis… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-CONTRACTS-001, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion, f2-ola-w1-contratos-public | INCORPORADA |
| REG-011 | Operaciones que afectan a varios módulos sin respuesta inmediata se comunican por Event… | REC | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, f2-capa-application, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-012 | En `L1_ENCAPSULATED` y `L2_EXTRACTION_READY` los módulos pueden compartir la misma inst… | OPC | AGT-F2-ARCH-REVIEW-001, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-013 | Imports externos hacia un módulo: mínimo 0, recomendado 1, **máximo duro 1** (solo `pub… | OBL | AGT-F2-ARCH-REVIEW-001, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-014 | Profundidad de llamadas síncronas entre módulos: recomendado 1..2, **máximo duro 3** sa… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-IMPL-MODULE-001, f2-blueprint-modulo-11d, f2-capa-application, f2-estandar-monolito-hexagonal-go, f2-ola-w4-integracion-cierre | INCORPORADA |
| REG-015 | `timeout_ms`: entero en **100..30000**, por defecto **3000**, recomendado 1000..3000, p… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-IMPL-MODULE-001, f2-capa-application, f2-capa-inbound, f2-capa-outbound, f2-estandar-monolito-hexagonal-go, f2-ola-w4-integracion-cierre | INCORPORADA |
| REG-016 | Métodos por interfaz pública: mínimo 1, recomendado 3..8, **máximo duro 20**; exceso → … | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-CONTRACTS-001, f2-estandar-monolito-hexagonal-go, f2-ola-w1-contratos-public | INCORPORADA |
| REG-017 | `module_id` cumple `^[a-z][a-z0-9_]{2,31}$`, es único e inmutable. | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-018 | `db_schema` cumple `^[a-z][a-z0-9_]{2,31}$`, es único, por defecto igual a `module_id` … | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-HANDOFF-VALIDATOR-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-capa-outbound, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion, f2-validar-handoff-f1 | INCORPORADA |
| REG-019 | `contract_version` cumple `^v[1-9][0-9]*$`, por defecto `v1`; incremento mayor ante *br… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-CONTRACTS-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-estandar-monolito-hexagonal-go, f2-ola-w1-contratos-public | INCORPORADA |
| REG-020 | `maturity_level` ∈ {`L1_ENCAPSULATED`, `L2_EXTRACTION_READY`, `L3_MICROSERVICE`}; por d… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-021 | `transport_mode` ∈ {`in_process`, `http_rest`, `grpc`, `async_event`}, por defecto `in_… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-decision-evolucion-l3, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-022 | `rf_ids` con `^RF-[0-9]{2,4}$` y mínimo 1; `use_cases` 1..50 por módulo con `cu_id`, `t… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-023 | Cardinalidades: `domain/` 1..1, `application/` 1..1, `adapters/inbound/` 1..N (al menos… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, f2-capa-domain, f2-capa-inbound, f2-estandar-monolito-hexagonal-go, f2-generar-plan-implementacion | INCORPORADA |
| REG-024 | `cmd/server/main.go` es el *Composition Root* y el **único** lugar que cablea módulos. | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-IMPL-PLATFORM-001, f2-capa-inbound, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion, f2-ola-w4-integracion-cierre | INCORPORADA |
| REG-025 | `internal/platform/` solo contiene infraestructura técnica (`database`, `messaging`, `o… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-PLATFORM-001, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion | INCORPORADA |
| REG-026 | Si no se indica modo de comunicación: `query` → llamada síncrona vía `public/` con `ctx… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-capa-application, f2-estandar-monolito-hexagonal-go, f2-ola-w1-contratos-public | INCORPORADA |
| REG-027 | Si no hay estándar de router: usar `net/http` estándar (Go 1.22+) en `adapters/inbound/… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, AGT-F2-IMPL-PLATFORM-001, f2-capa-inbound, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion | INCORPORADA |
| REG-028 | Ante duda sobre si dos conceptos pertenecen a un mismo *Bounded Context*, detenerse y v… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-029 | El puerto de salida hacia otro módulo se define en `application/ports/` del **consumido… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-MODULE-001, f2-capa-application, f2-capa-domain, f2-capa-outbound, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion | INCORPORADA |
| REG-030 | Los errores internos se mapean a errores contractuales de `public/errors.go`; nunca se … | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-CONTRACTS-001, AGT-F2-IMPL-MODULE-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-inbound, f2-capa-outbound, f2-estandar-monolito-hexagonal-go, f2-ola-w1-contratos-public, f2-seguridad-por-diseno | INCORPORADA |
| REG-031 | Flujo inter-módulo de 7 pasos: (1) inbound valida/autentica y mapea a comando; (2) CU i… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-IMPL-MODULE-001, AGT-F2-IMPL-PLATFORM-001, f2-capa-application, f2-capa-outbound, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion, f2-ola-w4-integracion-cierre | INCORPORADA |
| REG-032 | Estados de madurez: `L1_ENCAPSULATED` → `L2_EXTRACTION_READY` → `EXTRACTION_IN_PROGRESS… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-IMPL-PLATFORM-001, f2-decision-evolucion-l3, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion | INCORPORADA |
| REG-033 | Extraer a microservicio solo si se cumple ≥1 criterio medible (escalado independiente, … | OBL | AGT-F2-IMPL-INTEGRATOR-001, f2-decision-evolucion-l3, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-034 | Árbol de nivel: sin múltiples dominios y ≤10 RF → Nivel 0; necesidad medible de escalad… | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-PLANNER-001, f2-decision-evolucion-l3, f2-estandar-monolito-hexagonal-go, f2-generar-plan-implementacion | INCORPORADA |
| REG-036 | Go es dueño del flujo de control, estado, reglas de negocio, APIs, acceso a PostgreSQL … | OBL | f2-gobernanza-poliglota | INCORPORADA |
| REG-037 | Si una tarea no requiere librerías exclusivas de ML (Python) ni aislamiento de segurida… | OBL | AGT-F2-PLANNER-001, f2-gobernanza-poliglota | INCORPORADA |
| REG-038 | Python y Rust no se conectan a la base de datos principal (PostgreSQL) ni alteran estad… | OBL | AGT-F2-SECURITY-REVIEW-001, f2-capa-outbound, f2-gobernanza-poliglota, f2-seguridad-por-diseno | INCORPORADA |
| REG-039 | Antes de crear un componente Python o Rust existe un ADR que justifica por qué Go no ba… | OBL | f2-gobernanza-poliglota, orchestrator | INCORPORADA |
| REG-040 | Go↔Python vía gRPC (preferido), HTTP/JSON (FastAPI, prototipo) o MCP; Python *stateless… | OBL | f2-gobernanza-poliglota | INCORPORADA |
| REG-041 | Go↔Rust vía binario CLI (stdin/stdout JSON/Protobuf) o gRPC si es *daemon*; evitar `cgo… | OBL | f2-gobernanza-poliglota | INCORPORADA |
| REG-043 | Python solo se introduce cuando llamadas directas a LLM desde Go no bastan y se necesit… | OBL | f2-decision-evolucion-l3, f2-gobernanza-poliglota | INCORPORADA |
| REG-044 | Rust solo se introduce para sandbox de código no confiable o cuando *profiling*/benchma… | OBL | f2-decision-evolucion-l3, f2-gobernanza-poliglota | INCORPORADA |
| REG-045 | No se inicializan repositorios ni servicios en los tres lenguajes desde el día 1. | OBL | f2-gobernanza-poliglota | INCORPORADA |
| REG-046 | Rust no construye CRUDs, APIs de negocio ni llama a LLMs; Python no gestiona lógica de … | OBL | f2-gobernanza-poliglota | INCORPORADA |
| REG-047 | Dos capacidades que requieren transacciones ACID locales juntas y comparten lenguaje ub… | OBL | AGT-F2-PLANNER-001, f2-blueprint-modulo-11d | INCORPORADA |
| REG-048 | Un submódulo comparte `db_schema` y transacción local del padre, **no** tiene `public/`… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-capa-application, f2-capa-domain | INCORPORADA |
| REG-049 | Todo módulo expone obligatoriamente un `public/` versionado (`v1`). (Resuelve CON-001.) | OBL | AGT-F2-ARCH-REVIEW-001, AGT-F2-IMPL-CONTRACTS-001, f2-estandar-monolito-hexagonal-go, f2-ola-w0-fundacion, f2-ola-w1-contratos-public | INCORPORADA |
| REG-050 | Ningún desarrollador ni agente genera código sin las 11 dimensiones del blueprint defin… | OBL | AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, orchestrator | INCORPORADA |
| REG-051 | El blueprint define: D1 funcionalidades (`RF`/`CU` clasificados), D2 funciones internas… | OBL | AGT-F2-PLANNER-001, f2-blueprint-modulo-11d | INCORPORADA |
| REG-052 | El blueprint sigue la plantilla `module_blueprint` (`module_id`, `maturity_level`, `lan… | OBL | AGT-F2-PLANNER-001, f2-blueprint-modulo-11d | INCORPORADA |
| REG-053 | El grafo de dependencias entre funciones internas (`depends_on`) y entre casos de uso n… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-capa-domain | INCORPORADA |
| REG-054 | Orden de 8 pasos por módulo: 0 blueprint → 1 contratos `public/` → 2 scaffolding → 3 `d… | OBL | AGT-F2-PLANNER-001, f2-blueprint-modulo-11d | INCORPORADA |
| REG-055 | Los eventos de integración se nombran `<modulo>.<evento>.v<N>` (p. ej. `inventory.stock… | OBL | AGT-F2-IMPL-CONTRACTS-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-ola-w1-contratos-public | INCORPORADA |
| REG-056 | `public/` contiene `contract.go` (interfaz versionada, p. ej. `InventoryContractV1`), `… | OBL | AGT-F2-IMPL-CONTRACTS-001, f2-ola-w1-contratos-public | INCORPORADA |
| REG-057 | Los *Value Objects* validan sus invariantes al construirse (p. ej. `Email`, `Money`, `P… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-domain, f2-seguridad-por-diseno | INCORPORADA |
| REG-058 | La autorización de negocio (RBAC y a nivel de objeto/BOLA, *ownership*) se valida en `a… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-application, f2-seguridad-por-diseno | INCORPORADA |
| REG-059 | Se crea el esquema dedicado (`CREATE SCHEMA <modulo>;`) con migraciones independientes … | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-IMPL-PLATFORM-001, f2-capa-outbound, f2-ola-w0-fundacion | INCORPORADA |
| REG-060 | Si el módulo publica eventos, la tabla `outbox_events` vive dentro de su propio esquema. | OBL | AGT-F2-IMPL-MODULE-001, f2-capa-outbound | INCORPORADA |
| REG-061 | Los repositorios en `adapters/outbound/postgres/` usan 100 % consultas parametrizadas (… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-outbound, f2-ola-w0-fundacion, f2-seguridad-por-diseno | INCORPORADA |
| REG-062 | Si el módulo consume otro, existe `adapters/outbound/<otro>_client/` que traduce el pue… | OBL | AGT-F2-IMPL-MODULE-001, f2-capa-outbound | INCORPORADA |
| REG-063 | Un satélite Python/Rust se encapsula como adaptador outbound con `timeout_ms` y validac… | OBL | AGT-F2-IMPL-MODULE-001, f2-capa-outbound, f2-gobernanza-poliglota | INCORPORADA |
| REG-064 | `adapters/inbound/local_facade.go` implementa la interfaz de `public/contract.go` deleg… | OBL | AGT-F2-IMPL-MODULE-001, f2-capa-inbound | INCORPORADA |
| REG-065 | Los handlers `http/` (o `grpc/`) validan sintaxis y tamaño de payload, extraen identida… | OBL | AGT-F2-IMPL-MODULE-001, f2-capa-inbound | INCORPORADA |
| REG-066 | Los consumidores de eventos en `adapters/inbound/events/` aplican control de idempotenc… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-inbound, f2-capa-outbound, f2-seguridad-por-diseno | INCORPORADA |
| REG-067 | El composition root instancia repositorios, adaptadores, CU y fachadas, inyecta depende… | OBL | AGT-F2-IMPL-INTEGRATOR-001, f2-ola-w4-integracion-cierre | INCORPORADA |
| REG-068 | No existen `FOREIGN KEY` entre esquemas; las referencias a entidades ajenas se guardan … | OBL | AGT-F2-IMPL-MODULE-001, f2-capa-outbound, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-069 | Reportes y consultas combinadas se resuelven por composición vía `public/` o proyeccion… | OBL | AGT-F2-IMPL-MODULE-001, f2-capa-outbound, f2-estandar-monolito-hexagonal-go | INCORPORADA |
| REG-070 | Cada módulo tiene rol `role_<modulo>` con permisos solo sobre su `db_schema` y `REVOKE … | OBL | AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-IMPL-MODULE-001, AGT-F2-IMPL-PLATFORM-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-outbound, f2-ola-w0-fundacion, f2-ola-w4-integracion-cierre, f2-seguridad-por-diseno | INCORPORADA |
| REG-071 | Inbound HTTP/gRPC: validación estricta de esquema, límite de tamaño de body, *rate limi… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-inbound, f2-seguridad-por-diseno | INCORPORADA |
| REG-072 | La autenticación (JWT/OAuth2/mTLS) ocurre en `platform/security` e inyecta `ActorContex… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-IMPL-PLATFORM-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-application, f2-capa-inbound, f2-ola-w0-fundacion, f2-seguridad-por-diseno | INCORPORADA |
| REG-073 | Los DTOs de `public/` exponen solo campos mínimos; nunca hashes de contraseña, secretos… | OBL | AGT-F2-IMPL-CONTRACTS-001, AGT-F2-IMPL-MODULE-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-inbound, f2-ola-w1-contratos-public, f2-seguridad-por-diseno | INCORPORADA |
| REG-074 | Los eventos incluyen `event_id` y `correlation_id`, sus metadatos se firman/validan y s… | OBL | AGT-F2-IMPL-CONTRACTS-001, AGT-F2-IMPL-MODULE-001, AGT-F2-IMPL-PLATFORM-001, AGT-F2-SECURITY-REVIEW-001, f2-capa-inbound, f2-ola-w0-fundacion, f2-ola-w1-contratos-public, f2-seguridad-por-diseno | INCORPORADA |
| REG-075 | Los logs estructurados enmascaran PII y secretos; los comandos críticos generan auditor… | OBL | AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-IMPL-PLATFORM-001, AGT-F2-SECURITY-REVIEW-001, f2-ola-w0-fundacion, f2-ola-w4-integracion-cierre, f2-seguridad-por-diseno | INCORPORADA |
| REG-076 | Ningún secreto está en el código; credenciales y claves llegan solo por variables de en… | OBL | AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-IMPL-PLATFORM-001, AGT-F2-SECURITY-REVIEW-001, f2-ola-w0-fundacion, f2-ola-w4-integracion-cierre, f2-seguridad-por-diseno | INCORPORADA |
| REG-077 | Los satélites nunca reciben credenciales de la BD principal; el código no confiable se … | OBL | AGT-F2-SECURITY-REVIEW-001, f2-capa-outbound, f2-gobernanza-poliglota, f2-seguridad-por-diseno | INCORPORADA |
| REG-078 | Pruebas unitarias de `domain/` y `application/` en memoria con *mocks*/fakes de `ports/… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-QA-001, f2-blueprint-modulo-11d, f2-capa-application, f2-capa-domain, f2-validacion-y-dod | INCORPORADA |
| REG-079 | Pruebas de contrato de `public/`: compatibilidad hacia atrás de `v1`, serialización de … | OBL | AGT-F2-IMPL-CONTRACTS-001, AGT-F2-QA-001, f2-blueprint-modulo-11d, f2-capa-inbound, f2-ola-w1-contratos-public, f2-validacion-y-dod | INCORPORADA |
| REG-080 | Pruebas de integración de `adapters/outbound/postgres/` con migraciones reales sobre el… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-QA-001, f2-blueprint-modulo-11d, f2-capa-outbound, f2-validacion-y-dod | INCORPORADA |
| REG-081 | Pruebas de arquitectura: 0 imports ilegales entre módulos, 0 infraestructura en `domain… | OBL | AGT-F2-IMPL-PLATFORM-001, AGT-F2-QA-001, f2-blueprint-modulo-11d, f2-ola-w0-fundacion, f2-validacion-y-dod | INCORPORADA |
| REG-082 | Verificación de seguridad: SAST (`gosec`), comprobación de consultas parametrizadas y p… | OBL | AGT-F2-IMPL-PLATFORM-001, AGT-F2-QA-001, AGT-F2-SECURITY-REVIEW-001, f2-blueprint-modulo-11d, f2-ola-w0-fundacion, f2-seguridad-por-diseno, f2-validacion-y-dod | INCORPORADA |
| REG-083 | Un módulo está TERMINADO solo con el 100 % de: blueprint completo y trazado; estructura… | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-QA-001, f2-auditoria-flujo-loop, f2-blueprint-modulo-11d, f2-capa-inbound, f2-validacion-y-dod | INCORPORADA |
| REG-084 | No aplicar Nivel 2 a scripts desechables o micro-utilidades sin lógica de negocio (Nive… | REC | f2-decision-evolucion-l3 | INCORPORADA |
| REG-085 | Antes de emitir el plan se valida `handoff-first-go.yaml`: resultado `6/6 PASS` de `aud… | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-HANDOFF-VALIDATOR-001, AGT-F2-PLANNER-001, f2-auditoria-flujo-loop, f2-generar-plan-implementacion, f2-validar-handoff-f1 | INCORPORADA |
| REG-086 | Pre-flight: `F1-ART-05` con todos los RF asignados a módulo, DAG sin ciclos y `ADR-XXX`… | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-HANDOFF-VALIDATOR-001, f2-auditoria-flujo-loop, f2-validar-handoff-f1 | INCORPORADA |
| REG-087 | La implementación se divide en 5 olas secuenciales `W0..W4`; ninguna ola inicia hasta q… | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-PLANNER-001, f2-auditoria-flujo-loop, f2-generar-plan-implementacion, orchestrator | INCORPORADA |
| REG-088 | `W0` Fundación y Guardrails construye `go.mod`, `cmd/server/main.go` (esqueleto), `inte… | OBL | AGT-F2-IMPL-PLATFORM-001, AGT-F2-PLANNER-001, AGT-F2-QA-001, f2-generar-plan-implementacion, f2-ola-w0-fundacion, f2-validacion-y-dod | INCORPORADA |
| REG-089 | `W1` Contratos crea `internal/modules/<mod>/public/` para **todos** los módulos del DAG… | OBL | AGT-F2-IMPL-CONTRACTS-001, AGT-F2-PLANNER-001, AGT-F2-QA-001, f2-generar-plan-implementacion, f2-ola-w1-contratos-public, f2-validacion-y-dod | INCORPORADA |
| REG-090 | `W2` implementa por completo los módulos con `outbound_dependencies: []` (nivel 0) capa… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-PLANNER-001, AGT-F2-QA-001, f2-generar-plan-implementacion, f2-validacion-y-dod | INCORPORADA |
| REG-091 | `W3` construye los módulos de nivel `k = 1..N` en orden, con adaptadores hacia `<otro>/… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-PLANNER-001, AGT-F2-QA-001, f2-generar-plan-implementacion, f2-validacion-y-dod | INCORPORADA |
| REG-092 | `W4` hace el cableado final en `cmd/server/main.go`, pruebas E2E de flujos críticos, ob… | OBL | AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-PLANNER-001, AGT-F2-QA-001, f2-generar-plan-implementacion, f2-ola-w4-integracion-cierre, f2-validacion-y-dod | INCORPORADA |
| REG-093 | `W0` incluye `tests/arch/` operativo antes de autorizar cualquier código en `internal/m… | OBL | AGT-F2-IMPL-PLATFORM-001, AGT-F2-PLANNER-001, f2-generar-plan-implementacion, f2-ola-w0-fundacion | INCORPORADA |
| REG-094 | Cada `RF` de F1-ART-05 y cada `CU` de F1-ART-06 tiene trazabilidad explícita 1:1 en `rf… | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-PLANNER-001, f2-auditoria-flujo-loop, f2-generar-plan-implementacion | INCORPORADA |
| REG-095 | Los módulos se ejecutan por `dag_level` ascendente según el ordenamiento topológico. | OBL | AGT-F2-PLANNER-001, f2-generar-plan-implementacion | INCORPORADA |
| REG-096 | Dentro de cada módulo los WP siguen *Inside-Out*: A `domain` → B `application` → C `out… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-PLANNER-001, f2-capa-application, f2-capa-domain, f2-capa-inbound, f2-capa-outbound, f2-generar-plan-implementacion | INCORPORADA |
| REG-097 | Todos los WP de F2-FIRSTGO tienen `language_target: "go"`. | OBL | AGT-F2-PLANNER-001, f2-generar-plan-implementacion, f2-gobernanza-poliglota | INCORPORADA |
| REG-098 | Un WP no mezcla cambios de varios módulos ni capas de infraestructura con `domain/`. | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-PLANNER-001, f2-capa-application, f2-capa-domain, f2-capa-inbound, f2-capa-outbound, f2-generar-plan-implementacion | INCORPORADA |
| REG-099 | No inicia un módulo de nivel `k` si alguna dependencia (nivel `< k`) no tiene su `publi… | OBL | AGT-F2-IMPL-CONTRACTS-001, AGT-F2-IMPL-MODULE-001, AGT-F2-PLANNER-001, f2-generar-plan-implementacion, f2-ola-w1-contratos-public, orchestrator | INCORPORADA |
| REG-100 | No se introduce código Python ni Rust en el plan F2-FIRSTGO sin ADR aprobado que demues… | OBL | AGT-F2-PLANNER-001, f2-generar-plan-implementacion, f2-gobernanza-poliglota, orchestrator | INCORPORADA |
| REG-101 | No se marca un WP `DONE` sin ejecutar su `verification_cmd` y `go test ./tests/arch/...… | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-QA-001, f2-auditoria-flujo-loop, f2-generar-plan-implementacion, f2-validacion-y-dod | INCORPORADA |
| REG-102 | El plan se emite en `dds-f2-plan/` con `00_INDICE_PLAN_F2.md`, `implementation-plan.yam… | OBL | AGT-F2-PLANNER-001, f2-generar-plan-implementacion | INCORPORADA |
| REG-103 | Parámetros: `plan_id` `^PLN-F2-[0-9]{3}$`; `wave_id` ∈ W0..W4; `wp_id` `^WP-W[0-4]-[0-9… | OBL | AGT-F2-PLANNER-001, f2-generar-plan-implementacion | INCORPORADA |
| REG-104 | `implementation-plan.yaml` contiene `schema_version`, `plan_id`, `source_handoff{file, … | OBL | AGT-F2-PLANNER-001, f2-generar-plan-implementacion | INCORPORADA |
| REG-105 | Algoritmo: 1 validar sello; 2 Kahn sobre `outbound_dependencies` (ciclo → `ERR_CYCLIC_D… | OBL | AGT-F2-PLANNER-001, f2-generar-plan-implementacion | INCORPORADA |
| REG-106 | Máquina de estados WP: `LOCKED`→`READY` (dependencias `DONE` y ola activa) → `IN_PROGRE… | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-PLANNER-001, AGT-F2-QA-001, f2-auditoria-flujo-loop, f2-generar-plan-implementacion, f2-validacion-y-dod, orchestrator | INCORPORADA |
| REG-107 | CU por WP: mínimo 1 (en W2/W3), recomendado 1..3, **máximo duro 5**; exceso → dividir e… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-PLANNER-001, f2-capa-application, f2-generar-plan-implementacion | INCORPORADA |
| REG-108 | Módulos modificados por WP: exactamente 1 (excepto W4). | OBL | AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-PLANNER-001, f2-generar-plan-implementacion, f2-ola-w4-integracion-cierre | INCORPORADA |
| REG-109 | Cobertura de pruebas de `domain/` y `application/`: mínimo **80 %**, recomendado 90 %+;… | OBL | AGT-F2-IMPL-MODULE-001, AGT-F2-QA-001, f2-capa-application, f2-capa-domain, f2-generar-plan-implementacion, f2-validacion-y-dod | INCORPORADA |
| REG-110 | Ciclos en el DAG: 0; si hay → abortar generación y corregir F1-ART-05. | OBL | AGT-F2-HANDOFF-VALIDATOR-001, AGT-F2-PLANNER-001, f2-generar-plan-implementacion, f2-validar-handoff-f1 | INCORPORADA |
| REG-111 | Módulos en el mismo `dag_level` sin orden explícito se ordenan alfabéticamente por `mod… | OBL | AGT-F2-PLANNER-001, f2-generar-plan-implementacion | INCORPORADA |
| REG-112 | Un CU sin clasificar es `command` si muta estado o emite eventos; `query` si solo lee. | OBL | AGT-F2-HANDOFF-VALIDATOR-001, AGT-F2-PLANNER-001, f2-blueprint-modulo-11d, f2-capa-application, f2-generar-plan-implementacion, f2-validar-handoff-f1 | INCORPORADA |
| REG-113 | Si falta `verification_cmd`, se asigna `go test -race ./internal/modules/<module_id>/..… | OBL | AGT-F2-PLANNER-001, AGT-F2-QA-001, f2-generar-plan-implementacion, f2-validacion-y-dod | INCORPORADA |
| REG-114 | Si se sugiere Python o Rust para una tarea estándar se mantiene `language_target: "go"`… | OBL | AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-PLANNER-001, f2-generar-plan-implementacion, f2-gobernanza-poliglota, f2-ola-w4-integracion-cierre | INCORPORADA |
| REG-115 | Anti-patrones prohibidos: *Big Bang* sin W0; implementación por capas globales (p. ej. … | OBL | AGT-F2-PLANNER-001, f2-generar-plan-implementacion | INCORPORADA |
| REG-116 | El plan se acepta solo si cumple CHK-01…CHK-07 (sello, W0 primero, cobertura 1:1, DAG a… | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-PLANNER-001, f2-auditoria-flujo-loop, f2-generar-plan-implementacion | INCORPORADA |
| REG-117 | `W1` genera 1 WP por módulo con `public/{contract.go, dto.go, errors.go, events.go}`. (… | OBL | AGT-F2-IMPL-CONTRACTS-001, AGT-F2-PLANNER-001, f2-generar-plan-implementacion, f2-ola-w1-contratos-public | INCORPORADA |
| REG-118 | `W4` revisa todos los `ADR-XXX` y registra métricas base (latencia, CPU, memoria, error… | OBL | AGT-F2-IMPL-INTEGRATOR-001, AGT-F2-PLANNER-001, f2-decision-evolucion-l3, f2-generar-plan-implementacion, f2-ola-w4-integracion-cierre | INCORPORADA |
| REG-119 | El 100 % de `RF`, `CU` y `ADR-XXX` de F1 queda asignado a al menos un WP. | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-PLANNER-001, f2-auditoria-flujo-loop, f2-generar-plan-implementacion | INCORPORADA |
| REG-120 | El ecosistema cubre planificación **e** implementación de F2-FIRSTGO de inicio a fin (W… | OBL | AGT-F2-FLOW-AUDITOR-001, f2-auditoria-flujo-loop | INCORPORADA |
| REG-121 | Existe una skill y un subagente auditor final del flujo que opera **en bucle** (auditar… | OBL | AGT-F2-FLOW-AUDITOR-001, f2-auditoria-flujo-loop | INCORPORADA |
| REG-122 | La entrega son archivos `.md` (y `.yaml` de fichas) empaquetados en `.zip`. | OBL | Proceso de generación (zip) | FUERA DE ALCANCE |
| REG-123 | Las entradas de F2 son exactamente: `F1-ART-05` (PK implementación RF), `F1-ART-06` (PK… | OBL | AGT-F2-FLOW-AUDITOR-001, AGT-F2-HANDOFF-VALIDATOR-001, f2-auditoria-flujo-loop, f2-validar-handoff-f1 | INCORPORADA |

Resumen: 121 reglas; 120 incorporadas en ≥1 artefacto ejecutable; REG-122 (formato de entrega en zip) se cumple en el proceso de generación y no en un artefacto. Reglas obligatorias sin destino: **0**.

## 3. Resultados de verificación V-01…V-12

| ID | Verificación | Resultado | Evidencia |
| --- | --- | --- | --- |
| V-01 | Cobertura normativa | PASS | 118/118 OBL incorporadas (REG-122 cumplida por el proceso) — cálculo automático |
| V-02 | Trazabilidad inversa | PASS | Cada skill declara `Necesidades` y `REG`; cada `agent.yaml` tiene `incorporated_rules` no vacío |
| V-03 | No duplicación | PASS | Misiones distintas (§1); las reglas se definen una vez en la skill dueña y el resto las cita por ID y nombre de skill |
| V-04 | Dependencias acíclicas | PASS | Grafo de referencias entre skills sin ciclos (cálculo automático); dependencias de agentes HANDOFF→PLANNER→PLATFORM→CONTRACTS→MODULE→INTEGRATOR; revisores dependen solo de QA |
| V-05 | Privilegio mínimo | PASS | `read_only`/`review_only`/`test_only` con `write: false`; adaptadores de revisores sin Write/Edit (ARCH/SEC solo Read, Grep, Glob) |
| V-06 | Propiedad de archivos | PASS | Sin solape de rutas de escritura entre agentes de la misma fase; ledger solo del orquestador; una instancia por módulo |
| V-07 | Autocontención | PASS | Cada artefacto contiene sus reglas en forma verificable; referencias externas solo a skills por nombre y a herramientas incluidas |
| V-08 | Contratos completos | PASS | 16/16 skills con las 9 secciones; 10/10 fichas con los 25 campos (validación YAML automática) |
| V-09 | Límites exactos | PASS | 100..30000 / 3000 ms, 20 métodos, 1 import externo, 3 saltos, 80 % cobertura, 1..5 CU, 0..10 niveles y todas las regex presentes sin alteración |
| V-10 | Honestidad | PASS con observación | Herramientas declaradas por función; adaptadores con aviso de verificación de versión; `dds-f2-plan-lint` y `tests/arch` compilados y probados en este entorno (yaml.v3 obtenido del repositorio oficial de GitHub porque el proxy de módulos Go no era accesible) |
| V-11 | Riesgos | PASS | Toda skill tiene tabla de riesgos con condición de parada; todo agente tiene `stop_conditions` y `escalation_rules` |
| V-12 | Orquestación | PASS | `ORQUESTADOR.md` con matriz de delegación, orden (mermaid), gates, bucle de auditoría, anti-colisión y responsabilidades no delegables |
