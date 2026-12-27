# **Flujo BSEG** · Fase 2 — Implementación Controlada (`First Go` · Hexagonal `L2`)

> **Flujo:** **Flujo BSEG** (Etapa `Fase 2`: Ejecución e Implementación Backend First en Go)  
> **Estado:** ✅ **Completa** (`18/18` nodos mapeados · **`27/27` skills `f2-*` en `100/100 ✅ APTO DDS`** · **`17` subagentes `AGT-F2-*`** · **`6` herramientas deterministas verificadas**)  
> **Índice:** [README — PLAN DE SISTEMA](README.md)  
> **Fase previa:** [Fase 1 (`fase-1.md`)](fase-1.md) · [fase-1-etiquetas.md](fase-1-etiquetas.md)  
> **Diagrama y etiquetas:** [fase-2.drawio.json](fase-2.drawio.json) (`0` hallazgos) · [fase-2-etiquetas.md](fase-2-etiquetas.md)  
> **Reglas obligatorias:** [`FAS-002`](regla-arquitectura-fas-002.md) (`L2_EXTRACTION_READY` + `FAS-002-INJ`) · `FAS-003-W0..W4` · [`FAS-004-VIBE`](regla-vibecoding-ejecucion-f2.md) (*Vibecoding Gobernado Go Núcleo + Python Satélite*)

---

## 1. Propósito de `Fase 2` (`READY_FOR_PHASE_2` → Binario Go `L2_EXTRACTION_READY`)

A diferencia de `Fase 0` (dominio) y `Fase 1` (solo planificación/información, `R-PLAN-ONLY`), en **`Fase 2`** **SÍ se construye código productivo real**, empezando por el núcleo **Go** (`First Go`) en orden **DAG estricto por olas (`W0..W4`)** y capas **Inside-Out (`domain → application → outbound → inbound`)**, gobernado por un orquestador único ([`/f2-first-go-orquestador`](../../.claude/skills/f2-first-go-orquestador/SKILL.md)) y un auditor independiente en bucle ([`/f2-auditoria-flujo-loop`](../../.claude/skills/f2-auditoria-flujo-loop/SKILL.md)).

## 2. Compuerta de Entrada Obligatoria (`F2-GATE-00` / `AUD-HO`)

Ejecutada por [`/f2-validar-handoff-f1`](../../.claude/skills/f2-validar-handoff-f1/SKILL.md) (`AGT-F2-HANDOFF-VALIDATOR-001`) + `dds-f2-plan-lint handoff`:
- **`dds-f1-sub03/handoff-first-go.yaml`** y **`dds-f1-sub03/00_INDICE_SUB03.md`** con `audit_result: "6/6 PASS"` (`audit-fase1-outputs.mjs`) y `state: "READY_FOR_PHASE_2"`.
- **`F1-ART-05`** (`PK - implementación -- RF`) y **`F1-ART-06`** (`PK - implementación -- CU`) íntegros `1:1`, `db_schema != "public"` y DAG sin ciclos (`ERR_CYCLIC_DAG = 0`).
- **Cero código productivo previo** (`H07`); cualquier fallo aborta con `BLOCKED_INVALID_HANDOFF` (exit `4`).

## 3. Arquitectura del Ecosistema `Fase 2 First Go`

