---
name: f2-capa-inbound
description: "Paso D Inside-Out de un módulo Go hexagonal en Fase 2: local_facade.go que implementa el contrato public/ delegando en los casos de uso y traduciendo errores, handlers HTTP net/http (o gRPC) con validación estricta, límites de payload, rate limiting, timeouts y rechazo de campos desconocidos, y listeners de eventos idempotentes, con pruebas de contrato y smoke tests. Úsala para cualquier WP con layer_target inbound."
---

# Paso D — Capa `adapters/inbound/`

**ID:** SKL-F2-012 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-05 §2.2 Paso D; IN-03 §3.1, §4.1; IN-04 Paso 6, §5 · **Necesidades:** NEC-008, NEC-010

## Propósito y función
Abre el módulo al exterior sin filtrar su interior: la fachada satisface `public/`, HTTP expone la API externa con controles OWASP y los listeners reaccionan a eventos de otros módulos exactamente una vez.

## Cuándo usarla / cuándo no
- **Usar:** WP `layer_target: inbound`, tras `DONE` de los Pasos B (y C si existe).
- **No usar:** para cablear en `cmd/server` (→ W4); el módulo solo expone constructores.

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| `public/contract.go` congelado | Go | W1 | Sí |
| Handlers de CU | Go | Paso B | Sí |
| `consumes_events` del blueprint | YAML | blueprint | Si consume |

## Procedimiento
1. **`adapters/inbound/local_facade.go`**: `type Facade struct{…handlers}` + `var _ public.<M>ContractV1 = (*Facade)(nil)`; cada método mapea DTO → comando/consulta, invoca el CU y traduce errores internos a `public/errors.go` (nunca errores SQL, REG-030, REG-064).
2. **`adapters/inbound/http/`** (`net/http`, REG-027): `http.MaxBytesReader` (límite de body explícito, p. ej. 1 MiB salvo blueprint), `json.Decoder.DisallowUnknownFields()` (mass assignment), validación sintáctica estricta, timeout por petición vía `context.WithTimeout` (100..30000 ms), middleware de rate limiting, extracción de identidad/tenant del `ctx` (lo inyecta `platform/security`), invocación del CU, serialización con DTO de respuesta mínimo (REG-065, REG-071, REG-073, REG-015). Exponer `func Register(mux *http.ServeMux, deps …)` para W4 (REG-024).
3. **`adapters/inbound/events/`**: suscriptores de `<otro>.<evento>.v1`; validan firma/metadatos (`event_id`, `correlation_id`), comprueban/insertan `event_id` en `<m>.processed_events` **en la misma transacción** que el efecto; duplicado → ack sin efecto (REG-066, REG-074).
4. **Pruebas**: contrato de la fachada (cada método, mapeo de errores, REG-079); handlers con `httptest` (400 por campo desconocido, 413 por tamaño, 401/403 sin actor o sin permiso, 429 por rate limit, 200/201 feliz); listener con doble entrega del mismo evento → un solo efecto; smoke test del paquete.
5. **Verificar**: `go test -race ./internal/modules/<m>/adapters/inbound/... && go test ./tests/arch/...`.
6. **DoD del módulo** (último WP del módulo): solicitar a QA la ejecución de `f2-validacion-y-dod` completa del módulo (REG-083).

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-064 | `local_facade.go` implementa `public/contract.go`, delega y traduce errores. | OBL | Aserción de interfaz + pruebas |
| REG-065 | HTTP/gRPC valida sintaxis y tamaño, extrae identidad/tenant de `ctx`, invoca CU, serializa. | OBL | `httptest` |
| REG-066 | Listeners con idempotencia mediante `processed_events`. | OBL | Prueba de doble entrega |
| REG-071 | OWASP API1/3/4: esquema estricto, límite de body, rate limiting, timeout por petición, rechazo de campos desconocidos. | OBL | `httptest` (400/413/429) |
| REG-072 | Identidad desde `ActorContext`; authz en `application/`. | OBL | Revisión |
| REG-073 | Respuestas con campos mínimos; sin hashes/secretos/tokens. | OBL | Revisión |
| REG-074 | Validación de `event_id`/`correlation_id`/firma. | OBL | Prueba |
| REG-030 | Sin errores SQL crudos hacia fuera. | OBL | Prueba de contrato |
| REG-027 | `net/http` por defecto. | OBL | Imports |
| REG-024 | Sin cableado en el módulo; solo `Register`/`New…` para W4. | OBL | Revisión |
| REG-023 | `adapters/inbound/` 1..N (al menos fachada local o HTTP). | OBL | Árbol |
| REG-079 | Pruebas de contrato de la fachada. | OBL | `go test` |
| REG-083 | DoD del módulo al cerrar el último WP. | OBL | Informe de QA |
| REG-096 / REG-098 | Paso D último; solo este módulo. | OBL | Ledger + diff |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-IN-01 | `adapters/inbound/{local_facade.go, http/, events/}` + pruebas | Código | Go | W4 |
| OUT-IN-02 | Informe con matriz `endpoint/evento | CU | controles OWASP probados` | Informe | MD | Orquestador, seguridad |

