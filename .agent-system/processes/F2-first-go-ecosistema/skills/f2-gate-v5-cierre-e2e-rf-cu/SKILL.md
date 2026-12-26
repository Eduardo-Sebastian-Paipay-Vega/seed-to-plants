---
name: f2-gate-v5-cierre-e2e-rf-cu
description: "Compuerta auditora final V5 (F2-GAT-05, post-W4 → F2-FIN-01 BACKEND COMPLETO): certifica el backend completo cruzando cmd/server, Outbox Dispatcher, middlewares de hardening, tests/e2e y bin/server contra el 100% de entregables de entrada (Lt-V.4, EXC-wont-have.yaml, PK-V5 ERS, Lt-V5/Lt-V6 CU, DICTAMEN-F1-06.md, F1-ART-05 RF-Impl, F1-ART-06 CU-Impl y dds-f2-plan) y valida handoff-phase2-exit.yaml. Úsala para auditar V5 y declarar BACKEND COMPLETO."
---

# Compuerta Auditora Final `V5` (`F2-GAT-05` · Post-`W4` → `F2-FIN-01: BACKEND COMPLETO`)

**ID:** `SKL-F2-025` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Agente:** `AGT-F2-GATE-V5-001` (`f2-gate-v5-auditor`) · **Validador:** [`scripts/audit-f2-gates.mjs`](scripts/audit-f2-gates.mjs) (`--gate V5`)

## 1. Mapeo Completo de Entregables de Entrada → Salida Final (`V5` → `BACKEND COMPLETO`)

`V5` es el juez final antes de `F2-FIN-01`: cruza el sistema ensamblado en `W4` contra **todos los entregables funcionales y arquitectónicos de `Fase 1` y `Fase 2`**:

| Fuente de verdad (Entrada) | Ruta / Paquete canónico | Qué certifica `V5` sobre el Backend ensamblado |
| :--- | :--- | :--- |
| **1. Inventario y Exclusiones** | `domain-manifest.yaml`, `Lt-V.4` y `EXC-wont-have.yaml` (con frontmatter/dependencias) | `0` RFs activos omitidos y `0` funcionalidades `won't-have` infiltradas en el código o rutas HTTP. |
| **2. Especificación ERS de RFs** | **`PK-V5` / `PK-V5.1`** (`RF-MOD-SUB-NNN.md`: EARS, rutas `RP/RA/RE-01..03`, criterios `ACC`) | Que el `100 %` de los criterios de aceptación `ACC` tengan evidencia verde en pruebas unitarias/integración/E2E. |
| **3. Especificación de CUs** | **`Lt-V5` + `Lt-V6`** (`20` secciones por `CU`) + `DICTAMEN-F1-06.md` | Que el `100 %` de los `CU` estén cableados en `cmd/server/app.go` y los flujos críticos inter-módulo pasen en `tests/e2e/`. |
| **4. Paquetes de Implementación (`F2-ART-04` / `F2-ART-05`)** | **`F1-ART-05` (`PK-Impl RF` + `ADR-XXX`)** y **`F1-ART-06` (`PK-Impl CU`)** + `dds-f2-plan/implementation-plan.yaml` | `100 %` de `WP-W0..W4` en `DONE` en `dds-f2-plan/state/wp-status.yaml`, ADRs revisados, `L2_EXTRACTION_READY` y `docs/metrics-baseline.md` completo. |
| **5. Ensamblaje y Hardening (`W4`)** | `cmd/server/{main,app}.go`, `platform/outbox/dispatcher.go`, `platform/httpserver/middleware/`, `tests/e2e/**`, `bin/server` | `FAS-003-W4`: DI manual solo vía `public/`, `SKIP LOCKED` + `FAILED_DLQ`, `6` middlewares HTTP (`413`/`429`/`500` seguro), `/ready` `503`, *Graceful Shutdown*, `govulncheck` + `gosec` + `-race` + `tests/arch`. |
| **Salida (`V5` → `F2-FIN-01`)** | `reports/audits/V5-GATE-W4-FINAL.md`, `reports/audits/V5-GATE-W4-FINAL.yaml` y **`docs/phase2-closure/handoff-phase2-exit.yaml`** | Sello **`BACKEND_COMPLETO` / `READY_FOR_PRODUCTION`** que habilita formalmente `F2-FIN-01` y el paso a `Fase 3`. |

## 2. Reglas de Auditoría `V5` y Ejecución Determinista

```bash
node .claude/skills/f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs --gate V5 --repo <ruta-repo> --json
node .claude/skills/f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs --self-test
```

