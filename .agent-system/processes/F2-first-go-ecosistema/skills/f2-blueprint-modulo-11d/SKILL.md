---
name: f2-blueprint-modulo-11d
description: "Convierte F1-ART-05 (RF) y F1-ART-06 (CU) en el Blueprint Obligatorio de 11 Dimensiones por módulo (funcionalidades, funciones internas, responsabilidades, módulos/submódulos, comunicación, lenguaje, dependencias, orden, contratos, validación y Definition of Done) más el module_spec FAS-002 y el índice f1-index.yaml. Úsala antes de escribir cualquier código de un módulo o submódulo y siempre que haya que decidir si algo es módulo o submódulo."
---

# Blueprint de 11 dimensiones por módulo

**ID:** SKL-F2-005 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-04 §1–§3, IN-09, IN-03 §3.4–3.5 y §8.2 · **Necesidades:** NEC-002

## Propósito y función
Ningún código se genera sin blueprint aprobado (REG-050). Esta skill produce, por módulo, un `module_blueprint.yaml` que responde a las 11 preguntas y un `module_spec.yaml` (FAS-002 §8.2), y consolida todos los módulos en `dds-f2-plan/inputs/f1-index.yaml`, entrada determinista de `dds-f2-plan-lint`.

## Cuándo usarla / cuándo no
- **Usar:** tras `AUTORIZADO_PARA_PLANIFICAR`; al detectar una capacidad nueva; al dudar módulo vs submódulo.
- **No usar:** para ordenar WP (→ `f2-generar-plan-implementacion`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| F1-ART-05 (RF, DAG, ADR, contratos, L2/L3) | MD/YAML | F1 | Sí |
| F1-ART-06 (CU 1:1, command/query, puertos, db_schema, pruebas) | MD/YAML | F1 | Sí |
| `HANDOFF_REPORT.md` en estado autorizado | MD | `f2-validar-handoff-f1` | Sí |

## Procedimiento
1. **Delimitar módulos y submódulos (D4)** con REG-047: ACID local conjunta + mismo lenguaje ubicuo → submódulo; ciclos de vida/reglas/equipos distintos → módulo. Duda → detenerse y registrar (REG-028); nunca `core`/`shared`.
2. **Validar identidad**: `module_id` y `db_schema` (regex REG-017/018, `db_schema = module_id`, ≠ `public`), `contract_version: v1`, `maturity_level: L2_EXTRACTION_READY`, `timeout_ms` 100..30000 (defecto 3000).
3. **D1 Funcionalidades**: cada `RF`→`CU` con `type` `command`/`query` (REG-112 si falta).
4. **D2 Funciones internas** por CU: validadores/VO de dominio, reglas/cálculos, consultas a puertos, persistencia, emisión de eventos; cada una con `layer` (`domain`/`application`/`outbound`/`inbound`).
5. **D3 Responsabilidad** (SRP) de cada función: entrada exacta, invariante que protege, efecto permitido o pureza, salida/error (error de dominio en `domain/errors.go`).
6. **D5 Comunicación**: `query` → síncrona vía `public/` con `ctx`+`timeout_ms`; reacción a `command` → evento `<modulo>.<evento>.v1` vía Outbox (REG-026, REG-055). Profundidad síncrona ≤3 (REG-014).
7. **D6 Lenguaje**: `go` salvo ADR aprobado (aplicar `f2-gobernanza-poliglota`).
8. **D7 Dependencias**: `outbound_dependencies` (solo `<mod>/public`) y `depends_on` entre funciones; verificar 0 ciclos (REG-009, REG-053).
9. **D8 Orden**: public → domain → application → outbound → inbound → composition root → tests (REG-054).
10. **D9 Contratos**: métodos de `public/contract.go` (≤20, ctx primero), DTOs, errores, eventos expuestos/consumidos.
11. **D10 Validación** y **D11 DoD**: estrategia por capa y checklist de término (REG-078…083).
12. **Emitir** `blueprints/<module_id>.module_blueprint.yaml`, `blueprints/<module_id>.module_spec.yaml` y consolidar `inputs/f1-index.yaml`; ejecutar `dds-f2-plan-lint dag -index dds-f2-plan/inputs/f1-index.yaml` (exit 3 → `ERR_CYCLIC_DAG`, detener).
13. **Solicitar aprobación** del blueprint al orquestador (REG-050); sin aprobación no se libera ningún WP del módulo.

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-047 | Módulo vs submódulo por ACID + lenguaje ubicuo vs ciclos de vida/reglas/equipos. | OBL | Sección `decision_modulo` |
| REG-048 | Submódulo: comparte `db_schema` y transacción, sin `public/` propio, en `domain/<sub>/` y `application/commands/<sub>/` (`queries/<sub>/` [INF]), no extraíble solo. | OBL | Blueprint |
| REG-050 | Sin las 11 dimensiones aprobadas no se genera código. | OBL | `approval.status: APROBADO` |
| REG-051 | 11 dimensiones D1…D11 presentes y no vacías. | OBL | Claves del YAML |
| REG-052 | Plantilla `module_blueprint` (campos listados abajo). | OBL | Validación de esquema |
| REG-053 | `depends_on` entre funciones sin ciclos. | OBL | Kahn manual o script |
| REG-054 | Orden de 8 pasos. | OBL | `implementation_order` |
| REG-055 | Eventos `<modulo>.<evento>.v<N>`. | OBL | Regex |
| REG-017…022 | Parámetros del spec con regex/enums/rangos exactos (ver `f2-estandar-monolito-hexagonal-go`). | OBL | Validación |
| REG-009 | 0 ciclos entre módulos. | OBL | `dds-f2-plan-lint dag` |
| REG-014, REG-026 | Comunicación por defecto y profundidad ≤3. | OBL | D5 |
| REG-028 | Duda de *Bounded Context* → detenerse. | OBL | Registro |
| REG-112 | Clasificación por defecto command/query. | OBL | D1 |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-BP-01 | `dds-f2-plan/blueprints/<module_id>.module_blueprint.yaml` | Especificación | YAML | Implementadores, revisores |
| OUT-BP-02 | `dds-f2-plan/blueprints/<module_id>.module_spec.yaml` | Contrato arquitectónico FAS-002 | YAML | Revisor de arquitectura |
| OUT-BP-03 | `dds-f2-plan/inputs/f1-index.yaml` | Índice determinista | YAML | `dds-f2-plan-lint` |

```yaml
# OUT-BP-01
module_blueprint:
  module_id: "inventory"            # ^[a-z][a-z0-9_]{2,31}$
  maturity_level: "L2_EXTRACTION_READY"
  language: "go"                    # go | python (ADR) | rust (ADR)
  db_schema: "inventory"            # = module_id, != public
  contract_version: "v1"
  timeout_ms: 3000                  # 100..30000
  decision_modulo: { tipo: "modulo", justificacion: "ciclo de vida propio", submodulos: [] }  # D4
  functionalities:                  # D1, D2, D3
    - rf_id: "RF-011"
      cu_id: "CU-011"
      name: "ReserveStock"
      type: "command"
      internal_functions:
        - { name: "NewPositiveQuantity", layer: "domain", responsibility: "Cantidad > 0; error ErrInvalidQuantity", depends_on: [] }
        - { name: "Product.Reserve", layer: "domain", responsibility: "Verifica stock y descuenta en memoria; emite StockReserved", depends_on: ["NewPositiveQuantity"] }
        - { name: "ReserveStockHandler.Execute", layer: "application", responsibility: "AuthZ BOLA, carga agregado, reserva, persiste y Outbox en una transacción", depends_on: ["Product.Reserve", "ProductRepository", "OutboxPublisher"] }
  contracts:                        # D5, D9
    exposes_sync: ["InventoryContractV1.CheckAvailability"]
    exposes_events: ["inventory.stock_reserved.v1"]
    consumes_sync: []
    consumes_events: ["sales.sale_confirmed.v1"]
  outbound_dependencies: []         # D7 (solo <mod>/public)
  implementation_order:             # D8
    - "1. public/ (W1)"
    - "2. domain/ (W2|W3 paso A)"
    - "3. application/ (paso B)"
    - "4. adapters/outbound/ (paso C)"
    - "5. adapters/inbound/ (paso D)"
    - "6. cmd/server/main.go (W4)"
    - "7. tests (unit, integración, contrato, seguridad, tests/arch)"
  validation:                       # D10
    unit_tests: "100% reglas de dominio y CU con mocks; cobertura >= 80% (rec. 90%)"
    integration_tests: "Migraciones y queries sobre schema inventory con role_inventory"
    arch_tests: "tests/arch verde (0 imports ilegales, 0 ciclos)"
    security_checks: "Rol PoLP, RBAC/BOLA en application, SQL parametrizado, gosec"
  definition_of_done: ["checklist REG-083 completo"]   # D11
  approval: { status: "PENDIENTE", by: "AGT-CORE-ORCHESTRATOR-001", at: null }
```
```yaml
# OUT-BP-03 (formato que consume dds-f2-plan-lint)
schema_version: "1.0.0"
source: { rf_package: "F1-ART-05", cu_package: "F1-ART-06" }
modules:
  - module_id: "inventory"
    db_schema: "inventory"
    outbound_dependencies: []
    rf_ids: ["RF-010", "RF-011"]
    cu:
      - { cu_id: "CU-010", type: "query", rf_ref: "RF-010" }
      - { cu_id: "CU-011", type: "command", rf_ref: "RF-011" }
adrs: ["ADR-001"]
```

## Verificación
- [ ] CHK-01 (REG-050, REG-051): D1–D11 presentes y `approval.status = APROBADO` antes de liberar WP.
- [ ] CHK-02 (REG-047, REG-048): decisión módulo/submódulo justificada.
- [ ] CHK-03 (REG-009, REG-053): `dds-f2-plan-lint dag` exit 0 y `depends_on` sin ciclos.
- [ ] CHK-04 (REG-017…022): parámetros válidos.
- [ ] CHK-05: 100 % RF y CU de F1 presentes en `f1-index.yaml`.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Inventar CU no presentes en F1 | Solo transcribir F1; extras = observación | CU sin origen → eliminar |
| Módulo "core" por duda | REG-028 | Duda no resuelta → `BLOCKED` del módulo |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `reports/subagents/HANDOFF_REPORT.md` (`AUTORIZADO_PARA_PLANIFICAR`, con frontmatter/dependencias de F1) → Salida `dds-f2-plan/inputs/f1-index.yaml` y `dds-f2-plan/blueprints/inventory.module_blueprint.yaml` (1 par `.module_blueprint.yaml` + `.module_spec.yaml` por módulo).
- **Reglas RFC 2119:** Todo módulo DEBE contar con las 11 dimensiones `D1..D11` completas y `approval.status: APROBADO` antes de liberar código (`REG-050`). El planificador NO DEBE crear módulos `core`/`shared` ni usar `db_schema: public`.
- **Tabla de Ambigüedad Cero:**
  | Duda de diseño | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | ¿Capacidad es módulo nuevo o submódulo? | Crear `shared/domain` | Aplicar `REG-047` (misma ACID + lenguaje ubicuo → submódulo; si hay duda, detenerse `REG-028`) |
  | `CU` de F1 sin `type` explícito | Omitirlo del blueprint | Clasificar `command`/`query` con `REG-112` y trazar `1:1` en `dds-f2-plan/inputs/f1-index.yaml` |
- **Trío de ejemplos:**
  - *Caso válido:* Módulo `inventory` con `D1..D11` completos, `db_schema: "inventory"`, `dds-f2-plan-lint dag` exit `0` y `approval.status: APROBADO`.
  - *Caso borde:* Submódulo `domain/pricing/` dentro de `sales` que comparte `db_schema: "sales"` y transacción local sin exponer `public/` propio (`REG-048`).
  - *Caso inválido:* Blueprint sin `D10`/`D11`, con ciclo `aaa -> bbb -> aaa` (`ERR_CYCLIC_DAG`) o con `CU` inventado fuera de F1 → bloqueado.

## Trazabilidad
Origen: IN-04, IN-09, IN-03 · REG-009, 014, 017…022, 026, 028, 047, 048, 050…055, 112 · **Handoff y siguiente paso:** alimenta `f2-generar-plan-implementacion` (`AGT-F2-PLANNER-001`) y las skills de construcción `f2-ola-w1-contratos-public` y `f2-capa-*` · Herramienta: `dds-f2-plan-lint dag`.