- **Paquete fuente:** [`.agent-system/processes/F2-first-go-ecosistema/`](../../.agent-system/processes/F2-first-go-ecosistema/README.md) (`121` reglas trazadas en `04_MATRIZ_TRAZABILIDAD.md`).
- **Punto de entrada (Orquestador):** [`/f2-first-go-orquestador`](../../.claude/skills/f2-first-go-orquestador/SKILL.md) — único propietario del ledger `dds-f2-plan/state/wp-status.yaml` y aprobador de blueprints y ADR.
- **25 Skills Especializadas (`100/100 ✅ APTO DDS`, más el orquestador = `26`):**
  - *Entrada y gobernanza:* [`/f2-validar-handoff-f1`](../../.claude/skills/f2-validar-handoff-f1/SKILL.md), [`/f2-estandar-monolito-hexagonal-go`](../../.claude/skills/f2-estandar-monolito-hexagonal-go/SKILL.md), [`/f2-gobernanza-poliglota`](../../.claude/skills/f2-gobernanza-poliglota/SKILL.md), [`/f2-decision-evolucion-l3`](../../.claude/skills/f2-decision-evolucion-l3/SKILL.md).
  - *Vibecoding gobernado por lenguaje (`FAS-004-VIBE`):* [`/f2-vibecoding-go`](../../.claude/skills/f2-vibecoding-go/SKILL.md) (`audit-vibe-go.mjs`) y [`/f2-vibecoding-python`](../../.claude/skills/f2-vibecoding-python/SKILL.md) (`audit-vibe-python.mjs`).
  - *Planificación (`F2-PRO-01`):* [`/f2-blueprint-modulo-11d`](../../.claude/skills/f2-blueprint-modulo-11d/SKILL.md), [`/f2-generar-plan-implementacion`](../../.claude/skills/f2-generar-plan-implementacion/SKILL.md).
  - *5 Skills Estandarizadas de Ola (`W0..W4`, `FAS-003-W0..W4`):* [`/f2-ola-w0-fundacion`](../../.claude/skills/f2-ola-w0-fundacion/SKILL.md), [`/f2-ola-w1-contratos-public`](../../.claude/skills/f2-ola-w1-contratos-public/SKILL.md), **[`/f2-ola-w2-modulos-raiz`](../../.claude/skills/f2-ola-w2-modulos-raiz/SKILL.md)**, **[`/f2-ola-w3-modulos-dependientes`](../../.claude/skills/f2-ola-w3-modulos-dependientes/SKILL.md)** y [`/f2-ola-w4-integracion-cierre`](../../.claude/skills/f2-ola-w4-integracion-cierre/SKILL.md).
  - *4 Skills de Capas Inside-Out (`A→B→C→D`):* [`/f2-capa-domain`](../../.claude/skills/f2-capa-domain/SKILL.md), [`/f2-capa-application`](../../.claude/skills/f2-capa-application/SKILL.md), [`/f2-capa-outbound`](../../.claude/skills/f2-capa-outbound/SKILL.md), [`/f2-capa-inbound`](../../.claude/skills/f2-capa-inbound/SKILL.md).
  - *5 Skills Auditoras de Compuerta (`V1..V5` cruzadas contra `PK-V5` ERS, `Lt-V6` CU y `F1-ART-05/06`):* **[`/f2-gate-v1-fundacion`](../../.claude/skills/f2-gate-v1-fundacion/SKILL.md)**, **[`/f2-gate-v2-contratos-rf-cu`](../../.claude/skills/f2-gate-v2-contratos-rf-cu/SKILL.md)**, **[`/f2-gate-v3-raiz-rf-cu`](../../.claude/skills/f2-gate-v3-raiz-rf-cu/SKILL.md)**, **[`/f2-gate-v4-dependientes-rf-cu`](../../.claude/skills/f2-gate-v4-dependientes-rf-cu/SKILL.md)** y **[`/f2-gate-v5-cierre-e2e-rf-cu`](../../.claude/skills/f2-gate-v5-cierre-e2e-rf-cu/SKILL.md)** (`audit-f2-gates.mjs`).
  - *Recalibración de objetivos (`MVP` vs `FULL`):* **[`/f2-recalibrar-mvp`](../../.claude/skills/f2-recalibrar-mvp/SKILL.md)** (`recalibrar_mvp.mjs`: aísla `dds-f2-plan/profiles/mvp/` + `_bseg/estado-f2-mvp.csv` con cierre transitivo DAG, `deferred-to-full.yaml` y lock SHA-256 sobre la pista `FULL` intacta).
  - *Seguridad, QA/DoD y Auditoría en bucle:* [`/f2-seguridad-por-diseno`](../../.claude/skills/f2-seguridad-por-diseno/SKILL.md), [`/f2-validacion-y-dod`](../../.claude/skills/f2-validacion-y-dod/SKILL.md), [`/f2-auditoria-flujo-loop`](../../.claude/skills/f2-auditoria-flujo-loop/SKILL.md).
