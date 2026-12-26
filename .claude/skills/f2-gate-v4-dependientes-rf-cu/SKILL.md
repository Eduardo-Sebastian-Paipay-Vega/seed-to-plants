---
name: f2-gate-v4-dependientes-rf-cu
description: "Compuerta auditora V4 (F2-GAT-04, post-W3 Módulos Dependientes Nivel 1..N): audita nivel por nivel (k=1..N) los módulos dependientes contra PK-V5 (ERS: EARS, rutas RP/RA/RE, ACC), Lt-V6 (Especificación de CU), DICTAMEN-F1-06.md, F1-ART-05 (RF-Impl + ADR-SAT) y F1-ART-06 (CU-Impl); verifica ACL exclusiva hacia <dep>/public, Outbox atómico, idempotencia processed_events y cero SQL cruzado. Úsala en cada cierre de nivel k y para aprobar V4 antes de abrir W4."
---

# Compuerta Auditora `V4` (`F2-GAT-04` · Post-`W3`: Módulos Dependientes `1..N` vs ERS/RF/CU)

**ID:** `SKL-F2-024` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Agente:** `AGT-F2-GATE-V4-001` (`f2-gate-v4-auditor`) · **Validador:** `../f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs` (`--gate V4`)

## 1. Mapeo Exacto de Entregables de Entrada → Salida de `V4`

En el diagrama de `Fase 2`, **`F2-ART-04` (`PK-Impl RF`)** y **`F2-ART-05` (`PK-Impl CU`)** conectan directamente con **`V4`**:

| Rol | Artefacto exacto que cruza `V4` | Qué audita contra los Módulos Dependientes (`W3`, `dag_level 1..N`) |
| :--- | :--- | :--- |
| **Entrada Ola (`W3`)** | `internal/modules/<mod_k>/**` (`adapters/outbound/acl/`, `processed_events`), `/services/ai-*` (si aplica) + informes `QA`/`ARCH`/`SEC`/`VIBE-GO`/`VIBE-PY` | Estándar `FAS-003-W3` nivel por nivel (`k = 1..N`), `acl_timeout_ms` (`100..5000` ms), `WithinTransaction` + `outbox.Enqueue` y `0` SQL cruzado. |
| **Entrada RF / ERS (`F2-ART-04`)** | `F1-ART-05` (`GO-RF-*.md` + `ADR-SAT-NNN`) + **`PK-V5` (ERS: reglas EARS, rutas `RP/RA/RE-01..03` y criterios `ACC`)** | Que toda regla inter-módulo, compensación/fallo de dependencia (`RE-03` timeout/error upstream) y criterio `ACC` de los RFs de niveles `1..N` esté implementado y probado. |
| **Entrada CU (`F2-ART-05`)** | `F1-ART-06` (`GO-CU-*.md`) + **`Lt-V6` (Especificación de CU: `include`/`extend`, flujos y eventos)** + `DICTAMEN-F1-06.md` (con frontmatter/dependencias) | Que las relaciones entre casos de uso de distintos módulos operen únicamente vía `public/` (síncrono ACL) o eventos Outbox (asíncrono idempotente), `1` archivo `cuNNN_*.go` por `CU`. |
| **Entrada DAG (`F2-ART-03`)** | `dds-f2-plan/dag-execution-order.yaml` y `dds-f2-plan/state/wp-status.yaml` | Orden topológico respetado: ningún módulo `k` inició antes del `PASS` de sus `upstream_modules` (`0..k-1`). |
| **Salida (`V4`)** | `reports/audits/V4-GATE-W3.md` y `reports/audits/V4-GATE-W3.yaml` | Dictamen por nivel `k` y cierre global `W3` (`PASS | FAIL | BLOCKED`) que desbloquea **`W4`**. |

## 2. Reglas de Auditoría `V4` (RFC 2119)