## Verificación
- [ ] CHK-01 (REG-064): `var _ public.<M>ContractV1 = (*Facade)(nil)` compila.
- [ ] CHK-02 (REG-071): pruebas 400/413/429/timeout verdes.
- [ ] CHK-03 (REG-066, REG-074): doble entrega → un efecto.
- [ ] CHK-04 (REG-024): sin edición de `cmd/`.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Lógica de negocio en el handler | Solo mapeo + invocación de CU | Regla en handler → mover a application |
| Efecto + marca de procesado en transacciones distintas | Misma transacción | Detectado → `FAIL` |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/implementation-plan.yaml` (Paso D `inbound`, con frontmatter/dependencias de Pasos B/C `DONE`) y `dds-f2-plan/blueprints/inventory.module_blueprint.yaml` → Salida `local_facade.go`, handlers `net/http`, listeners idempotentes y matriz OWASP en `reports/subagents/WP-W2-004.md`.
- **Reglas RFC 2119:** `local_facade.go` DEBE satisfacer en compilación `public.<M>ContractV1`, y todo endpoint HTTP DEBE aplicar `http.MaxBytesReader`, `DisallowUnknownFields()`, timeout y rate limiting (`REG-071`). `adapters/inbound/` NO DEBE contener reglas de negocio, filtrar errores SQL ni editar `cmd/server/main.go` (`REG-024`).
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Blueprint no indica límite máximo de body HTTP | Dejar `r.Body` sin límite (`DoS`) | Aplicar `http.MaxBytesReader` con `1 MiB` por defecto (`413 Payload Too Large`) |
  | Evento recibido dos veces con el mismo `event_id` | Ejecutar el efecto de negocio por duplicado | Verificar/insertar `event_id` en `<m>.processed_events` en la misma transacción y devolver `ACK` sin efecto (`REG-066`) |
- **Trío de ejemplos:**
  - *Caso válido:* `Facade` compila contra `public.InventoryContractV1`, `httptest` verifica `400`/`413`/`401`/`403`/`429`/`200` y el listener procesa doble entrega con un único efecto persistido.
  - *Caso borde:* Módulo interno sin endpoints HTTP externos que implementa `adapters/inbound/local_facade.go` y suscriptores `adapters/inbound/events/` (`REG-023`).
  - *Caso inválido:* Handler HTTP que calcula descuentos de negocio, ignora campos JSON desconocidos o cablea dependencias directamente en `cmd/server/` → `FAIL`.

## Trazabilidad
Origen: IN-05 Paso D, IN-03, IN-04 · REG-015, 023, 024, 027, 030, 064…066, 071…074, 079, 083, 096, 098 · **Handoff y siguiente paso:** dispara el `DoD` completo del módulo en `f2-validacion-y-dod` y alimenta el ensamblaje final `W4` (`f2-ola-w4-integracion-cierre`).
