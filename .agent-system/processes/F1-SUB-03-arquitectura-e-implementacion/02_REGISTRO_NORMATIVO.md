# 02 · Registro normativo (Fases E2 y E3)

Convenciones: **Fuerza** `O` = obligatoria · `R` = recomendada · `P` = opcional. `[INF]` = inferencia del generador (nunca obligatoria por sí sola salvo que derive de una `O`). Los límites numéricos se transcriben sin alteración.

## 1. Contrato de entrada desde F1-SUB-02 (IN-02, IN-05.01)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Ámbito | F |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REG-001 | IN-05.01 §1; IN-02.04 | GATE | F1-SUB-03 NO inicia si `DICTAMEN-F1-06.md` tiene veredicto `FAIL` (prioridad FAIL > WARN > PASS). | `f1sub03_check.py entradas` → exit 2 | Orquestador | O |
| REG-002 | IN-05.01 §1.1 | DEBE | Escenario `PASS` sin correcciones ⇒ consumir `PK-V5/` + `Lt-V5/` + `Lt-V6/` originales + `DICTAMEN-F1-06.md`. | `G00-03..05` | Todo F1-SUB-03 | O |
| REG-003 | IN-05.01 §1.1 | DEBE | Escenario `PASS`/`WARN` con correcciones ⇒ consumir `PK-V5.1/` + `Lt-V5.1/` + `Lt-V6.1/` + `DICTAMEN-F1-06.md` + `correcciones-aplicadas.csv`. | `G00` escenario | Todo F1-SUB-03 | O |
| REG-004 | IN-05.01 §1.1 | DEBE | `domain-manifest.yaml` y `EXC-wont-have.yaml` son referencias de **solo lectura**. | `file_ownership.write` sin esas rutas | Todos los agentes | O |
| REG-005 | IN-02 (§1, §2 "inmutable") | NO_DEBE | Ningún proceso de F1-SUB-03 modifica `PK-V5(.1)`, `Lt-V5(.1)`, `Lt-V6(.1)` ni `F1-ART-05`. | Rutas de entrada en `forbidden` | Todos | O |
| REG-006 | IN-02 §1 (`cola.csv`) | GATE | `PK/_estado/cola.csv` en estado `TERMINADO` con `no_terminales: 0`. | `G00-10` | Orquestador | O |
| REG-007 | IN-02 §2 | GATE | `Lt-V5` congelada con `audit_far04.py` exit 0 (0 huérfanos, 0 ciclos). Se verifica por su reporte; si falta, observación. | Inspección del reporte | Orquestador | R |
| REG-008 | IN-02 §1 (`manifest-pk-v5.yaml`) [INF] | DEBERIA | Los sellos SHA-256 del manifiesto coinciden con los archivos. | `G00-11` | Orquestador | R |
| REG-009 | IN-05.01 §1.2; IN-01.02 | LIMITE | `F1-PRO-07` genera exactamente **N + M** `.md` individuales (N = RF, M = CU) más los integrales. Ej.: 10 RF + 5 CU = 15. | `G07-01a/b` | F1-PRO-07 | O |
| REG-010 | IN-05.01 §1.2 | LIMITE | `F1-PRO-08` genera exactamente **N + M** `.md` individuales más 1 `PLAN-MOD` por módulo activo. | `G08-01a/b/c` | F1-PRO-08 | O |
| REG-011 | IN-05.01 §1.2 | LIMITE | `F1-PRO-09` genera 1 `ARQ-PARTE-<module_id>.md` por módulo activo + arquitectura actual + futura. | `G09-02a` | F1-PRO-09 | O |
| REG-012 | IN-05.01 (EXC-wont-have) [INF] | NO_DEBE | Ningún RF/CU listado en `EXC-wont-have.yaml` se diseña; si un RF de PK figura ahí, se registra hallazgo y se escala. | `G00-14` | Orquestador | O |
| REG-013 | IN-05.07 §8.2 p.5 | NO_DEBE | No inventar módulos fuera de `domain-manifest.yaml` ni omitir ningún RF o CU. | `G07-02`, `G07-04c`, `G09-02b` | Todos | O |

## 2. Estándar FAS-002 (IN-03)

