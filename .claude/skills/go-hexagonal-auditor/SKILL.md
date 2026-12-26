---
name: go-hexagonal-auditor
description: Audita especificaciones `module_spec` y repositorios Go verificando cumplimiento exacto de `FAS-002` (Monolito Modular Hexagonal con Contratos Explícitos, Nivel 2 Extraction-Ready). Valida reglas `R-01..R-12`, enums (`L1_ENCAPSULATED`, `L2_EXTRACTION_READY`, `L3_MICROSERVICE`; `in_process`, `http_rest`, `grpc`, `async_event`), capas canónicas, `db_schema` aislado, `tests/arch/`, pureza de `domain/` (sin infra ni `platform/`), ausencia de imports internos cruzados y de `shared/domain`, DAG acíclico, DTOs limpios sin tags de BD, `contract_version`, `timeout_ms` y límites de ISP/profundidad síncrona. Emite `auditoria-fas002.yaml` y salida JSON determinista con `scripts/validate-fas002.mjs`.
---

# `/go-hexagonal-auditor` — Auditor de Arquitectura `FAS-002` (Go Modular Hexagonal)

Verifica de forma determinista que toda especificación de módulo (`F1-ART-04` / `F1-ART-06`) y todo código Go de **`First Go`** cumplan la regla obligatoria [`FAS-002`](../../../docs/plan-de-sistema/regla-arquitectura-fas-002.md) (*Nivel 2 Extraction-Ready*).

> Referencias (*progressive disclosure*):
> - [`references/fas-002-module-spec.yaml`](references/fas-002-module-spec.yaml) — esquema canónico `module_spec`, enums exactos, límites cuantitativos y regexes.
> - [`scripts/validate-fas002.mjs`](scripts/validate-fas002.mjs) — validador determinista sin dependencias (`--self-test`, `--spec <archivo.json>`, `--repo <ruta-go>`).

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Entradas aceptadas** | `docs/fase-1/f1-art-04-modulos.json` / `module_spec` (`JSON`) y/o repositorio Go real (`internal/modules/<module_id>/` + `tests/arch/`) |
| **Salidas generadas** | `auditoria-fas002.yaml` (veredicto + hallazgos `R-01..R-12`), reporte JSON (`--json`) y actualización de estado en `handoff-first-go.yaml` |
| **Compuerta (Gate)** | `F1-G3` (módulos/contratos), `F1-G5` (auditoría final Fase 1) y CI de `First Go` |
| **Handoff** | `APROBADO` (`0` violaciones `ARCH_VIOLATION`) habilita `F1-G4` / merge; `ARCH_VIOLATION` bloquea y exige corrección |

---

## 2. Flujo de Auditoría (`Mermaid`)

