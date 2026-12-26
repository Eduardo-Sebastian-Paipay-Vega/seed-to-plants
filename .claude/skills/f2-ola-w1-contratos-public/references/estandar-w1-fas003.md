# Referencia Normativa Detallada — `FAS-003-W1` (`W1: Contratos Públicos y Topología`)

> **Armonización con `dds-f2-first-go-ecosistema` (`FAS-002` + `FAS-003`):** consolida los estándares `W1-STD-01..06`, los parámetros de `WP-W1-XXX`, las 5 fases internas `F1-W1..F5-W1`, las firmas de `public/` y las verificaciones `VER-W1-01..06`.

## 1. Parámetros Estandarizados por Paquete (`waves/W1_contratos.yaml`)

| Parámetro | Tipo | Formato / Valores | Requerido | Validación armonizada (`FAS-002` + `dds-f2-plan-lint`) |
| :--- | :--- | :--- | :---: | :--- |
| `wp_id` | `string` | `^WP-W1-[0-9]{3}$` | Sí | Único; exactamente `1` WP `public` por módulo del DAG (`L15`). |
| `wave_id` | `enum` | `"W1"` | Sí | Fijo en `W1` (`entry_gate: W0 == PASS`). |
| `module_id` | `string` | `^[a-z][a-z0-9_]{2,31}$` | Sí | `snake_case`; existe en `dag-execution-order.yaml`. |
| `dag_level` | `integer` | `0..10` | Sí | Heredado del ordenamiento topológico (Algoritmo de Kahn). |
| `layer_target` | `enum` | `"public"` | Sí | Prohibido mezclar con otras capas (`REG-098`). |
| `language_target` | `enum` | `"go"` | Sí | `100 %` Go (`REG-097`). |
| `outbound_contracts` | `array<string>` | Lista de `module_id` | Sí | Solo módulos con `dag_level` estrictamente menor (`< k`). |
| `rf_refs` | `array<string>` | `RF-NNN` \| `RF-MOD-SUB-NNN` | Sí | Requerimientos de `F1-ART-05` / `PK-V5` que definen la frontera. |
| `cu_refs` | `array<string>` | `CU-NNN` \| `CU-MOD-NNN` | Sí | Casos de uso de `F1-ART-06` / `Lt-V6` expuestos o disparados. |
| `adr_refs` | `array<string>` | `ADR-NNN` \| `ADR-SAT-NNN` | No | ADRs aplicables al contrato. |
| `depends_on_wp` | `array<string>` | `WP-W0-*` y `WP-W1-*` | Sí | Cierre de `W0` (`WP-W0-002`) y `WP-W1` de sus `outbound_contracts`. |
| `deliverables` | `array<string>` | Rutas `.go` en `public/` | Sí | `contract.go`, `dto.go`, `events.go`, `errors.go`, `contract_test.go`. |
| `verification_cmd` | `string` | CLI | Sí | `go build ./internal/modules/<m>/public/... && go vet ./internal/modules/<m>/public/... && go test ./tests/arch/...`. |

## 2. Fases Internas (`F1-W1` → `F5-W1`) y Reglas `W1-STD-01..06`

1. **`F1-W1` (Validación Topológica):** confirmar `V1` (`W0 == PASS`), `0` ciclos en `dag-execution-order.yaml`, visibilidad unidireccional (`k` solo conoce `public/` de `< k`) y mapeo `1:1` contra `RF`/`CU`.
2. **`F2-W1` (Scaffolding):** crear `internal/modules/<mod>/public/` con `package public`.
3. **`F3-W1` (DTOs y Errores *Zero-Leakage*):** `dto.go` solo con tipos primitivos/`time.Time`/structs de `public/` con tags `json:"..."` (**cero** tags `db:`/`gorm:`/`sql:`, cero entidades de `domain/`, cero secretos/hashes); `errors.go` con errores centinela limpios.
4. **`F4-W1` (Contratos e `IntegrationEvent`):** `contract.go` con interfaz `<Modulo>ContractV1` (o `Service`), `ctx context.Context` como primer argumento, `(Res, error)` y `1..20` métodos; `events.go` con constantes `<module>.<entity_or_event>.v1`, `IntegrationEvent` (`EventName()`, `Aggregate()`) y campos `EventID`, `CorrelationID`, `OccurredAt`, `AggregateID`, `Version`.
5. **`F5-W1` (Verificación `VER-W1-01..06` y Congelación):** `go build`, `go vet`, `contract_test.go` (serialización JSON golden) y `go test -v ./tests/arch/...` antes de congelar en Gate `V2`.
