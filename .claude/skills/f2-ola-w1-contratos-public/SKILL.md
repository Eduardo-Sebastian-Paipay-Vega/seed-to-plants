---
name: f2-ola-w1-contratos-public
description: "Construye la Ola W1 (Contratos Públicos y Topología) de Fase 2 First Go: por cada módulo el paquete public/ con contract.go (interfaz versionada V1 con context.Context primero), dto.go, errors.go y events.go, más sus pruebas de contrato, congelando las fronteras antes de la lógica interna. Úsala para cualquier WP-W1-*, para versionar o cambiar un contrato público, o al definir eventos de integración."
---

# Ola W1 — Contratos públicos `public/` y Topología (`FAS-003-W1`)

**ID:** SKL-F2-008 · **Versión:** 1.1.0 · **Estado:** APROBADO · **Estándar detallado:** [`references/estandar-w1-fas003.md`](references/estandar-w1-fas003.md) · **Gate de salida:** `V2` (`f2-gate-v2-contratos-rf-cu`)

## Propósito y función
Congela la frontera de cada módulo (*contract-first*, `Zero-Leakage`) en **5 fases internas (`F1-W1..F5-W1`)** validando visibilidad topológica unidireccional (`dag_level k` solo ve `public/` de `< k`), estándares `W1-STD-01..06` y verificaciones `VER-W1-01..06` detallados en [`references/estandar-w1-fas003.md`](references/estandar-w1-fas003.md). Ninguna línea de `domain/`, `application/` o `adapters/` se escribe antes de que `W1` pase el Gate `V2`.

