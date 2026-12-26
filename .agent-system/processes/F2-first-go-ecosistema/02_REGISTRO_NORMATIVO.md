---
id: "DDS-F2-GEN-REG"
titulo: "Registro normativo atómico — Fase 2 (First Go)"
version: "1.0.0"
estado: "APROBADO CON OBSERVACIONES"
generado_por: "DDS-GEN-001 v1.0.0"
fecha: "2026-12-26"
---

# 02 — Registro normativo (E2 + E3)

**Convenciones.** Para evitar colisión de identificadores, las reglas de origen se citan con prefijo de documento: `FAS002/R-06`, `FAS003/R-06`, `SOP2/§5`, `POLY/Gate-2`. "Fase 2" se desambigua como **`F2-FIRSTGO`** (Fase 2 Backend First en Go de FAS-002/FAS-003) frente a **`POLI-FASE2`** (introducción de Python en DDS-POLY §4). Ver AMB-001. Fuerza: `OBL` obligatoria, `REC` recomendada, `OPC` opcional. `[INF]` = inferencia, nunca obligatoria por sí sola.

## 1. Reglas atómicas

### 1.1 Arquitectura y estándar del monolito (FAS-002 · IN-03)

| REG | Origen | Tipo | Enunciado verificable | Criterio de verificación | Ámbito | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| REG-001 | FAS002/R-01, CHK-01; SOP2/R-01 | ESTRUCTURA | Cada módulo encapsula su lógica en `domain/`, `application/` y `adapters/` y expone a otros módulos exclusivamente `public/`. | Inspección de árbol + `tests/arch` | Módulo Go | OBL |
| REG-002 | FAS002/R-02, CHK-02, §7.1 | DEBE | Cada `CU`/`RF` del módulo se implementa como **1 archivo** en `application/commands/` (muta estado) o `application/queries/` (solo lee), nombrado con su `CU-XXX` y trazado a `RF-XXX`; prohibido un `ManagerService`/servicio con N casos de uso. | Mapa `CU → archivo` 1:1 | Módulo Go | OBL |
| REG-003 | FAS002/R-03, CHK-03 | DEBE | Toda comunicación síncrona entre módulos recibe `ctx context.Context` como **primer** parámetro y usa solo DTOs definidos en `public/`. | AST de `public/contract.go` | Contratos | OBL |
| REG-004 | FAS002/R-04, CHK-04 | DEBE | Todo módulo con persistencia es propietario exclusivo de un `db_schema` y de sus migraciones SQL. | Carpeta de migraciones propia + esquema propio | BD | OBL |
| REG-005 | FAS002/R-05, CHK-05 | DEBE | El repositorio incluye `tests/arch/` que verifica la regla de dependencia hexagonal y el aislamiento entre módulos en **cada** ejecución de CI. | `go test ./tests/arch/...` en el pipeline | Repo | OBL |
| REG-006 | FAS002/R-06, §5.2; SOP2/§4.2 | NO_DEBE | Ningún módulo ejecuta `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `JOIN` sobre tablas de otro `db_schema` (0 tablas ajenas, máximo duro 0). | Grep SQL de `schema.` ajenos + rol PoLP | BD | OBL |
| REG-007 | FAS002/R-07, §5.2 | NO_DEBE | `domain/` no importa `database/sql`, `pgx`, ORMs, `net/http`, `gin`, `fiber`, `echo`, ni `adapters/` o `platform/`; solo biblioteca estándar (0 imports externos). | `tests/arch` (imports de `domain/`) | Dominio | OBL |
| REG-008 | FAS002/R-08 | NO_DEBE | Ningún módulo importa `domain/`, `application/` ni `adapters/` de otro módulo; solo `<otro>/public`. | `tests/arch` | Módulos | OBL |
| REG-009 | FAS002/R-09; FAS003 límites | NO_DEBE | El grafo de dependencias entre módulos no contiene ciclos (0 ciclos). | Kahn sobre imports / `outbound_dependencies` | Módulos | OBL |
| REG-010 | FAS002/R-10 | NO_DEBE | Un contrato `public/` no expone entidades de dominio ni structs con etiquetas de persistencia (`db:"..."`, `gorm:"..."`). | Grep de tags + imports de `domain` en `public/` | Contratos | OBL |
| REG-011 | FAS002/R-11, §7.1 | DEBERIA | Operaciones que afectan a varios módulos sin respuesta inmediata se comunican por Eventos de Integración con Outbox transaccional (no eventos en memoria sin persistencia). | Revisión de diseño | Comunicación | REC |
| REG-012 | FAS002/R-12 | PUEDE | En `L1_ENCAPSULATED` y `L2_EXTRACTION_READY` los módulos pueden compartir la misma instancia física de PostgreSQL si mantienen esquemas y permisos separados. | — | BD | OPC |
| REG-013 | FAS002/§5.2 | LIMITE | Imports externos hacia un módulo: mínimo 0, recomendado 1, **máximo duro 1** (solo `public/`). Exceso → fallo bloqueante de `tests/arch`. | `tests/arch` | Módulos | OBL |
| REG-014 | FAS002/§5.2, §7.2 | LIMITE | Profundidad de llamadas síncronas entre módulos: recomendado 1..2, **máximo duro 3** saltos; exceso (cascada de 4+) → refactorizar a eventos asíncronos. | Revisión de grafo de llamadas | Comunicación | OBL |
| REG-015 | FAS002/§3.4, §5.2 | LIMITE | `timeout_ms`: entero en **100..30000**, por defecto **3000**, recomendado 1000..3000, propagado y cancelado vía `context.Context`. | Validación del spec + `context.WithTimeout` | Contratos | OBL |
| REG-016 | FAS002/§3.4, §5.2 | LIMITE | Métodos por interfaz pública: mínimo 1, recomendado 3..8, **máximo duro 20**; exceso → dividir contrato (ISP). | Conteo de métodos | Contratos | OBL |
| REG-017 | FAS002/§3.4 | FORMATO | `module_id` cumple `^[a-z][a-z0-9_]{2,31}$`, es único e inmutable. | Regex | Spec | OBL |
| REG-018 | FAS002/§3.3–3.4, §5.4; SOP2/§4.2 | FORMATO | `db_schema` cumple `^[a-z][a-z0-9_]{2,31}$`, es único, por defecto igual a `module_id` y **nunca** `public`. | Regex + `!= public` | BD | OBL |
| REG-019 | FAS002/§3.4 | FORMATO | `contract_version` cumple `^v[1-9][0-9]*$`, por defecto `v1`; incremento mayor ante *breaking change*. | Regex | Contratos | OBL |
| REG-020 | FAS002/§3.4 | FORMATO | `maturity_level` ∈ {`L1_ENCAPSULATED`, `L2_EXTRACTION_READY`, `L3_MICROSERVICE`}; por defecto y objetivo en F2-FIRSTGO: `L2_EXTRACTION_READY`. | Enum | Spec | OBL |
| REG-021 | FAS002/§3.4 | FORMATO | `transport_mode` ∈ {`in_process`, `http_rest`, `grpc`, `async_event`}, por defecto `in_process`; si `L3_MICROSERVICE`, prohibido `in_process`. | Enum + regla cruzada | Spec | OBL |
| REG-022 | FAS002/§3.4 | FORMATO | `rf_ids` con `^RF-[0-9]{2,4}$` y mínimo 1; `use_cases` 1..50 por módulo con `cu_id`, `type` (`command`/`query`), `rf_ref`; `public_contracts` 0..20 métodos solo con primitivos o DTOs de `public/`; `outbound_dependencies` solo `<module_id>/public` de módulos registrados. | Validación del spec | Spec | OBL |
| REG-023 | FAS002/§3.3 | ESTRUCTURA | Cardinalidades: `domain/` 1..1, `application/` 1..1, `adapters/inbound/` 1..N (al menos fachada local o HTTP), `adapters/outbound/` 0..N (obligatorio si hay persistencia o integraciones). | Inspección de árbol | Módulo | OBL |
| REG-024 | FAS002/§3.1 | ESTRUCTURA | `cmd/server/main.go` es el *Composition Root* y el **único** lugar que cablea módulos. | Grep de constructores de módulos fuera de `cmd/server` | Repo | OBL |
| REG-025 | FAS002/§3.1, §7.2, CHK-06; SOP2/§4.1 | NO_DEBE | `internal/platform/` solo contiene infraestructura técnica (`database`, `messaging`, `observability`, `security`, `clock`, `config` [INF de FAS003 W0]) sin reglas de negocio; prohibido `shared/domain`, `core` o `shared` con entidades. | Inspección + `tests/arch` | Repo | OBL |
| REG-026 | FAS002/§5.4; SOP2/§4.1 | DEBE | Si no se indica modo de comunicación: `query` → llamada síncrona vía `public/` con `ctx` y `timeout_ms`; reacción a `command` → evento Outbox en la misma transacción local del emisor. | Revisión de diseño | Comunicación | OBL |
| REG-027 | FAS002/§5.4 | DEBE | Si no hay estándar de router: usar `net/http` estándar (Go 1.22+) en `adapters/inbound/http`. | `go.mod` + imports | Inbound | OBL |
| REG-028 | FAS002/§5.4 | DEBE | Ante duda sobre si dos conceptos pertenecen a un mismo *Bounded Context*, detenerse y validar límites antes de generar código; prohibido crear `core`/`shared` gigante. | Registro de decisión | Diseño | OBL |
| REG-029 | FAS002/§7.1; SOP2/Paso 4 | DEBE | El puerto de salida hacia otro módulo se define en `application/ports/` del **consumidor** con su propio lenguaje y un adaptador outbound lo traduce a `<otro>/public`; `domain/` nunca importa contratos ajenos. | `tests/arch` + revisión | Aplicación | OBL |
| REG-030 | FAS002/§7.1; SOP2/§5 | DEBE | Los errores internos se mapean a errores contractuales de `public/errors.go`; nunca se devuelven `pgx.ErrNoRows` ni errores SQL crudos al consumidor. | Pruebas de contrato | Contratos | OBL |
| REG-031 | FAS002/§4.1–4.2 | PROCEDIMIENTO | Flujo inter-módulo de 7 pasos: (1) inbound valida/autentica y mapea a comando; (2) CU invoca su puerto local; (3) adaptador traduce a DTO `public` del otro módulo; (4) fachada local del proveedor invoca su CU; (5) repositorio consulta solo su esquema; (6) persistencia + evento en Outbox en la **misma transacción local** (rollback si falla); (7) despacho asíncrono con reintento exponencial → DLQ y consumo idempotente. | Prueba de integración del flujo | Comunicación | OBL |
| REG-032 | FAS002/§4.3 | PROCEDIMIENTO | Estados de madurez: `L1_ENCAPSULATED` → `L2_EXTRACTION_READY` → `EXTRACTION_IN_PROGRESS` (rollback por *feature flag* a L2) → `L3_MICROSERVICE` (terminal); `ARCH_VIOLATION` (fallo de `tests/arch`) bloquea el merge y obliga a refactorizar hacia `public/`. | Registro de estado | Módulo | OBL |
| REG-033 | FAS002/§4.4 | GATE | Extraer a microservicio solo si se cumple ≥1 criterio medible (escalado independiente, ciclo de despliegue de equipo propio, SLA distinto, tecnología especializada) y resolviendo datos, comunicación, Saga, broker, resiliencia (timeouts, reintentos, idempotencia, circuit breaker) y observabilidad distribuida. | ADR de extracción | Evolución | OBL |
| REG-034 | FAS002/§2.3 | GATE | Árbol de nivel: sin múltiples dominios y ≤10 RF → Nivel 0; necesidad medible de escalado/despliegue independiente → Nivel 3; si se requiere extracción futura sin reescribir → **Nivel 2**; si no → Nivel 1. F2-FIRSTGO apunta a Nivel 2. | Registro en plan | Plan | OBL |

### 1.2 Gobernanza políglota (DDS-POLY · IN-02)

| REG | Origen | Tipo | Enunciado verificable | Criterio de verificación | Ámbito | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| REG-036 | POLY/§1, §2.1 | PRINCIPIO | Go es dueño del flujo de control, estado, reglas de negocio, APIs, acceso a PostgreSQL y orquestación; Python y Rust son satélites invocados solo al alcanzar un límite natural. | Revisión de componentes | Ecosistema | OBL |
| REG-037 | POLY/Gate-1; SOP2/D6 | GATE | Si una tarea no requiere librerías exclusivas de ML (Python) ni aislamiento de seguridad/rendimiento crítico (Rust), **debe escribirse en Go**. | `language_target` de cada WP/componente | Componente | OBL |
| REG-038 | POLY/Gate-2; SOP2/§4.1 | NO_DEBE | Python y Rust no se conectan a la base de datos principal (PostgreSQL) ni alteran estados; devuelven resultados a Go. | Ausencia de credenciales/DSN en satélites | Satélites | OBL |
| REG-039 | POLY/Gate-3; SOP2/§2 D6 | GATE | Antes de crear un componente Python o Rust existe un ADR que justifica por qué Go no basta para ese componente concreto. | `ADR-XXX` aprobado y referenciado | Componente | OBL |
| REG-040 | POLY/§3.1 | DEBE | Go↔Python vía gRPC (preferido), HTTP/JSON (FastAPI, prototipo) o MCP; Python *stateless*; Go maneja reintentos, *timeouts* y almacenamiento; sin memoria compartida. | Revisión del adaptador | Satélites | OBL |
| REG-041 | POLY/§3.2 | DEBE | Go↔Rust vía binario CLI (stdin/stdout JSON/Protobuf) o gRPC si es *daemon*; evitar `cgo`/FFI salvo cuello de botella de IPC demostrado. | Revisión del adaptador | Satélites | OBL |
| REG-043 | POLY/§4 POLI-FASE2 | GATE | Python solo se introduce cuando llamadas directas a LLM desde Go no bastan y se necesita RAG avanzado, evaluación de modelos o librerías ML inexistentes en Go; ubicación `/services/ai-*`. | ADR con evidencia | Evolución | OBL |
| REG-044 | POLY/§4 POLI-FASE3 | GATE | Rust solo se introduce para sandbox de código no confiable o cuando *profiling*/benchmarks demuestran que Go supera umbrales de latencia o memoria; ubicación `/engines/*`. | ADR con benchmarks | Evolución | OBL |
| REG-045 | POLY/§4 | NO_DEBE | No se inicializan repositorios ni servicios en los tres lenguajes desde el día 1. | Inventario del repo | Plan | OBL |
| REG-046 | POLY/§2.1–2.3 | NO_DEBE | Rust no construye CRUDs, APIs de negocio ni llama a LLMs; Python no gestiona lógica de negocio, no actúa como gateway ni orquestador y no guarda estado persistente; Go no entrena modelos ni ejecuta código no confiable sin sandbox. | Revisión de componentes | Satélites | OBL |

### 1.3 Playbook de módulos y submódulos (SOP-MOD-001 v2 · IN-04; v1 · IN-01)

| REG | Origen | Tipo | Enunciado verificable | Criterio de verificación | Ámbito | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| REG-047 | SOP2/§1 | GATE | Dos capacidades que requieren transacciones ACID locales juntas y comparten lenguaje ubicuo son **submódulos** del mismo módulo; con ciclos de vida, reglas o equipos distintos son **módulos** separados. | Registro de decisión en blueprint | Diseño | OBL |
| REG-048 | SOP2/§1 | ESTRUCTURA | Un submódulo comparte `db_schema` y transacción local del padre, **no** tiene `public/` propio (se expone vía el del padre), vive en `domain/<sub>/` y `application/commands/<sub>/` (y `application/queries/<sub>/` [INF]) y no se extrae solo: primero se promueve a módulo. | Inspección | Módulo | OBL |
| REG-049 | SOP2/§1; FAS003 W1 | DEBE | Todo módulo expone obligatoriamente un `public/` versionado (`v1`). (Resuelve CON-001.) | Existencia de `public/` | Módulo | OBL |
| REG-050 | SOP2/§2; IN-09 | GATE | Ningún desarrollador ni agente genera código sin las 11 dimensiones del blueprint definidas y aprobadas. | Blueprint aprobado por el orquestador | Módulo | OBL |
| REG-051 | SOP2/§2; IN-09 | ESTRUCTURA | El blueprint define: D1 funcionalidades (`RF`/`CU` clasificados), D2 funciones internas por CU, D3 responsabilidad de cada función (entrada, invariante, efecto o pureza, salida/error), D4 módulos/submódulos, D5 comunicación síncrona/asíncrona, D6 lenguaje, D7 dependencias entre funciones y módulos (DAG), D8 orden de implementación, D9 contratos, D10 validación por capa, D11 condiciones de término (DoD). | Las 11 claves presentes y no vacías | Blueprint | OBL |
| REG-052 | SOP2/§2 plantilla | FORMATO | El blueprint sigue la plantilla `module_blueprint` (`module_id`, `maturity_level`, `language`, `db_schema`, `contract_version`, `timeout_ms`, `functionalities[rf_id, cu_id, name, type, internal_functions[name, layer, responsibility, depends_on]]`, `contracts{exposes_sync, exposes_events, consumes_sync, consumes_events}`, `implementation_order`, `validation{unit_tests, integration_tests, arch_tests, security_checks}`). | Validación de esquema | Blueprint | OBL |
| REG-053 | SOP2/§2 D7 | NO_DEBE | El grafo de dependencias entre funciones internas (`depends_on`) y entre casos de uso no tiene ciclos. | Kahn sobre `depends_on` | Blueprint | OBL |
| REG-054 | SOP2/§3 | PROCEDIMIENTO | Orden de 8 pasos por módulo: 0 blueprint → 1 contratos `public/` → 2 scaffolding → 3 `domain/` → 4 `application/` → 5 BD y outbound → 6 inbound y seguridad → 7 composition root → 8 validación y DoD. | Orden de WP | Módulo | OBL |
| REG-055 | SOP1/§2.3 | FORMATO | Los eventos de integración se nombran `<modulo>.<evento>.v<N>` (p. ej. `inventory.stock_reserved.v1`) y sus structs se versionan (`StockReservedV1`). | Regex `^[a-z][a-z0-9_]{2,31}\.[a-z][a-z0-9_]*\.v[1-9][0-9]*$` | Eventos | OBL |
| REG-056 | SOP1/Paso 1; SOP2/Paso 1 | ESTRUCTURA | `public/` contiene `contract.go` (interfaz versionada, p. ej. `InventoryContractV1`), `dto.go` (inmutables, primitivos o DTOs propios), `errors.go` (errores contractuales seguros) y `events.go` (eventos versionados). | Existencia de los 4 archivos | Contratos | OBL |
| REG-057 | SOP2/Paso 3, §5 | DEBE | Los *Value Objects* validan sus invariantes al construirse (p. ej. `Email`, `Money`, `PositiveQuantity`) impidiendo estados inválidos; los errores de dominio son puros (`domain/errors.go`). | Pruebas unitarias de constructores | Dominio | OBL |
| REG-058 | SOP2/Paso 4, §5 | DEBE | La autorización de negocio (RBAC y a nivel de objeto/BOLA, *ownership*) se valida en `application/` **antes** de mutar estado. | Pruebas de acceso denegado | Aplicación | OBL |
| REG-059 | SOP2/Paso 5, §4.2 | DEBE | Se crea el esquema dedicado (`CREATE SCHEMA <modulo>;`) con migraciones independientes y tabla de control propia `<modulo>.schema_migrations`. | Migración + tabla de control | BD | OBL |
| REG-060 | SOP2/Paso 5 | DEBE | Si el módulo publica eventos, la tabla `outbox_events` vive dentro de su propio esquema. | DDL | BD | OBL |
| REG-061 | SOP2/Paso 5, §5 | DEBE | Los repositorios en `adapters/outbound/postgres/` usan 100 % consultas parametrizadas (`pgx`, `$1, $2`), operan solo sobre `<modulo>.*` y nunca concatenan strings en SQL. | Grep + `gosec` | Outbound | OBL |
| REG-062 | SOP2/Paso 5 | DEBE | Si el módulo consume otro, existe `adapters/outbound/<otro>_client/` que traduce el puerto local a `<otro>/public` y mapea errores externos a locales. | Inspección | Outbound | OBL |
| REG-063 | SOP2/Paso 5 | DEBE | Un satélite Python/Rust se encapsula como adaptador outbound con `timeout_ms` y validación de la respuesta. | Inspección | Outbound | OBL |
| REG-064 | SOP2/Paso 6 | DEBE | `adapters/inbound/local_facade.go` implementa la interfaz de `public/contract.go` delegando en casos de uso y traduciendo errores internos a `public/errors.go`. | Aserción de interfaz `var _ public.XContractV1 = (*Facade)(nil)` | Inbound | OBL |
| REG-065 | SOP2/Paso 6 | DEBE | Los handlers `http/` (o `grpc/`) validan sintaxis y tamaño de payload, extraen identidad/tenant de `context.Context`, invocan el CU y serializan la respuesta. | Pruebas de handler | Inbound | OBL |
| REG-066 | SOP1/Paso 6; SOP2/Paso 6 | DEBE | Los consumidores de eventos en `adapters/inbound/events/` aplican control de idempotencia con tabla de eventos procesados en su esquema. | Prueba de doble entrega | Inbound | OBL |
| REG-067 | SOP2/Paso 7 | DEBE | El composition root instancia repositorios, adaptadores, CU y fachadas, inyecta dependencias entre módulos solo vía interfaces `public/`, y configura *timeouts*, *circuit breakers* (llamadas remotas) y observabilidad (logs estructurados, métricas, trazas OpenTelemetry). | Revisión de `main.go` | Bootstrap | OBL |
| REG-068 | SOP2/§4.2 | NO_DEBE | No existen `FOREIGN KEY` entre esquemas; las referencias a entidades ajenas se guardan como IDs primitivos (p. ej. `customer_id UUID` sin FK). | Grep `REFERENCES <otro>.` | BD | OBL |
| REG-069 | SOP2/§4.2 | DEBE | Reportes y consultas combinadas se resuelven por composición vía `public/` o proyecciones CQRS alimentadas por eventos; nunca con `JOIN` entre esquemas. | Revisión | BD | OBL |
| REG-070 | SOP2/§5 | DEBE | Cada módulo tiene rol `role_<modulo>` con permisos solo sobre su `db_schema` y `REVOKE ALL ON SCHEMA public`. | DDL de bootstrap + prueba con el rol | Seguridad BD | OBL |
| REG-071 | SOP2/§5 (OWASP API1, API3, API4) | DEBE | Inbound HTTP/gRPC: validación estricta de esquema, límite de tamaño de body, *rate limiting*, *timeout* por petición y rechazo de campos desconocidos (*mass assignment*). | Pruebas de handler | Seguridad | OBL |
| REG-072 | SOP2/§5 | DEBE | La autenticación (JWT/OAuth2/mTLS) ocurre en `platform/security` e inyecta `ActorContext` (UserID, TenantID, Roles) en `context.Context`; la autorización se valida en `application/`. | Revisión + pruebas | Seguridad | OBL |
| REG-073 | SOP2/§5 (OWASP API3) | NO_DEBE | Los DTOs de `public/` exponen solo campos mínimos; nunca hashes de contraseña, secretos, tokens ni errores SQL crudos. | Revisión de DTO | Seguridad | OBL |
| REG-074 | SOP2/§5 | DEBE | Los eventos incluyen `event_id` y `correlation_id`, sus metadatos se firman/validan y se procesan de forma idempotente (anti-repetición, anti-doble cargo). | Revisión + prueba | Seguridad | OBL |
| REG-075 | SOP2/§5 | DEBE | Los logs estructurados enmascaran PII y secretos; los comandos críticos generan auditoría inmutable (quién, qué, cuándo, resultado). | Revisión + prueba | Seguridad | OBL |
| REG-076 | SOP2/§5 | NO_DEBE | Ningún secreto está en el código; credenciales y claves llegan solo por variables de entorno o *Secret Manager* en `cmd/server`. | `gosec` + grep | Seguridad | OBL |
| REG-077 | SOP2/§5 | NO_DEBE | Los satélites nunca reciben credenciales de la BD principal; el código no confiable se ejecuta en sandbox Rust con límites de CPU, memoria y red. | Revisión | Seguridad | OBL |
| REG-078 | SOP2/§7.1 | DEBE | Pruebas unitarias de `domain/` y `application/` en memoria con *mocks*/fakes de `ports/`, cubriendo cada función interna, invariante, regla de negocio y autorización, sin BD ni contenedores. | `go test` sin servicios | Validación | OBL |
| REG-079 | SOP2/§7.1 | DEBE | Pruebas de contrato de `public/`: compatibilidad hacia atrás de `v1`, serialización de DTOs y mapeo correcto de errores contractuales. | `go test` | Validación | OBL |
| REG-080 | SOP2/§7.1 | DEBE | Pruebas de integración de `adapters/outbound/postgres/` con migraciones reales sobre el esquema del módulo, repositorios y Outbox, usando el rol PoLP. | `go test -tags=integration` | Validación | OBL |
| REG-081 | SOP2/§7.1 | DEBE | Pruebas de arquitectura: 0 imports ilegales entre módulos, 0 infraestructura en `domain/`, grafo acíclico. | `go test ./tests/arch/...` | Validación | OBL |
| REG-082 | SOP2/§7.1 | DEBE | Verificación de seguridad: SAST (`gosec`), comprobación de consultas parametrizadas y pruebas de acceso denegado (BOLA/RBAC). | Reporte `gosec` + pruebas | Validación | OBL |
| REG-083 | SOP2/§7.2 | GATE | Un módulo está TERMINADO solo con el 100 % de: blueprint completo y trazado; estructura R-01; contratos R-03/R-10; BD R-04/R-06 con rol PoLP; aislamiento R-05/07/08/09; pruebas unitarias, integración, contrato y seguridad en verde en CI; seguridad verificada; gobernanza políglota. | Checklist DoD binario | Módulo | OBL |
| REG-084 | SOP2/§6; FAS002/§2.2 | PRINCIPIO | No aplicar Nivel 2 a scripts desechables o micro-utilidades sin lógica de negocio (Nivel 0); mitigar boilerplate con scaffolding; diseñar flujos tolerantes a consistencia eventual e idempotentes. | Revisión | Diseño | REC |