| REG | Origen | Tipo | Enunciado verificable | Verificación | F |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REG-020 | FAS-002 §3.1 | ESTRUCTURA | Un único binario; `cmd/server/main.go` es el *Composition Root* y el **único** lugar que cablea módulos. | Árbol de `01_ARQUITECTURA_ACTUAL` | O |
| REG-021 | FAS-002 §3.1–3.2; R-01 | ESTRUCTURA | Cada módulo vive en `internal/modules/<module_id>/` con `domain/`, `application/{commands,queries,ports}/`, `adapters/{inbound,outbound}/` y `public/{contract.go,dto.go,events.go}`. | CHK-01 | O |
| REG-022 | FAS-002 §3.3 | LIMITE | Cardinalidades: `domain/` 1..1; `application/` 1..1; `adapters/inbound/` 1..N (≥1: fachada local o HTTP); `adapters/outbound/` 0..N; `public/` 1..1; `db_schema` 1..1 por módulo con datos. | Revisión de `module_spec` y árbol | O |
| REG-023 | FAS-002 §3.1 | ESTRUCTURA | `internal/platform/{database,messaging,observability,security,clock}` sin lógica de negocio. | Revisión | O |
| REG-024 | FAS-002 §3.1; R-05 | DEBE | Existe `tests/arch/` con pruebas de regla de dependencia y aislamiento ejecutadas en cada CI. | CHK-05 | O |
| REG-025 | FAS-002 §3.4 | LIMITE | `module_id`: `snake_case`, `^[a-z][a-z0-9_]{2,31}$`, único, inmutable. | `validar_module_spec` | O |
| REG-026 | FAS-002 §3.4 | LIMITE | `maturity_level` ∈ {`L1_ENCAPSULATED`, `L2_EXTRACTION_READY`, `L3_MICROSERVICE`}; por defecto `L2_EXTRACTION_READY`. | idem | O |
| REG-027 | FAS-002 §3.4; §5.4 | LIMITE | `db_schema`: `^[a-z][a-z0-9_]{2,31}$`, único, por defecto = `module_id`, **prohibido `public`**. | idem | O |
| REG-028 | FAS-002 §3.4 | LIMITE | `contract_version`: `^v[1-9][0-9]*$`, por defecto `v1`; incremento mayor ante *breaking change*. | idem | O |
| REG-029 | FAS-002 §3.4 | LIMITE | `transport_mode` ∈ {`in_process`,`http_rest`,`grpc`,`async_event`}, por defecto `in_process`; con `L3_MICROSERVICE` prohibido `in_process`. | idem | O |
| REG-030 | FAS-002 §3.4 (adaptada por CON-002) | LIMITE | `rf_ids`: mínimo 1 por módulo; formato `^RF-[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-[0-9]{3,4}$` (identificadores de F1-SUB-02). | idem | O |
| REG-031 | FAS-002 §3.4 | LIMITE | `use_cases`: mín. 1, máx. **50** por módulo; cada uno declara `cu_id` (`^CU-[0-9]{3,4}$`), `type` (`command`/`query`), `rf_ref`. | idem | O |
| REG-032 | FAS-002 §3.4; §5.2 | LIMITE | Interfaz `public/`: mín. 1, recomendado 3..8, **máx. duro 20** métodos (exceder ⇒ dividir por ISP); solo tipos primitivos o DTOs de `public/`. | idem | O |
| REG-033 | FAS-002 §3.4; R-09 | LIMITE | `outbound_dependencies` solo `<module_id>/public` de módulos registrados; grafo DAG, 0 ciclos. | `es_dag` | O |
| REG-034 | FAS-002 §3.4; §5.2 | LIMITE | `timeout_ms` entero en **100..30000**, por defecto **3000**, recomendado 1000..3000, propagado por `context.Context`. | idem | O |
| REG-035 | R-01 | DEBE | Lógica interna encapsulada en `domain/`, `application/`, `adapters/`; solo `public/` expuesto. | CHK-01 | O |
| REG-036 | R-02 | DEBE | Todo CU y RF del módulo se implementa como comando (`application/commands/`) o consulta (`application/queries/`) trazable por `CU-XXX`/`RF-XXX` (ver CON-003). | CHK-02 | O |
| REG-037 | R-03 | DEBE | Toda llamada síncrona entre módulos recibe `context.Context` como primer parámetro y usa solo DTOs de `public/`. | CHK-03 | O |
| REG-038 | R-04 | DEBE | Cada módulo con persistencia es propietario exclusivo de un `db_schema` y de sus migraciones SQL. | CHK-04 | O |
| REG-039 | R-05 | DEBE | `tests/arch/` verifica dependencia hexagonal y aislamiento en cada CI. | CHK-05 | O |
| REG-040 | R-06; §5.2 | NO_DEBE | Ninguna consulta SQL (`SELECT`/`INSERT`/`UPDATE`/`DELETE`/`JOIN`) sobre tablas de otro `db_schema` (máx. duro 0). | `violaciones_fas002` | O |
| REG-041 | R-07; §5.2 | NO_DEBE | `domain/` no importa `database/sql`, `pgx`, ORMs, `net/http`, `gin`, `fiber`, `echo`, `adapters/` ni `platform/` (máx. duro 0; solo stdlib). | CHK-05 | O |
| REG-042 | R-08; §5.2 | NO_DEBE | Ningún módulo importa `domain/`, `application/` ni `adapters/` de otro; solo `<otro>/public` (máx. 1 import externo hacia un módulo). | `violaciones_fas002` | O |
| REG-043 | R-09 | NO_DEBE | Sin dependencias circulares entre módulos. | `es_dag` | O |
| REG-044 | R-10 | NO_DEBE | `public/` no expone entidades de dominio ni structs con etiquetas `gorm:"…"`/`db:"…"`. | CHK-03 | O |
| REG-045 | R-11 | DEBERIA | Operaciones multi-módulo sin respuesta inmediata ⇒ Eventos de Integración + Outbox transaccional. | Revisión | R |
| REG-046 | R-12 | PUEDE | En L1/L2 se comparte instancia PostgreSQL con esquemas y permisos estrictamente separados. | Revisión | P |
| REG-047 | FAS-002 §5.2; §7.2 | LIMITE | Profundidad de llamadas síncronas entre módulos: recomendado 1..2, **máx. duro 3** saltos; superar ⇒ refactorizar a eventos asíncronos (anti-patrón "monolito distribuido encubierto" = cascada de 4+). | Revisión de flujos CU | O |
| REG-048 | FAS-002 §5.4 | PROCEDIMIENTO | Ambigüedad cero: (a) consulta ⇒ llamada síncrona vía `public/`; reacción a comando ⇒ evento Outbox en proceso; (b) `db_schema` = `module_id`; (c) muta estado ⇒ `commands/`, solo lee ⇒ `queries/`; (d) `net/http` estándar (Go 1.22+) en `adapters/inbound/http`; (e) duda de *Bounded Context* ⇒ detener y validar límites (aquí: hallazgo + escalado, sin crear módulo). | Revisión | O |
| REG-049 | FAS-002 §7.1; §3.2 | DEBE | 1 archivo por CU (`commands/<cu>.go` o `queries/<cu>.go`); prohibido agrupar en un `XService` de N métodos. | Blueprint IMP | O |
| REG-050 | FAS-002 §7.1 | DEBE | Errores internos se mapean a errores contractuales de `public/`; nunca se devuelve `pgx.ErrNoRows` ni errores SQL crudos. | Blueprint IMP | O |
| REG-051 | FAS-002 §7.1; §4.1 | DEBE | El puerto de salida hacia otro módulo se define en el consumidor (`<consumidor>/application/ports`) y se adapta en `adapters/outbound/<proveedor>_client` hacia `<proveedor>/public`; `domain/` nunca importa `public/` ajeno. | Blueprint IMP | O |
| REG-052 | FAS-002 §4.1 p.6–7; §7.1 | DEBE | Evento de integración guardado en tabla Outbox en la **misma transacción local** que el agregado; despacho asíncrono con idempotencia, reintento exponencial y DLQ. Nombre `<module_id>.<evento>.v<N>` [INF de ejemplos]. | Blueprint IMP | O |
| REG-053 | FAS-002 §7.2; CHK-06 | NO_DEBE | No crear `shared/domain`, `core` ni `common` gigante; duplicar DTOs ligeros por módulo; `platform/` solo utilidades técnicas. | `G09-03c` | O |
| REG-054 | FAS-002 §4.3–4.4 | PROCEDIMIENTO | Extracción a L3 solo con ≥1 disparador medible: (1) escalado independiente, (2) ciclo de despliegue propio, (3) SLA distinto, (4) tecnología especializada; resolver datos, comunicación, Sagas, broker, resiliencia (timeouts, reintentos, idempotencia, *circuit breaker*) y OpenTelemetry; estados `L1→L2→EXTRACTION_IN_PROGRESS→L3` con rollback por *feature flag*. | Skill de extracción | O |
| REG-055 | FAS-002 §8.3 | GATE | Checklist `CHK-01..CHK-06` (verifica REG-035..REG-044, REG-053). | G-09 | O |

