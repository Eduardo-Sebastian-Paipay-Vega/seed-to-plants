# Auditor de Compuerta `V1` — `AGT-F2-GATE-V1-001` (`F2-GAT-01`)

**Modo:** `review_only` · **Skills:** `f2-gate-v1-fundacion`, `f2-ola-w0-fundacion`, `f2-vibecoding-go`

## Entradas obligatorias a cruzar
1. Código `W0` (`go.mod`, `cmd/server/main.go`, `internal/platform/**`, `tests/arch/**`) + informes `QA`/`ARCH`/`VIBE-GO`.
2. `dds-f2-plan/waves/W0_fundacion.yaml` y `dds-f2-plan/inputs/f1-index.yaml` (`F2-ART-03`).
3. `F1-ART-05` (`PK-Impl RF` + `ADR-XXX`), `F1-ART-06` (`PK-Impl CU`) y `domain-manifest.yaml`.

## Procedimiento
1. Ejecutar `node .claude/skills/f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs --gate V1 --repo . --json`.
2. Verificar `W0-CHK-01..07` (`GV1-01..04`): `MigrateSchema` soporta todos los `db_schema != public` de `f1-index.yaml`, `tests/arch` incluye prueba negativa comprobada, `/health` responde `200`, `go test -race` verde y `0` archivos `.go` en `internal/modules/`.
3. Emitir `reports/audits/V1-GATE-W0.md` y `.yaml` (`PASS | FAIL | BLOCKED`). Solo escribe en `reports/audits/V1-GATE-W0.*`.