### 1.4 Plan de implementación progresivo (FAS-003 · IN-05 = IN-06 = IN-07)

| REG | Origen | Tipo | Enunciado verificable | Criterio de verificación | Ámbito | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| REG-085 | FAS003/R-01, §1.3, CHK-01 | GATE | Antes de emitir el plan se valida `handoff-first-go.yaml`: resultado `6/6 PASS` de `audit-fase1-outputs.mjs` y estado exacto `READY_FOR_PHASE_2`; si no, se aborta con estado `BLOCKED_INVALID_HANDOFF`. | Lectura de campos | Plan | OBL |
| REG-086 | FAS003/§1.3 | GATE | Pre-flight: `F1-ART-05` con todos los RF asignados a módulo, DAG sin ciclos y `ADR-XXX` resueltos; `F1-ART-06` con correspondencia 1:1 con `F1-ART-05` y cero esquemas `public`; sello con 0 líneas de código productivo previas. | Checklist pre-flight | Plan | OBL |
| REG-087 | FAS003/§2 | ESTRUCTURA | La implementación se divide en 5 olas secuenciales `W0..W4`; ninguna ola inicia hasta que el *exit gate* de la anterior esté en `PASS`. | Estado de olas | Plan | OBL |
| REG-088 | FAS003/§2.1, §3.3 | GATE | `W0` Fundación y Guardrails construye `go.mod`, `cmd/server/main.go` (esqueleto), `internal/platform/` (DB, logger, config, clock, outbox base), migrador SQL por esquema y `tests/arch/`; exit gate: `go test ./tests/arch/...` verde, servidor arranca y responde `/health`, migrador crea esquemas aislados (`exit_gate: "go test ./tests/arch/... && go build ./cmd/server"`). | Ejecución del gate | W0 | OBL |
| REG-089 | FAS003/§2.1 | GATE | `W1` Contratos crea `internal/modules/<mod>/public/` para **todos** los módulos del DAG; exit gate: todos compilan, reciben `context.Context`, no exponen entidades de dominio y pasan `tests/arch/`. | Ejecución del gate | W1 | OBL |
| REG-090 | FAS003/§2.1 | GATE | `W2` implementa por completo los módulos con `outbound_dependencies: []` (nivel 0) capa por capa; exit gate: 100 % de RF/CU de nivel 0 probados en verde y migraciones aplicadas en su `db_schema`. | Ejecución del gate | W2 | OBL |
| REG-091 | FAS003/§2.1 | GATE | `W3` construye los módulos de nivel `k = 1..N` en orden, con adaptadores hacia `<otro>/public` y Outbox; exit gate: integración sin `JOIN` cruzados, Outbox probado con idempotencia, `tests/arch/` verde. | Ejecución del gate | W3 | OBL |
| REG-092 | FAS003/§2.1 | GATE | `W4` hace el cableado final en `cmd/server/main.go`, pruebas E2E de flujos críticos, observabilidad, revisión de ADR y métricas base; exit gate: `unit + integration + e2e + arch` 100 % `PASS` y binario Go compilado listo para despliegue. | Ejecución del gate | W4 | OBL |
| REG-093 | FAS003/R-02, CHK-02 | DEBE | `W0` incluye `tests/arch/` operativo antes de autorizar cualquier código en `internal/modules/`. | Orden de WP | Plan | OBL |
| REG-094 | FAS003/R-03, CHK-03 | DEBE | Cada `RF` de F1-ART-05 y cada `CU` de F1-ART-06 tiene trazabilidad explícita 1:1 en `rf_refs`/`cu_refs` de los WP. | Matriz de cobertura | Plan | OBL |
| REG-095 | FAS003/R-04, CHK-04 | DEBE | Los módulos se ejecutan por `dag_level` ascendente según el ordenamiento topológico. | Orden de WP | Plan | OBL |
| REG-096 | FAS003/R-05, §2.2, CHK-05 | DEBE | Dentro de cada módulo los WP siguen *Inside-Out*: A `domain` → B `application` → C `outbound` → D `inbound`, cada paso con sus pruebas. | `depends_on_wp` | Plan | OBL |
| REG-097 | FAS003/R-06, CHK-06 | DEBE | Todos los WP de F2-FIRSTGO tienen `language_target: "go"`. | Campo del WP | Plan | OBL |
| REG-098 | FAS003/R-07, CHK-05 | NO_DEBE | Un WP no mezcla cambios de varios módulos ni capas de infraestructura con `domain/`. | `module_id` y `layer_target` únicos | Plan | OBL |
| REG-099 | FAS003/R-08 | NO_DEBE | No inicia un módulo de nivel `k` si alguna dependencia (nivel `< k`) no tiene su `public/` congelado y probado. | Estado de dependencias | Plan | OBL |
| REG-100 | FAS003/R-09, CHK-06 | NO_DEBE | No se introduce código Python ni Rust en el plan F2-FIRSTGO sin ADR aprobado que demuestre que Go alcanzó un límite técnico medible. | `adr_refs` | Plan | OBL |
| REG-101 | FAS003/R-10, CHK-07 | NO_DEBE | No se marca un WP `DONE` sin ejecutar su `verification_cmd` y `go test ./tests/arch/...` en verde. | Evidencia de ejecución | Plan | OBL |
| REG-102 | FAS003/§3.1 | ESTRUCTURA | El plan se emite en `dds-f2-plan/` con `00_INDICE_PLAN_F2.md`, `implementation-plan.yaml`, `dag-execution-order.yaml` y `waves/W0_fundacion.yaml`, `W1_contratos.yaml`, `W2_dag_nivel_0.yaml`, `W3_dag_nivel_1_n.yaml`, `W4_integracion_cierre.yaml`. | Árbol exacto | Plan | OBL |
| REG-103 | FAS003/§3.2 | FORMATO | Parámetros: `plan_id` `^PLN-F2-[0-9]{3}$`; `wave_id` ∈ W0..W4; `wp_id` `^WP-W[0-4]-[0-9]{3}$` único; `dag_level` 0..10; `module_id` snake_case, `platform` o `bootstrap`, existente en F1-ART-05; `layer_target` ∈ {`platform`, `arch_tests`, `public`, `domain`, `application`, `outbound`, `inbound`, `bootstrap`, `e2e`}; `rf_refs` `^RF-[0-9]{2,4}$` no vacío en W2/W3; `cu_refs` `^CU-[0-9]{2,4}$`; `adr_refs` `^ADR-[0-9]{3}$`; `depends_on_wp` solo WP previos; `language_target` ∈ {go, python, rust} (≠go exige ADR); `verification_cmd` obligatorio. | Lint del plan | Plan | OBL |
| REG-104 | FAS003/§3.3 | FORMATO | `implementation-plan.yaml` contiene `schema_version`, `plan_id`, `source_handoff{file, audit_script, audit_result, state, artefacts{rf_package, cu_package}}`, `architecture_target{standard: FAS-002, maturity_level: L2_EXTRACTION_READY, language_policy: GO_FIRST}` y `waves[{wave_id, name, exit_gate, work_packages[{wp_id, title, module_id, dag_level, layer_target, language_target, rf_refs, cu_refs, adr_refs, depends_on_wp, deliverables, verification_cmd}]}]`. | Validación de esquema | Plan | OBL |
| REG-105 | FAS003/§4.1 | PROCEDIMIENTO | Algoritmo: 1 validar sello; 2 Kahn sobre `outbound_dependencies` (ciclo → `ERR_CYCLIC_DAG`, abortar); 3 generar W0; 4 generar W1 (1 WP por módulo); 5 generar W2 (nivel 0) y W3 (niveles 1..N) *Inside-Out*; 6 generar W4; 7 auditar cobertura 100 %. | Artefactos de cada paso | Plan | OBL |
| REG-106 | FAS003/§4.3 | PROCEDIMIENTO | Máquina de estados WP: `LOCKED`→`READY` (dependencias `DONE` y ola activa) → `IN_PROGRESS` → `GATE_CHECK` | `BLOCKED`; `GATE_CHECK`→`DONE` (verificación + `tests/arch` 100 % PASS) o →`IN_PROGRESS` si falla; `BLOCKED`→`IN_PROGRESS` tras registrar incidencia o ADR; `DONE` terminal que desbloquea dependientes. | Ledger de estados | Plan | OBL |
| REG-107 | FAS003/§5.2 | LIMITE | CU por WP: mínimo 1 (en W2/W3), recomendado 1..3, **máximo duro 5**; exceso → dividir en sub-paquetes atómicos. | Conteo | Plan | OBL |
| REG-108 | FAS003/§5.2 | LIMITE | Módulos modificados por WP: exactamente 1 (excepto W4). | Conteo | Plan | OBL |
| REG-109 | FAS003/§5.2 | LIMITE | Cobertura de pruebas de `domain/` y `application/`: mínimo **80 %**, recomendado 90 %+; por debajo se bloquea el paso a `DONE` en `GATE_CHECK`. | `go test -coverprofile` | Validación | OBL |
| REG-110 | FAS003/§5.2 | LIMITE | Ciclos en el DAG: 0; si hay → abortar generación y corregir F1-ART-05. | Kahn | Plan | OBL |
| REG-111 | FAS003/§5.3 | DEBE | Módulos en el mismo `dag_level` sin orden explícito se ordenan alfabéticamente por `module_id` o se ejecutan en paralelo en WP separados; nunca se mezclan ni se eligen al azar. | Orden del plan | Plan | OBL |
| REG-112 | FAS003/§5.3; FAS002/§5.4 | DEBE | Un CU sin clasificar es `command` si muta estado o emite eventos; `query` si solo lee. | Clasificación | Plan | OBL |
| REG-113 | FAS003/§5.3 | DEBE | Si falta `verification_cmd`, se asigna `go test -race ./internal/modules/<module_id>/... && go test ./tests/arch/...`. | Valor por defecto | Plan | OBL |
| REG-114 | FAS003/§5.3 | DEBE | Si se sugiere Python o Rust para una tarea estándar se mantiene `language_target: "go"` y se registra como candidato a disparador futuro. | Registro de candidatos | Plan | OBL |
| REG-115 | FAS003/§6.1 | NO_DEBE | Anti-patrones prohibidos: *Big Bang* sin W0; implementación por capas globales (p. ej. `domain/` de todos los módulos antes de un flujo completo); fuga políglota desde el día 1. | Revisión del plan | Plan | OBL |
| REG-116 | FAS003/§7.2 | GATE | El plan se acepta solo si cumple CHK-01…CHK-07 (sello, W0 primero, cobertura 1:1, DAG ascendente sin ciclos, sin mezcla e *Inside-Out*, Go-First, `verification_cmd`/`exit_gate` deterministas). | Checklist | Plan | OBL |
| REG-117 | FAS003/§4.1 paso 4; SOP2 Paso 1 | DEBE | `W1` genera 1 WP por módulo con `public/{contract.go, dto.go, errors.go, events.go}`. (Resuelve CON-002.) | WP de W1 | Plan | OBL |
| REG-118 | FAS003/§2.1 W4 | DEBE | `W4` revisa todos los `ADR-XXX` y registra métricas base (latencia, CPU, memoria, error rate por módulo) para futuros disparadores L3/Python/Rust. | `metrics-baseline` | W4 | OBL |
| REG-119 | FAS003/§4.1 paso 7 | DEBE | El 100 % de `RF`, `CU` y `ADR-XXX` de F1 queda asignado a al menos un WP. | Matriz de cobertura | Plan | OBL |

