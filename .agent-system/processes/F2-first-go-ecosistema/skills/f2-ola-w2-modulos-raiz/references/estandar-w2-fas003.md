# Referencia Normativa Detallada — `FAS-003-W2` (`W2: Módulos Raíz · DAG Nivel 0`)

> **Armonización con `dds-f2-first-go-ecosistema` (`FAS-002` + `FAS-003`):** integra el estándar de Módulos Raíz (`dag_level == 0`) con el monolito modular hexagonal en Go (`snake_case` `module_id == db_schema`, secuencia *Inside-Out* `domain → application → outbound → inbound` y frontera exclusiva `public/`).

## 1. Parámetros Obligatorios de `W2` (`waves/W2_dag_nivel_0.yaml`)

| Parámetro | Tipo | Rango / Formato armonizado | Obligatorio | Regla de validación |
| :--- | :--- | :--- | :---: | :--- |
| `wave_id` | `enum` | `"W2"` | Sí | Fijo en `W2` (`entry_gate: V2 / W1 == PASS`). |
| `wp_id` | `string` | `^WP-W2-[0-9]{3}$` | Sí | Único (`4` WP *Inside-Out* por módulo raíz, o `3` si no persiste). |
| `module_id` | `string` | `^[a-z][a-z0-9_]{2,31}$` | Sí | `snake_case` (alineado con `db_schema` PostgreSQL en `FAS-002`). |
| `dag_level` | `integer` | `0` (fijo) | Sí | Cualquier valor `!= 0` invalida pertenencia a `W2` (`L13`). |
| `outbound_dependencies` | `array<string>` | `[]` (vacío estricto) | Sí | `0` dependencias hacia Nivel `>= 1` y `0` dependencias horizontales hacia otros módulos de Nivel `0`. |
| `version` / `contract_version` | `string` | SemVer `MAJOR.MINOR.PATCH` / `^v[1-9][0-9]*$` | Sí | Retrocompatibilidad garantizada respecto a `public/` congelado en `W1`. |
| `visibility` | `enum` | `public` \| `internal` \| `restricted` | Sí | En Go: solo `public/` es exportable a niveles `>= 1`; `domain/application/adapters` encapsulados. |
| `external_deps` | `array<string>` | Lista blanca | No | Vacía en `domain/` (solo `stdlib`); en `outbound/` solo `pgx/v5`/OTel o `ADR` aprobado. |
| `max_complexity` | `integer` | `<= 10` | Sí | Complejidad ciclomática máxima por función Go (`gocyclo` / revisión). |
| `timeout_ms` | `integer` | `100..30000` (defecto `3000`) | No | Propagado vía `context.WithTimeout`. |
| `strict_mode` | `boolean` | `true` | Sí | Validaciones estrictas en compilación (`var _ public.ContractV1 = (*Facade)(nil)`) y runtime. |
| `min_coverage_pct` | `integer` | `>= 80 %` (`>= 90 %` lógica crítica) | Sí | Medido con `go test -race -cover` en `domain/` y `application/`. |

## 2. Las 5 Fases de Ejecución de un Módulo Raíz en `W2`

1. **Fase 1 (`W2.1` — Verificación de Contratación y Manifiesto):** confirmar `dag_level: 0`, `outbound_dependencies: []`, `public/` congelado en `W1` y lista blanca `external_deps`.
2. **Fase 2 (`W2.2` — Implementación Base *Inside-Out* `A → B → C → D`):**
   - Paso A (`f2-capa-domain`): entidades, Value Objects deterministas, errores tipados, `0` imports fuera de `stdlib`.
   - Paso B (`f2-capa-application`): `1` archivo por `CU` (`cuNNN_<accion>.go`), RBAC + BOLA antes de mutar, `TxManager` + `outbox.Enqueue`.
   - Paso C (`f2-capa-outbound`): migraciones en `<db_schema>` (`!= public`), repositorios `pgx` parametrizados con `role_<m>`.
   - Paso D (`f2-capa-inbound`): `local_facade.go` (único punto barrel/fachada que implementa `public/`), handlers `net/http` y `README.md` auto-contenido del módulo.
3. **Fase 3 (`W2.3` — Validación Estática y Topológica):** `validateDagLevelZero` vía `tests/arch` (`0` imports a otros módulos, incluidos pares de Nivel `0`), `go vet`, complejidad ciclomática `<= 10`.
4. **Fase 4 (`W2.4` — Pruebas, Determinismo y Cobertura):** *Table-Driven Tests* cubriendo todas las rutas `RP/RA/RE` y criterios `ACC` de los RFs/CUs del módulo (`>= 80 %` global, `>= 90 %` lógica crítica), pruebas de contrato y build determinista.
5. **Fase 5 (`W2.5` — Empaquetado y Registro para `W3`):** actualizar `dds-f2-plan/state/wp-status.yaml` (vía orquestador tras Gate `V3`), dejando el módulo raíz certificado para consumo en `W3 (Nivel 1..N)`.
