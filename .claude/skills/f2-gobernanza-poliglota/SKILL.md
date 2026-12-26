---
name: f2-gobernanza-poliglota
description: "Gate de lenguaje Go-First (DDS-POLY-001) para Fase 2: decide si un componente va en Go (por defecto) o si un satélite Python/Rust está justificado, y emite el ADR correspondiente. Úsala siempre que alguien proponga Python, Rust, cgo/FFI, un microservicio de IA/RAG, un sandbox o \"optimizar con otro lenguaje\", y al asignar language_target a cualquier WP."
---

# Gobernanza políglota Go-First (Gate de lenguaje)

**ID:** SKL-F2-002 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-02 (DDS-POLY §1–§5), IN-04 §2 D6 y §4.1, IN-05 R-06/R-09 · **Necesidades:** NEC-005

## Propósito y función
Convierte una propuesta de componente en una decisión de lenguaje trazable: `go` (por defecto) o `python`/`rust` solo con disparador medible y ADR aprobado. En `F2-FIRSTGO` la respuesta normal es Go; la skill existe para impedir la fuga políglota y documentar candidatos a disparador futuro.

> Desambiguación (AMB-001): `POLI-FASE2` (introducir Python) y `POLI-FASE3` (introducir Rust) de DDS-POLY **no** son `F2-FIRSTGO`.

