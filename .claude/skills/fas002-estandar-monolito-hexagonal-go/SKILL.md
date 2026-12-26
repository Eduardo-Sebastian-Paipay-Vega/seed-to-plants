---
name: fas002-estandar-monolito-hexagonal-go
description: Estándar FAS-002 (monolito modular hexagonal Extraction-Ready, Nivel 2, en Go) con reglas R-01..R-12, límites numéricos, parámetros de module_spec y checklist CHK-01..06. Úsala SIEMPRE que diseñes, planifiques, revises o audites módulos, carpetas Go, contratos public/, esquemas PostgreSQL o dependencias entre módulos en F1-SUB-03 o en DDS-Fase2.
---

# Estándar FAS-002 · Monolito Modular Hexagonal Nivel 2 en Go

**ID:** SKL-FAS002 · **Versión:** 1.0.0 · **Estado:** APROBADO CON OBSERVACIONES (CON-002) · **Origen:** IN-03 (FAS-002 v1.0.0) · **Necesidades:** NEC-02

## Propósito y función
Fuente única de los criterios de FAS-002 para todo el ecosistema F1-SUB-03. Convierte cualquier diseño (propuesta Go-First, blueprint, plan, arquitectura) en un diseño conforme o en una lista de violaciones con regla de origen. Existe para que ningún generador o auditor reinterprete FAS-002 de forma distinta (V-03).

