---
name: f2-ola-w2-modulos-raiz
description: "Construye y estandariza la Ola W2 (Módulos Raíz · DAG Nivel 0, FAS-003-W2) de Fase 2 First Go: implementa módulos con dag_level == 0 y cero dependencias internas (aislamiento vertical y horizontal estricto), complejidad ciclomática <= 10, secuencia Inside-Out (domain → application → outbound → inbound), cobertura >= 80%/90%, README del módulo y build determinista antes de habilitar W3. Úsala para ejecutar o revisar cualquier WP-W2-*."
---

# Ola W2 — Módulos Raíz (`DAG Nivel 0` · `FAS-003-W2`)

**ID:** `SKL-F2-019` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Estándar detallado:** [`references/estandar-w2-fas003.md`](references/estandar-w2-fas003.md) · **Gate de salida:** `V3` (`f2-gate-v3-raiz-rf-cu`)

## 1. Propósito y Contrato Entrada → Salida
Implementa de punta a punta los **Módulos Raíz (`dag_level: 0`, `outbound_dependencies: []`)** tras congelar `W1` (`V2 == PASS`). Al no depender de ningún otro módulo del sistema, pueden construirse en paralelo en instancias `AGT-F2-IMPL-MODULE-001` separadas, manteniendo aislamiento horizontal estricto (un módulo de Nivel `0` tampoco importa a otro módulo de Nivel `0`).

- **Entrada:** `dds-f2-plan/waves/W2_dag_nivel_0.yaml`, `dds-f2-plan/dag-execution-order.yaml`, `dds-f2-plan/blueprints/inventory.module_blueprint.yaml` (con frontmatter/dependencias `dag_level: 0`) y `F1-ART-05` / `F1-ART-06`.
- **Salida:** `internal/modules/<m>/{domain,application,adapters}/**`, `internal/modules/<m>/README.md` y reporte `reports/subagents/WP-W2-001.md` + `reports/subagents/DOD-inventory.md`.

## 2. Parámetros y Reglas Obligatorias (`FAS-003-W2` + `FAS-002`)

1. **`W2-R01` (`DEBE` — Cero dependencias internas):** todo módulo en `W2` DEBE tener `dag_level: 0` y `0` imports hacia `internal/modules/<otro>/...` (ni niveles `>= 1` ni pares de Nivel `0`).
2. **`W2-R02` (`DEBE` — Secuencia *Inside-Out* y contratos inmutables):** ejecutar en orden `W2.1..W2.5` delegando cada capa a `f2-capa-domain` (Paso A) → `f2-capa-application` (Paso B, `1` archivo `cuNNN_*.go` por `CU`) → `f2-capa-outbound` (Paso C, `db_schema = module_id != public`, `role_<m>`) → `f2-capa-inbound` (Paso D, `local_facade.go` satisfaciendo `public/` de `W1` sin *breaking changes*).
3. **`W2-R03` (`DEBE` — Pureza, tipado, complejidad y cobertura):** funciones deterministas con complejidad ciclomática `max_complexity <= 10`, `strict_mode: true`, `external_deps` restringidas (`stdlib` pura en `domain/`) y *Table-Driven Tests* con `-race` alcanzando `>= 80 %` en `domain`+`application` (`>= 90 %` en lógica crítica).
4. **`W2-R04` (`NO DEBE` — Prohibiciones):** un módulo raíz NO DEBE modificar su `public/` congelado en `W1` sin autorización del orquestador ni consultar el esquema `public` de PostgreSQL.
5. **`W2-R05` (`DEBE` — Documentación auto-contenida):** cada módulo raíz DEBE incluir `internal/modules/<m>/README.md` con su contrato, invariantes y ejemplo mínimo de consumo vía `public/`.

## 3. Tabla de Ambigüedad Cero y Trío de Ejemplos

| Situación ambigua | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| Dos módulos de Nivel `0` necesitan compartir una función de negocio | Importarse mutuamente en Nivel `0` | Detenerse: o uno sube a `dag_level: 1` (`W3`) vía `public/`, o si es utilidad puramente técnica sin dominio vive en `internal/platform/` (`REG-025`/`REG-028`) |
| Función de dominio supera complejidad ciclomática `10` | Dejar función monolítica | Extraer Value Objects o métodos privados puros manteniendo tests *table-driven* |

- **Caso A (Válido):** Módulo `identity` (`dag_level: 0`, `outbound_dependencies: []`) completa Pasos `A→B→C→D`, `max_complexity <= 10`, cobertura `91.5 %`, `README.md` presente y `tests/arch` + `-race` en `PASS`.
- **Caso B (Borde):** Dos módulos raíz (`identity` e `inventory`, ambos `dag_level: 0`) se implementan en paralelo por dos instancias de `f2-impl-module` sin tocar rutas compartidas ni `cmd/server/`.
- **Caso inválido:** Módulo en `W2` importa `internal/modules/catalog/public` (en realidad es `dag_level: 1`, pertenece a `W3`) o tiene cobertura `72 %` → `FAIL` en `V3`.

## 4. Checklist Binario y Handoff

- [ ] `CHK-01`: `dag_level == 0` y `0` imports hacia cualquier otro módulo en `internal/modules/` (`W2-R01`).
- [ ] `CHK-02`: Pasos `A → B → C → D` completados con `1:1` `CU → cuNNN_*.go` y `local_facade.go` compilando contra `public/` (`W2-R02`).
- [ ] `CHK-03`: Complejidad `<= 10`, build determinista, `go test -race` verde y cobertura `>= 80 %` (`>= 90 %` lógica crítica) (`W2-R03`).
- [ ] `CHK-04`: `internal/modules/<m>/README.md` y pruebas de integración con `role_<m>` PoLP completadas (`W2-R05`).

**Handoff y siguiente paso:** al cerrar todos los módulos de Nivel `0`, entrega evidencia a la compuerta auditora **`V3`** (`f2-gate-v3-raiz-rf-cu` / `AGT-F2-GATE-V3-001`) para desbloquear `f2-ola-w3-modulos-dependientes`.