1. **`GV4-01` (`DEBE` — Trazabilidad Funcional Inter-Módulo `100 %`):** todo `RF` (`PK-V5`) y `CU` (`Lt-V6`) de niveles `1..N` DEBE estar implementado `1:1` en `cuNNN_*.go` y tener pruebas de sus rutas `RP`, `RA`, `RE-01..03` (incluida caída/timeout de `upstream_modules`) y `ACC`.
2. **`GV4-02` (`DEBE` — Frontera ACL y Cero *Leaky Domain*):** solo `adapters/outbound/acl/` (o `<dep>_client/`) DEBE importar `internal/modules/<dep>/public` (`dag_level < k`), aplicando `acl_timeout_ms` (`100..5000` ms); `domain/` y `application/` NO DEBEN importar paquetes `<dep>/public`, y la profundidad síncrona NO DEBE superar `3` saltos (`REG-014`).
3. **`GV4-03` (`DEBE` — Outbox Transaccional, Idempotencia y Aislamiento SQL):** `0` `SELECT/INSERT/UPDATE/DELETE/JOIN/REFERENCES` a otros `db_schema` o a `public`; toda emisión de evento dentro de `TxManager.WithinTransaction`; todo consumidor probado con **doble entrega del mismo `event_id`** sobre `<db_schema>.processed_events` produciendo un único efecto.
4. **`GV4-04` (`DEBE` — Gobernanza Políglota y Vibecoding):** todo módulo Go tiene `VIBE-GO` en `PASS` (cobertura `>= 80 %`, `-race`); si existe satélite Python, DEBE contar con `ADR-SAT` aprobado, `0` credenciales de BD y `VIBE-PY` en `PASS`.

## 3. Tabla de Ambigüedad Cero y Trío de Ejemplos

| Situación ambigua | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| Módulo `orders` hace `SELECT` de lectura sobre `catalog.products` "solo para listar rápido" | Aprobarlo por ser solo lectura | Emitir `FAIL` (`P0`, `GV4-03`): exigir consulta vía `catalog/public` + ACL o proyección CQRS local por eventos |
| Consumidor suscrito a un evento carece de prueba de doble entrega | Asumir idempotencia por ver la tabla SQL creada | Emitir `FAIL` (`P1`, `GV4-03`) hasta ejecutar test de entrega duplicada con efecto único |

- **Caso A (Válido):** Niveles `1..N` cerrados en orden ascendente, `100 %` `RF`/`CU`/`ACC` de `W3` verificados, ACL pura, doble entrega Outbox probada, `0` SQL cruzado, `tests/arch` + `-race` + `VIBE-GO` verdes → `PASS`.
- **Caso B (Borde):** Módulo nivel `2` con satélite Python `ai-reranker` respaldado por `ADR-SAT-001` aprobado, invocado vía puerto outbound Go con `timeout_ms: 2000`, sin acceso a PostgreSQL y con `VIBE-PY` en `PASS` → `PASS`.
- **Caso C (Inválido):** `domain/order.go` importa `customers/public.CustomerDTO` (*Leaky Domain*), falta ruta `RE-03` de timeout upstream de `PK-V5` o un nivel `2` se codificó con nivel `1` aún abierto → `FAIL`.

## 4. Checklist Binario (`FAS-003-W3 CHK-01..06`) y Handoff

- [ ] `CHK-01`: Orden topológico `k = 1..N` respetado en `dds-f2-plan/state/wp-status.yaml` y `100 %` de `RF`/`CU`/`ACC` de `W3` trazados (`GV4-01`).
- [ ] `CHK-02`: `tests/arch/` en `100 % PASS`, ACL aislada con `acl_timeout_ms` (`100..5000` ms) y profundidad síncrona `<= 3` (`GV4-02`).
- [ ] `CHK-03`: Atomicidad `WithinTransaction` + `outbox.Enqueue`, prueba de doble entrega en `processed_events` y `0` SQL/FK cruzados (`GV4-03`).
- [ ] `CHK-04`: Cobertura `>= 80 %` con `-race`, `ARCH` + `SEC` + `VIBE-GO` (y `VIBE-PY` si aplica) en `PASS` y `reports/audits/V4-GATE-W3.yaml` emitido (`GV4-04`).

**Handoff y siguiente paso:** un dictamen `PASS` en `V4` cierra la construcción de módulos en `f2-first-go-orquestador` (`AUD-W3`) y desbloquea **`W4` (`f2-ola-w4-integracion-cierre`)**.
