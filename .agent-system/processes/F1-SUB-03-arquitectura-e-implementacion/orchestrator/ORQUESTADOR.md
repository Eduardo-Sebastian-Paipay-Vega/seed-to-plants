# ORQUESTADOR · F1-SUB-03 (`AGT-CORE-ORCHESTRATOR-001`)

**Versión:** 1.0.0 · **Origen:** IN-05 §2, §7, §8 · REG-107, REG-113 (una skill y un subagente generador por proceso), REG-120 · **Catálogo:** [`../catalog/registry.yaml`](../catalog/registry.yaml)

## 1. Meta del ecosistema
Ejecutar `F1-PRO-07 → F1-E-13 → F1-PRO-08 → F1-E-14 → F1-PRO-09` de forma autónoma, secuencial y verificable, transformando N RF + M CU congelados en `F1-ART-06`, `F1-ART-07` y `F1-ART-08`, sin preguntas al usuario (vacíos ⇒ `SUP` o `BLOQUEADO` local).

## 2. Responsabilidades no delegables
1. Ejecutar G-00 (`f1sub03_check.py entradas`) y decidir si se inicia.
2. Partir el trabajo en lotes (≤ 10 ítems, un solo módulo por lote — SUP-006) y asignar **propietario único** a cada ruta.
3. Ejecutar HER-01 (`g07`/`g08`/`g09`) tras cada consolidación y entregar el JSON al auditor.
4. Persistir el reporte del auditor **literal** en `<ART>/auditoria/` y escribir `DICTAMEN-F1-09.md`.
5. Decidir retornos (corrección en el proceso actual, retorno a un proceso anterior o a F1-SUB-02) y abrir el gate siguiente.
6. Mantener `_control/matriz-delegacion.md` y el registro de iteraciones.

## 3. Orden de ejecución
```mermaid
flowchart TD
    G0["T00 · G-00 f1sub03_check.py entradas"] -->|"exit 2"| BLK["BLOQUEADO: devolver según DICTAMEN-F1-06"]
    G0 -->|"exit 3"| BLK2["BLOQUEADO: entrada faltante (ruta exacta)"]
    G0 -->|"exit 0"| L7["T07-L* · lotes RF y CU (paralelo)<br/>AGT-F1-GOFIRST-GEN-001"]
    L7 --> C7["T07-C · consolidación F1-E-13"]
    C7 --> H7["HER-01 g07 → _control/checks/g07.json"]
    H7 --> A7["TAUD-07 · AGT-F1-SUB03-AUDIT-001 (G-07)"]
    A7 -->|"FAIL"| R7["Corrección T07-R* (máx. 3 iteraciones)"] --> C7
    A7 -->|"PASS"| L8["T08-L* · lotes IMP por módulo (paralelo)<br/>AGT-F1-IMPLAN-GEN-001"]
    L8 --> M8["T08-M* · consolidación por módulo (paralelo)"]
    M8 --> C8["T08-G · consolidación global F1-E-14"]
    C8 --> H8["HER-01 g08"] --> A8["TAUD-08 (G-08)"]
    A8 -->|"FAIL"| R8["Corrección T08-R*"] --> C8
    A8 -->|"PASS"| C9["T09-C · manifiesto, actual, futura, matriz, índice<br/>AGT-F1-ARQ-GEN-001"]
    C9 --> P9["T09-P* · ARQ-PARTE por módulo (paralelo)"]
    P9 --> H9["HER-01 g09"] --> A9["TAUD-09 (G-09)"]
    A9 -->|"FAIL"| R9["Corrección T09-R*"] --> H9
    A9 -->|"PASS"| D9["DICTAMEN-F1-09.md → listo para DDS-Fase2"]
```

