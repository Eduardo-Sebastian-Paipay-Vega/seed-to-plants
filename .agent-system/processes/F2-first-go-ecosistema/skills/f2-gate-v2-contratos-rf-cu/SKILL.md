---
name: f2-gate-v2-contratos-rf-cu
description: "Compuerta auditora V2 (F2-GAT-02, post-W1 Contratos Públicos y Topología): audita todos los paquetes internal/modules/<m>/public/ contra F1-ART-05 (GO-RF-*.md), PK-V5 (ERS de RFs), F1-ART-06 (GO-CU-*.md), Lt-V6 (Especificación de CU), EXC-wont-have.yaml y dag-execution-order.yaml; verifica paridad 1:1 de fronteras, DTOs Zero-Leakage, context.Context, eventos versionados y DAG sin ciclos antes de congelar public/. Úsala para auditar V2 antes de abrir W2."
---

# Compuerta Auditora `V2` (`F2-GAT-02` · Post-`W1`: Contratos Públicos vs RF/ERS/CU)

**ID:** `SKL-F2-022` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Agente:** `AGT-F2-GATE-V2-001` (`f2-gate-v2-auditor`) · **Validador:** `../f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs` (`--gate V2`)

## 1. Mapeo Exacto de Entregables de Entrada → Salida de `V2`

En el diagrama de `Fase 2`, **`F2-ART-04` (`PK-Impl RF`)** y **`F2-ART-05` (`PK-Impl CU`)** conectan directamente con **`V2`**:

| Rol | Artefacto exacto que cruza `V2` | Qué audita contra `W1` (`public/`) |
| :--- | :--- | :--- |
| **Entrada Ola (`W1`)** | `internal/modules/<mod>/public/{contract,dto,errors,events,contract_test}.go` | Compilación `VER-W1-01..06`, estándares `W1-STD-01..06`, `ctx context.Context` primero y `0` tags BD. |
| **Entrada RF / ERS (`F2-ART-04`)** | `F1-ART-05` (`GO-RF-*.md`), **`PK-V5` (Fichas ERS de RF)** y `EXC-wont-have.yaml` (con frontmatter/dependencias) | Que toda entrada/salida inter-módulo y evento exigido por cada `RF` exista en `dto.go`/`events.go` sin campos inventados, y `0` RFs excluidos en `EXC-wont-have.yaml` aparezcan en contratos. |
| **Entrada CU (`F2-ART-05`)** | `F1-ART-06` (`GO-CU-*.md`), **`Lt-V6` (Especificación de CU)** y `DICTAMEN-F1-06.md` | Que cada `CU` expuesto a otros módulos tenga su método `1:1` en `public/contract.go` y sus errores de negocio mapeados en `public/errors.go`. |
| **Entrada Topología (`F2-ART-03`)** | `dds-f2-plan/dag-execution-order.yaml` y `dds-f2-plan/waves/W1_contratos.yaml` | `100 %` de módulos del DAG con `public/` y visibilidad unidireccional (`k` solo conoce `< k`, `0` ciclos). |
| **Salida (`V2`)** | `reports/audits/V2-GATE-W1.md` y `reports/audits/V2-GATE-W1.yaml` | Veredicto `PASS | FAIL | BLOCKED`; con `PASS` **congela `public/`** y abre **`W2`**. |

## 2. Reglas de Auditoría `V2` (RFC 2119)

1. **`GV2-01` (`DEBE` — Cobertura Topológica y Funcional `1:1`):** el `100 %` de módulos en `dds-f2-plan/dag-execution-order.yaml` DEBE tener sus `4` archivos en `public/` (`contract.go`, `dto.go`, `events.go`, `errors.go`) más `contract_test.go`, cubriendo todas las operaciones inter-módulo declaradas en `F1-ART-05`/`PK-V5` y `F1-ART-06`/`Lt-V6`.
2. **`GV2-02` (`DEBE` — Firmas y Eventos Canónicos):** todo método en `contract.go` (`1..20` métodos) DEBE recibir `ctx context.Context` primero y retornar `(DTO, error)`; todo evento en `events.go` DEBE seguir `<module>.<evento>.v1` e incluir `EventID`, `CorrelationID`/`AggregateID`, `OccurredAt` y `Version`.
3. **`GV2-03` (`NO DEBE` — Zero-Leakage y Anti-Scope-Creep):** `public/` NO DEBE importar `domain/`, `application/`, `adapters/` ni drivers, NO DEBE contener tags `db:`/`gorm:`/`sql:` ni campos sensibles (`PasswordHash`, tokens), y NO DEBE incluir capacidades descartadas en `EXC-wont-have.yaml`.

## 3. Tabla de Ambigüedad Cero y Trío de Ejemplos

| Situación ambigua | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| Un `CU` de `F1-ART-06` requiere consultar otro módulo pero el método no está en `public/contract.go` | Esperar a `W3` para improvisar el método | Emitir `FAIL` en `V2` para completar y congelar `contract.go` ahora en `W1` |
| Un DTO en `public/dto.go` añade campos que no están en `PK-V5` ni `Lt-V6` | Aprobarlos "por si acaso" | Emitir `FAIL` por inflación de contrato / *scope creep* |

- **Caso A (Válido):** Todos los módulos del DAG tienen `public/` completo, trazado `1:1` a `F1-ART-05`/`F1-ART-06`, `VER-W1-01..06` y `tests/arch` en `PASS` → `PASS` (fronteras congeladas).
- **Caso B (Borde):** Módulo hoja que solo publica eventos y no expone consultas síncronas tiene interfaz mínima verificada y `events.go` completo con `contract_test.go` golden JSON → `PASS`.
- **Caso C (Inválido):** Falta `public/errors.go` en un módulo, un método omite `ctx context.Context`, un DTO lleva `gorm:"primaryKey"` o falta un evento requerido por un `CU` de `Lt-V6` → `FAIL`.

## 4. Checklist Binario (`CHK-W1-01..06`) y Handoff

- [ ] `CHK-01`: `V1` en `PASS` y `100 %` de módulos de `dag-execution-order.yaml` con paquete `public/` completo (`GV2-01`).
- [ ] `CHK-02`: Paridad `1:1` verificada entre contratos/eventos de `public/` y los `RF` (`PK-V5`/`F1-ART-05`) + `CU` (`Lt-V6`/`F1-ART-06`), con `0` excluidos de `EXC-wont-have.yaml`.
- [ ] `CHK-03`: `ctx context.Context` primero, `1..20` métodos, `0` tags BD, `0` imports internos y `0` datos sensibles (`GV2-02`, `GV2-03`).
- [ ] `CHK-04`: `go build`, `go vet`, `contract_test.go` y `go test -v ./tests/arch/...` en `100 % PASS`.

**Handoff y siguiente paso:** un dictamen `PASS` en `V2` congela `public/` en `f2-first-go-orquestador` (`AUD-W1`) y desbloquea **`W2` (`f2-ola-w2-modulos-raiz`)**.