## 3. Arquitectura políglota Go-First (IN-04, prefijo `POLI`)

| REG | Origen | Tipo | Enunciado verificable | F |
| :--- | :--- | :--- | :--- | :--- |
| REG-060 | POLI §1, §5.1 | GATE | Todo componente nace en Go salvo que cumpla un criterio estricto de Python o Rust. | O |
| REG-061 | POLI §2.2, §4 F2 | GATE | Python solo si hay disparador medible de IA/ML: RAG avanzado (chunking semántico, embeddings, re-ranking, evaluación), librerías ML (PyTorch, HuggingFace, LangChain/LlamaIndex), NLP complejo. | O |
| REG-062 | POLI §2.2; S3-R03 | NO_DEBE | Python no gestiona lógica de negocio principal, no es API Gateway ni orquestador, no gestiona estado persistente; es *stateless*. | O |
| REG-063 | POLI §2.3, §4 F3 | GATE | Rust solo si: sandbox para código no confiable, parser/AST masivo, o procesamiento intensivo donde el GC de Go sea cuello de botella **demostrado con profiling/benchmarks**. | O |
| REG-064 | POLI §2.3 | NO_DEBE | Rust no construye CRUD, APIs de negocio estándar, orquestación cambiante ni llama a LLMs. | O |
| REG-065 | POLI §3.1 | DEBE | Go↔Python: gRPC (preferido) o HTTP/JSON (FastAPI) o MCP; Go maneja reintentos, *timeouts* y almacenamiento. | O |
| REG-066 | POLI §3.2 | DEBE | Go↔Rust: binario CLI vía `stdin`/`stdout` (JSON/Protobuf) o gRPC si es *daemon*; `cgo`/FFI prohibido salvo cuello de botella IPC demostrado. | O |
| REG-067 | POLI §5.2; S3-R03 | NO_DEBE | Python y Rust no se conectan a la BD principal de negocio ni alteran estados; devuelven resultados a Go. | O |
| REG-068 | POLI §5.3; F1-SUB-03 §3.2 | GATE | Toda asignación a Python o Rust exige mini-ADR (`ADR-SAT-NNN`) que demuestre por qué Go no basta, manteniendo Go como orquestador. | O |
| REG-069 | POLI §4 | PROCEDIMIENTO | Fases: `POLI-F1` 100 % Go; `POLI-F2` Python solo por disparador; `POLI-F3` Rust solo por disparador. No inicializar los tres lenguajes desde el día 1. | O |
| REG-070 | POLI §2.1 | NO_DEBE | Go no entrena modelos ni ejecuta código no confiable sin aislamiento de SO/sandbox. | O |
| REG-071 | POLI §4 | PUEDE | Ubicación de satélites: `services/<nombre>` (Python, p. ej. `services/ai-rag`) y `engines/<nombre>` (Rust, p. ej. `engines/sandbox`). | P |
| REG-072 | POLI §2.1 | DEBE | Responsabilidades de Go: núcleo DDS, reglas, workflows, gates, orquestación multiagente, MCP, artefactos `.md`, APIs REST/gRPC, CLI, PostgreSQL/Redis. | O |