### 1.5 Instrucción del usuario (IN-08, IN-09)

| REG | Origen | Tipo | Enunciado verificable | Criterio de verificación | Ámbito | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| REG-120 | IN-08.02 | DEBE | El ecosistema cubre planificación **e** implementación de F2-FIRSTGO de inicio a fin (W0..W4) a gran escala (varios módulos y sistemas). | Mapa CAP → artefacto | Ecosistema | OBL |
| REG-121 | IN-08.02 | DEBE | Existe una skill y un subagente auditor final del flujo que opera **en bucle** (auditar → corregir → re-auditar) hasta `PASS` o bloqueo. | Existencia y protocolo de bucle | Ecosistema | OBL |
| REG-122 | IN-08.02 | FORMATO | La entrega son archivos `.md` (y `.yaml` de fichas) empaquetados en `.zip`. | Archivo entregado | Entrega | OBL |
| REG-123 | IN-08.01 | ESTRUCTURA | Las entradas de F2 son exactamente: `F1-ART-05` (PK implementación RF), `F1-ART-06` (PK implementación CU), `dds-f1-sub03/handoff-first-go.yaml` y `dds-f1-sub03/00_INDICE_SUB03.md`. | Existencia de archivos | Plan | OBL |

**Total:** 121 reglas atómicas (REG-035 y REG-042 se fusionaron en REG-002 y REG-040 durante la deduplicación; sus números quedan reservados y no se reutilizan). Obligatorias: 118. Recomendadas: 2 (REG-011, REG-084). Opcionales: 1 (REG-012).