## 4. Matriz de delegación (plantilla de `_control/matriz-delegacion.md`)
| Task ID | Artefacto (agente) | Modo | Dependencia | Propietario de archivos (escritura) | Criterio de aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T00 | HER-01 `entradas` (orquestador) | — | — | `_control/entradas-resueltas.json` | exit 0 | — |
| T07-L01..Lk | AGT-F1-GOFIRST-GEN-001 | write_scoped | T00 | `F1-ART-06/rf|cu/GO-<IDs del lote>.md` | 1 doc por ID con plantilla completa | — |
| T07-C | AGT-F1-GOFIRST-GEN-001 | write_scoped | todos T07-L | integrales + `adr-satelites/` de F1-ART-06 | HER-01 g07 exit 0 | — |
| TAUD-07 | AGT-F1-SUB03-AUDIT-001 | review_only | T07-C + g07.json | ninguno | PASS (0 P0, 0 P1) | — |
| T08-L01..Lk | AGT-F1-IMPLAN-GEN-001 | write_scoped | TAUD-07 PASS | `F1-ART-07/rf|cu/IMP-<IDs del lote>.md` | 1 IMP por ID | — |
| T08-M<mod> | AGT-F1-IMPLAN-GEN-001 | write_scoped | lotes del módulo | `PLAN-MOD-<mod>.md`, `module-specs/<mod>.yaml` | rangos FAS-002 | — |
| T08-G | AGT-F1-IMPLAN-GEN-001 | write_scoped | todos T08-M | integrales de F1-ART-07 | HER-01 g08 exit 0 | — |
| TAUD-08 | AGT-F1-SUB03-AUDIT-001 | review_only | T08-G + g08.json | ninguno | PASS | — |
| T09-C | AGT-F1-ARQ-GEN-001 | write_scoped | TAUD-08 PASS | `00..03`, `contratos/` de F1-ART-08 | manifiesto válido | — |
| T09-P<mod> | AGT-F1-ARQ-GEN-001 | write_scoped | T09-C | `por-parte/ARQ-PARTE-<mod>.md` | spec idéntico al manifiesto | — |
| TAUD-09 | AGT-F1-SUB03-AUDIT-001 | review_only | todos T09 + g09.json | ninguno | PASS | — |
| T-DICT | orquestador | — | TAUD-09 PASS | `F1-ART-08/auditoria/DICTAMEN-F1-09.md` | plantilla H de f1-pro09 | — |

Cada tarea se entrega al subagente con: Task ID, tipo, IDs o módulo, rutas exactas de escritura, criterio de aceptación y ruta de `entradas-resueltas.json`.

## 5. Gates entre fases
| Gate | Condición de paso | Si falla |
| :--- | :--- | :--- |
| G-00 | HER-01 `entradas` exit 0 (exit 1 solo si los fallos son de checks recomendados) | `BLOQUEADO`; FAIL ⇒ devolver a F1-PRO-02/03, F1-PRO-04/05, F1-E-02 o spec CU según DICTAMEN-F1-06 |
| G-07 | HER-01 g07 PASS + auditor PASS | Corrección en F1-PRO-07; P0 de origen F1-SUB-02 ⇒ retorno y pausa |
| G-08 | HER-01 g08 PASS + auditor PASS | Corrección en F1-PRO-08; incompatibilidad de lenguaje ⇒ T07-R y revalidar G-07 |
| G-09 | HER-01 g09 PASS + auditor PASS | Corrección en F1-PRO-09; incoherencia de plan ⇒ T08-R y revalidar G-08 |

Bucle de corrección: como máximo **3 iteraciones** por gate; cada iteración guarda `auditoria/reporte-gate-0X-iter-<n>.md` (sin sobrescribir) y el definitivo como `reporte-gate-0X.md`. Si persiste, dictamen `APROBADO CON OBSERVACIONES` solo cuando no quedan P0; con P0 ⇒ `REQUIERE CORRECCIÓN` y pausa.

## 6. Reglas anti-colisión
- Un escritor por ruta en cada fase; los lotes no comparten archivos; un lote no mezcla módulos.
- Las consolidaciones empiezan solo cuando terminaron todos los lotes de los que dependen.
- Ningún agente escribe en entradas de F1-SUB-02, en `_control/` ni en `auditoria/`.
- Los subagentes no se delegan entre sí; todo pasa por el orquestador.
- Re-ejecución con más documentos o con una nueva versión de F1-SUB-02: nueva corrida completa desde G-00 en una carpeta `dds-f1-sub03/` nueva o con sufijo de versión; nunca mezclar salidas de dos fuentes.

## 7. Protocolo de integración y validación
1. Recibir el contrato de salida del subagente; si el estado es `PARTIAL|BLOCKED|FAILED`, registrar y decidir (reasignar, corregir o escalar).
2. Verificar que "Archivos modificados" ⊆ rutas asignadas; si no, revertir esa tarea y reasignar.
3. Ejecutar HER-01 del gate con `--salida _control/checks/g0X.json`.
4. Lanzar el auditor con el JSON; persistir su reporte.
5. Actualizar la matriz de delegación y el registro de iteraciones.

## 8. Comandos de HER-01
```bash
S=<skills>/f1-sub03-contrato-y-trazabilidad/scripts/f1sub03_check.py
python3 -I $S entradas --raiz <raiz-entradas> --salida dds-f1-sub03/_control/entradas-resueltas.json
python3 -I $S g07 --entradas dds-f1-sub03/_control/entradas-resueltas.json --art06 dds-f1-sub03/F1-ART-06-GO-FIRST --salida dds-f1-sub03/_control/checks/g07.json
python3 -I $S g08 --entradas … --art06 … --art07 dds-f1-sub03/F1-ART-07-PLAN-IMPLEMENTACION --salida dds-f1-sub03/_control/checks/g08.json
python3 -I $S g09 --entradas … --art06 … --art07 … --art08 dds-f1-sub03/F1-ART-08-ARQUITECTURA --salida dds-f1-sub03/_control/checks/g09.json
```
