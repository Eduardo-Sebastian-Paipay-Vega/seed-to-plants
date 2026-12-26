# 04 · Matriz de trazabilidad (Fase V)

## 1. Matriz de incorporación (REG → artefacto)

Generada automáticamente recorriendo los `REG-NNN` citados (incluidos rangos `REG-a..b`) en `skills/*/SKILL.md`, `agents/*/agent.yaml` y `orchestrator/ORQUESTADOR.md`.

| REG | Enunciado corto | Fuerza | Incorporada en | Estado |
| :--- | :--- | :--- | :--- | :--- |
| REG-001 | F1-SUB-03 NO inicia si `DICTAMEN-F1-06.md` tiene veredicto `FAIL` (prioridad FAIL > WARN > PASS). | obligatoria | f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-002 | Escenario `PASS` sin correcciones ⇒ consumir `PK-V5/` + `Lt-V5/` + `Lt-V6/` originales + `DICTAMEN-F1-06.md`. | obligatoria | f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-003 | Escenario `PASS`/`WARN` con correcciones ⇒ consumir `PK-V5.1/` + `Lt-V5.1/` + `Lt-V6.1/` + `DICTAMEN-F1-06.md`… | obligatoria | f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-004 | `domain-manifest.yaml` y `EXC-wont-have.yaml` son referencias de **solo lectura**. | obligatoria | f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-005 | Ningún proceso de F1-SUB-03 modifica `PK-V5(.1)`, `Lt-V5(.1)`, `Lt-V6(.1)` ni `F1-ART-05`. | obligatoria | f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-006 | `PK/_estado/cola.csv` en estado `TERMINADO` con `no_terminales: 0`. | obligatoria | f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-007 | `Lt-V5` congelada con `audit_far04.py` exit 0 (0 huérfanos, 0 ciclos). Se verifica por su reporte; si falta, o… | recomendada | f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-008 | Los sellos SHA-256 del manifiesto coinciden con los archivos. | recomendada | f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-009 | `F1-PRO-07` genera exactamente **N + M** `.md` individuales (N = RF, M = CU) más los integrales. Ej.: 10 RF + … | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro07-propuesta-go-first, f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-010 | `F1-PRO-08` genera exactamente **N + M** `.md` individuales más 1 `PLAN-MOD` por módulo activo. | obligatoria | AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro08-plan-implementacion, f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-011 | `F1-PRO-09` genera 1 `ARQ-PARTE-<module_id>.md` por módulo activo + arquitectura actual + futura. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura | Incorporada |
| REG-012 | Ningún RF/CU listado en `EXC-wont-have.yaml` se diseña; si un RF de PK figura ahí, se registra hallazgo y se e… | obligatoria | f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-013 | No inventar módulos fuera de `domain-manifest.yaml` ni omitir ningún RF o CU. | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro07-propuesta-go-first, f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-020 | Un único binario; `cmd/server/main.go` es el *Composition Root* y el **único** lugar que cablea módulos. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-021 | Cada módulo vive en `internal/modules/<module_id>/` con `domain/`, `application/{commands,queries,ports}/`, `a… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-022 | Cardinalidades: `domain/` 1..1; `application/` 1..1; `adapters/inbound/` 1..N (≥1: fachada local o HTTP); `ada… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-023 | `internal/platform/{database,messaging,observability,security,clock}` sin lógica de negocio. | obligatoria | AGT-F1-ARQ-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-024 | Existe `tests/arch/` con pruebas de regla de dependencia y aislamiento ejecutadas en cada CI. | obligatoria | AGT-F1-ARQ-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-025 | `module_id`: `snake_case`, `^[a-z][a-z0-9_]{2,31}$`, único, inmutable. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-026 | `maturity_level` ∈ {`L1_ENCAPSULATED`, `L2_EXTRACTION_READY`, `L3_MICROSERVICE`}; por defecto `L2_EXTRACTION_R… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-027 | `db_schema`: `^[a-z][a-z0-9_]{2,31}$`, único, por defecto = `module_id`, **prohibido `public`**. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-028 | `contract_version`: `^v[1-9][0-9]*$`, por defecto `v1`; incremento mayor ante *breaking change*. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-029 | `transport_mode` ∈ {`in_process`,`http_rest`,`grpc`,`async_event`}, por defecto `in_process`; con `L3_MICROSER… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, decision-extraccion-microservicio, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-030 | `rf_ids`: mínimo 1 por módulo; formato `^RF-[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-[0-9]{3,4}$` (identificadores de F1-… | obligatoria | AGT-F1-ARQ-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-031 | `use_cases`: mín. 1, máx. **50** por módulo; cada uno declara `cu_id` (`^CU-[0-9]{3,4}$`), `type` (`command`/`… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-032 | Interfaz `public/`: mín. 1, recomendado 3..8, **máx. duro 20** métodos (exceder ⇒ dividir por ISP); solo tipos… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro08-plan-implementacion, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-033 | `outbound_dependencies` solo `<module_id>/public` de módulos registrados; grafo DAG, 0 ciclos. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-034 | `timeout_ms` entero en **100..30000**, por defecto **3000**, recomendado 1000..3000, propagado por `context.Co… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, decision-extraccion-microservicio, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-035 | Lógica interna encapsulada en `domain/`, `application/`, `adapters/`; solo `public/` expuesto. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-036 | Todo CU y RF del módulo se implementa como comando (`application/commands/`) o consulta (`application/queries/… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-037 | Toda llamada síncrona entre módulos recibe `context.Context` como primer parámetro y usa solo DTOs de `public/… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-038 | Cada módulo con persistencia es propietario exclusivo de un `db_schema` y de sus migraciones SQL. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-039 | `tests/arch/` verifica dependencia hexagonal y aislamiento en cada CI. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-040 | Ninguna consulta SQL (`SELECT`/`INSERT`/`UPDATE`/`DELETE`/`JOIN`) sobre tablas de otro `db_schema` (máx. duro … | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro07-propuesta-go-first, f1-pro08-plan-implementacion, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-041 | `domain/` no importa `database/sql`, `pgx`, ORMs, `net/http`, `gin`, `fiber`, `echo`, `adapters/` ni `platform… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-042 | Ningún módulo importa `domain/`, `application/` ni `adapters/` de otro; solo `<otro>/public` (máx. 1 import ex… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro08-plan-implementacion, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-043 | Sin dependencias circulares entre módulos. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-044 | `public/` no expone entidades de dominio ni structs con etiquetas `gorm:"…"`/`db:"…"`. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-045 | Operaciones multi-módulo sin respuesta inmediata ⇒ Eventos de Integración + Outbox transaccional. | recomendada | AGT-F1-IMPLAN-GEN-001, f1-pro08-plan-implementacion, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-046 | En L1/L2 se comparte instancia PostgreSQL con esquemas y permisos estrictamente separados. | opcional | AGT-F1-ARQ-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-047 | Profundidad de llamadas síncronas entre módulos: recomendado 1..2, **máx. duro 3** saltos; superar ⇒ refactori… | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro07-propuesta-go-first, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-048 | Ambigüedad cero: (a) consulta ⇒ llamada síncrona vía `public/`; reacción a comando ⇒ evento Outbox en proceso;… | obligatoria | AGT-F1-GOFIRST-GEN-001, f1-pro07-propuesta-go-first, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-049 | 1 archivo por CU (`commands/<cu>.go` o `queries/<cu>.go`); prohibido agrupar en un `XService` de N métodos. | obligatoria | AGT-F1-IMPLAN-GEN-001, f1-pro08-plan-implementacion, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-050 | Errores internos se mapean a errores contractuales de `public/`; nunca se devuelve `pgx.ErrNoRows` ni errores … | obligatoria | AGT-F1-IMPLAN-GEN-001, f1-pro08-plan-implementacion, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-051 | El puerto de salida hacia otro módulo se define en el consumidor (`<consumidor>/application/ports`) y se adapt… | obligatoria | AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-052 | Evento de integración guardado en tabla Outbox en la **misma transacción local** que el agregado; despacho así… | obligatoria | AGT-F1-IMPLAN-GEN-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-053 | No crear `shared/domain`, `core` ni `common` gigante; duplicar DTOs ligeros por módulo; `platform/` solo utili… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-054 | Extracción a L3 solo con ≥1 disparador medible: (1) escalado independiente, (2) ciclo de despliegue propio, (3… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, decision-extraccion-microservicio, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-055 | Checklist `CHK-01..CHK-06` (verifica REG-035..REG-044, REG-053). | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, fas002-estandar-monolito-hexagonal-go | Incorporada |
| REG-060 | Todo componente nace en Go salvo que cumpla un criterio estricto de Python o Rust. | obligatoria | AGT-F1-GOFIRST-GEN-001, decision-lenguaje-go-first, f1-pro07-propuesta-go-first | Incorporada |
| REG-061 | Python solo si hay disparador medible de IA/ML: RAG avanzado (chunking semántico, embeddings, re-ranking, eval… | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, decision-lenguaje-go-first | Incorporada |
| REG-062 | Python no gestiona lógica de negocio principal, no es API Gateway ni orquestador, no gestiona estado persisten… | obligatoria | AGT-F1-GOFIRST-GEN-001, decision-lenguaje-go-first | Incorporada |
| REG-063 | Rust solo si: sandbox para código no confiable, parser/AST masivo, o procesamiento intensivo donde el GC de Go… | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, decision-lenguaje-go-first | Incorporada |
| REG-064 | Rust no construye CRUD, APIs de negocio estándar, orquestación cambiante ni llama a LLMs. | obligatoria | AGT-F1-GOFIRST-GEN-001, decision-lenguaje-go-first | Incorporada |
| REG-065 | Go↔Python: gRPC (preferido) o HTTP/JSON (FastAPI) o MCP; Go maneja reintentos, *timeouts* y almacenamiento. | obligatoria | AGT-F1-GOFIRST-GEN-001, decision-lenguaje-go-first | Incorporada |
| REG-066 | Go↔Rust: binario CLI vía `stdin`/`stdout` (JSON/Protobuf) o gRPC si es *daemon*; `cgo`/FFI prohibido salvo cue… | obligatoria | AGT-F1-GOFIRST-GEN-001, decision-lenguaje-go-first | Incorporada |
| REG-067 | Python y Rust no se conectan a la BD principal de negocio ni alteran estados; devuelven resultados a Go. | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, decision-lenguaje-go-first | Incorporada |
| REG-068 | Toda asignación a Python o Rust exige mini-ADR (`ADR-SAT-NNN`) que demuestre por qué Go no basta, manteniendo … | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, decision-lenguaje-go-first, f1-pro07-propuesta-go-first | Incorporada |
| REG-069 | Fases: `POLI-F1` 100 % Go; `POLI-F2` Python solo por disparador; `POLI-F3` Rust solo por disparador. No inicia… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-IMPLAN-GEN-001, decision-lenguaje-go-first, f1-pro09-arquitectura | Incorporada |
| REG-070 | Go no entrena modelos ni ejecuta código no confiable sin aislamiento de SO/sandbox. | obligatoria | decision-lenguaje-go-first | Incorporada |
| REG-071 | Ubicación de satélites: `services/<nombre>` (Python, p. ej. `services/ai-rag`) y `engines/<nombre>` (Rust, p. … | opcional | decision-lenguaje-go-first | Incorporada |
| REG-072 | Responsabilidades de Go: núcleo DDS, reglas, workflows, gates, orquestación multiagente, MCP, artefactos `.md`… | obligatoria | decision-lenguaje-go-first | Incorporada |
| REG-080 | `F1-PRO-07` separa dos líneas: RF (componentes y reglas) en `rf/` y CU (orquestación y contratos) en `cu/`; 1 … | obligatoria | AGT-F1-GOFIRST-GEN-001, f1-pro07-propuesta-go-first | Incorporada |
| REG-081 | Mapeo hexagonal: RF → `domain/` + `application/ports/` + `adapters/outbound/`; CU → `application/commands | obligatoria | AGT-F1-GOFIRST-GEN-001, f1-pro07-propuesta-go-first | Incorporada |
| REG-082 | Árbol de decisión en orden: ¿ML/RAG/NLP exclusivo de Python? → Go+Python (ADR); si no, ¿sandbox o rendimiento … | obligatoria | AGT-F1-GOFIRST-GEN-001, decision-lenguaje-go-first, f1-pro07-propuesta-go-first | Incorporada |
| REG-083 | Estructura exacta de `F1-ART-06-GO-FIRST/` (índice, estándares, catálogo YAML+JSON, `rf/`, `cu/`, `adr-satelit… | obligatoria | AGT-F1-GOFIRST-GEN-001, f1-pro07-propuesta-go-first, f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-084 | `GO-RF-*.md`: 5 secciones (Identificación y trazabilidad; Decisión de lenguaje; Componentes hexagonales; Están… | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro07-propuesta-go-first | Incorporada |
| REG-085 | `GO-CU-*.md`: 4 secciones (Identificación y trazabilidad + tipo CQRS; Decisión de lenguaje; Diseño de flujo he… | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro07-propuesta-go-first | Incorporada |
| REG-086 | `catalogo-decisiones.yaml` con `schema_version`, `proceso`, `entregable`, `fuente_f1_sub_02`, `resumen{total_r… | obligatoria | AGT-F1-GOFIRST-GEN-001, f1-pro07-propuesta-go-first | Incorporada |
| REG-087 | `catalogo-decisiones.json` es espejo exacto del YAML, validado contra esquema. | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro07-propuesta-go-first | Incorporada |
| REG-088 | G-07: G07-01 cobertura 100 % sin huérfanos; G07-02 `module_id` ∈ manifest; G07-03 Python/Rust con ADR y Go orq… | obligatoria | AGT-F1-SUB03-AUDIT-001, f1-pro07-propuesta-go-first | Incorporada |
| REG-089 | `lenguaje` ∈ {`GO_ONLY`, `GO_PLUS_PYTHON`, `GO_PLUS_RUST`, `GO_PLUS_PYTHON_RUST`}, derivado de la unión de len… | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, decision-lenguaje-go-first, f1-pro07-propuesta-go-first | Incorporada |
| REG-090 | Estructura exacta de `F1-ART-07-PLAN-IMPLEMENTACION/` (+ extensiones de REG-112). | obligatoria | AGT-F1-IMPLAN-GEN-001, f1-pro08-plan-implementacion | Incorporada |
| REG-091 | `IMP-*.md`: Referencia; Cómo implementar (árbol Go, firmas, persistencia en `db_schema`); Desafíos (tabla `Des… | obligatoria | AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro08-plan-implementacion | Incorporada |
| REG-092 | `PLAN-MOD-*.md`: Alcance; Contratos públicos; Dependencias entrantes/salientes (solo `/public`, 0 ciclos); Ord… | obligatoria | AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro08-plan-implementacion | Incorporada |
| REG-093 | `plan-maestro-modulos.yaml` con DAG, orden topológico y fases `POLI-F1 → POLI-F2 → POLI-F3`. | obligatoria | AGT-F1-IMPLAN-GEN-001, f1-pro08-plan-implementacion | Incorporada |
| REG-094 | Categorías de desafío obligatorias a evaluar: concurrencia/carrera; consistencia eventual/idempotencia/reinten… | obligatoria | AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro08-plan-implementacion | Incorporada |
| REG-095 | Orden de construcción de adentro hacia afuera: `domain → application → public → adapters`. | obligatoria | AGT-F1-IMPLAN-GEN-001, f1-pro08-plan-implementacion | Incorporada |
| REG-096 | G-08: G08-01 cobertura; G08-02 DAG; G08-03 cero violaciones FAS-002; G08-04 todo desafío Crítico/Alto con miti… | obligatoria | AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro08-plan-implementacion | Incorporada |
| REG-097 | Estructura exacta de `F1-ART-08-ARQUITECTURA/`. | obligatoria | AGT-F1-ARQ-GEN-001, f1-pro09-arquitectura | Incorporada |
| REG-098 | `01_ARQUITECTURA_ACTUAL.md`: topología, diagrama de contenedores, DAG, persistencia (1 `db_schema`/módulo) + O… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura | Incorporada |
| REG-099 | `02_ARQUITECTURA_FUTURA.md`: candidatos de extracción desde desafíos F1-PRO-08, disparadores, *Strangler Fig* … | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-SUB03-AUDIT-001, decision-extraccion-microservicio, f1-pro09-arquitectura | Incorporada |
| REG-100 | `ARQ-PARTE-<module_id>.md`: `module_spec` YAML (FAS-002 §3.5), diagrama hexagonal, mapeo RF/CU, contratos y ev… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura | Incorporada |
| REG-101 | `03_MATRIZ_TRAZABILIDAD_FINAL.csv` cruza V4 ↔ RF ↔ CU ↔ Módulo ↔ Go-First ↔ Plan ↔ Parte, sin RF/CU perdidos. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura | Incorporada |
| REG-102 | `contratos/architecture-manifest.yaml` (módulos, esquemas, DAG, versiones) y `public-contracts-registry.yaml` … | obligatoria | AGT-F1-ARQ-GEN-001, f1-pro09-arquitectura | Incorporada |
| REG-103 | G-09: G09-01 trazabilidad 100 %; G09-02 coherencia 01/02/por-parte/manifest; G09-03 CHK-01..06 al 100 %. | obligatoria | AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura | Incorporada |
| REG-104 | Cada proceso emite un artefacto integral YAML/JSON que indexa el 100 % de sus `.md` individuales. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-GOFIRST-GEN-001, AGT-F1-IMPLAN-GEN-001, f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-105 | Alineación 1:1 de identificadores entre F1-SUB-02, F1-E-13, F1-E-14 y F1-ART-08. | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-GOFIRST-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, f1-pro09-arquitectura, f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-106 | `00_INDICE_ARQUITECTURA.md` organiza las vistas según ISO/IEC/IEEE 42010. | obligatoria | AGT-F1-ARQ-GEN-001, f1-pro09-arquitectura | Incorporada |
| REG-107 | Secuencia estricta `F1-PRO-07 → F1-E-13 → F1-PRO-08 → F1-E-14 → F1-PRO-09`; cada proceso inicia solo con el ga… | obligatoria | ORQUESTADOR, f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-110 | La decisión de lenguaje se toma **por componente/funcionalidad** dentro de cada RF (y CU si invoca satélites);… | obligatoria | AGT-F1-GOFIRST-GEN-001, AGT-F1-SUB03-AUDIT-001, decision-lenguaje-go-first, f1-pro07-propuesta-go-first | Incorporada |
| REG-111 | Cardinalidad de documentos idéntica al ejemplo del usuario (10 RF + 5 CU ⇒ 15 en F1-PRO-07). Coincide con REG-… | obligatoria | AGT-F1-GOFIRST-GEN-001, f1-pro07-propuesta-go-first | Incorporada |
| REG-112 | `F1-PRO-08` usa toda la información disponible (RF, CU, Go-First, manifest) y emite artefactos DDS adicionales… | obligatoria | AGT-F1-IMPLAN-GEN-001, f1-pro08-plan-implementacion, f1-sub03-contrato-y-trazabilidad | Incorporada |
| REG-113 | Al menos una skill o un subagente por cada uno de los tres procesos. | obligatoria | ORQUESTADOR | Incorporada |
| REG-114 | `F1-PRO-09` describe un monolito de binario único con arquitectura hexagonal interna por módulo y submódulo. | obligatoria | AGT-F1-ARQ-GEN-001, f1-pro09-arquitectura | Incorporada |
| REG-120 | Ningún artefacto sin necesidad; todo artefacto trazable a su origen; toda salida verificable; separar hechos d… | obligatoria | AGT-F1-ARQ-GEN-001, AGT-F1-GOFIRST-GEN-001, AGT-F1-IMPLAN-GEN-001, AGT-F1-SUB03-AUDIT-001, ORQUESTADOR, decision-extraccion-microservicio, f1-sub03-contrato-y-trazabilidad | Incorporada |

**Resultado:** 96 reglas · 96 incorporadas · sin destino: ninguna.

## 2. NEC → CAP → artefacto

| NEC | CAP | Artefacto(s) |
| :--- | :--- | :--- |
| NEC-01 | CAP-01, CAP-10 | HER-01 `entradas`, `f1-sub03-contrato-y-trazabilidad`, ORQUESTADOR |
| NEC-02 | CAP-02 | `fas002-estandar-monolito-hexagonal-go` |
| NEC-03 | CAP-03 | `decision-lenguaje-go-first` |
| NEC-04 | CAP-04 | `f1-pro07-propuesta-go-first` + `AGT-F1-GOFIRST-GEN-001` |
| NEC-05 | CAP-05 | `f1-pro08-plan-implementacion` + `AGT-F1-IMPLAN-GEN-001` |
| NEC-06 | CAP-06 | `f1-pro09-arquitectura` + `AGT-F1-ARQ-GEN-001` |
| NEC-07 | CAP-07 | `decision-extraccion-microservicio` |
| NEC-08 | CAP-08 | `AGT-F1-SUB03-AUDIT-001` |
| NEC-09 | CAP-09 | HER-01 `g07`/`g08`/`g09` |
| NEC-10 | CAP-11 | ORQUESTADOR |
## 3. Verificaciones V-01…V-12

| ID | Verificación | Resultado | Evidencia |
| :--- | :--- | :--- | :--- |
| V-01 | Cobertura normativa | **PASS** | 96/96 REG con ≥ 1 artefacto (§1); iteración 1 detectó REG-072 y REG-113 sin destino y se corrigieron |
| V-02 | Trazabilidad inversa | **PASS** | Cada skill y agente declara `Necesidades`/`needs` e `incorporated_rules` o tabla de reglas |
| V-03 | No duplicación | **PASS** | Un único auditor (DEC-08); reglas FAS-002 solo en su skill, el resto la referencia por nombre |
| V-04 | Dependencias acíclicas | **PASS** | Skills base → pro07 → pro08 → pro09; agentes → skills; auditor → skills (03 §6) |
| V-05 | Privilegio mínimo | **PASS** | Generadores `write_scoped` por tarea; auditor `review_only` sin shell ni escritura (adaptador `tools: Read, Grep, Glob`) |
| V-06 | Propiedad de archivos | **PASS** | Lotes con IDs disjuntos y un módulo por lote; consolidaciones secuenciales; `auditoria/` y `_control/` solo orquestador |
| V-07 | Autocontención | **PASS** | Cada artefacto incluye sus reglas en forma verificable y plantillas; dependencias solo por nombre de skill |
| V-08 | Contratos completos | **PASS** | 7 skills con Entradas/Procedimiento/Reglas/Salida/Verificación (validado por script); 4 fichas con los 25 campos |
| V-09 | Límites exactos | **PASS** | 2..31, ≠ public, `^v[1-9][0-9]*$`, 1..50, 1..20 (3..8), ≤ 3 saltos (1..2), 100..30000 (3000), N + M, ≤ 10 por lote [SUP] |
| V-10 | Honestidad | **PASS** | Herramientas declaradas por función; adaptadores con aviso de verificación de versión; "No asumir skill instalada" |
| V-11 | Riesgos | **PASS** | Cada skill y agente con riesgos, mitigación y condiciones de parada |
| V-12 | Orquestación | **PASS** | `ORQUESTADOR.md` con matriz de delegación, orden, gates, anti-colisión e integración |

Prueba de HER-01 (fixture sintético en `skills/f1-sub03-contrato-y-trazabilidad/tests/`): 4/4 subcomandos PASS con datos válidos; con defectos inyectados detectó documento faltante + huérfano (G07-01b, G07-04d), ciclo entre módulos y orden topológico inválido (G08-02c/d), SQL cruzado y esquema `public` (G08-03), `db_schema: public` y `timeout_ms: 0` (G09-03a), y `FAIL` en F1-PRO-06 ⇒ exit 2.