Los checklists `FAS002/CHK-01..06`, `FAS003/CHK-01..07` y `SOP2/§7.2` no son reglas nuevas: se vinculan a las REG que verifican (columna Origen).

## 2. Integridad (E3)

### 2.1 Contradicciones

| ID | Reglas en conflicto | Resolución | Estado |
| --- | --- | --- | --- |
| CON-001 | FAS002/§3.3 (`public/` "si es consumido por otros") vs SOP2/§1 ("expone obligatoriamente") y FAS003/W1 (todos los módulos) | Gana la más restrictiva: `public/` obligatorio (REG-049). | Resuelto |
| CON-002 | FAS003/W1 lista `contract.go, dto.go, events.go`; SOP1/SOP2 añaden `errors.go` | Se exigen los 4 archivos (REG-056, REG-117); el superconjunto no viola FAS-003. | Resuelto |
| CON-003 | SOP2 plantilla (`unit_tests: "100% reglas…"`) vs FAS003/§5.2 (cobertura mínima 80 %) | No son la misma métrica: 100 % de reglas/CU con ≥1 prueba (REG-078) **y** cobertura de líneas ≥80 % (REG-109). Ambas obligatorias. | Resuelto |
| CON-004 | SOP-MOD-001 v1.0.0 (IN-01) vs v2.0.0 (IN-04) | Gana la versión mayor (v2); v1 solo aporta detalle compatible (REG-055, REG-056, REG-066). | Resuelto |
| CON-005 | FAS003 propósito cita "reglas R-01 a R-12" pero solo define R-01…R-10 | Se aplican las 10 definidas; no se inventan R-11/R-12 (ver VAC-001). | Resuelto con observación |
| CON-006 | IDs `R-NN` repetidos en FAS-002, SOP y FAS-003 con significados distintos | Prefijo obligatorio de documento en todos los artefactos (`FAS002/R-06`, `FAS003/R-06`). | Resuelto |
| CON-007 | SOP2 Paso 7 (cablear por módulo) vs FAS003 W4 (cableado final en W4) | Los implementadores de módulo no tocan `cmd/`; exponen constructores `New…`/`Register…`; el cableado único se hace en W4 (y el esqueleto en W0). Coherente con REG-024. | Resuelto |
| CON-008 | REG-001 (estructura completa) vs W1 (solo `public/` existe) | El test de estructura de `tests/arch` exige R-01 solo a módulos que ya contienen `domain/`; la estructura completa se verifica en el DoD del módulo (REG-083). Ver SUP-008. | Resuelto |

