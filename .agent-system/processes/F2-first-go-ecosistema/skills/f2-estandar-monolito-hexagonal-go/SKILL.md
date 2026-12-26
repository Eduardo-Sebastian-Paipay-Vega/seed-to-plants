---
name: f2-estandar-monolito-hexagonal-go
description: "Estándar normativo FAS-002 (monolito modular hexagonal Extraction-Ready Nivel 2 en Go) con reglas R-01…R-12, límites duros, parámetros con regex y checklist. Úsala SIEMPRE que diseñes, generes, revises o audites cualquier módulo, contrato, capa, esquema o dependencia del backend Go de Fase 2, aunque solo se pida \"revisar la arquitectura\" o \"crear un módulo\"."
---

# Estándar FAS-002 — Monolito Modular Hexagonal en Go (Nivel 2)

**ID:** SKL-F2-001 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-03 (FAS-002 §1–§8), IN-04 §1 · **Necesidades:** NEC-004

## Propósito y función
Fuente única, autocontenida y verificable de las reglas arquitectónicas que todo artefacto Go de `F2-FIRSTGO` debe cumplir. Transforma "código o diseño propuesto" en "dictamen de conformidad con evidencias". Las demás skills de capa y los revisores la referencian por nombre para no redefinir reglas (evita divergencias).

