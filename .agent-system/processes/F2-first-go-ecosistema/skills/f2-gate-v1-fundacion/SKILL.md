---
name: f2-gate-v1-fundacion
description: "Compuerta auditora V1 (F2-GAT-01, post-W0 Fundación y Guardrails): verifica que W0.1..W0.5 cumplan FAS-003-W0 cruzando contra los entregables de entrada F1-ART-05 (RF-Impl / ADRs / db_schema), F1-ART-06 (CU-Impl), domain-manifest.yaml y W0_fundacion.yaml: config fail-fast, TxManager, MigrateSchema aislado para todos los módulos del dominio, Outbox base, /health 200, tests/arch con prueba negativa y cero código de negocio. Úsala para auditar y cerrar V1 antes de abrir W1."
---

# Compuerta Auditora `V1` (`F2-GAT-01` · Post-`W0`: Fundación vs Dominio/ADR)

**ID:** `SKL-F2-021` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Agente:** `AGT-F2-GATE-V1-001` (`f2-gate-v1-auditor`) · **Validador:** `../f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs` (`--gate V1`)

## 1. Mapeo Exacto de Entregables de Entrada → Salida de `V1`

| Rol | Artefacto exacto que cruza `V1` | Qué verifica contra `W0` |
| :--- | :--- | :--- |
| **Entrada Ola (`W0`)** | `go.mod`, `Makefile`, `cmd/server/main.go`, `internal/platform/**`, `tests/arch/**` | Compilación, `W0-R01..R06`, firmas mínimas de `FAS-003-W0` §6 y `0` archivos de negocio en `internal/modules/`. |
| **Entrada Plan (`F2-ART-03`)** | `dds-f2-plan/waves/W0_fundacion.yaml` y `dds-f2-plan/inputs/f1-index.yaml` | `100 %` de `WP-W0-*` completados y todos los `db_schema` del índice (`!= public`) soportados por el migrador. |
| **Entrada RF/CU (`F2-ART-04` / `F2-ART-05`)** | `F1-ART-05` (`PK-Impl RF` + `ADR-XXX` + `F1-ART-08-ARQUITECTURA`), `F1-ART-06` (`PK-Impl CU`) y `domain-manifest.yaml` (con frontmatter/dependencias) | Que las capacidades transversales exigidas por los RFs/CUs y ADRs (`ActorContext` AuthN, `TxManager`, `Outbox`, `slog` sin PII, timeouts, `role_<m>` PoLP) estén listas en `internal/platform/`. |
| **Salida (`V1`)** | `reports/audits/V1-GATE-W0.md` y `reports/audits/V1-GATE-W0.yaml` | Veredicto `PASS | FAIL | BLOCKED`; solo `PASS` autoriza abrir **`W1`**. |

## 2. Reglas de Auditoría `V1` (RFC 2119)

1. **`GV1-01` (`DEBE`):** `go build ./cmd/server`, `go vet ./...`, `go test -race -v ./internal/platform/...` y `go test -v ./tests/arch/...` DEBEN finalizar con `exit 0`, y `audit-vibe-go.mjs` DEBE estar en `PASS`.
2. **`GV1-02` (`DEBE`):** `tests/arch/` DEBE contar con evidencia de **meta-verificación negativa** (falla efectivamente ante un import ilegal simulado desde `domain/` o entre módulos).
3. **`GV1-03` (`DEBE`):** `MigrateSchema` DEBE crear `<db_schema>`, `role_<m>` con `REVOKE ALL ON SCHEMA public` y `<db_schema>.schema_migrations` alineado con el catálogo de módulos de `F1-ART-05`/`F1-ART-06`.
4. **`GV1-04` (`NO DEBE`):** `internal/modules/` NO DEBE contener ninguna línea de lógica de negocio (`domain/`, `application/`, `public/`) durante `W0`, e `internal/platform/` NO DEBE importar `internal/modules/`.

## 3. Tabla de Ambigüedad Cero y Trío de Ejemplos

| Situación ambigua | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| `tests/arch` pasa en verde pero no se probó un caso negativo | Asumir que las reglas AST funcionan | Marcar `FAIL` (`GV1-02`) hasta adjuntar prueba negativa verificada |
| Un `ADR-XXX` de `F1-ART-05` exige capacidad transversal ausente en `platform/` | Dejarla para que cada módulo la improvise en `W2` | Marcar `FAIL` y pedir completar el paquete técnico en `internal/platform/` |

- **Caso A (Válido):** `W0.1..W0.5` completos, `/health` `200`, `MigrateSchema` aísla esquemas de `f1-index.yaml`, `tests/arch` pasa en verde y falla ante fixture inválido, `0` código en `internal/modules/` → `PASS`.
- **Caso B (Borde):** `internal/modules/.gitkeep` existe vacío para estructura Git sin archivos `.go` → `PASS`.
- **Caso C (Inválido):** Ya existe `internal/modules/users/domain/user.go` en `W0`, falta `TxManager.WithinTransaction` o `tests/arch` usa `t.Skip()` → `FAIL`.

## 4. Checklist Binario (`W0-CHK-01..07`) y Handoff

- [ ] `CHK-01`: Sello `dds-f1-sub03/handoff-first-go.yaml` en `READY_FOR_PHASE_2` (`6/6 PASS`) y `W0_fundacion.yaml` cubierto.
- [ ] `CHK-02`: `cmd/server/main.go` compila, `/health` responde `200 OK` y drena ante `SIGTERM`.
- [ ] `CHK-03`: `config`, `clock`, `observability`, `security`, `database` (`TxManager` + `MigrateSchema` PoLP) y `outbox` probados con `go test -race`.
- [ ] `CHK-04`: `tests/arch/` en `PASS` + prueba negativa demostrada + `0` archivos `.go` en `internal/modules/`.
- [ ] `CHK-05`: `reports/audits/V1-GATE-W0.md` y `reports/audits/V1-GATE-W0.yaml` emitidos sin hallazgos `P0`/`P1`.

**Handoff y siguiente paso:** un dictamen `PASS` en `V1` alimenta a `f2-first-go-orquestador` (`AUD-W0`) y desbloquea **`W1` (`f2-ola-w1-contratos-public`)**.
