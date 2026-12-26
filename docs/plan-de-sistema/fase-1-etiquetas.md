# Matriz de Etiquetas, Flujo y Mapeo — **Flujo BSEG · `Fase 1`** (`FAS-002` + `First Go`)

> **Diagrama validado:** [fase-1.drawio.json](fase-1.drawio.json) (`1` página · **`34` nodos** · **`36` aristas** · **`0` hallazgos**)  
> **Mandato rector:** [`FAS-002`](regla-arquitectura-fas-002.md) (`Nivel 2 Extraction-Ready` + `R-DOC-FAS002` + `FAS-002-INJ`) + [`FAS-001-PLAN-INJ`](regla-planeacion-fas-001-plan-inj.md) · [fase-1.md](fase-1.md)

---

## 1. Flujo Conectado (`Mermaid`)

```mermaid
flowchart LR
    subgraph S04["F1-SUB-04: Implementador de Arquitectura (FAS-002)"]
        direction TB
        subgraph S05["F1-SUB-05: First GO"]
            GO["F1-PRO-10: GO (núcleo)"] -->|"satélite + ADR"| RU["F1-PRO-11: RUST"]
            GO -->|"satélite + ADR"| PY["F1-PRO-12: PYTHON"]
        end
        subgraph S06["F1-SUB-06: MONOLITO (L2)"]
            MOD["F1-PRO-13: MÓDULO"] --> HEX["F1-PRO-14: HEXAGONAL (FAS-002)"]
        end
    end

    subgraph S01["F1-SUB-01: Documentación y planeación BACKEND"]
        INI(["F1-INI-01: Creación documentaria"]) --> P01["F1-PRO-01: Descomposición de RFs"]
        P01 --> A01["F1-ART-01: Lt - V.4 (salida)"]
        A01 --> S02

        subgraph S02["F1-SUB-02: Proceso de especificación"]
            A02["F1-ART-02: Lt - V.4 (entrada)"] --> P02["F1-PRO-02: Especificaciones (RF)"]
            A02 --> P04["F1-PRO-04: Modulación (CU)"]
            P02 --> P03["F1-PRO-03: Auditoría (RF)"]
            P04 --> P05["F1-PRO-05: Auditoría (CU)"]
            P03 --> A03["F1-ART-03: PK - V5"]
            P05 --> A04["F1-ART-04: Lt - V5"]
            A03 --> P06["F1-PRO-06: Auditoría integridad y uso"]
            A04 --> P06
        end

        S02 --> S03

        subgraph S03["F1-SUB-03: INDIVIDUAL - Generación de cada una"]
            P07["F1-PRO-07: Go/Rust/Python · GO FIRST"] --> P08["F1-PRO-08: Plan módulo/submódulo"]
            P08 --> P09["F1-PRO-09: Arquitectura actual y futura"]
        end

        S03 --> A05["F1-ART-05: PK - implementación -- RF"]
        S03 --> A06["F1-ART-06: PK - implementación -- CU"]
    end

    S04 --> S01
```

---

## 2. Inventario de Nodos y Mapeo a Skills / Subagentes / Parámetros (`27/27`)