## Cuándo usarla / cuándo no
- **Usar:** al ubicar componentes en capas; al definir `module_spec`, contratos `public/`, eventos, esquemas; al revisar dependencias; al auditar CHK.
- **No usar:** para decidir el lenguaje (→ `decision-lenguaje-go-first`); para decidir extracción a L3 (→ `decision-extraccion-microservicio`); para nombres de archivos de F1-SUB-03 (→ `f1-sub03-contrato-y-trazabilidad`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| :--- | :--- | :--- | :--- |
| Diseño a evaluar (árbol, `module_spec`, blueprint, flujo) | `.md` / `.yaml` | Generador F1-PRO-07/08/09 | Sí |
| `domain-manifest.yaml` | `.yaml` | F1-SUB-02 (solo lectura) | Sí |

## Procedimiento
1. **Ubicar** cada pieza en su capa con la tabla §A — produce el árbol de carpetas del módulo.
2. **Parametrizar** el módulo con la plantilla §C y validar cada campo contra §B — produce `module_spec` válido.
3. **Trazar dependencias** entre módulos (solo `<otro>/public`) y comprobar DAG y profundidad ≤ 3 — produce lista de aristas.
4. **Aplicar reglas** §D (R-01..R-12) y anti-patrones §E — produce lista de violaciones (vacía si conforme).
5. **Resolver vacíos** con la tabla de ambigüedad cero §F; nunca inventar.
6. **Cerrar** con el checklist §G.

### §A. Anatomía y ubicación (REG-020..024, REG-022, AMB-003, AMB-005)
```text
proyecto-backend-go/
├── cmd/server/main.go                 # Composition Root: ÚNICO lugar que cablea módulos (REG-020)
├── internal/
│   ├── modules/<module_id>/
│   │   ├── public/                    # [EXPUESTO] contract.go (Contrato<Mod>V1), dto.go, events.go, errors.go
│   │   ├── domain/<submodule_id>/     # [PRIVADO] entidades, VO, agregados, errores, reglas puras (solo stdlib)
│   │   ├── application/
│   │   │   ├── commands/<submodule_id>/<cu_snake>.go   # 1 archivo por CU de escritura
│   │   │   ├── queries/<submodule_id>/<cu_snake>.go    # 1 archivo por CU de lectura
│   │   │   └── ports/                 # inbound (<Mod>CommandPort, <Mod>QueryPort) y outbound (repos, clientes, publisher)
│   │   └── adapters/
│   │       ├── inbound/               # http/, grpc/, local_facade/ (implementa public), listeners/
│   │       └── outbound/              # postgres/ (schema <db_schema>), outbox/, <otro>_client/, <satelite>_client/
│   └── platform/{database,messaging,observability,security,clock}/   # sin lógica de negocio
├── migrations/<db_schema>/            # migraciones SQL propiedad exclusiva del módulo (REG-038)
└── tests/arch/                        # pruebas estáticas de imports y capas en CI
```
| Pieza | Cardinalidad | Condición | Si falta / desborda |
| :--- | :--- | :--- | :--- |
| `domain/` | 1..1 por módulo | Siempre | Error: prohibido alojar reglas en `adapters/` |
| `application/` | 1..1 | Siempre | Error: todo CU y RF reside aquí |
| `adapters/inbound/` | 1..N (≥1) | Siempre | Módulo inaccesible; al menos fachada local o HTTP |
| `adapters/outbound/` | 0..N | Si persiste o integra | Sin repositorio no persiste |
| `public/` | 1..1 | **Siempre** (AMB-003) | Integración bloqueada |
| `db_schema` | 1..1 por módulo con datos | Si persiste | Prohibido el esquema `public` |
| Submódulo | Subcarpetas dentro del módulo (AMB-005) | Si el manifest lo declara | Nunca tiene `public/` ni `db_schema` propios |

### §B. Parámetros (límites exactos, REG-025..034)
| Parámetro | Tipo | Regla | Por defecto | Mutabilidad |
| :--- | :--- | :--- | :--- | :--- |
| `module_id` | string | `^[a-z][a-z0-9_]{2,31}$`, único | — | Inmutable |
| `maturity_level` | enum | `L1_ENCAPSULATED` \| `L2_EXTRACTION_READY` \| `L3_MICROSERVICE` | `L2_EXTRACTION_READY` | Evolutivo |
| `db_schema` | string | `^[a-z][a-z0-9_]{2,31}$`, único, ≠ `public` | = `module_id` | Inmutable |
| `contract_version` | string | `^v[1-9][0-9]*$`; mayor ante *breaking change* | `v1` | Versionado |
| `transport_mode` | enum | `in_process` \| `http_rest` \| `grpc` \| `async_event`; L3 ⇒ ≠ `in_process` | `in_process` | Configurable |
| `rf_ids` | array | ≥ 1; `^RF-[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-[0-9]{3,4}$` (CON-002) | — | Extensible |
| `use_cases` | array | 1..50; `cu_id` `^CU-[0-9]{3,4}$`, `type` command\|query, `rf_ref` | — | Extensible |
| `public_contracts` | array | Métodos por interfaz 1..20 (recomendado 3..8); solo primitivos o DTOs de `public/` | `[]` | Versionado |
| `outbound_dependencies` | array | Solo `<module_id>/public` registrados; DAG | `[]` | Evolutivo |
| `timeout_ms` | integer | 100..30000 (recomendado 1000..3000), vía `context.Context` | 3000 | Configurable |

| Límite (§5.2) | Mín. | Recomendado | Máx. duro | Acción al exceder |
| :--- | :--- | :--- | :--- | :--- |
| Imports externos hacia un módulo | 0 | 1 (`public/`) | 1 | Fallo bloqueante en `tests/arch` |
| Imports de infraestructura en `domain/` | 0 | 0 | 0 | Rechazar; solo stdlib |
| Tablas ajenas consultadas por SQL | 0 | 0 | 0 | Rechazar; llamar a `public/` |
| Profundidad de llamadas síncronas | 0 | 1..2 | 3 | Refactorizar a eventos |
| Timeout por defecto | 100 | 1000..3000 | 30000 ms | Cancelar vía `context.Context` |
| Métodos por interfaz pública | 1 | 3..8 | 20 | Dividir (ISP) |

### §C. Plantilla `module_spec` (FAS-002 §3.5 + submódulos)
```yaml
schema_version: "1.0.0"
module_spec:
  module_id: "<snake_case>"
  maturity_level: "L2_EXTRACTION_READY"
  db_schema: "<module_id>"
  contract_version: "v1"
  transport_mode: "in_process"
  timeout_ms: 3000
  submodules: ["<submodule_id>"]          # extensión AMB-005
  rf_ids: ["RF-MOD-SUB-NNN"]
  use_cases:
    - { cu_id: "CU-NNN", name: "<PascalCase>", type: "command", rf_ref: "RF-MOD-SUB-NNN",
        rf_refs: ["RF-MOD-SUB-NNN"], inbound_port: "<Mod>CommandPort",
        outbound_ports: ["<Agg>Repository", "OutboxPublisher"] }
  public_contracts:
    - interface_name: "<Mod>ContractV1"
      methods: ["<Metodo>(ctx context.Context, req <Metodo>Req) (<Metodo>Res, error)"]
      published_events: ["<module_id>.<evento>.v1"]
  consumed_events: ["<otro>.<evento>.v1"]
  outbound_dependencies: ["<otro_module_id>/public"]
  satellites: []                          # ver decision-lenguaje-go-first
```

### §D. Reglas normativas
| REG | Regla (forma verificable) | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-035 (R-01) | El módulo encapsula `domain/`, `application/`, `adapters/` y solo expone `public/`. | DEBE | CHK-01 |
| REG-036 (R-02) | Cada CU es un archivo en `commands/` o `queries/`; cada RF aparece en `rf_refs` de ≥ 1 de ellos (CON-003). | DEBE | CHK-02 |
| REG-037 (R-03) | Todo método inter-módulo: `ctx context.Context` primer parámetro y solo DTOs de `public/`. | DEBE | CHK-03 |
| REG-038 (R-04) | Cada módulo persistente es dueño exclusivo de su `db_schema` y de `migrations/<db_schema>/`. | DEBE | CHK-04 |
| REG-039 (R-05) | `tests/arch/` verifica la regla de dependencia y el aislamiento en cada CI. | DEBE | CHK-05 |
| REG-040 (R-06) | Cero `SELECT/INSERT/UPDATE/DELETE/JOIN` sobre esquemas ajenos. | NO DEBE | HER-01 + CHK-04 |
| REG-041 (R-07) | `domain/` no importa `database/sql`, `pgx`, ORMs, `net/http`, `gin`, `fiber`, `echo`, `adapters/`, `platform/`. | NO DEBE | CHK-05 |
| REG-042 (R-08) | Prohibido importar `domain/`, `application/`, `adapters/` de otro módulo; solo `<otro>/public`. | NO DEBE | HER-01 + CHK-01 |
| REG-043 (R-09) | Sin ciclos entre módulos. | NO DEBE | HER-01 (DAG) |
| REG-044 (R-10) | `public/` sin entidades de dominio ni tags `gorm:"…"` / `db:"…"`. | NO DEBE | CHK-03 |
| REG-045 (R-11) | Efectos multi-módulo sin respuesta inmediata ⇒ evento de integración + Outbox. | DEBERÍA | Revisión |
| REG-046 (R-12) | En L1/L2 se puede compartir instancia PostgreSQL con esquemas y permisos separados. | PUEDE | — |
| REG-047 | Profundidad síncrona ≤ 3 saltos (recomendado 1..2). | LÍMITE | Revisión de flujo |
| REG-049 | 1 archivo por CU; prohibido `XService` multipropósito. | DEBE | Blueprint |
| REG-050 | Errores internos ⇒ errores contractuales en `public/errors.go`; nunca `pgx.ErrNoRows` ni SQL crudo. | DEBE | Blueprint |
| REG-051 | El puerto hacia otro módulo se declara en el consumidor y se adapta en `adapters/outbound/<prov>_client`; `domain/` no importa `public/` ajeno. | DEBE | Blueprint |
| REG-052 | Outbox en la misma transacción local; despacho con idempotencia, reintento exponencial y DLQ; nombre `<module_id>.<evento>.v<N>`. | DEBE | Blueprint |
| REG-053 | Prohibido `shared/domain`, `core`, `common`. | NO DEBE | HER-01 (G09-03c) |
| REG-020 | `cmd/server/main.go` es el único cableado. | DEBE | Revisión |
| REG-023 | `internal/platform/` sin lógica de negocio. | DEBE | Revisión |

### §E. Anti-patrones (detectar y corregir)
| Anti-patrón | Síntoma | Corrección |
| :--- | :--- | :--- |
| Monolito distribuido encubierto | Cascada síncrona de 4+ módulos | Redefinir límites o mover efectos a Outbox |
| Shared Kernel gigante | `shared/domain` con entidades de varios contextos | Duplicar DTOs ligeros; `platform/` solo técnico |
| Bypass de BD | `JOIN` entre `sales.orders` e `inventory.products` | Contrato `public/` o proyección CQRS alimentada por eventos |

### §F. Ambigüedad cero (REG-048)
| Falta | Prohibido | Acción |
| :--- | :--- | :--- |
| ¿Síncrono o asíncrono? | Encadenar todo síncrono o meter Kafka sin razón | Query ⇒ llamada vía `public/`; reacción a command ⇒ evento Outbox en proceso |
| `db_schema` | Esquema `public` | `db_schema = module_id` |
| ¿command o query? | `ManagerService` mixto | Muta estado ⇒ `commands/`; solo lee ⇒ `queries/` |
| Framework HTTP | Acoplar dominio | `net/http` (Go 1.22+) en `adapters/inbound/http` |
| ¿Mismo o distinto módulo? | Módulo `core` | Detener: hallazgo P1 y escalar; no crear módulos fuera del manifest |

## Reglas incorporadas
Las reglas están escritas en forma verificable dentro del procedimiento, para usarlas en el punto donde se aplican:
| Bloque | REG incorporadas | Fuerza | Cómo se verifica |
| :--- | :--- | :--- | :--- |
| §A Anatomía | REG-020, REG-021, REG-022, REG-023, REG-024 | obligatoria | Árbol y cardinalidades |
| §B Parámetros y límites | REG-025..034, REG-047 | obligatoria | `validar_module_spec` (HER-01) + revisión |
| §D Reglas R-01..R-12 y complementarias | REG-035..046, REG-049..053 | obligatoria (REG-045 recomendada, REG-046 opcional) | CHK-01..06 + HER-01 |
| §E Anti-patrones | REG-047, REG-053 | obligatoria | Revisión de flujos y HER-01 G09-03c |
| §F Ambigüedad cero | REG-048 | obligatoria | Revisión |
| Checklist | REG-055 | obligatoria | §Verificación |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-FAS-01 | `module_spec` válido | Especificación formal | `.yaml` (§C) | Generadores F1-PRO-08/09 |
| OUT-FAS-02 | Lista de violaciones | Tabla de hallazgos | `.md`: `ID | REG | Ubicación | Evidencia | Corrección` | Auditor / orquestador |

## Verificación (checklist binario de FAS-002 §8.3)
- [ ] CHK-01 (REG-035, REG-042): todo módulo tiene `domain/`, `application/`, `adapters/`, `public/` y nadie importa internos ajenos.
- [ ] CHK-02 (REG-036): todo CU y RF del módulo mapeado en `commands/` o `queries/`.
- [ ] CHK-03 (REG-037, REG-044): todo método `public/` con `context.Context` y solo DTOs sin tags de BD.
- [ ] CHK-04 (REG-038, REG-040): `db_schema` propio y cero SQL hacia esquemas ajenos.
- [ ] CHK-05 (REG-039, REG-041, REG-043): `domain/` sin infraestructura, sin ciclos, `tests/arch/` definido.
- [ ] CHK-06 (REG-048, REG-053): sin `shared/domain` ni decisiones inventadas fuera de §F.
- [ ] Todos los parámetros de §B dentro de rango.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Duda de límite de *Bounded Context* | §F última fila | Concepto que no encaja en ningún módulo del manifest ⇒ escalar |
| Regex de RF de FAS-002 original incompatible | CON-002 aplicado | — |

## Trazabilidad
Origen: IN-03 §3–§8 · Reglas: REG-020..055 · Consumidores: `f1-pro07…`, `f1-pro08…`, `f1-pro09…`, `AGT-F1-*` · Dependencias: ninguna.
> Referencia: [`references/enlace-fas002-repo.md`](references/enlace-fas002-repo.md) (`validate-fas002.mjs` + `CON-002`).

## Ejemplos (A/B/C) y Handoff

- **Caso A (Válido):** módulo `L2_EXTRACTION_READY`, `db_schema == module_id`, `public/` con `context.Context` y DTOs puros → `APROBADO`.
- **Caso B (Borde):** `L3_MICROSERVICE` con `grpc`, `timeout_ms: 100` y `has_persistence: false` → `APROBADO`.
- **Caso C (Inválido):** `db_schema: "public"`, `domain/` importa `database/sql` o `platform/`, ciclo DAG → `ARCH_VIOLATION`.

**Handoff:** estándar consumido por **`f1-pro07-propuesta-go-first`**, **`f1-pro08-plan-implementacion`**, **`f1-pro09-arquitectura`** y **`/go-hexagonal-auditor`**.