## 4. Proceso F1-SUB-03 (IN-05)

| REG | Origen | Tipo | Enunciado verificable | F |
| :--- | :--- | :--- | :--- | :--- |
| REG-080 | §4.3; S3-R01 | DEBE | `F1-PRO-07` separa dos líneas: RF (componentes y reglas) en `rf/` y CU (orquestación y contratos) en `cu/`; 1 `.md` independiente por cada uno. | O |
| REG-081 | §4.3 | DEBE | Mapeo hexagonal: RF → `domain/` + `application/ports/` + `adapters/outbound/`; CU → `application/commands|queries/` + `adapters/inbound/` + `public/`. | O |
| REG-082 | §4.4 | PROCEDIMIENTO | Árbol de decisión en orden: ¿ML/RAG/NLP exclusivo de Python? → Go+Python (ADR); si no, ¿sandbox o rendimiento crítico sin GC? → Go+Rust (ADR); si no → 100 % Go. | O |
| REG-083 | §4.5 | ESTRUCTURA | Estructura exacta de `F1-ART-06-GO-FIRST/` (índice, estándares, catálogo YAML+JSON, `rf/`, `cu/`, `adr-satelites/` solo si hay delegaciones, `auditoria/reporte-gate-07.md`). | O |
| REG-084 | §4.6.A | FORMATO | `GO-RF-*.md`: 5 secciones (Identificación y trazabilidad; Decisión de lenguaje; Componentes hexagonales; Estándar de implementación; Contrato de frontera si usa satélite). | O |
| REG-085 | §4.6.B | FORMATO | `GO-CU-*.md`: 4 secciones (Identificación y trazabilidad + tipo CQRS; Decisión de lenguaje; Diseño de flujo hexagonal; Estándar de implementación y pruebas). | O |
| REG-086 | §4.7 | FORMATO | `catalogo-decisiones.yaml` con `schema_version`, `proceso`, `entregable`, `fuente_f1_sub_02`, `resumen{total_rf,total_cu,total_documentos_individuales,distribucion_lenguaje}`, `items_rf[]`, `items_cu[]`. | O |
| REG-087 | §4.5; G07-04 | DEBE | `catalogo-decisiones.json` es espejo exacto del YAML, validado contra esquema. | O |
| REG-088 | §4.8 | GATE | G-07: G07-01 cobertura 100 % sin huérfanos; G07-02 `module_id` ∈ manifest; G07-03 Python/Rust con ADR y Go orquestador; G07-04 YAML = JSON = `.md`. | O |
| REG-089 | §4.6.A p.2 + CON-001 | LIMITE | `lenguaje` ∈ {`GO_ONLY`, `GO_PLUS_PYTHON`, `GO_PLUS_RUST`, `GO_PLUS_PYTHON_RUST`}, derivado de la unión de lenguajes de sus componentes. | O |
| REG-090 | §5.4 | ESTRUCTURA | Estructura exacta de `F1-ART-07-PLAN-IMPLEMENTACION/` (+ extensiones de REG-112). | O |
| REG-091 | §5.5.A | FORMATO | `IMP-*.md`: Referencia; Cómo implementar (árbol Go, firmas, persistencia en `db_schema`); Desafíos (tabla `Desafío | Categoría | Impacto | Mitigación concreta`); Criterios de verificación (unitarias, integración, `tests/arch`). | O |
| REG-092 | §5.5.B | FORMATO | `PLAN-MOD-*.md`: Alcance; Contratos públicos; Dependencias entrantes/salientes (solo `/public`, 0 ciclos); Orden por submódulo; Desafíos agregados y criterios de extracción. | O |
| REG-093 | §5.3 p.3; S3-R04 | DEBE | `plan-maestro-modulos.yaml` con DAG, orden topológico y fases `POLI-F1 → POLI-F2 → POLI-F3`. | O |
| REG-094 | §5.3 p.2 | PROCEDIMIENTO | Categorías de desafío obligatorias a evaluar: concurrencia/carrera; consistencia eventual/idempotencia/reintentos; latencia/timeouts/resiliencia (satélites y módulos); acoplamiento (joins cruzados, ciclos). | O |
| REG-095 | §5.5.B p.4 | PROCEDIMIENTO | Orden de construcción de adentro hacia afuera: `domain → application → public → adapters`. | O |
| REG-096 | §5.6 | GATE | G-08: G08-01 cobertura; G08-02 DAG; G08-03 cero violaciones FAS-002; G08-04 todo desafío Crítico/Alto con mitigación. | O |
| REG-097 | §6.3 | ESTRUCTURA | Estructura exacta de `F1-ART-08-ARQUITECTURA/`. | O |
| REG-098 | §6.4.1 | FORMATO | `01_ARQUITECTURA_ACTUAL.md`: topología, diagrama de contenedores, DAG, persistencia (1 `db_schema`/módulo) + Outbox, gobernanza y `tests/arch`. | O |
| REG-099 | §6.4.2 | FORMATO | `02_ARQUITECTURA_FUTURA.md`: candidatos de extracción desde desafíos F1-PRO-08, disparadores, *Strangler Fig* (in_process→gRPC/HTTP, migración de esquema, Sagas, OpenTelemetry), plan de satélites POLI-F2/F3. | O |
| REG-100 | §6.4.3 | FORMATO | `ARQ-PARTE-<module_id>.md`: `module_spec` YAML (FAS-002 §3.5), diagrama hexagonal, mapeo RF/CU, contratos y eventos, esquema de BD, plan de evolución. | O |
| REG-101 | §6.3; G09-01 | FORMATO | `03_MATRIZ_TRAZABILIDAD_FINAL.csv` cruza V4 ↔ RF ↔ CU ↔ Módulo ↔ Go-First ↔ Plan ↔ Parte, sin RF/CU perdidos. | O |
| REG-102 | §6.3 | FORMATO | `contratos/architecture-manifest.yaml` (módulos, esquemas, DAG, versiones) y `public-contracts-registry.yaml` (interfaces y eventos Outbox). | O |
| REG-103 | §6.5 | GATE | G-09: G09-01 trazabilidad 100 %; G09-02 coherencia 01/02/por-parte/manifest; G09-03 CHK-01..06 al 100 %. | O |
| REG-104 | S3-R02 | DEBE | Cada proceso emite un artefacto integral YAML/JSON que indexa el 100 % de sus `.md` individuales. | O |
| REG-105 | S3-R05 | DEBE | Alineación 1:1 de identificadores entre F1-SUB-02, F1-E-13, F1-E-14 y F1-ART-08. | O |
| REG-106 | §6.3 | FORMATO | `00_INDICE_ARQUITECTURA.md` organiza las vistas según ISO/IEC/IEEE 42010. | O |
| REG-107 | §2; IN-06 | PROCEDIMIENTO | Secuencia estricta `F1-PRO-07 → F1-E-13 → F1-PRO-08 → F1-E-14 → F1-PRO-09`; cada proceso inicia solo con el gate anterior aprobado. | O |