| Etiqueta | Tipo | Contenedor padre | Nombre (limpio) | E/S | Skill / Subagente / Parámetro propuesto | Estado |
| :--- | :---: | :--- | :--- | :---: | :--- | :---: |
| **`F1-SUB-04`** | `SUB` | raíz | Implementador de Arquitectura (FAS-002) | 0/1 | [`FAS-002`](regla-arquitectura-fas-002.md) + `R-DOC-FAS002` + [`/go-hexagonal-auditor`](../../.claude/skills/go-hexagonal-auditor/SKILL.md) | 🔒 Regla activa |
| **`F1-SUB-05`** | `SUB` | `F1-SUB-04` | First GO | 0/0 | [`/f1-preparacion-ejecucion`](../../.claude/skills/f1-preparacion-ejecucion/SKILL.md) (`R-01..R-03`) + `validate-f1.mjs` | 🟢 Existente |
| **`F1-PRO-10`** | `PRO` | `F1-SUB-05` | GO (núcleo por defecto) | 0/2 | Parámetro `lenguaje: "Go"` (default obligatorio; dueño de `domain/`, `db_schema`, estados) | 🔒 Parámetro |
| **`F1-PRO-11`** | `PRO` | `F1-SUB-05` | RUST (satélite + ADR) | 1/0 | Parámetro `lenguaje: "Rust"` (`adr_ref`, `contrato_ref`, `justificacion` obligatorios) | 🔒 Parámetro |
| **`F1-PRO-12`** | `PRO` | `F1-SUB-05` | PYTHON (satélite + ADR) | 1/0 | Parámetro `lenguaje: "Python"` (`adr_ref`, `contrato_ref`, `justificacion` obligatorios) | 🔒 Parámetro |
| **`F1-SUB-06`** | `SUB` | `F1-SUB-04` | MONOLITO (L2 Extraction-Ready) | 0/0 | Parámetro `maturity_level: "L2_EXTRACTION_READY"` ([`fas-002-module-spec.yaml`](../../.claude/skills/go-hexagonal-auditor/references/fas-002-module-spec.yaml)) | 🔒 Parámetro |
| **`F1-PRO-13`** | `PRO` | `F1-SUB-06` | MÓDULO (`public/domain/app/adapters`) | 0/1 | Protocolo 6 pasos `FAS-002` (`module_id`, `db_schema != "public"`, sin `shared/domain`) | 🔒 Regla activa |
| **`F1-PRO-14`** | `PRO` | `F1-SUB-06` | HEXAGONAL (`FAS-002 R-01..R-12`) | 3/1 | [`/go-hexagonal-auditor`](../../.claude/skills/go-hexagonal-auditor/SKILL.md) (`validate-fas002.mjs`) | 🟢 Existente |
| **`F1-PRO-15`** | `PRO` | `F1-SUB-04` | Aislamiento de Datos (`db_schema == module_id`, sin `public`/`shared`/`common`, migraciones propias, 0 SQL cruzado) | 1/1 | `FAS-002-INJ` §1 (`R-04`, `R-06`) + `validate-fas002.mjs` (`ERR_PUBLIC_DB_SCHEMA`) | 🔒 Regla activa |
| **`F1-PRO-16`** | `PRO` | `F1-SUB-04` | Contratos, Outbox y Resiliencia (`v1+`, `context.Context`, `timeout 100..30000`, DTOs sin `db`/`gorm`/`sql`, DLQ) | 1/1 | `FAS-002-INJ` §2 (`R-03`, `R-10`, `R-11`) + `validate-fas002.mjs` | 🔒 Regla activa |
| **`F1-PRO-17`** | `PRO` | `F1-SUB-04` | Estándar Documental DDS (`R-DOC-FAS002` + `/dds-skill-auditor`) | 1/0 | [`/dds-skill-auditor`](../../.claude/skills/dds-skill-auditor/SKILL.md) (`100/100 ✅ APTO DDS`) | 🟢 Existente |
| **`F1-PRO-18`** | `PRO` | `F1-SUB-04` | Gobernanza `ADR-XXX` y Evolución `L2 → L3` (`net/http` fallback, broker, `>3x` CPU/mem) | 1/0 | `FAS-002-INJ` §5 (`ADR-XXX` + criterios `L3_MICROSERVICE`) | 🔒 Regla activa |
| **`F1-SUB-01`** | `SUB` | raíz | Documentación y planeación BACKEND | 1/0 | [`/f1-preparacion-ejecucion`](../../.claude/skills/f1-preparacion-ejecucion/SKILL.md) (`F1-G0..F1-G5`) | 🟢 Existente |
| **`F1-INI-01`** | `INI` | `F1-SUB-01` | Creación documentaria (desde Fase 0) | 0/2 | [`/f1-gate0-auditor`](../../.claude/skills/f1-gate0-auditor/SKILL.md) (`audit-fase0-inputs.mjs` · verifica 12/12 etapas de `Fase 0`) | 🟢 Existente |
| **`F1-PRO-01`** | `PRO` | `F1-SUB-01` | Descomposición de RFs | 1/1 | Paquete [`.agent-system/processes/F1-PRO-01-rf-descomposicion/`](../../.agent-system/processes/F1-PRO-01-rf-descomposicion/00_INFORME_GENERACION.md) · **3 skills** ([`rf-inventario-canonico`](../../.claude/skills/rf-inventario-canonico/SKILL.md), [`rf-descomposicion-atomica`](../../.claude/skills/rf-descomposicion-atomica/SKILL.md), [`rf-calidad-g-rf`](../../.claude/skills/rf-calidad-g-rf/SKILL.md) + `validar_fichas.py`) · **3 subagentes** (`AGT-REQ-INVENTORY-001`, `AGT-REQ-DECOMP-001`, `AGT-REQ-QA-001` en `.claude/agents/f1-pro-01/`) · puente `domain-manifest.yaml` (`CON-002` resuelta) | 🟢 `100/100 ✅ APTO DDS` |
| **`F1-ART-01`** | `ART` | `F1-SUB-01` | `Lt - V.4 (salida)` | 1/1 | Artefacto lista/inventario normalizado (`CSV` + `YAML`) trazado a `PK - V.4` | 🆕 Contrato |
| **`F1-SUB-02`** | `SUB` | `F1-SUB-01` | Proceso de especificación | 1/1 | Orquestador paralelo `RF` + `CU` bajo **`R-PAR-01..05`** ([`FAS-001-PLAN-INJ`](regla-planeacion-fas-001-plan-inj.md) §3.1: snapshot inmutable, escritura disjunta, barrera *join* en `F1-PRO-06`) | 🆕 Por crear *(regla activa)* |
| **`F1-ART-02`** | `ART` | `F1-SUB-02` | `Lt - V.4 (entrada)` | 0/2 | Snapshot solo lectura (`domain-manifest.yaml` + `rf-inventario.csv` + `fichas/RF-XXX.md`) congelado antes de bifurcar (`R-PAR-01`, `LT_V4_SCHEMA_ERROR`, `GLOSSARY_DRIFT`) | 🔒 Contrato congelado |
| **`F1-PRO-02`** | `PRO` | `F1-SUB-02` | Generación individual de especificaciones (RF) | 3/1 | Paquete [`.agent-system/processes/F1-PRO-02-03-ers-pk-v5/`](../../.agent-system/processes/F1-PRO-02-03-ers-pk-v5/00_INFORME_GENERACION.md) · [`ers-lista-v4-normalizada`](../../.claude/skills/ers-lista-v4-normalizada/SKILL.md) + [`ers-especificacion-rf`](../../.claude/skills/ers-especificacion-rf/SKILL.md) + `AGT-ERS-INVENTORY-001` / `AGT-ERS-SPEC-001` (`.claude/agents/f1-pro-02-03/`) | 🟢 `100/100 ✅ APTO DDS` |
| **`F1-PRO-03`** | `PRO` | `F1-SUB-02` | Auditoría de especificaciones (RF) | 1/2 | [`ers-auditoria-f1-03`](../../.claude/skills/ers-auditoria-f1-03/SKILL.md) (`ers_check.py`) + [`ers-loop-y-empaquetado`](../../.claude/skills/ers-loop-y-empaquetado/SKILL.md) (`cola_loop.py`) + `AGT-ERS-AUDIT-001` (`review_only`) | 🟢 `100/100 ✅ APTO DDS` |
| **`F1-PRO-04`** | `PRO` | `F1-SUB-02` | Modulación de Casos de uso (CU) | 2/1 | Paquete [`.agent-system/processes/F1-PRO-04-05-cu-modularizacion/`](../../.agent-system/processes/F1-PRO-04-05-cu-modularizacion/00_INFORME_GENERACION.md) · [`cu-estandar-modularizacion`](../../.claude/skills/cu-estandar-modularizacion/SKILL.md) + [`cu-modularizacion-rf`](../../.claude/skills/cu-modularizacion-rf/SKILL.md) + [`cu-especificacion-detallada`](../../.claude/skills/cu-especificacion-detallada/SKILL.md) · `AGT-REQ-CUMOD-001` / `AGT-REQ-CUSPEC-001` (`.claude/agents/f1-pro-04-05/`) | 🟢 `100/100 ✅ APTO DDS` |
| **`F1-PRO-05`** | `PRO` | `F1-SUB-02` | Auditoría de especificaciones de Casos de uso (CU) | 1/2 | `audit_far04.py` (`PAR-01..07`, ciclos, UML, exclusiones) + `AGT-REQ-CUAUD-001` / `AGT-REQ-CUSPECAUD-001` (`review_only`) | 🟢 `100/100 ✅ APTO DDS` |
| **`F1-ART-03`** | `ART` | `F1-SUB-02` | `PK - V5` | 1/1 | Paquete cerrado por `empaquetar_pk_v5.py` (`manifest-pk-v5.yaml` SHA-256 + `00_INDICE_PK_V5.md` + `matriz-v4-rf-acc.csv`) → barrera *join* `F1-PRO-06` (`R-PAR-04`) | 🟢 Empaquetador listo |
| **`F1-ART-04`** | `ART` | `F1-SUB-02` | `Lt - V5` | 1/1 | `dds-f1-cu-modularizacion/` (`Lt - V5`) + sub-loop `dds-f1-cu-especificacion/` (`Lt-V.6`, `SUP-002` mapeado sin colisión) → barrera *join* `F1-PRO-06` (`R-PAR-04`) | 🟢 Validador listo |
| **`F1-PRO-06`** | `PRO` | `F1-SUB-02` | Auditoría y verificación de integridad y uso | 2/0 | Paquete [`.agent-system/processes/F1-PRO-06-alineacion-rf-cu/`](../../.agent-system/processes/F1-PRO-06-alineacion-rf-cu/00_INFORME_GENERACION.md) · [`f1pro06-estandar-alineacion-rf-cu`](../../.claude/skills/f1pro06-estandar-alineacion-rf-cu/SKILL.md) (`audit_f1pro06.py` `audit`/`fix`, 5 gates `PRE/REF/ID/TRACE/SEM`, `COR-01..09`) · `AGT-F1-ALIGN-AUDIT-001` / `AGT-F1-ALIGN-FIX-001` (`.claude/agents/f1-pro-06/`) | 🟢 `100/100 ✅ APTO DDS` *(requiere `PyYAML`)* |
| **`F1-SUB-03`** | `SUB` | `F1-SUB-01` | INDIVIDUAL - Generación de cada una | 1/3 | Paquete [`.agent-system/processes/F1-SUB-03-arquitectura-e-implementacion/`](../../.agent-system/processes/F1-SUB-03-arquitectura-e-implementacion/00_INFORME_GENERACION.md) (`ORQUESTADOR.md`, `7` skills, `4` agentes en `.claude/agents/f1-sub-03/`, `f1sub03_check.py`) | 🟢 `100/100 ✅ APTO DDS` *(requiere `PyYAML`)* |
| **`F1-PRO-07`** | `PRO` | `F1-SUB-03` | Distinción Go, Rust y Python · GO FIRST · verificación (`.md` por cada uno) | 0/1 | [`f1-pro07-propuesta-go-first`](../../.claude/skills/f1-pro07-propuesta-go-first/SKILL.md) + [`decision-lenguaje-go-first`](../../.claude/skills/decision-lenguaje-go-first/SKILL.md) + `AGT-F1-GOFIRST-GEN-001` (`G-07`) + `validate-f1.mjs` | 🟢 `100/100 ✅ APTO DDS` |
| **`F1-PRO-08`** | `PRO` | `F1-SUB-03` | ¿Cómo implementar? · Desafíos · Plan por módulo/submódulo | 1/1 | [`f1-pro08-plan-implementacion`](../../.claude/skills/f1-pro08-plan-implementacion/SKILL.md) + `AGT-F1-IMPLAN-GEN-001` (`G-08`, DAG por oleadas, desafíos + `ADR-XXX`) | 🟢 `100/100 ✅ APTO DDS` |
| **`F1-PRO-09`** | `PRO` | `F1-SUB-03` | Arquitectura completa prevista a futuro y actual · Arquitectura por parte | 1/0 | [`f1-pro09-arquitectura`](../../.claude/skills/f1-pro09-arquitectura/SKILL.md) + [`fas002-estandar-monolito-hexagonal-go`](../../.claude/skills/fas002-estandar-monolito-hexagonal-go/SKILL.md) + [`decision-extraccion-microservicio`](../../.claude/skills/decision-extraccion-microservicio/SKILL.md) + `AGT-F1-ARQ-GEN-001` (`G-09`) + [`/go-hexagonal-auditor`](../../.claude/skills/go-hexagonal-auditor/SKILL.md) | 🟢 `100/100 ✅ APTO DDS` |
| **`F1-ART-05`** | `ART` | `F1-SUB-01` | `PK - implementación -- RF` | 1/0 | Paquete final ejecutable de `RF` para `First Go` (`handoff-first-go.yaml`) | 🆕 Contrato |
| **`F1-ART-06`** | `ART` | `F1-SUB-01` | `PK - implementación -- CU` | 2/0 | Paquete final ejecutable de `CU` para `First Go` (`READY_FOR_PHASE_2`) | 🆕 Contrato |
| **`F1-GAT-01`** | `GAT` | `F1-SUB-01` | `F1-GATE-00` (compuerta entrada Fase 0) | 1/1 | [`/f1-gate0-auditor`](../../.claude/skills/f1-gate0-auditor/SKILL.md) (`PHASE0_INPUT_INCOMPLETE`) + `validate-f1.mjs` | 🔒 Compuerta activa |
| **`F1-GAT-02`** | `GAT` | `F1-SUB-01` | `F1-GATE-EXIT` (compuerta DoR Fase 2) | 1/2 | `FAS-001-PLAN-INJ` §6 (`PHASE1_EXIT_BLOCKED` → `READY_FOR_PHASE_2`) | 🔒 Compuerta activa |
| **`F1-PRO-19`** | `PRO` | `F1-SUB-02` | `ESCALATE_HUMAN` (`> 2` ciclos) | 1/0 | `FAS-001-PLAN-INJ` §4 (`AUDIT_LOOP_EXCEEDED`) | 🔒 Circuit breaker |