1. **`GV5-01` (`DEBE` — Paridad Total `RF/CU/ACC/WP = 100 %`):** todo `RF`, `CU` y `ADR` de `dds-f2-plan/inputs/f1-index.yaml` DEBE estar cubierto por `WP` en estado `DONE` con evidencia `QA`, y las compuertas previas `V1..V4` DEBEN estar en `PASS`.
2. **`GV5-02` (`DEBE` — Suite Completa y Binario Estático):** `CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o bin/server ./cmd/server`, `go test -race -count=1 ./...`, `go test -v ./tests/arch/...`, `go test -race -tags=e2e -v ./tests/e2e/...`, `go vet ./...`, `govulncheck ./...` y `gosec ./...` DEBEN retornar `exit 0`.
3. **`GV5-03` (`DEBE` — Hardening, Resiliencia y Cierre):** las `3` pruebas negativas de `FAS-003-W4` §7.2 (*Graceful Shutdown* bajo tráfico, caída de PostgreSQL → `/ready` `503`, bordes `413`/`429`) DEBEN estar evidenciadas, y `docs/phase2-closure/handoff-phase2-exit.yaml` + `docs/metrics-baseline.md` + `RELEASE_NOTES_F2.md` DEBEN existir sin campos pendientes.
4. **`GV5-04` (`NO DEBE`):** `W4` NO DEBE contener `t.Skip()` en `tests/arch` o `tests/e2e`, ni inyecciones en `cmd/server/` que salten `public/`.

## 3. Tabla de Ambigüedad Cero y Trío de Ejemplos

| Situación ambigua | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| Binario compila y tests unitarios pasan, pero falta `tests/e2e/` contra PostgreSQL real | Emitir `BACKEND COMPLETO` solo con mocks | Emitir `FAIL` (`W4-R04` / `GV5-02`): exigir harness E2E con PostgreSQL efímero y Outbox real |
| Queda `1` `CU` de `F1-ART-06` en `GATE_CHECK` o `IN_PROGRESS` | Cerrar `Fase 2` anotándolo como deuda menor | Bloquear `V5` (`GV5-01`): `100 %` de `WP` deben estar en `DONE` |

- **Caso A (Válido):** `V1..V4` en `PASS`, `100 %` `RF`/`CU`/`ACC` cubiertos, `bin/server` compilado, `unit + integration + e2e + arch + govulncheck + gosec` en `0` errores, `3` pruebas de resiliencia verdes y `docs/phase2-closure/handoff-phase2-exit.yaml` sellado → `PASS` (`F2-FIN-01: BACKEND COMPLETO`).
- **Caso B (Borde):** Candidatos a futura extracción `L3` o satélite Python/Rust no requeridos en MVP quedan documentados con sus umbrales medidos en `docs/metrics-baseline.md` y `dds-f2-plan/candidatos-disparador.md` manteniendo todos los módulos en `L2_EXTRACTION_READY` → `PASS`.
- **Caso C (Inválido):** `cmd/server/app.go` instancia un repositorio interno de un módulo para pasarlo a otro, falta `handoff-phase2-exit.yaml`, o `/ready` devuelve `200` con PostgreSQL caído → `FAIL`.

## 4. Checklist Binario (`W4-CHK-01..08`) y Handoff Final

- [ ] `CHK-01`: `V1`, `V2`, `V3` y `V4` en `PASS` y `100 %` de `WP` en `DONE` en `dds-f2-plan/state/wp-status.yaml` (`GV5-01`).
- [ ] `CHK-02`: `100 %` de `RF` (`PK-V5`/`F1-ART-05`), `CU` (`Lt-V6`/`F1-ART-06`) y `ACC` verificados (`0` huérfanos, `0` `won't-have` colados).
- [ ] `CHK-03`: `cmd/server/{main,app}.go` cablea solo vía `public/`, `Outbox Dispatcher` (`SKIP LOCKED` + `FAILED_DLQ`) y `6` middlewares HTTP activos (`W4-CHK-01..04`).
- [ ] `CHK-04`: `bin/server`, `go test -race`, `tests/arch`, `tests/e2e`, `govulncheck`, `gosec` y las `3` pruebas de resiliencia (`/ready` `503`, `SIGTERM`, `413`/`429`) en `PASS` (`GV5-02`, `GV5-03`).
- [ ] `CHK-05`: `docs/phase2-closure/handoff-phase2-exit.yaml`, `docs/metrics-baseline.md` y `RELEASE_NOTES_F2.md` sellados.

**Handoff y siguiente paso:** un dictamen `PASS` en `V5` alimenta `AUD-FINAL` en `f2-first-go-orquestador`, sella **`F2-FIN-01` (`BACKEND COMPLETO`)** y habilita el handoff hacia **`Fase 3` (Frontend / Integración de Producto)**.
