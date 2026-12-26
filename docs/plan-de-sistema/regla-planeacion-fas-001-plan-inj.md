---
id: "FAS-001-PLAN-INJ"
slug: "inyeccion-planeacion-robusta-f1-sub-01"
titulo: "Especificación de Inyección Base: Planificación y Creación de Información Arquitectónica (F1-SUB-01)"
categoria: "gobernanza-planeacion"
categoria_secundaria: "inyeccion-reglas-f1"
version: "1.0.0"
estado: "activo-normativo"
fecha_actualizacion: "2026-12-26"
objetivo_inyeccion: "F1-SUB-01 (Documentación y planeación BACKEND — Fail-Closed)"
fuente_canonica: "c:/Users/HP/Downloads/inyecci_n_de_planeaci_n_robusta_y_creaci_n_de_informaci_n_f1_sub_01_fas_001_plan_inj.md"
dependencias:
  - "FAS-002-INJ (Inyección de Reglas Arquitectónicas F1-SUB-04)"
  - "FAS-002 (regla-arquitectura-fas-002.md)"
  - "Fase 1 (f1-preparacion-ejecucion)"
---

# Regla Normativa de Planeación Robusta — `FAS-001-PLAN-INJ` (`F1-SUB-01`)

> **Propósito:** Blindar **`F1-SUB-01 · Documentación y planeación BACKEND`** como una fase estrictamente de **planificación, creación de información y diseño arquitectónico *fail-closed*** alineada a [`FAS-002`](regla-arquitectura-fas-002.md) (*Monolito Modular Hexagonal `L2_EXTRACTION_READY`*) y **Go-First**, sin generar código productivo prematuro.

---

## 1. Candado de Alcance: Solo Planificación e Información (`R-PLAN-ONLY`)
- **R-PLAN-01 (`NO DEBE`):** ningún nodo de `F1-SUB-01` emite código ejecutable de producción (`.go`, `.rs`, `.py`, `.sql`, `.sh`, `.dockerfile`).
- **R-PLAN-02 (`DEBE`):** toda salida usa exclusivamente `.md`, `.yaml`, `.yml`, `.json`, `.csv`, `.feature`, `.mmd`, firmas abstractas de `public/` y `ADR-XXX`.
- **R-PLAN-03 (`DEBE`):** toda planificación se estructura por *Bounded Context* (`module_id`), separando `commands/`, `queries/`, `ports/`, `public/` y `db_schema`.
- **Bloqueo:** **`SCOPE_LEAK_VIOLATION`**

```yaml
planning_scope_policy:
  phase: "FASE_1_PLANNING_AND_INFO"
  allow_production_code: false
  forbidden_extensions: [".go", ".rs", ".py", ".sql", ".sh", ".dockerfile"]
  allowed_artifact_formats: [".md", ".yaml", ".yml", ".json", ".csv", ".feature", ".mmd"]
  architecture_baseline: "FAS-002 (L2_EXTRACTION_READY) + Go-First"
  violation_code: "SCOPE_LEAK_VIOLATION"
```

## 2. Compuerta de Entrada desde Fase 0 (`F1-GATE-00` sobre `F1-E-01`)
- **R-GATE0-01 (`DEBE`):** inventario verificado de Fase 0 con lista preliminar de *Bounded Contexts* y actores antes de `F1-PRO-01`.
- **R-GATE0-02 (`DEBE`):** todo vacío o contradicción se registra en la Tabla de Ambigüedad Cero antes de descomponer `RF`.
- **R-GATE0-03 (`DEBE`):** bloquear `F1-E-01` si faltan fuentes mínimas o hay contradicciones bloqueantes.
- **Bloqueo:** **`PHASE0_INPUT_INCOMPLETE`**

## 3. Contrato Inmutable `Lt - V.4` y `domain-manifest.yaml` (`F1-E-02`)
- **R-LTV4-01 (`DEBE`):** cada fila de `Lt - V.4` declara `rf_id`, `module_id`, `db_schema`, `tipo` (`command` | `query`), `dependencias_rf` y `trazabilidad_fase0`.
- **R-LTV4-02 (`DEBE`):** congelar `domain-manifest.yaml` en `F1-E-02` (`manifest_version`, lista cerrada de `module_id`, `db_schema != "public"`, `ubiquitous_glossary`, checksum y `dag_validated: true`).
- **R-LTV4-03 (`NO DEBE`):** ningún `RF` queda sin `module_id` ni introduce ciclos en el `DAG` (`R-09`).
- **Bloqueos:** **`LT_V4_SCHEMA_ERROR`** · **`GLOSSARY_DRIFT`**

### 3.1 Regla de Bifurcación Paralela en `F1-SUB-02` (`R-PAR-01..05`)
Antes de lanzar en paralelo **`F1-PRO-02` (rama `RF`)** y **`F1-PRO-04` (rama `CU`)** desde `F1-ART-02`:
- **`R-PAR-01` (Snapshot inmutable):** `domain-manifest.yaml`, `rf-inventario.csv` y `fichas/RF-XXX.md` quedan en **solo lectura** (con `manifest_version` congelado); prohibido mutarlos durante el paralelo.
- **`R-PAR-02` (Escritura disjunta):** Rama `RF` (`F1-PRO-02/03`) escribe **solo** en `rf-specs/` → `PK - V5`; Rama `CU` (`F1-PRO-04/05`) escribe **solo** en `cu-specs/` → `Lt - V5`. Cero archivos compartidos de escritura.
- **`R-PAR-03` (Vocabulario cerrado):** ambas ramas reutilizan literalmente `rf_id`, `module_id`, `db_schema`, `tipo` (`command` \| `query`) y `ubiquitous_glossary` de `domain-manifest.yaml` (`GLOSSARY_DRIFT`).
- **`R-PAR-04` (Barrera *join* en `F1-PRO-06`):** `F1-PRO-06` **NO inicia** hasta que ambas ramas entreguen `PK - V5` y `Lt - V5` aprobados por `F1-PRO-03` y `F1-PRO-05`.
- **`R-PAR-05` (Remediación selectiva):** ante `MISMATCH`, se devuelve **solo** la rama infractora (máx. `2` ciclos → `AUDIT_LOOP_EXCEEDED` / `ESCALATE_HUMAN`).