```mermaid
flowchart LR
    IN["module_spec.json<br/>o repo Go"] --> L1["1. Capas, IDs y tests/arch<br/>R-01, R-02, R-05"]
    L1 --> L2["2. Fronteras public/ y DB<br/>R-03, R-04, R-10"]
    L2 --> L3["3. Pureza domain/ y cruces<br/>R-07, R-08"]
    L3 --> L4["4. DAG, límites y L3<br/>R-09, R-11, R-12"]
    L4 --> OUT["auditoria-fas002.yaml<br/>+ handoff-first-go.yaml"]
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-01 DEBE:** encapsular `domain/`, `application/{commands,queries,ports}` y `adapters/{inbound,outbound}`, exponiendo solo `public/`.
- **R-02 DEBE:** mapear todo `CU` y `RF` (`^RF-[0-9]{2,4}$`) 1:1 en `commands/` o `queries/` (`use_cases` en `1..50`).
- **R-03 DEBE:** exigir `context.Context` como primer parámetro y solo DTOs de `public/` en llamadas síncronas.
- **R-04 DEBE:** exigir `db_schema` propio (`^[a-z][a-z0-9_]{2,31}$`, nunca `"public"`).
- **R-05 DEBE:** exigir pruebas automatizadas en `tests/arch/` al auditar un repositorio Go.
- **R-06 NO DEBE:** ejecutar SQL (`SELECT/INSERT/UPDATE/DELETE/JOIN`) sobre tablas del `db_schema` de otro módulo.
- **R-07 NO DEBE:** permitir imports de BD (`database/sql`, `pgx`, ORMs), HTTP (`net/http`, `gin`, `fiber`, `echo`), `adapters/`, `application/` o `platform/` dentro de `domain/`.
- **R-08 NO DEBE:** permitir que un módulo importe `domain/`, `application/` ni `adapters/` de otro módulo.
- **R-09 NO DEBE:** permitir ciclos en `outbound_dependencies` (`A -> B -> A` ni `A -> A`).
- **R-10 NO DEBE:** exponer entidades internas ni tags `gorm:` / `db:` en `public/`.
- **R-11 DEBERÍA:** usar eventos de integración + patrón Outbox para operaciones multi-módulo sin respuesta inmediata.
- **R-12 PUEDE:** compartir instancia física de PostgreSQL en `L1_ENCAPSULATED`/`L2_EXTRACTION_READY` con esquemas y permisos aislados.

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Falta `db_schema` en módulo con persistencia | Usar esquema `"public"` | Asignar `db_schema` igual a `module_id` (`snake_case`) o rechazar (`ERR_PUBLIC_DB_SCHEMA`) |
| No se define framework HTTP | Acoplar `domain/` a un framework | Usar `net/http` estándar de Go (`1.22+`) en `adapters/inbound/http` |
| Duda entre síncrono vs asíncrono | Encadenar 4+ llamadas síncronas | `public/` síncrono para `query`; evento Outbox (`async_event`) para reacciones a `command` |
| Duda de pertenencia de entidad | Crear `shared/domain` | Detenerse y validar límites de *Bounded Context* |

- **Caso A (Válido canónico):** `sales` (`L2_EXTRACTION_READY`, `db_schema: "sales"`, `contract_version: "v1"`, `transport_mode: "in_process"`, `timeout_ms: 2500`, `rf_ids: ["RF-020"]`) consumiendo `inventory/public` → `APROBADO`.
- **Caso B (Borde):** `notifications` (`L3_MICROSERVICE`, `has_persistence: false`, `contract_version: "v2"`, `transport_mode: "grpc"`, `timeout_ms: 100`) → `APROBADO`.
- **Caso C (Inválido):** `db_schema: "public"`, `contract_version: "1.0"`, `L3_MICROSERVICE` con `in_process`, `timeout_ms: 0`, `rf_ids: []`, `domain/` importa `database/sql` o `platform/`, `inventory/domain`, ciclo `sales -> sales`, `public/` con `db:"id"`, `shared/domain` → `ARCH_VIOLATION`.

---

## 4. Uso del CLI (`scripts/validate-fas002.mjs`)

```bash
node .claude/skills/go-hexagonal-auditor/scripts/validate-fas002.mjs --self-test
node .claude/skills/go-hexagonal-auditor/scripts/validate-fas002.mjs --spec docs/fase-1/f1-art-04-modulos.json
node .claude/skills/go-hexagonal-auditor/scripts/validate-fas002.mjs --repo ./path/to/go-repo
```

---

## 5. Checklist Binario (`CHK-01` .. `CHK-06`)

- [ ] `CHK-01` (`R-01`, `R-08`): Capas canónicas completas y cero imports internos entre módulos.
- [ ] `CHK-02` (`R-02`): `CU` y `RF` (`^RF-[0-9]{2,4}$`) mapeados 1:1 en `commands/` o `queries/`.
- [ ] `CHK-03` (`R-03`, `R-10`): `public/` usa `context.Context` y DTOs libres de tags `db:` / `gorm:`.
- [ ] `CHK-04` (`R-04`, `R-06`): `db_schema` propio distinto de `"public"` y cero SQL cruzado.
- [ ] `CHK-05` (`R-05`, `R-07`, `R-09`): `domain/` sin infra ni `platform/`, DAG acíclico y `tests/arch/` presente.
- [ ] `CHK-06` (Ambigüedad cero): Sin `shared/domain`, límites ISP (`<= 20` métodos) y profundidad síncrona (`<= 3`).