- **17 Subagentes (`AGT-F2-*` en [`.claude/agents/f2-first-go/`](../../.claude/agents/f2-first-go/)):** `f2-handoff-validator`, `f2-planner`, `f2-impl-platform`, `f2-impl-contracts`, `f2-impl-module`, `f2-impl-integrator`, `f2-qa`, `f2-arch-review`, `f2-security-review`, `f2-vibe-go-auditor`, `f2-vibe-python-auditor`, **`f2-gate-v1-auditor`**, **`f2-gate-v2-auditor`**, **`f2-gate-v3-auditor`**, **`f2-gate-v4-auditor`**, **`f2-gate-v5-auditor`**, `f2-flow-auditor`.
- **5 Herramientas deterministas (2 Go + 3 Node CLI):**
  - [`tools/dds-f2-plan-lint/`](../../.agent-system/processes/F2-first-go-ecosistema/tools/dds-f2-plan-lint/main.go) (`handoff`, `dag`, `lint`; soporta IDs cortos `RF-010`/`CU-010`/`ADR-001` e IDs canónicos de Fase 1 `RF-MOD-SUB-NNN`/`CU-MOD-NNN`/`ADR-SAT-NNN`).
  - [`tools/reference/tests_arch/arch_test.go`](../../.agent-system/processes/F2-first-go-ecosistema/tools/reference/tests_arch/arch_test.go) (`TestDomainOnlyStdlib`, `TestCrossModuleOnlyPublic`, `TestPublicIsClean`, `TestPublicContracts`, `TestApplicationIsolation`, `TestPlatformAndNoSharedKernel`, `TestNoModuleCycles`, `TestStructureOfStartedModules`).
  - [`audit-vibe-go.mjs`](../../.claude/skills/f2-vibecoding-go/scripts/audit-vibe-go.mjs) (`VGO-01..07`: Go `>=1.22/1.24+`, `stdlib`-first, `_` errores, `%w`, *Table-Driven Tests*, `-race`, `<= 500` líneas, `ctx.Done()`).
  - [`audit-vibe-python.mjs`](../../.claude/skills/f2-vibecoding-python/scripts/audit-vibe-python.mjs) (`VPY-01..06`: `ADR-SAT`, cero BD principal, Python `>=3.12` + `pyproject.toml`, `.env.example`, *type hints*, Pydantic v2, `httpx`/`pathlib`, `<= 350` líneas, `pytest`).
  - [`audit-f2-gates.mjs`](../../.claude/skills/f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs) (`--gate V1|V2|V3|V4|V5`: valida estructura de olas `W0..W4`, trazabilidad `1:1` `CU/RF`, ausencia de *Leaky Domain* y SQL cruzado, `wp-status.yaml` `100 % DONE` y `handoff-phase2-exit.yaml`).

## 4. Entregable de Cierre de `Fase 2` (`F2-FIN-01`: `BACKEND COMPLETO`)

`Fase 2` cierra únicamente cuando `AUD-FINAL` emite **`PASS`** en `reports/audits/AUD-FINAL-DICTAMEN.md` con:
1. Binario compilado `bin/server` (`cmd/server/main.go` como único composition root vía `public/`).
2. `100 %` de paquetes de trabajo (`WP-W0..W4`) en `DONE` con evidencia real de `QA` (`unit + integration + e2e + arch` `100 %`, cobertura `>= 80 %` en `domain`+`application`, `gosec` limpio y prueba negativa de rol `role_<m>` PoLP).
3. `docs/metrics-baseline.md`, `RELEASE_NOTES_F2.md` y `dds-f2-plan/candidatos-disparador.md` sellados para habilitar **`Fase 3`**.