## 5. Instrucciones explícitas del usuario (IN-01, precedencia 1)

| REG | Tipo | Enunciado verificable | F |
| :--- | :--- | :--- | :--- |
| REG-110 | DEBE | La decisión de lenguaje se toma **por componente/funcionalidad** dentro de cada RF (y CU si invoca satélites); un RF puede combinar 1, 2 o 3 lenguajes y cada componente lleva un nombre propio listo para crearse en código. | O |
| REG-111 | LIMITE | Cardinalidad de documentos idéntica al ejemplo del usuario (10 RF + 5 CU ⇒ 15 en F1-PRO-07). Coincide con REG-009. | O |
| REG-112 | DEBE | `F1-PRO-08` usa toda la información disponible (RF, CU, Go-First, manifest) y emite artefactos DDS adicionales útiles: `module-specs/<module_id>.yaml`, `catalogo-eventos.yaml`, `matriz-verificacion.csv`, `backlog-implementacion.csv`. | O |
| REG-113 | ESTRUCTURA | Al menos una skill o un subagente por cada uno de los tres procesos. | O |
| REG-114 | DEBE | `F1-PRO-09` describe un monolito de binario único con arquitectura hexagonal interna por módulo y submódulo. | O |

## 6. Principios FND aplicados (IN-07)