## Cuándo usarla / cuándo no
- **Usar:** al fijar `language_target` de cada WP; ante cualquier propuesta Python/Rust/cgo; en la revisión de ADR de W4.
- **No usar:** para decidir extracción a microservicio (→ `f2-decision-evolucion-l3`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| Propuesta de componente (qué hace, entradas/salidas) | texto | planificador / implementador | Sí |
| Evidencia medible (benchmarks, profiling, librería inexistente en Go) | archivos | proponente | Solo si ≠ Go |
| ADR heredados de F1-ART-05 | `.md` | F1 | Si existen |

## Procedimiento
1. **Clasificar la necesidad**: ¿librerías ML/IA exclusivas de Python? ¿sandbox de código no confiable o cuello de botella de CPU/memoria demostrado? Si ninguna → **Go** (REG-037). Fin.
2. **Verificar límites del lenguaje propuesto** contra REG-046 (Rust no CRUD/APIs/LLM; Python sin lógica de negocio, gateway, orquestación ni estado). Si viola → **Go**.
3. **Verificar disparador medible**: Python solo con REG-043; Rust solo con REG-044 (benchmarks/profiling adjuntos). Sin evidencia → **Go** y registrar `candidato_disparador` (REG-114).
4. **Verificar fase**: en `F2-FIRSTGO` todo WP es `go` (REG-097); una excepción exige ADR **aprobado por el orquestador** que demuestre límite medible (REG-100).
5. **Diseñar la frontera** si se aprueba: Python vía gRPC/HTTP-JSON/MCP *stateless* (REG-040); Rust vía CLI stdin/stdout o gRPC daemon, sin cgo/FFI salvo IPC demostrado (REG-041); encapsulado como adaptador outbound con `timeout_ms` y validación de respuesta (REG-063); sin credenciales de BD (REG-038, REG-077).
6. **Emitir ADR** (plantilla) y actualizar `adr_refs` del WP.

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-036 | Go es dueño de flujo de control, estado, negocio, APIs, PostgreSQL y orquestación; Python/Rust son satélites. | OBL | Inventario de componentes |
| REG-037 | `POLY/Gate-1`: sin necesidad ML exclusiva ni aislamiento/rendimiento crítico → Go. | OBL | `language_target` |
| REG-038 | `POLY/Gate-2`: Python/Rust no se conectan a PostgreSQL principal ni alteran estados; devuelven a Go. | OBL | Sin DSN/credenciales en satélites |
| REG-039 | `POLY/Gate-3`: ADR previo que justifique por qué Go no basta. | OBL | ADR referenciado |
| REG-040 | Go↔Python: gRPC (preferido), HTTP/JSON FastAPI (prototipo) o MCP; *stateless*; Go maneja reintentos, timeouts y almacenamiento; sin memoria compartida. | OBL | Revisión del adaptador |
| REG-041 | Go↔Rust: CLI stdin/stdout (JSON/Protobuf) o gRPC daemon; evitar `cgo`/FFI salvo cuello de botella de IPC demostrado. | OBL | Revisión del adaptador |
| REG-043 | Python solo si LLM directo desde Go no basta y hace falta RAG avanzado, evaluación de modelos o librerías ML inexistentes en Go; en `/services/ai-*`. | OBL | ADR con evidencia |
| REG-044 | Rust solo para sandbox de código no confiable o umbrales superados demostrados con *profiling*/benchmarks; en `/engines/*`. | OBL | ADR con benchmarks |
| REG-045 | No inicializar repos/servicios en los 3 lenguajes desde el día 1. | OBL | Inventario del repo |
| REG-046 | Rust ≠ CRUD/APIs negocio/LLM; Python ≠ negocio/gateway/orquestador/estado persistente; Go ≠ entrenar modelos ni ejecutar código no confiable sin sandbox. | OBL | Revisión |
| REG-063 | Satélite = adaptador outbound con `timeout_ms` (100..30000) y validación de respuesta. | OBL | Inspección |
| REG-077 | Satélites sin credenciales de BD; código no confiable en sandbox Rust con límites de CPU, RAM y red. | OBL | Revisión |
| REG-097 | `FAS003/R-06`: todo WP de F2-FIRSTGO con `language_target: "go"`. | OBL | `dds-f2-plan-lint lint` (L07) |
| REG-100 | `FAS003/R-09`: sin Python/Rust en F2 sin ADR aprobado con límite técnico medible. | OBL | L07 + aprobación del orquestador |
| REG-114 | Propuesta Python/Rust para tarea estándar → mantener `go` y registrar candidato a disparador futuro. | OBL | `candidatos-disparador.md` |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-POLY-01 | `docs/adr/ADR-NNN-lenguaje-<componente>.md` (SUP-011) | ADR | `.md` | Orquestador (aprueba), plan (`adr_refs`) |
| OUT-POLY-02 | `dds-f2-plan/candidatos-disparador.md` | Registro | `.md` | W4 (métricas base), post-F2 |

```markdown
# ADR-NNN — Lenguaje para <componente>
Estado: PROPUESTO | APROBADO | RECHAZADO · Fecha · Decisor: orquestador
## Contexto (necesidad, WP, RF/CU)
## Gate 1 — ¿requiere ML exclusivo o aislamiento/rendimiento crítico? (sí/no + evidencia)
## Gate 2 — ¿accede a PostgreSQL o altera estado? (debe ser NO)
## Gate 3 — Evidencia medible (benchmarks, profiling, librería inexistente en Go)
## Opciones (Go / Python / Rust) con consecuencias
## Decisión y frontera (gRPC | HTTP | MCP | CLI) · timeout_ms · validación de respuesta
## Consecuencias y plan de reversión
```

`candidatos-disparador.md`: `| Fecha | WP | Propuesta | Lenguaje sugerido | Disparador a medir (métrica + umbral) | Estado: candidato |`.

## Verificación
- [ ] CHK-01 (REG-037, REG-097): todo WP F2 `go` o con ADR APROBADO.
- [ ] CHK-02 (REG-038, REG-077): ningún satélite con credenciales de BD.
- [ ] CHK-03 (REG-039, REG-043, REG-044): cada ADR ≠ Go contiene evidencia medible.
- [ ] CHK-04 (REG-040, REG-041, REG-063): frontera tipada, *stateless*, con `timeout_ms` y validación.
- [ ] CHK-05 (REG-114): propuestas rechazadas registradas como candidatos.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Aprobar Python/Rust "por comodidad" | Exigir evidencia medible | Sin evidencia → rechazar |
| Satélite con lógica de negocio | REG-046 | Detectado → rechazar ADR |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/inputs/f1-index.yaml` y `dds-f2-plan/implementation-plan.yaml` (con frontmatter/metadatos `language_policy: GO_FIRST`) → Salida `dds-f2-plan/candidatos-disparador.md`, actualización de `adr_refs` en `dds-f2-plan/implementation-plan.yaml` y `docs/adr/ADR-001-lenguaje.md`.
- **Reglas RFC 2119:** Todo WP en `F2-FIRSTGO` DEBE declararse con `language_target: "go"` salvo `ADR` aprobado con límite técnico medible. Un satélite `python`/`rust` NO DEBE poseer credenciales de PostgreSQL principal, lógica de negocio ni estado persistente.
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Se pide Python/Rust sin benchmarks ni librería exclusiva | Aprobar satélite por preferencia | Fijar `language_target: "go"` y anotar en `dds-f2-plan/candidatos-disparador.md` |
  | Se propone `cgo`/FFI directo con Rust | Acoplar memoria en el binario Go | Exigir frontera CLI stdin/stdout o gRPC con `timeout_ms` (`REG-041`) |
- **Trío de ejemplos:**
  - *Caso válido:* CRUD/reglas financieras o llamada HTTP a API externa → `language_target: "go"`.
  - *Caso borde:* Inferencia ML con modelo PyTorch local respaldada por `ADR-SAT-001` aprobado → satélite Python *stateless* tras adaptador outbound Go con `timeout_ms: 3000` y sin DSN de BD.
  - *Caso inválido:* Servicio Python conectado a PostgreSQL o microservicio Rust para endpoints REST de negocio → rechazado (`REG-038`/`REG-046`).

## Trazabilidad
Origen: IN-02, IN-04 D6, IN-05 R-06/R-09 · REG-036…046, 063, 077, 097, 100, 114 · **Handoff y siguiente paso:** alimenta `f2-blueprint-modulo-11d`, `f2-generar-plan-implementacion` y la revisión W4 en `f2-ola-w4-integracion-cierre`.