### 2.2 Ambigüedades

| ID | Ambigüedad | Interpretación aplicada (más restrictiva) |
| --- | --- | --- |
| AMB-001 | "Fase 2" significa Backend First Go (FAS-002/003) y también "introducir Python" (DDS-POLY §4) | Etiquetas `F2-FIRSTGO` y `POLI-FASE2`/`POLI-FASE3` en todos los artefactos. |
| AMB-002 | Qué comprueban los "6/6" de `audit-fase1-outputs.mjs` | No se recalcula: se verifica el valor registrado en el sello y la coherencia con `00_INDICE_SUB03.md` (SUP-001). |
| AMB-003 | Cómo verificar "0 líneas de código productivo previas" | Ausencia de `go.mod`, `*.go`, `*.py`, `*.rs` fuera de `dds-*`/docs en el repositorio destino antes de W0 (SUP-002). |
| AMB-004 | Nombres exactos de campos de `handoff-first-go.yaml` | Se aceptan `state`/`status` y `audit_result`/`audit.result`; si falta el campo → `BLOCKED_INVALID_HANDOFF` (SUP-003). |
| AMB-005 | Submódulos en `queries/` | Se admite `application/queries/<sub>/` por simetría [INF]; no obligatorio. |
| AMB-006 | `W0` incluye "outbox base" y "config" en `platform/`, no listados en FAS-002 §3.1 | Se permiten `config/` y `messaging/outbox` en `platform/` como infraestructura técnica sin negocio (REG-025). |