## 4. Bucles de Remediación Acotados (`F1-PRO-03`, `F1-PRO-05`, `F1-PRO-06`)
- **R-LOOP-01 (`DEBE`):** rutas explícitas de retorno:
  - `F1-PRO-03` (`FAIL`) → `F1-PRO-02` (remediar `RF`).
  - `F1-PRO-05` (`FAIL`) → `F1-PRO-04` (remediar `CU`).
  - `F1-PRO-06` (`MISMATCH PK-V5 <-> Lt-V5`) → `F1-PRO-02` o `F1-PRO-04` según origen.
- **R-LOOP-02 (`DEBE`):** máximo **2 ciclos** de autocorrección por artefacto; al 3.º fallo consecutivo emitir **`AUDIT_LOOP_EXCEEDED`** y escalar a **`ESCALATE_HUMAN`**.

```mermaid
flowchart LR
    INI["F1-INI-01"] --> G0{"F1-GATE-00"}
    G0 -->|"FAIL"| B0["PHASE0_INPUT_INCOMPLETE"]
    G0 -->|"PASS"| P01["F1-PRO-01"] --> A01["F1-ART-01<br/>Lt-V.4 + domain-manifest.yaml"]
    A01 --> S02["F1-SUB-02<br/>RF (P02/P03) · CU (P04/P05)"]
    S02 -->|"FAIL (<=2 ciclos)"| S02
    S02 -->|"FAIL (>2 ciclos)"| ESC["ESCALATE_HUMAN<br/>AUDIT_LOOP_EXCEEDED"]
    S02 --> P06["F1-PRO-06<br/>PK-V5 <-> Lt-V5"]
    P06 -->|"MISMATCH"| S02
    P06 -->|"PASS"| S03["F1-SUB-03<br/>Plan Arquitectura (P07/P08/P09)"]
    S03 --> GX{"F1-GATE-EXIT"}
    GX -->|"FAIL"| BX["PHASE1_EXIT_BLOCKED"]
    GX -->|"PASS"| OUT["F1-ART-05 & F1-ART-06<br/>READY_FOR_PHASE_2"]
```

## 5. Rigor de Planeación en `F1-SUB-03` (`F1-PRO-07`, `F1-PRO-08`, `F1-PRO-09`)
- **R-PLAN-04 (`DEBE`):** `F1-PRO-08` define orden topológico por **oleadas DAG** (Wave 1: núcleo Go sin dependencias salientes; Wave 2+: consumidores vía `public/` + Outbox; satélites `Python`/`Rust` solo con trigger + `ADR-XXX`).
- **R-PLAN-05 (`NO DEBE`):** ningún desafío técnico en `F1-PRO-08` queda como texto abierto; se liga a mitigación concreta, límite cuantitativo o `ADR-XXX`.
- **R-PLAN-06 (`NO DEBE`):** `F1-PRO-09` no aprueba si quedan ítems `[POR VERIFICAR]` sin fallback declarado (**`PLAN_UNRESOLVED_RISK`**).

## 6. Compuerta de Salida (`F1-GATE-EXIT` sobre `F1-E-15` / `F1-E-16`)
Exige `exit 0` simultáneo en:
1. **Trazabilidad 100% bidireccional** (`Fase 0 <-> Lt-V.4 <-> PK-V5 <-> Lt-V5 <-> PK-Impl RF/CU`) → **`PHASE1_EXIT_BLOCKED`**.
2. **Suite de validadores en verde:** `/dds-skill-auditor` (`100/100`), `validate-f1.mjs` (`pass: true`) y `validate-fas002.mjs` (`APROBADO`) → **`ARCH_VIOLATION`**.
3. **Sello `READY_FOR_PHASE_2`:** manifiesto final con inventario de `.md` congelados, hashes y orden de oleadas → **`PHASE1_EXIT_BLOCKED`**.

## 7. Checklist Binario (`CHK-01` .. `CHK-06`)
- [ ] `CHK-01` (`R-PLAN-01..03`): `0` código productivo (`SCOPE_LEAK_VIOLATION`).
- [ ] `CHK-02` (`R-GATE0-01..03`): `F1-GATE-00` activo sobre `F1-E-01` (`PHASE0_INPUT_INCOMPLETE`).
- [ ] `CHK-03` (`R-LTV4-01..03`): `Lt - V.4` + `domain-manifest.yaml` congelados en `F1-E-02` (`LT_V4_SCHEMA_ERROR`, `GLOSSARY_DRIFT`).
- [ ] `CHK-04` (`R-LOOP-01..02`): retornos `FAIL -> REMEDIATE` con tope de `2` ciclos → `ESCALATE_HUMAN` (`AUDIT_LOOP_EXCEEDED`).
- [ ] `CHK-05` (`R-PLAN-04..06`): DAG por oleadas, desafíos con mitigación/`ADR-XXX` y `0` `[POR VERIFICAR]` bloqueantes (`PLAN_UNRESOLVED_RISK`).
- [ ] `CHK-06` (`F1-GATE-EXIT`): trazabilidad `100%`, validadores en verde y sello `READY_FOR_PHASE_2` (`PHASE1_EXIT_BLOCKED`).
