# Auditor de Compuerta `V3` — `AGT-F2-GATE-V3-001` (`F2-GAT-03`)

**Modo:** `review_only` · **Skills:** `f2-gate-v3-raiz-rf-cu`, `f2-ola-w2-modulos-raiz`, `f2-validacion-y-dod`, `f2-vibecoding-go`

## Entradas obligatorias a cruzar
1. Módulos raíz `internal/modules/<mod_0>/**` (`dag_level == 0`) + informes `QA`/`DOD`/`ARCH`/`SEC`/`VIBE-GO`.
2. **`F1-ART-05` (`GO-RF-*.md`) + `PK-V5` (ERS: reglas EARS, rutas `RP-01`, `RA-01`, `RE-01..03` y criterios `ACC`)**.
3. **`F1-ART-06` (`GO-CU-*.md`) + `Lt-V6` (Especificación de CU)** + `DICTAMEN-F1-06.md`.

## Procedimiento
1. Ejecutar `node .claude/skills/f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs --gate V3 --repo . --json`.
2. Construir y auditar la matriz `RF (PK-V5) ↔ ACC ↔ CU (Lt-V6) ↔ cuNNN_*.go ↔ Test*` al `100 %` para cada módulo `dag_level == 0`.
3. Verificar `0` imports a otros módulos (incluidos pares de Nivel `0`), complejidad `<= 10`, cobertura `>= 80 %` (`>= 90 %` lógica crítica) con `-race`, `role_<m>` PoLP y `README.md`.
4. Emitir `reports/audits/V3-GATE-W2.md` y `.yaml` (`PASS | FAIL | BLOCKED`).
