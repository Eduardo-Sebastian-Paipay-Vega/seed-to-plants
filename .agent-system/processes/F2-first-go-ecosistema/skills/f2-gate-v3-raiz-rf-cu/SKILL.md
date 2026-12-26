---
name: f2-gate-v3-raiz-rf-cu
description: "Compuerta auditora V3 (F2-GAT-03, post-W2 Módulos Raíz Nivel 0): audita la implementación completa de todos los módulos con dag_level == 0 contra PK-V5 (ERS: reglas EARS, rutas RP/RA/RE y criterios ACC), Lt-V6 (Especificación de CU), F1-ART-05 (RF-Impl) y F1-ART-06 (CU-Impl); verifica archivos 1:1 cuNNN_*.go, cobertura >= 80%/90% con -race, RBAC/BOLA, PoLP role_<m> y cero dependencias hacia otros módulos. Úsala para auditar V3 antes de abrir W3."
---

# Compuerta Auditora `V3` (`F2-GAT-03` · Post-`W2`: Módulos Raíz vs ERS/RF/CU)

**ID:** `SKL-F2-023` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Agente:** `AGT-F2-GATE-V3-001` (`f2-gate-v3-auditor`) · **Validador:** `../f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs` (`--gate V3`)

## 1. Mapeo Exacto de Entregables de Entrada → Salida de `V3`

En el diagrama de `Fase 2`, **`F2-ART-04` (`PK-Impl RF`)** y **`F2-ART-05` (`PK-Impl CU`)** alimentan directamente **`V3`**:

| Rol | Artefacto exacto que cruza `V3` | Qué audita contra los Módulos Raíz (`W2`, `dag_level == 0`) |
| :--- | :--- | :--- |
| **Entrada Ola (`W2`)** | `internal/modules/<mod_0>/{domain,application,adapters,README.md}/**` + informes `QA`/`ARCH`/`SEC`/`VIBE-GO` | Estándar `FAS-003-W2`, orden *Inside-Out* `A→B→C→D`, complejidad `<= 10`, `0` dependencias internas. |
| **Entrada RF / ERS (`F2-ART-04`)** | `F1-ART-05` (`GO-RF-*.md`) + **`PK-V5` (ERS de cada RF: EARS, rutas `RP-01`, `RA-01`, `RE-01` datos, `RE-02` seguridad, `RE-03` técnica y criterios `ACC` `DADO/CUANDO/ENTONCES`)** | Que **cada regla EARS, cada ruta `RP/RA/RE` y cada criterio de aceptación `ACC`** de los RFs de Nivel `0` esté implementado en `domain/`+`application/` y probado en un caso de *Table-Driven Test*. |
| **Entrada CU (`F2-ART-05`)** | `F1-ART-06` (`GO-CU-*.md`) + **`Lt-V6` (Especificación detallada de 20 secciones por CU)** + `DICTAMEN-F1-06.md` (con frontmatter/dependencias) | Que cada `CU` de Nivel `0` tenga exactamente **1 archivo** `commands/cuNNN_<accion>.go` o `queries/cuNNN_<accion>.go`, respetando precondiciones, RBAC + BOLA antes de mutar y postcondiciones. |
| **Salida (`V3`)** | `reports/audits/V3-GATE-W2.md` y `reports/audits/V3-GATE-W2.yaml` | Matriz verificada `RF ↔ ACC ↔ CU ↔ archivo.go ↔ Test*` y veredicto `PASS | FAIL | BLOCKED` para abrir **`W3`**. |

## 2. Reglas de Auditoría `V3` (RFC 2119)

1. **`GV3-01` (`DEBE` — Fidelidad Funcional `100 %` contra ERS y CU):** el `100 %` de los `RF` y `CU` asignados a módulos de `dag_level == 0` en `dds-f2-plan/inputs/f1-index.yaml` DEBE tener su archivo `cuNNN_*.go` (`1:1`, prohibido `ManagerService`) y pruebas *table-driven* que cubran explícitamente la ruta principal (`RP`), alternativas (`RA`), excepciones (`RE-01..03`) y criterios `ACC` de `PK-V5` / `Lt-V6`.
2. **`GV3-02` (`DEBE` — Aislamiento Raíz Absoluto):** todo módulo de `W2` DEBE tener `0` imports hacia `internal/modules/<otro>/...` (ni niveles superiores ni otros módulos de Nivel `0`) y su `public/` NO DEBE haber sufrido cambios incompatibles respecto a `V2`.
3. **`GV3-03` (`DEBE` — Calidad, Seguridad y Persistencia PoLP):** cobertura `go test -race -cover` `>= 80 %` en `domain`+`application` (`>= 90 %` en lógica crítica), `max_complexity <= 10`, SQL `100 %` parametrizado en `<db_schema>` (`!= public`), prueba negativa de `role_<m>` PoLP verde, `README.md` del módulo presente y dictámenes `ARCH`, `SEC` y `VIBE-GO` sin `P0`/`P1`.

## 3. Tabla de Ambigüedad Cero y Trío de Ejemplos

| Situación ambigua | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| Un `CU` compila y pasa el caso feliz, pero omite la ruta `RE-02` (BOLA/acceso denegado) de `PK-V5` | Dar `PASS` porque la cobertura supera `80 %` | Emitir `FAIL` (`GV3-01`) exigiendo implementar y probar la ruta `RE-02` del ERS |
| Un requisito de `PK-V5` tenía marca `[INF]` aprobada en Fase 1 y el código hace otra cosa | Reinterpretar libremente la regla de negocio | Exigir alineación literal con la ficha congelada de `PK-V5` / `Lt-V6` |

- **Caso A (Válido):** Módulos raíz `identity` e `inventory` con `100 %` de sus `RF`/`CU`/`ACC` trazados a `cuNNN_*.go` y `Test*` *table-driven*, `0` imports cruzados, cobertura `91 %` con `-race`, `role_<m>` PoLP verificado y `tests/arch` en `PASS` → `PASS`.
- **Caso B (Borde):** Módulo raíz de catálogo sin comandos de escritura que solo contiene `queries/cuNNN_*.go` y proyecciones de lectura en su propio `db_schema` → `PASS`.
- **Caso C (Inválido):** Falta un `ACC` de `PK-V5` en los tests, `cu001` y `cu002` están mezclados en `user_service.go`, o `identity` importa `inventory/public` en `W2` → `FAIL`.

## 4. Checklist Binario y Handoff

- [ ] `CHK-01`: Matriz `RF (PK-V5) ↔ ACC ↔ CU (Lt-V6) ↔ cuNNN_*.go ↔ Test*` al `100 %` para todos los módulos `dag_level == 0` (`GV3-01`).
- [ ] `CHK-02`: `0` imports entre módulos en `W2` y `public/` intacto respecto a `V2` (`GV3-02`).
- [ ] `CHK-03`: Cobertura `>= 80 %` (`>= 90 %` lógica crítica) con `go test -race`, PoLP `role_<m>` probado y `README.md` por módulo (`GV3-03`).
- [ ] `CHK-04`: Informes `QA`, `ARCH`, `SEC` y `VIBE-GO` en `PASS` y `reports/audits/V3-GATE-W2.yaml` emitido.

**Handoff y siguiente paso:** un dictamen `PASS` en `V3` certifica los cimientos de negocio en `f2-first-go-orquestador` (`AUD-W2`) y desbloquea **`W3` (`f2-ola-w3-modulos-dependientes`)**.
