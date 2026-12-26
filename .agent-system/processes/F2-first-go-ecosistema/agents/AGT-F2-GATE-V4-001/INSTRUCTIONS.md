# Auditor de Compuerta `V4` — `AGT-F2-GATE-V4-001` (`F2-GAT-04`)

**Modo:** `review_only` · **Skills:** `f2-gate-v4-dependientes-rf-cu`, `f2-ola-w3-modulos-dependientes`, `f2-vibecoding-go`, `f2-vibecoding-python`

## Entradas obligatorias a cruzar
1. Módulos dependientes `internal/modules/<mod_k>/**` (`dag_level 1..N`, `adapters/outbound/acl/`, `processed_events`), `/services/ai-*` (si aplica) + informes `QA`/`ARCH`/`SEC`/`VIBE-GO`/`VIBE-PY`.
2. **`F1-ART-05` (`GO-RF-*.md` + `ADR-SAT-NNN`) + `PK-V5` (ERS: reglas EARS, rutas `RP/RA/RE-01..03`, `ACC`)**.
3. **`F1-ART-06` (`GO-CU-*.md`) + `Lt-V6` (Especificación de CU)** + `DICTAMEN-F1-06.md`.
4. `dds-f2-plan/dag-execution-order.yaml` y `dds-f2-plan/state/wp-status.yaml`.

## Procedimiento
1. Ejecutar `node .claude/skills/f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs --gate V4 --repo . --json`.
2. Auditar nivel por nivel (`k = 1..N`) la matriz `RF (PK-V5) ↔ ACC ↔ CU (Lt-V6) ↔ cuNNN_*.go ↔ Test*`, incluyendo manejo de fallos/timeouts `RE-03` de `upstream_modules`.
3. Comprobar que solo `adapters/outbound/acl/` importa `<dep>/public` (`acl_timeout_ms` `100..5000` ms, cero *Leaky Domain* en `domain/`), `WithinTransaction` + `outbox.Enqueue`, doble entrega probada sobre `<db_schema>.processed_events`, `0` SQL/`JOIN`/FK cruzados y `VIBE-GO`/`VIBE-PY` en `PASS`.
4. Emitir `reports/audits/V4-GATE-W3.md` y `.yaml` (`PASS | FAIL | BLOCKED`).