## Cuándo usarla / cuándo no
- **Usar:** al crear/revisar módulos, contratos `public/`, imports, esquemas SQL, `module_spec`; al revisar un WP (`AGT-F2-ARCH-REVIEW-001`); en cada gate de ola.
- **No usar para:** seguridad detallada (→ `f2-seguridad-por-diseno`), elección de lenguaje (→ `f2-gobernanza-poliglota`), orden del plan (→ `f2-generar-plan-implementacion`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| Árbol del repositorio o diff del WP | archivos Go/SQL | implementadores | Sí |
| `module_spec` / `module_blueprint` del módulo | YAML | `f2-blueprint-modulo-11d` | Sí |
| Informe de `tests/arch` | texto | `AGT-F2-QA-001` | Sí en gates |

## Procedimiento
1. **Identificar alcance** — módulos y capas tocados → lista `modulo/capa`.
2. **Validar parámetros** del `module_spec` contra la tabla §Parámetros → filas PASS/FAIL.
3. **Comprobar estructura y cardinalidades** (REG-001, REG-023, REG-049) → hallazgos de estructura.
4. **Comprobar dependencias** (REG-007, REG-008, REG-009, REG-013, REG-029) con el informe de `tests/arch`; si no hay informe, solicitarlo (no inferir).
5. **Comprobar contratos** (REG-003, REG-010, REG-016, REG-019, REG-030).
6. **Comprobar datos** (REG-004, REG-006, REG-018, REG-068, REG-069): grep de `JOIN`/`REFERENCES`/`FROM` hacia esquemas ajenos.
7. **Comprobar comunicación** (REG-011, REG-014, REG-026, REG-031): profundidad síncrona ≤3, reacciones a comandos por Outbox.
8. **Aplicar tabla de ambigüedad cero** a todo dato ausente; nunca suponer fuera de ella.
9. **Emitir dictamen** con la plantilla de salida.

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-001 | `FAS002/R-01`: cada módulo encapsula su lógica en `domain/`, `application/`, `adapters/` y expone solo `public/`. | OBL | Árbol + `tests/arch` (TestStructureOfStartedModules) |
| REG-002 | `FAS002/R-02`: 1 archivo por `CU` en `application/commands/` (muta) o `application/queries/` (lee), nombrado `cuNNN_<accion>.go` y trazado a `RF-XXX`; prohibido `ManagerService` con N casos de uso. | OBL | Mapa CU→archivo 1:1 |
| REG-003 | `FAS002/R-03`: toda llamada síncrona entre módulos recibe `ctx context.Context` como primer parámetro y solo DTOs de `public/`. | OBL | `tests/arch` (TestPublicContracts) |
| REG-004 | `FAS002/R-04`: módulo con persistencia = propietario exclusivo de su `db_schema` y migraciones. | OBL | Carpeta de migraciones propia |
| REG-005 | `FAS002/R-05`: `tests/arch/` verifica dependencia hexagonal y aislamiento en **cada** CI. | OBL | Pipeline |
| REG-006 | `FAS002/R-06`: 0 `SELECT/INSERT/UPDATE/DELETE/JOIN` sobre tablas de otro esquema (máximo duro 0). | OBL | Grep + rol PoLP |
| REG-007 | `FAS002/R-07`: `domain/` no importa `database/sql`, `pgx`, ORMs, `net/http`, `gin`, `fiber`, `echo`, `adapters/`, `platform/`; solo stdlib (0 imports externos). | OBL | TestDomainOnlyStdlib |
| REG-008 | `FAS002/R-08`: prohibido importar `domain/`, `application/`, `adapters/` de otro módulo; solo `<otro>/public`. | OBL | TestCrossModuleOnlyPublic |
| REG-009 | `FAS002/R-09`: 0 ciclos entre módulos. | OBL | TestNoModuleCycles |
| REG-010 | `FAS002/R-10`: `public/` sin entidades de dominio ni tags `db:"…"`/`gorm:"…"`. | OBL | TestPublicIsClean, TestPublicContracts |
| REG-011 | `FAS002/R-11`: operaciones multi-módulo sin respuesta inmediata → Eventos de Integración + Outbox (nunca eventos en memoria sin persistencia). | REC | Revisión |
| REG-012 | `FAS002/R-12`: en L1/L2 se PUEDE compartir la instancia PostgreSQL con esquemas y permisos separados. | OPC | — |
| REG-013 | Imports externos hacia un módulo: mín. 0, rec. 1, **máx. duro 1** (`public/`); exceso = fallo bloqueante. | OBL | `tests/arch` |
| REG-014 | Profundidad síncrona entre módulos: rec. 1..2, **máx. duro 3**; cascada de 4+ = anti-patrón "Monolito distribuido encubierto" → eventos. | OBL | Grafo de llamadas |
| REG-015 | `timeout_ms` ∈ **[100, 30000]**, defecto **3000**, rec. 1000..3000, vía `context.WithTimeout`. | OBL | Spec + código |
| REG-016 | Métodos por interfaz `public/`: mín. 1, rec. 3..8, **máx. duro 20** → dividir (ISP). | OBL | TestPublicContracts |
| REG-017…022 | Parámetros (ver tabla). | OBL | Regex/enums |
| REG-023 | Cardinalidades: `domain/` 1..1, `application/` 1..1, `adapters/inbound/` 1..N (≥ fachada local o HTTP), `adapters/outbound/` 0..N (obligatorio si persiste o integra). | OBL | Árbol |
| REG-024 | `cmd/server/main.go` es el **único** lugar que cablea módulos. | OBL | Grep de `New…` de módulos fuera de `cmd/server` |
| REG-025 | `internal/platform/` solo técnico (`database`, `messaging`, `observability`, `security`, `clock`, `config`); prohibido `shared/domain`, `core`, `shared`. | OBL | TestPlatformAndNoSharedKernel |
| REG-026 | Sin indicación: `query` → síncrona vía `public/` + `ctx` + `timeout_ms`; reacción a `command` → evento Outbox en la misma transacción local. | OBL | Revisión |
| REG-027 | Sin estándar de router: `net/http` (Go 1.22+) en `adapters/inbound/http`. | OBL | `go.mod` |
| REG-028 | Duda de *Bounded Context* → detenerse y validar límites; prohibido módulo `core`/`shared`. | OBL | Registro de decisión |
| REG-029 | Puerto hacia otro módulo definido en `application/ports/` del consumidor; adaptador outbound traduce a `<otro>/public`; `domain/` nunca importa contratos ajenos. | OBL | `tests/arch` |
| REG-030 | Errores internos → errores de `public/errors.go`; nunca `pgx.ErrNoRows` ni SQL crudo. | OBL | Pruebas de contrato |
| REG-031 | Flujo inter-módulo de 7 pasos (inbound → CU → puerto → adaptador → fachada del proveedor → repo en su esquema → persistencia + Outbox en la misma transacción → despacho asíncrono con reintento exponencial y DLQ, consumidor idempotente). | OBL | Prueba de integración |
| REG-032 | Estados `L1 → L2 → EXTRACTION_IN_PROGRESS (rollback por feature flag) → L3`; `ARCH_VIOLATION` bloquea el merge. | OBL | Registro |
| REG-034 | Árbol de nivel: múltiples dominios o >10 RF y extracción futura → **Nivel 2** (objetivo F2-FIRSTGO). | OBL | Plan |
| REG-049 | Todo módulo tiene `public/` versionado `v1` (CON-001). | OBL | TestStructureOfStartedModules |

### Parámetros del módulo (REG-017…REG-022)
| Parámetro | Validación exacta | Defecto |
| --- | --- | --- |
| `module_id` | `^[a-z][a-z0-9_]{2,31}$`, único, inmutable | — |
| `db_schema` | `^[a-z][a-z0-9_]{2,31}$`, único, `!= "public"` | = `module_id` |
| `contract_version` | `^v[1-9][0-9]*$`; *breaking change* → mayor | `v1` |
| `maturity_level` | `L1_ENCAPSULATED` \| `L2_EXTRACTION_READY` \| `L3_MICROSERVICE` | `L2_EXTRACTION_READY` |
| `transport_mode` | `in_process` \| `http_rest` \| `grpc` \| `async_event`; si L3 ≠ `in_process` | `in_process` |
| `timeout_ms` | entero 100..30000 | 3000 |
| `rf_ids` | `^RF-(?:[0-9]{2,4}|[0-9]{2}-[0-9]{3}(?:\.[0-9]+)?|[A-Z0-9]+-[A-Z0-9]+-[0-9]{3,}(?:\.[0-9]+)?)$`, mínimo 1 | — |
| `use_cases` | 1..50; cada uno `cu_id` (`^CU-(?:[0-9]{2,4}|[A-Z0-9]+-[0-9]{3,})$`), `type` ∈ {command, query}, `rf_ref` | — |
| `public_contracts` | 0..20 métodos; solo primitivos o DTOs de `public/` | `[]` |
| `outbound_dependencies` | solo `<module_id>/public` registrados; DAG | `[]` |

### Tabla de ambigüedad cero (FAS-002 §5.4)
| Dato faltante | Suposición prohibida | Acción obligatoria |
| --- | --- | --- |
| Síncrono vs asíncrono | Cadenas síncronas para todo o Kafka sin justificación | REG-026 |
| `db_schema` no indicado | Tablas en `public` | `db_schema = module_id` |
| RF sin clasificar | Mezclar en `ManagerService` | Muta → `commands/`; lee → `queries/` |
| Framework HTTP | Acoplar dominio | `net/http` (REG-027) |
| ¿Mismo módulo o dos? | Módulo `core`/`shared` | Detenerse y validar límites (REG-028) |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-STD-01 | Dictamen de conformidad FAS-002 | Informe con hallazgos | `.md` | Orquestador / auditor |

```markdown
# Dictamen FAS-002 — <modulo|WP-ID> — <fecha>
Estado: PASS | FAIL | BLOCKED
| ID | Prioridad (P0–P3) | REG | Hallazgo | Ubicación | Evidencia | Impacto | Corrección |
Parámetros: <tabla PASS/FAIL> · Checklist CHK-01…06: <marcas>
```

## Verificación
- [ ] CHK-01 (REG-001, REG-008): `domain/`, `application/`, `adapters/`, `public/` presentes; 0 imports internos ajenos.
- [ ] CHK-02 (REG-002): CU/RF 1:1 en `commands/` o `queries/`.
- [ ] CHK-03 (REG-003, REG-010): `public/` con `ctx` primero, sin tags BD ni entidades.
- [ ] CHK-04 (REG-004, REG-006): esquema propio y 0 consultas a esquemas ajenos.
- [ ] CHK-05 (REG-005, REG-007, REG-009): dominio solo stdlib, sin ciclos, `tests/arch` verde.
- [ ] CHK-06 (REG-025, REG-028): sin `shared/domain` ni decisiones fuera de la tabla de ambigüedad.
- [ ] Límites REG-013…REG-016 con números exactos.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Aprobar sin evidencia de `tests/arch` | Exigir informe de QA | Sin informe → `BLOCKED` |
| Interpretar reglas de otro documento con el mismo ID | Prefijos `FAS002/` (CON-006) | ID sin prefijo en un hallazgo → corregir |

## Contrato DDS y Trío de Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/inputs/f1-index.yaml` (con frontmatter/dependencias `outbound_dependencies`) y `dds-f2-plan/implementation-plan.yaml` → Salida `reports/subagents/ARCH-dictamen.md` y matriz verificada en `dds-f2-plan/state/wp-status.yaml`.
- **Reglas RFC 2119:** Todo módulo DEBE encapsular `domain/`, `application/` y `adapters/` exponiendo únicamente `public/` (`context.Context` primero). Ningún paquete `domain/` NO DEBE importar drivers (`pgx`, `database/sql`, `net/http`) ni consultar esquemas ajenos (`0` `JOIN`/`REFERENCES` cruzados).
- **Trío de ejemplos:**
  - *Caso válido:* Módulo `inventory` con `db_schema: "inventory"`, `domain/` solo stdlib, `public/` con `context.Context` y `0` tags `db:`/`gorm:`/`sql:`.
  - *Caso borde:* Módulo sin persistencia propia (`outbound_dependencies: ["identity/public"]`) que omite `adapters/outbound/postgres/` pero conserva `adapters/outbound/identity_client/` (`REG-023`).
  - *Caso inválido:* `sales/application` importa `inventory/domain` o un DTO en `public/dto.go` lleva `gorm:"column:id"` → `ARCH_VIOLATION` bloqueante.

## Trazabilidad
Origen: IN-03, IN-04 §1 · REG-001…034, REG-049 · **Handoff y siguiente paso:** alimenta los dictámenes de `AGT-F2-ARCH-REVIEW-001` y el bucle `f2-auditoria-flujo-loop` (`AGT-F2-FLOW-AUDITOR-001`) · Herramienta: `tools/reference/tests_arch/arch_test.go`.