| REG | Enunciado | F |
| :--- | :--- | :--- |
| REG-120 | Ningún artefacto sin necesidad; todo artefacto trazable a su origen; toda salida verificable; separar hechos de inferencias (`[INF]`); declarar supuestos. | O |

---

## 7. Integridad (Fase E3)

### Contradicciones

| ID | Reglas | Descripción | Resolución |
| :--- | :--- | :--- | :--- |
| CON-001 | IN-01.03 vs REG-089 original (§4.6.A: 3 valores) | El usuario permite RF con Go + Python + Rust; la plantilla solo prevé `GO_PLUS_PYTHON` o `GO_PLUS_RUST`. | Gana la instrucción del usuario (precedencia 1): se añade `GO_PLUS_PYTHON_RUST`, la clave `distribucion_lenguaje.go_plus_python_rust` y `componentes[]` por ítem. **Resuelto.** |
| CON-002 | REG-030 (FAS-002 `^RF-[0-9]{2,4}$`) vs IDs `RF-MOD-SUB-NNN` + S3-R05 | El regex de FAS-002 rechaza los IDs reales de F1-SUB-02. | Gana la identidad 1:1 (S3-R05, más restrictiva sobre trazabilidad); el regex de FAS-002 se adapta a `^RF-[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-[0-9]{3,4}$`. **Resuelto con observación** (actualizar FAS-002 §3.4 en su próxima versión). |
| CON-003 | REG-036 (R-02: RF como command/query) vs REG-081 (RF → domain/ports) | Parecen asignar los RF a capas distintas. | Compatibles: las reglas del RF viven en `domain/` y puertos; el RF se **implementa** a través de ≥1 command/query que lo declara en `rf_refs` (verificado por `G07-07`). **Resuelto.** |