## Cuándo usarla / cuándo no
- **Usar:** WP de W1; cambios de contrato posteriores (requieren reabrir el WP de W1 por el orquestador y nueva versión si rompen compatibilidad).
- **No usar:** para implementar la fachada (`local_facade.go` → `f2-capa-inbound`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| `contracts` y `functionalities` del blueprint aprobado | YAML | `f2-blueprint-modulo-11d` | Sí |
| `tests/arch` operativo (gate W0 PASS) | — | W0 | Sí |

## Procedimiento
1. Crear `internal/modules/<m>/public/` con **4 archivos** (REG-056, REG-117) y `package public`.
2. **`contract.go`**: `type <Modulo>ContractV1 interface { … }`; cada método `Metodo(ctx context.Context, req XReq) (XRes, error)` (REG-003); 1..20 métodos, recomendado 3..8 (REG-016); solo queries síncronas y comandos que el consumidor necesita de forma inmediata (resto por eventos, REG-026).
3. **`dto.go`**: structs inmutables por convención (sin setters; slices copiados al construir), solo primitivos, `time.Time` o DTOs de `public/`; **sin** tags `db:`/`gorm:`, sin tipos de `domain/` (REG-010); campos mínimos, nunca hashes, secretos, tokens (REG-073).
4. **`errors.go`**: errores contractuales sentinela (`var ErrProductNotFound = errors.New("inventory: product not found")`), sin detalles técnicos ni SQL (REG-030).
5. **`events.go`**: un struct por evento `<Nombre>V1` con constante de nombre `"<modulo>.<evento>.v1"` (REG-055) y metadatos `EventID`, `CorrelationID`, `OccurredAt` (REG-074).
6. **Pruebas de contrato** `public/contract_test.go`: serialización JSON estable de DTOs/eventos (golden), nombres de eventos con regex, ausencia de tags BD (REG-079).
7. **Versionado**: `contract_version: v1`; un cambio incompatible crea `…ContractV2` en paralelo, nunca rompe `V1` (REG-019).
8. **Gate W1**: `go build ./internal/modules/...` y `go test ./tests/arch/...` verdes para todos los módulos (REG-089). Tras el gate el contrato queda **congelado** (REG-099).

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-089 | W1 crea `public/` de todos los módulos; gate: compilan, `ctx`, sin entidades, `tests/arch`. | OBL | Gate |
| REG-117 | 1 WP por módulo con `contract.go`, `dto.go`, `errors.go`, `events.go`. | OBL | Árbol |
| REG-049 | Todo módulo con `public/` versionado `v1`. | OBL | TestStructureOfStartedModules |
| REG-056 | Contenido de los 4 archivos (interfaz versionada, DTO inmutables, errores seguros, eventos versionados). | OBL | Revisión |
| REG-003 | `ctx context.Context` primer parámetro; solo DTOs de `public/`. | OBL | TestPublicContracts |
| REG-010 | Sin entidades de dominio ni tags `db:`/`gorm:`. | OBL | TestPublicIsClean |
| REG-016 | 1..20 métodos por interfaz (rec. 3..8). | OBL | TestPublicContracts |
| REG-019 | `contract_version ^v[1-9][0-9]*$`; *breaking* → mayor. | OBL | Revisión |
| REG-030 | Errores contractuales sin SQL crudo. | OBL | Prueba de contrato |
| REG-055 | Eventos `<modulo>.<evento>.v<N>`. | OBL | Regex en prueba |
| REG-073 | DTOs mínimos; sin hashes/secretos/tokens. | OBL | Revisión de seguridad |
| REG-074 | Eventos con `event_id`, `correlation_id`. | OBL | Prueba |
| REG-079 | Pruebas de contrato: compatibilidad v1, serialización, mapeo de errores. | OBL | `go test ./internal/modules/<m>/public/...` |
| REG-099 | Tras W1 el contrato queda congelado; cambiarlo requiere reabrir por el orquestador. | OBL | Ledger |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-W1-01 | `internal/modules/<m>/public/{contract,dto,errors,events}.go` | Contrato | Go | Consumidores, fachada |
| OUT-W1-02 | `internal/modules/<m>/public/contract_test.go` | Pruebas de contrato | Go | QA |
| OUT-W1-03 | `reports/subagents/<TASK-ID>.md` | Informe estándar | MD | Orquestador |

```go
// contract.go — plantilla
package public

import "context"

// InventoryContractV1 es la única frontera permitida para módulos consumidores.
type InventoryContractV1 interface {
	CheckAvailability(ctx context.Context, req CheckAvailabilityReq) (CheckAvailabilityRes, error)
}
```
```go
// events.go — plantilla
package public

import "time"

const EventStockReservedV1 = "inventory.stock_reserved.v1"

type StockReservedV1 struct {
	EventID       string
	CorrelationID string
	OccurredAt    time.Time
	ProductID     string
	Quantity      int32
}
```

## Verificación
- [ ] CHK-01 (REG-117, REG-056): 4 archivos por módulo.
- [ ] CHK-02 (REG-003, REG-016): `tests/arch` TestPublicContracts verde.
- [ ] CHK-03 (REG-010, REG-073): sin tags BD, sin tipos de dominio, sin datos sensibles.
- [ ] CHK-04 (REG-055, REG-074, REG-079): pruebas de contrato verdes.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Contrato "gordo" que filtra el modelo interno | ISP ≤20 y DTOs mínimos | >20 métodos → dividir |
| Cambiar `V1` en W2/W3 | Congelado; solo `V2` paralelo | Edición de `V1` tras gate → escalar |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/waves/W1_contratos.yaml` y blueprints `dds-f2-plan/inputs/f1-index.yaml` (con frontmatter/dependencias `contracts`) → Salida `internal/modules/<m>/public/{contract,dto,errors,events}.go` y `reports/subagents/WP-W1-001.md`.
- **Reglas RFC 2119:** Toda interfaz en `public/contract.go` DEBE llevar `ctx context.Context` como primer argumento, `1..20` métodos y DTOs inmutables. El paquete `public/` NO DEBE importar `domain/` ni contener tags `db:`/`gorm:`/`sql:`, hashes o secretos (`REG-010`/`REG-073`).
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Cambio incompatible requerido tras `AUD-W1` | Editar `ContractV1` rompiendo consumidores | Solicitar reapertura al orquestador y publicar `ContractV2` en paralelo (`REG-019`) |
  | Interfaz supera `20` métodos | Mantener interfaz monolítica | Segregar en sub-interfaces cohesivas por rol de consumidor (`REG-016`) |
- **Trío de ejemplos:**
  - *Caso válido:* `InventoryContractV1` con `CheckAvailability(ctx context.Context, req CheckAvailabilityReq)`, `4` archivos en `public/`, eventos `inventory.stock_reserved.v1` y `TestPublicContracts` verde.
  - *Caso borde:* Módulo productor puro sin métodos síncronos consumidos por otros módulos, que define contrato mínimo verificable y catálogo de eventos `events.go` con `EventID` y `CorrelationID`.
  - *Caso inválido:* `public/dto.go` expone `PasswordHash` o etiqueta `db:"user_id"`, o un método omite `context.Context` → `FAIL` en `V2` (`AUD-W1`).

## Trazabilidad
Origen: IN-05, IN-03, IN-04, IN-01 · REG-003, 010, 016, 019, 030, 049, 055, 056, 073, 074, 079, 089, 099, 117 · **Handoff y siguiente paso:** congela fronteras en `V2` (`AUD-W1`) y alimenta la implementación *Inside-Out* (`f2-capa-domain`) en `W2`/`W3`.
