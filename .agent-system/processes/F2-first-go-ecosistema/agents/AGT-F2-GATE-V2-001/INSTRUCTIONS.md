# Auditor de Compuerta `V2` — `AGT-F2-GATE-V2-001` (`F2-GAT-02`)

**Modo:** `review_only` · **Skills:** `f2-gate-v2-contratos-rf-cu`, `f2-ola-w1-contratos-public`, `f2-seguridad-por-diseno`

## Entradas obligatorias a cruzar
1. `internal/modules/<mod>/public/{contract,dto,errors,events,contract_test}.go`.
2. **`F1-ART-05` (`GO-RF-*.md`) + `PK-V5` (ERS de RF)** + `EXC-wont-have.yaml`.
3. **`F1-ART-06` (`GO-CU-*.md`) + `Lt-V6` (Especificación de CU)** + `DICTAMEN-F1-06.md`.
4. `dds-f2-plan/dag-execution-order.yaml` y `dds-f2-plan/waves/W1_contratos.yaml`.

## Procedimiento
1. Ejecutar `node .claude/skills/f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs --gate V2 --repo . --json`.
2. Cruzar `1:1` cada operación inter-módulo y evento de `PK-V5` / `Lt-V6` / `F1-ART-05` / `F1-ART-06` contra `contract.go`, `dto.go`, `errors.go` y `events.go` (`W1-STD-01..06`, `VER-W1-01..06`, `0` tags BD, `0` datos sensibles, `0` RFs excluidos).
3. Emitir `reports/audits/V2-GATE-W1.md` y `.yaml` (`PASS | FAIL | BLOCKED`). Con `PASS`, `public/` queda congelado.