### Ambigüedades

| ID | Descripción | Interpretación adoptada |
| :--- | :--- | :--- |
| AMB-001 | "Fase 2" significa Backend First (FAS-002, DDS) y también introducción de Python (POLI). | Prefijos obligatorios: `DDS-Fase2` (Backend First) y `POLI-F1/F2/F3` (fases políglotas). |
| AMB-002 | G09-03 exige CHK-01..06 al 100 % pero en F1-PRO-09 aún no hay código. | CHK se verifica **sobre el diseño** (`architecture-manifest.yaml`, `module_spec`, árboles y blueprints). La verificación sobre código queda delegada a `DDS-Fase2` (anotado en el dictamen). |
| AMB-003 | `public/` 1..1 "si es consumido por otros" (§3.3) vs R-01/CHK-01 (siempre). | Más restrictiva: `public/` siempre existe; si nadie lo consume, contiene solo `events.go` y el contrato mínimo de su fachada. |
| AMB-004 | Ubicación de satélites POLI frente a FAS-002. | Los satélites son procesos externos (`services/`, `engines/`); dentro del monolito solo existe el puerto en `application/ports/` y el cliente en `adapters/outbound/<satelite>_client`. |
| AMB-005 | FAS-002 no define "submódulo"; los RF sí (`RF-MOD-SUB-NNN`). | Submódulo = agrupación lógica interna del módulo: subcarpetas `domain/<sub>/`, `application/commands/<sub>/`, `application/queries/<sub>/`; **sin** `public/` ni `db_schema` propios (prefijo de tabla opcional `<sub>_`). |
| AMB-006 | `F1-E-13`/`F1-ART-06` y `F1-E-14`/`F1-ART-07` designan lo mismo. | Equivalentes; se usan ambos en encabezados. |
| AMB-007 | El usuario menciona "un worker". | No se crea un proceso separado: el despachador Outbox y los *listeners* corren en el mismo binario (`internal/platform/messaging`). |

### Vacíos y supuestos

| ID | Vacío | Supuesto `SUP` (conservador) |
| :--- | :--- | :--- |
| VAC-001 | Esquema de `domain-manifest.yaml` no especificado. | **SUP-001:** `modules[].{module_id, code?, submodules[].{submodule_id, code?}}` (acepta `modulos`/`submodulos`). Si no se puede leer, el orquestador marca `BLOQUEADO` con la pregunta: "¿Cuál es el esquema de domain-manifest.yaml?" |
| VAC-002 | Nombres exactos de archivos de `Lt-V5`. | **SUP-002:** buscar por patrón `*agrupacion*`, `*diccionario*` (`.csv`/`.yaml`/`.md`); si no aparece, usar la sección de RF agrupados de cada `CU-NNN.md`. |
| VAC-003 | Títulos de las 6 secciones de RF y 20 de CU no enumerados. | **SUP-003:** extraer por encabezados y palabras clave (EARS, ACC, actor, flujo); dato no encontrado ⇒ `[DATO AUSENTE: <campo>]` en el documento generado y hallazgo Menor. |
| VAC-004 | No hay esquema JSON del catálogo. | **SUP-004:** se genera `catalogo-decisiones.schema.json` (plantilla en la skill de F1-PRO-07). |
| VAC-005 | Escala de severidad de desafíos. | **SUP-005:** `Crítico / Alto / Medio / Bajo`. |
| VAC-006 | Tamaño de lote de generación. | **SUP-006:** ≤ 10 documentos por instancia de subagente; un lote nunca mezcla módulos. |
| VAC-007 | Carpeta raíz de salida. | **SUP-007:** `dds-f1-sub03/` hermana de las entradas, con `F1-ART-06-GO-FIRST/`, `F1-ART-07-PLAN-IMPLEMENTACION/`, `F1-ART-08-ARQUITECTURA/` y `_control/`. |
| VAC-008 | Columnas de `matriz-desafios-riesgos.csv`. | **SUP-008:** `desafio_id,origen,module_id,categoria,descripcion,severidad,impacto,mitigacion,responsable_capa`. |
| VAC-009 | Método para el tipo CQRS si el CU no lo declara. | REG-048(c): si muta estado ⇒ `command`; si solo lee ⇒ `query`. |
