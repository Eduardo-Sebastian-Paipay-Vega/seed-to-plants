# Catálogo de Esquemas — `F1-ART-01` .. `F1-ART-10`

## Enfoque Documental Obligatorio (`R-DOC-FAS002`)
Todo artefacto **`F1-ART-01..F1-ART-10`** **DEBE** redactarse con el enfoque `FAS-002` (*Bounded Contexts*, `module_id`, `command`/`query`, frontera `public/`, `db_schema != "public"`, `context.Context`, Outbox, sin `shared/domain`).

## `F1-ART-01`: Inventario Maestro de Funcionalidades (`f1-art-01-inventario.csv`)
```csv
funcionalidad_id,nombre,modulo,origen_fase0,tipo,prioridad_moscow,estado_f1
F1-FUNC-001,"...",MOD-01,RF-01-001,usuario_visible,Must,inventariada
```

## `F1-ART-02`: Catálogo de Funciones y Subfunciones (`f1-art-02-funciones.yaml`)
```yaml
funciones:
  - id: F1-FN-001
    funcionalidad_id: F1-FUNC-001
    nivel: funcion # capacidad | operacion | funcion | subfuncion | proceso
    responsabilidad: ""
    reglas_rn: []
    validaciones: []
    entradas: []
    salidas: []
    eventos_estado: []
    dependencias: [] # IDs F1-FN-*
```

## `F1-ART-03`: Matriz de Discriminación de Lenguajes (`f1-art-03-lenguajes.csv`)
```csv
fn_id,modulo,lenguaje,es_satelite,posee_negocio_o_persistencia,justificacion_tecnica,adr_ref,contrato_ref
F1-FN-001,MOD-01,Go,no,si,"Núcleo por defecto (Go-First)",N/A,N/A
F1-FN-002,MOD-04,Python,si,no,"Inferencia NLP/RAG sin equivalente maduro en Go",ADR-002,CTR-004
```

## `F1-ART-04` .. `F1-ART-10` (Resumen Estructural)
- **`F1-ART-04` (Mapa de módulos):** `.md` + `Mermaid` + `f1-art-04-modulos.json` (**`FAS-002` obligatorio**: `public/`, `domain/`, `application/{commands,queries,ports}`, `adapters/{inbound,outbound}`, `db_schema != "public"`, `maturity_level: L2_EXTRACTION_READY`, `tests/arch/`, DAG acíclico). Validado por `go-hexagonal-auditor`.
- **`F1-ART-05` (Mapa de ejecución):** `.md` + `Mermaid` con los **10 pasos obligatorios**: entrada, módulo, funciones, secuencia, validaciones, comunicación, persistencia, salida, errores, fin.
- **`F1-ART-06` (Contratos e interfaces):** `YAML` / `OpenAPI` / `JSON Schema` (fronteras `public/` con `context.Context`, DTOs sin tags `db:`/`gorm:`, `contract_version ^v[1-9][0-9]*$`, `timeout_ms [100, 30000]`, Outbox para eventos y contratos Go ↔ Python/Rust). Validado por `go-hexagonal-auditor`.
- **`F1-ART-07` (Modelo de datos y estados):** `SQL DDL` + `YAML` FSM + `Mermaid erDiagram`.
- **`F1-ART-08` (ADRs):** `ADR-XXX-titulo.md` (obligatorio para cada satélite `Python`/`Rust` y decisiones clave).
- **`F1-ART-09` (Plan `First Go`):** `YAML` + `CSV` con orden DAG sin ciclos, base fundacional y entregas incrementales.
- **`F1-ART-10` (Pruebas y aceptación):** `CSV` + `.feature` (Gherkin) mapeando cada componente a su DoD.
