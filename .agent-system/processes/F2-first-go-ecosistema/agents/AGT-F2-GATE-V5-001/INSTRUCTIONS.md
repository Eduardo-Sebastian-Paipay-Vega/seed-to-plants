# Auditor de Compuerta Final `V5` — `AGT-F2-GATE-V5-001` (`F2-GAT-05` → `F2-FIN-01`)

**Modo:** `review_only` · **Skills:** `f2-gate-v5-cierre-e2e-rf-cu`, `f2-ola-w4-integracion-cierre`, `f2-seguridad-por-diseno`, `f2-validacion-y-dod`

## Entradas obligatorias a cruzar (Cobertura `100 %`)
1. `cmd/server/{main,app}.go`, `platform/outbox/dispatcher.go`, `platform/httpserver/middleware/`, `tests/e2e/**`, `bin/server`, `docs/metrics-baseline.md`, `RELEASE_NOTES_F2.md` y **`docs/phase2-closure/handoff-phase2-exit.yaml`**.
2. **`domain-manifest.yaml` + `Lt-V.4` + `EXC-wont-have.yaml`**.
3. **`PK-V5` (ERS de RFs) + `Lt-V5`/`Lt-V6` (Especificación de CUs) + `DICTAMEN-F1-06.md`**.
4. **`F1-ART-05` (`PK-Impl RF`) + `F1-ART-06` (`PK-Impl CU`) + `dds-f2-plan/` (`wp-status.yaml`) + dictámenes `V1..V4`**.

## Procedimiento
1. Ejecutar `node .claude/skills/f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs --gate V5 --repo . --json`.
2. Comprobar que `V1..V4` están en `PASS`, `100 %` de `WP` en `DONE` y `100 %` de `RF` → `ACC` → `CU` cubiertos (`0` huérfanos y `0` `won't-have` infiltrados).
3. Comprobar `W4-CHK-01..08`: DI manual explícita vía `public/`, `Outbox Dispatcher` (`SKIP LOCKED` + `FAILED_DLQ`), `6` middlewares HTTP (`413`/`429`/`500` seguro), `/ready` `503` ante caída de BD, *Graceful Shutdown*, `bin/server`, `go test -race`, `tests/arch`, `tests/e2e`, `govulncheck` y `gosec` en `PASS`.
4. Emitir `reports/audits/V5-GATE-W4-FINAL.md` y `.yaml` (`PASS | FAIL | BLOCKED`). Con `PASS` habilita **`F2-FIN-01: BACKEND COMPLETO`**.