---

## 3. Inventario de Aristas / Transiciones (`36/36`)

| Etiqueta | Origen | Destino | Texto / Nota |
| :--- | :--- | :--- | :--- |
| `F1-E-01` | `F1-INI-01` | `F1-PRO-01` | — |
| `F1-E-02` | `F1-ART-01` | `F1-SUB-02` | — |
| `F1-E-03` | `F1-PRO-01` | `F1-ART-01` | — |
| `F1-E-04` | `F1-SUB-02` | `F1-SUB-03` | — |
| `F1-E-05` | `F1-ART-02` | `F1-PRO-02` | — |
| `F1-E-06` | `F1-ART-02` | `F1-PRO-04` | *(corregida: antes sin destino)* |
| `F1-E-07` | `F1-PRO-02` | `F1-PRO-03` | — |
| `F1-E-08` | `F1-PRO-04` | `F1-PRO-05` | — |
| `F1-E-09` | `F1-ART-03` | `F1-PRO-06` | — |
| `F1-E-10` | `F1-PRO-03` | `F1-ART-03` | — |
| `F1-E-11` | `F1-ART-04` | `F1-PRO-06` | — |
| `F1-E-12` | `F1-PRO-05` | `F1-ART-04` | — |
| `F1-E-13` | `F1-PRO-07` | `F1-PRO-08` | — |
| `F1-E-14` | `F1-PRO-08` | `F1-PRO-09` | — |
| `F1-E-15` | `F1-SUB-03` | `F1-ART-05` | — |
| `F1-E-16` | `F1-SUB-03` | `F1-ART-06` | — |
| `F1-E-17` | `F1-SUB-04` | `F1-SUB-01` | Inyección `FAS-002-INJ` → Gates `F1-PRO-03/05/06`, `F1-PRO-07`, `F1-PRO-09` (`ARCH_VIOLATION`) |
| `F1-E-18` | `F1-PRO-13` | `F1-PRO-14` | — |
| `F1-E-19` | `F1-PRO-10` | `F1-PRO-11` | `satélite + ADR` |
| `F1-E-20` | `F1-PRO-10` | `F1-PRO-12` | `satélite + ADR` |
| `F1-E-21` | `F1-PRO-11` | `F1-PRO-14` | `adapters/outbound/` *(Rust detrás de puerto Go)* |
| `F1-E-22` | `F1-PRO-12` | `F1-PRO-14` | `adapters/outbound/` *(Python detrás de puerto Go)* |
| `F1-E-23` | `F1-PRO-13` | `F1-PRO-15` | `R-04 / R-06` |
| `F1-E-24` | `F1-PRO-14` | `F1-PRO-16` | `R-03 / R-10 / R-11` |
| `F1-E-25` | `F1-PRO-15` | `F1-PRO-17` | `R-DOC-FAS002` |
| `F1-E-26` | `F1-PRO-16` | `F1-PRO-18` | `ADR-XXX` |
| `F1-E-27` | `F1-INI-01` | `F1-GAT-01` | `check Fase 0` (`PHASE0_INPUT_INCOMPLETE`) |
| `F1-E-28` | `F1-GAT-01` | `F1-PRO-01` | `PASS` |
| `F1-E-29` | `F1-PRO-03` | `F1-PRO-02` | `FAIL -> REMEDIATE (<=2 ciclos)` |
| `F1-E-30` | `F1-PRO-05` | `F1-PRO-04` | `FAIL -> REMEDIATE (<=2 ciclos)` |
| `F1-E-31` | `F1-PRO-06` | `F1-PRO-02` | `MISMATCH RF (<=2)` |
| `F1-E-32` | `F1-PRO-06` | `F1-PRO-04` | `MISMATCH CU (<=2)` |
| `F1-E-33` | `F1-PRO-06` | `F1-PRO-19` | `AUDIT_LOOP_EXCEEDED (>2)` |
| `F1-E-34` | `F1-SUB-03` | `F1-GAT-02` | `DoR Fase 2` |
| `F1-E-35` | `F1-GAT-02` | `F1-ART-05` | `READY_FOR_PHASE_2` (`PHASE1_EXIT_BLOCKED`) |
| `F1-E-36` | `F1-GAT-02` | `F1-ART-06` | `READY_FOR_PHASE_2` (`PHASE1_EXIT_BLOCKED`) |

---

## 4. Resumen de Cobertura (`34` nodos)

- **🟢 Skills, paquetes, reglas y compuertas activos (`28/34`):** `F1-SUB-01..06`, `F1-INI-01`, `F1-GAT-01`, `F1-GAT-02`, `F1-PRO-01..19` *(flujo continuo `F1-INI-01 → F1-PRO-01 → [F1-PRO-02/03 ∥ F1-PRO-04/05] → F1-PRO-06 → F1-PRO-07 → F1-PRO-08 → F1-PRO-09 → F1-GATE-EXIT`; `21/21` skills en **`100/100 ✅ APTO DDS`**)*.
- **📦 Contratos de datos en tiempo de ejecución (`6/34`):** `F1-ART-01` (`Lt - V.4`), `F1-ART-02` (snapshot congelado `domain-manifest.yaml`), `F1-ART-03` (`PK - V5`), `F1-ART-04` (`Lt - V5` + `Lt-V.6`), `F1-ART-05` (`PK - implementación -- RF`), `F1-ART-06` (`PK - implementación -- CU`).
- **🆕 Pendientes de diseñar:** **`0`**.
