---
name: decision-lenguaje-go-first
description: Decide, componente por componente, si cada parte de un RF o CU se implementa en Go, Python o Rust (Go por defecto; Python o Rust solo con disparador medible y mini-ADR ADR-SAT-NNN), y define el contrato de frontera Go↔satélite. Úsala siempre que haya que elegir lenguaje, nombrar componentes técnicos, crear un satélite, o revisar si una delegación a Python/Rust está justificada.
---

# Decisión de lenguaje Go-First por componente

**ID:** SKL-GOFIRST · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-04 (POLI), IN-05 §3.2 y §4.4, IN-01.03 · **Necesidades:** NEC-03

## Propósito y función
Transforma una capacidad (RF o CU) en una **lista de componentes con nombre, capa y lenguaje**, más una decisión agregada del ítem y, si hay satélites, su mini-ADR y contrato de frontera. Aplica el principio "Go-First, especialización bajo demanda": Go es dueño del sistema y del flujo de control; Python y Rust son satélites que solo aparecen ante un límite natural de Go.

## Cuándo usarla / cuándo no
- **Usar:** en F1-PRO-07 para cada RF y CU; en F1-PRO-08 al planificar satélites; en F1-PRO-09 al trazar la evolución políglota.
- **No usar:** para ubicar capas hexagonales (→ `fas002-estandar-monolito-hexagonal-go`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| :--- | :--- | :--- | :--- |
| Especificación del RF (EARS, reglas, ACC) o del CU (flujos) | `.md` | PK-V5(.1) / Lt-V6(.1) | Sí |
| Evidencia de rendimiento (profiling/benchmarks) si se alega Rust por rendimiento | dato | RF/CU o ausente | Condicional |

## Procedimiento
1. **Descomponer** el ítem en componentes funcionales (una responsabilidad cada uno). Nombre en `PascalCase`, sustantivo + rol, listo para usar en código: `StockReservationPolicy`, `DemandForecaster`, `CodeSandboxRunner`.
2. **Aplicar el árbol** (§A) a cada componente, en el orden exacto: Python → Rust → Go.
3. **Comprobar límites** (§B): si un componente candidato a Python/Rust contiene lógica de negocio, estado persistente o acceso a la BD de negocio, **divídelo**: la parte de negocio queda en Go.
4. **Agregar** la decisión del ítem (§C) como unión de lenguajes de sus componentes.
5. **Redactar** un `ADR-SAT-NNN` por satélite nuevo (§D); si un satélite ya tiene ADR, reutiliza su ID.
6. **Definir el contrato de frontera** (§E) y la fase POLI de activación.

### §A. Árbol de decisión (REG-060..063, REG-082)
```mermaid
flowchart TD
    A["Componente"] --> B{"¿Requiere ML/RAG/NLP exclusivo de Python?<br/>(embeddings, chunking semántico, re-ranking,<br/>evaluación de modelos, PyTorch/HuggingFace)"}
    B -->|"Sí"| P["PYTHON satélite · Go orquesta · ADR-SAT · POLI-F2"]
    B -->|"No"| C{"¿Sandbox para código no confiable, AST/parsers masivos,<br/>o GC de Go como cuello de botella DEMOSTRADO?"}
    C -->|"Sí"| R["RUST satélite · Go orquesta · ADR-SAT · POLI-F3"]
    C -->|"No"| G["GO (monolito modular hexagonal) · POLI-F1"]
```
Si el disparador de rendimiento no tiene evidencia medida, el componente es **GO** y se anota `trigger_pendiente: "medir con profiling"` (REG-063).

### §B. Responsabilidades y límites (REG-062, 064, 067, 070, 072)
| Lenguaje | SÍ | NO |
| :--- | :--- | :--- |
| Go (defecto) | Reglas de negocio, workflows, gates, orquestación multiagente, MCP, artefactos `.md`, APIs REST/gRPC, CLI, PostgreSQL/Redis, reintentos y *timeouts* hacia satélites | Entrenar modelos; ejecutar código no confiable sin sandbox |
| Python | RAG, embeddings, re-ranking, evaluación, NLP complejo, librerías ML | Lógica de negocio, API Gateway, orquestador, estado persistente, acceso a BD de negocio |
| Rust | Sandboxes, análisis AST, búsqueda masiva, compresión/cripto, procesamiento intensivo medido | CRUD, APIs de negocio, orquestación cambiante, llamadas a LLM, acceso a BD de negocio |

### §C. Decisión agregada (REG-089, CON-001)
| Lenguajes presentes en componentes | `lenguaje` del ítem |
| :--- | :--- |
| Solo GO | `GO_ONLY` |
| GO + PYTHON | `GO_PLUS_PYTHON` |
| GO + RUST | `GO_PLUS_RUST` |
| GO + PYTHON + RUST | `GO_PLUS_PYTHON_RUST` |
Siempre hay al menos un componente GO (el orquestador del caso de uso o el puerto). Un ítem sin componente GO es un error.

### §D. Plantilla `ADR-SAT-NNN-<componente-kebab>.md` (REG-068)
```markdown
# ADR-SAT-NNN · <Componente> en <Python|Rust>
- **Estado:** propuesto · **Fecha:** <YYYY-MM-DD> · **Fase POLI:** POLI-F2 | POLI-F3
- **Ítems que lo usan:** RF-…, CU-… · **Módulo orquestador Go:** <module_id>
## Contexto
<Necesidad del RF/CU y por qué existe el componente.>
## Disparador medible
<Criterio exacto de §A cumplido. Para rendimiento: métrica, umbral y evidencia (benchmark/profiling) o "pendiente de medir" ⇒ en ese caso el ADR NO puede aprobarse y el componente queda en GO.>
## Por qué Go no basta
<Librería o garantía inexistente en Go; alternativas Go evaluadas y descartadas.>
## Opciones consideradas
| Opción | Pros | Contras |
## Decisión
<Satélite en services/<nombre> (Python) | engines/<nombre> (Rust); stateless; sin acceso a BD de negocio.>
## Contrato de frontera
<Protocolo, payload, timeout_ms, reintentos (en Go), idempotencia, errores.>
## Consecuencias
<Operación, despliegue, observabilidad; cómo revertir a Go.>
```

### §E. Contrato de frontera (REG-065, 066, 034)
| Satélite | Protocolo | Payload | Timeout | Reintentos y estado | Ubicación |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Python | gRPC (preferido) · HTTP/JSON FastAPI (prototipo) · MCP | Protobuf / JSON versionado | `timeout_ms` 100..30000 (defecto 3000) vía `context.Context` | Go reintenta y persiste; Python *stateless* | `services/<nombre>` |
| Rust | CLI `stdin`/`stdout` (JSON/Protobuf) · gRPC si es *daemon* | JSON / Protobuf | idem; en CLI además límite de CPU/memoria del sandbox | Go reintenta y persiste; Rust sin BD | `engines/<nombre>` |
`cgo`/FFI prohibido salvo cuello de botella IPC demostrado. En el monolito: puerto `<Nombre>Port` en `application/ports/` + `adapters/outbound/<nombre>_client/`.

## Reglas incorporadas
| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-060 | Todo componente nace en Go salvo criterio estricto. | GATE | Árbol §A registrado |
| REG-061 | Python solo con disparador IA/ML. | GATE | ADR §Disparador |
| REG-062 | Python stateless, sin negocio, sin gateway, sin estado persistente. | NO DEBE | §B |
| REG-063 | Rust solo por sandbox, AST masivo o GC demostrado como cuello de botella. | GATE | ADR con evidencia |
| REG-064 | Rust sin CRUD, sin APIs de negocio, sin LLM. | NO DEBE | §B |
| REG-065 | Go↔Python gRPC/HTTP/MCP; Go gestiona reintentos, *timeouts*, almacenamiento. | DEBE | §E |
| REG-066 | Go↔Rust CLI o gRPC; sin cgo/FFI salvo IPC demostrado. | DEBE | §E |
| REG-067 | Satélites nunca acceden a la BD de negocio. | NO DEBE | `persistencia_bd_negocio: false` |
| REG-068 | Toda delegación con ADR-SAT; Go orquestador. | GATE | HER-01 `G07-03b` |
| REG-069 | Fases POLI-F1 (Go) → POLI-F2 (Python) → POLI-F3 (Rust) por disparador; no 3 lenguajes desde el día 1. | PROCEDIMIENTO | Campo `fase_poli` |
| REG-070 | Go no entrena modelos ni ejecuta código no confiable sin sandbox. | NO DEBE | §B |
| REG-071 | `services/<nombre>`, `engines/<nombre>`. | PUEDE | §E |
| REG-072 | Go es responsable de núcleo, reglas, workflows, gates, orquestación, MCP, artefactos `.md`, APIs, CLI y PostgreSQL/Redis. | DEBE | §B fila Go |
| REG-110 | Decisión por componente; 1, 2 o 3 lenguajes por RF; componentes con nombre propio. | DEBE | `componentes[]` |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-LNG-01 | Tabla de componentes | Tabla | `.md`: `Componente | Responsabilidad | Capa | Lenguaje | Fase POLI | ADR` + bloque YAML `componentes:` | Sección 2–3 de `GO-RF/GO-CU` |
| OUT-LNG-02 | `ADR-SAT-NNN-<comp>.md` | ADR | `.md` (§D) | `adr-satelites/` |
| OUT-LNG-03 | Contrato de frontera | Especificación | `.md` + YAML | Sección 5 de `GO-RF` / sección 3 de `GO-CU` |

Bloque YAML por componente:
```yaml
componentes:
  - { nombre: "StockReservationPolicy", responsabilidad: "…", capa: "domain", lenguaje: "GO", fase_poli: "POLI-F1" }
  - { nombre: "DemandForecaster", responsabilidad: "…", capa: "satelite", lenguaje: "PYTHON", fase_poli: "POLI-F2",
      adr: "ADR-SAT-001", protocolo: "grpc", timeout_ms: 3000, persistencia_bd_negocio: false,
      puerto_go: "DemandForecastPort", cliente_go: "adapters/outbound/demand_forecaster_client" }
```

## Verificación
- [ ] CHK-L01 (REG-110): cada componente tiene nombre `PascalCase`, capa y lenguaje.
- [ ] CHK-L02 (REG-060): hay ≥ 1 componente GO por ítem.
- [ ] CHK-L03 (REG-061/063/068): todo PYTHON/RUST tiene ADR con disparador; si el disparador es rendimiento, hay evidencia medida.
- [ ] CHK-L04 (REG-062/064/067): ningún satélite tiene negocio, estado persistente ni acceso a BD de negocio.
- [ ] CHK-L05 (REG-089): `lenguaje` del ítem = unión de lenguajes de sus componentes.
- [ ] CHK-L06 (REG-065/066): contrato de frontera con protocolo, payload y `timeout_ms` en 100..30000.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Sobre-asignar Python/Rust "por si acaso" | Árbol estricto + ADR obligatorio | Disparador sin evidencia ⇒ componente vuelve a GO |
| Lógica de negocio filtrada al satélite | Paso 3 (dividir) | — |

## Trazabilidad
Origen: IN-04 §1–§5, IN-05 §3.2 y §4.4, IN-01.03 · Consumidores: `f1-pro07…`, `f1-pro08…`, `f1-pro09…` · Dependencias: ninguna.

## Contrato Entrada → Salida, Ambigüedad Cero y Ejemplos (A/B/C)

- **Entrada:** ficha de componente (`RF`/`CU` + requisitos técnicos) desde `F1-SUB-02` / `domain-manifest.yaml`.
- **Salida:** matriz de decisión (`CSV`/`YAML`) con `lenguaje` (`GO` \| `PYTHON` \| `RUST` \| `GO_PLUS_PYTHON_RUST`), `adr_ref` y `contrato_ref` (`timeout_ms ∈ [100, 30000]`).

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Disparador Python/Rust sin evidencia | Asignar satélite por gusto | Devolver componente a `GO` |
| Negocio mezclado dentro de satélite | Permitirlo | Dividir: negocio en `GO`, cómputo/ML detrás de `adapters/outbound/` |

- **Caso A (Válido):** orquestación en `GO`, RAG en `PYTHON` detrás de puerto Go con `ADR-SAT` y contrato `grpc` → `PASS`.
- **Caso B (Borde):** candidato `RUST` sin profiling aún → queda en `GO` hasta benchmark real.
- **Caso C (Inválido):** `PYTHON` dueño de `db_schema` o memoria compartida sin `ADR` → `FAIL` (`ARCH_VIOLATION`).

**Handoff:** decisión de lenguaje → **`f1-pro07-propuesta-go-first`**, **`f1-pro08-plan-implementacion`** y **`f1-pro09-arquitectura`**.