### 2.3 Vacíos y supuestos

| ID | Vacío | Supuesto `SUP` (verificable y conservador) |
| --- | --- | --- |
| VAC-001 | R-11/R-12 de FAS-003 inexistentes | SUP-000: no existen; ningún artefacto los cita. |
| VAC-002 | Contenido de los 6 chequeos de F1 | SUP-001: se confía en el sello; si `audit-fase1-outputs.mjs` está disponible puede re-ejecutarse en solo lectura como evidencia extra; discrepancia → `BLOCKED_INVALID_HANDOFF`. |
| VAC-003 | Evidencia de "cero código" | SUP-002 (ver AMB-003). |
| VAC-004 | Esquema del sello | SUP-003 (ver AMB-004). |
| VAC-005 | Herramienta de migraciones no definida | SUP-004: migrador propio en `internal/platform/database/migrate` (stdlib + `pgx`, `embed`), tabla `<schema>.schema_migrations` por esquema, archivos `NNNN_descripcion.up.sql`; otra herramienta exige ADR. |
| VAC-006 | Técnica de `tests/arch` | SUP-005: análisis de imports con `go/parser` + recorrido de `internal/` (solo stdlib); implementación de referencia incluida en `tools/reference/tests_arch/`. |
| VAC-007 | Persistencia del estado de WP | SUP-006: `dds-f2-plan/state/wp-status.yaml`, escrito **solo** por el orquestador. |
| VAC-008 | Límite de iteraciones del auditor en bucle | SUP-007: máximo 3 ciclos de corrección por gate; al cuarto fallo → `BLOQUEADO` y escalamiento humano. |
| VAC-009 | Estructura completa en W1 | SUP-008: ver CON-008. |
| VAC-010 | Relay del Outbox con roles PoLP | SUP-009: cada módulo tiene su propio relay en `adapters/outbound/outbox/` que lee su `outbox_events` con `role_<modulo>` y publica en el bus en proceso de `platform/messaging`; ningún componente de plataforma lee esquemas de negocio. |
| VAC-011 | Quién crea esquemas y roles | SUP-010: migración `0000_bootstrap.up.sql` por módulo (`CREATE SCHEMA`, `CREATE ROLE role_<modulo>`, `GRANT`/`REVOKE`) ejecutada por el migrador de plataforma con credencial administrativa leída de entorno solo en tiempo de migración; en ejecución cada módulo usa su propio pool con `role_<modulo>`. |
| VAC-012 | Ubicación de ADR | SUP-011: `docs/adr/ADR-NNN-<slug>.md`; los ADR heredados de F1 conservan su número. |
| VAC-013 | Versión de DDS-POLY | SUP-012: `1.0.0`. |
| VAC-014 | Ubicación de pruebas E2E e informes | SUP-013: `tests/e2e/`; informes de subagentes en `reports/subagents/`, de auditoría en `reports/audits/`. |
| VAC-015 | Ubicación de migraciones del módulo | SUP-014: `internal/modules/<module_id>/adapters/outbound/postgres/migrations/` (propiedad del módulo, REG-004). |
| VAC-016 | Herramienta SAST | SUP-015: `gosec` (citado por SOP2/§7.1) más `go vet`; si no está instalada, el gate queda `BLOCKED` (no se omite). |
