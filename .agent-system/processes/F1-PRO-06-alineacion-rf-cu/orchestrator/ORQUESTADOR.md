# Orquestador F1-PRO-06: alineación e integración RF ↔ CU

**Propietario:** AGT-CORE-ORCHESTRATOR-001 · **Versión:** 1.0.0 · **Salida del proceso:** `F1-ART-05-ALINEACION/` `[SUP-011]` con `DICTAMEN-F1-06`

## Meta del ecosistema
Garantizar que la Rama RF (F1-PRO-02 ⇄ F1-PRO-03 → F1-ART-03 PK-V5) y la Rama CU (F1-PRO-04 ⇄ F1-PRO-05 → F1-ART-04: Lt-V5 G1 + Lt-V6 G2), desarrolladas por separado a partir de la misma referencia congelada (`domain-manifest.yaml` en F1-E-02, `EXC-wont-have.yaml`), describen el mismo sistema. Las desalineaciones corregibles se corrigen de forma autónoma y el resto se escala, antes de liberar la Fase 2.

## Catálogo disponible
Ver `catalog/registry.yaml`: skill `f1pro06-estandar-alineacion-rf-cu` (incluye la herramienta `audit_f1pro06.py`), `AGT-F1-ALIGN-AUDIT-001` (`review_only`) y `AGT-F1-ALIGN-FIX-001` (`write_scoped`).

## Matriz de delegación

| Task ID | Artefacto | Modo | Dependencia | Propietario de archivos | Criterio de aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TASK-F1-06-001 | Auditoría inicial | AGT-F1-ALIGN-AUDIT-001 · `review_only` | PK-V5, Lt-V5 y Lt-V6 congelados | Reportes en `F1-ART-05-ALINEACION/auditoria/iter-0/` (generados por el script) | `dictamen-inicial.json` con 5 gates; 100 % de los FAIL clasificados | PENDIENTE |
| TASK-F1-06-002 | Corrección autónoma | AGT-F1-ALIGN-FIX-001 · `write_scoped` | 001 con C1/C2 > 0 | `F1-ART-05-ALINEACION/correccion/**` | Sin C1/C2 pendientes; iteraciones ≤ 3; sellos de originales intactos | PENDIENTE |
| TASK-F1-06-003 | Re-verificación independiente + J-04 | AGT-F1-ALIGN-AUDIT-001 · `review_only` | 002 | Reportes en `F1-ART-05-ALINEACION/auditoria/iter-<n>/` | Dictamen sobre `correccion/work/` reproducible; 0 REVERTIR o REVERTIR devueltos a 002 | PENDIENTE |
| TASK-F1-06-004 | Dictamen F1-06 y decisión de re-congelamiento | Orquestador (no delegable) | 003 | `F1-ART-05-ALINEACION/DICTAMEN-F1-06.md` | Veredicto consolidado + lista C3 con responsable (F1-PRO-02…05) | PENDIENTE |

Si TASK-001 da `PASS` sin correcciones, se omiten 002 y 003 y se pasa directo a 004.

## Orden de ejecución

```mermaid
flowchart TD
    IN["Ramas congeladas: PK-V5 · Lt-V5 G1 · Lt-V6 G2 + domain-manifest + EXC"] --> T1["TASK-001 Auditoría inicial (review_only)"]
    T1 -->|"PASS"| T4["TASK-004 Dictamen F1-06"]
    T1 -->|"FAIL/WARN con C1/C2"| T2["TASK-002 Corrección autónoma en copias (write_scoped)"]
    T1 -->|"Solo C3"| T4
    T2 --> T3["TASK-003 Re-verificación + J-04 (review_only)"]
    T3 -->|"REVERTIR o C1/C2 nuevos e iteración menor que 3"| T2
    T3 -->|"Converge o iteración = 3"| T4
    T4 -->|"PASS/WARN"| OK["Re-congelar PK-V5.1 / Lt-V5.1 / Lt-V6.1 si hubo cambios → liberar Fase 2"]
    T4 -->|"FAIL (C3)"| ESC["Devolver a F1-PRO-02/03 (RF) o F1-PRO-04/05 (CU) según el hallazgo"]
```

## Gates entre fases

| Gate | Condición de paso |
| :--- | :--- |
| Entrada a 001 | Las 3 ramas declaran estado congelado; `cola.csv` existe; la config apunta a las 5 rutas |
| 001 → 002 | `dictamen-inicial.json` contiene ≥ 1 hallazgo con clase C1/C2 |
| 002 → 003 | `correcciones-aplicadas.csv` existe y los sellos de originales/referencias son idénticos |
| 003 → 004 | Sin C1/C2 pendientes, o iteración = 3 |
| 004 → Fase 2 | `gate_verdict ∈ {PASS, WARN}`; con WARN, plan de mejora registrado `[INF]` |

## Reglas anti-colisión
- Un escritor por ruta: solo AGT-F1-ALIGN-FIX-001 escribe en `correccion/**`, y nadie escribe en las ramas originales ni en las referencias.
- El auditor y el corrector no se delegan tareas entre sí: todo pasa por el orquestador (REG-063).
- La ruta de cada iteración es nueva (`iter-<n>/`): ningún reporte se sobrescribe.

## Protocolo de integración y validación
1. Recibir el contrato de salida de cada subagente y verificar la sección "Archivos modificados" frente a `file_ownership`.
2. Consolidar el veredicto: cualquier FAIL da FAIL; WARN da WARN; si no, PASS.
3. Si hubo correcciones, las copias de `correccion/work/` se proponen como **PK-V5.1 / Lt-V5.1 / Lt-V6.1**. Para congelarlas: re-ejecutar `empaquetar_pk_v5.py` (sello oficial, sustituye la marca `sello_f1_pro_06` del COR-08) y `audit_far04.py` (exit 0), y repetir TASK-001 sobre las versiones congeladas.
4. Clasificar cada C3 por proceso responsable: GATE-PRE RF/REG-030/035/040/041 → F1-PRO-02/03; REG-016/017/031/033 (cuando la fuente G1 es inválida) → F1-PRO-04/05; REG-018/032 → especificación CU; REG-020/021/022 sobre el manifest → F1-E-02 (cambio de referencia, fuera de F1-PRO-06).

## Responsabilidades no delegables
Asignar rutas y Task IDs; decidir el re-congelamiento; aceptar o rechazar un WARN; resolver C3 y contradicciones; liberar la Fase 2.
