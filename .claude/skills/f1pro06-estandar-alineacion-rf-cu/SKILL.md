---
name: f1pro06-estandar-alineacion-rf-cu
description: Estándar y procedimiento de F1-PRO-06 para verificar la alineación e integración entre la Rama RF (F1-ART-03 PK-V5) y la Rama CU (F1-ART-04 Lt-V5 + Lt-V6) contra domain-manifest.yaml y EXC-wont-have.yaml, con compuertas PASS/WARN/FAIL y un catálogo de correcciones COR-01..COR-09 que se aplican automáticamente sobre copias. Úsala siempre que haya que conciliar RF con CU, cerrar F1-PRO-06, auditar PK-V5 contra Lt-V5/Lt-V6, o aplicar o revisar correcciones de alineación RF↔CU.
---

# Estándar F1-PRO-06: alineación e integración RF ↔ CU

**ID:** SKL-F1-PRO-06-STD · **Versión:** 1.0.0 · **Estado:** APROBADO CON OBSERVACIONES (supuestos de formato SUP-001…SUP-012) · **Origen:** IN-01 (FAS-001, patrón de mecanismo), IN-02 (entrada F1-PRO-06) · **Necesidades:** NEC-001, NEC-002, NEC-003, NEC-004

## Propósito y función

Toma las dos ramas de la Fase 1, que se desarrollaron por separado, y comprueba que describen el mismo sistema: los mismos RF vigentes, los mismos CU, los mismos `module_id`, el mismo `manifest_version` y los mismos criterios de aceptación (ACC), sin RF excluidos colados. Emite un veredicto determinista (`PASS` / `WARN` / `FAIL`) y una lista de hallazgos. A cada hallazgo le asigna una corrección del catálogo. Las correcciones C1/C2 se aplican automáticamente sin consultar al usuario; las C3 se escalan.

El mecanismo de compuertas, estados, consolidación del veredicto y ambigüedad cero se adapta de FAS-001 (Mecanismo de Verificación de Alineación e Integración). Sus reglas propias de SEO/SEM (R-01…R-10, UTM, CWV) quedan fuera de alcance porque tratan de otro dominio.

## Cuándo usarla / cuándo no

- **Usar:** después de congelar PK-V5 (F1-PRO-03), Lt-V5 (G1) y Lt-V6 (G2); cuando se re-congela cualquiera de las tres; al revisar o aplicar correcciones de alineación.
- **No usar:** para especificar RF (F1-PRO-02), auditar RF de forma aislada (F1-PRO-03), modularizar (F1-PRO-04/05) ni especificar CU. Esta skill concilia lo que esos procesos produjeron; no los reemplaza.
- **Ejecutores:** `AGT-F1-ALIGN-AUDIT-001` (auditoría, `review_only`) y `AGT-F1-ALIGN-FIX-001` (correcciones, `write_scoped`). El orquestador consolida.

## Entradas

| Entrada | Tipo | Origen | Obligatoria |
| :--- | :--- | :--- | :--- |
| `F1-ART-03-PK-V5/` | Paquete congelado (solo lectura) | F1-PRO-02 ⇄ F1-PRO-03 | Sí |
| `especificaciones/RF-MOD-SUB-NNN.md` | 1 por RF vigente | PK-V5 | Sí |
| `trazabilidad/matriz-v4-rf-acc.csv` | CSV V4↔RF↔ACC | PK-V5 | Sí |
| `auditoria/DICTAMEN-F1-03.md`, `metricas.json/.md`, `hallazgos.csv`, `validacion-estructural.md` | Evidencia del gate F1-03 | PK-V5 | Sí |
| `manifest-pk-v5.yaml`, `00_INDICE_PK_V5.md` | Sello SHA-256 (empaquetar_pk_v5.py) | PK-V5 | Sí |
| `_estado/cola.csv` | Estado de la cola | PK-V5 | Sí |
| `dds-f1-cu-modularizacion/` (Lt-V5, G1) | Diccionario CU + Mermaid + justificación | F1-PRO-04 ⇄ F1-PRO-05 | Sí |
| Evidencia de `audit_far04.py` (exit 0) | Comando o `far04.json` | F1-PRO-05 | Sí (si falta: `WARN` + `[POR VERIFICAR]`) |
| `dds-f1-cu-especificacion/` (Lt-V6, G2) | 1 `.md` por CU | Especificación CU | Sí |
| `domain-manifest.yaml` | Referencia común congelada en F1-E-02 (solo lectura) | F1-E-02 | Sí |
| `EXC-wont-have.yaml` | Lista de RF excluidos (solo lectura) | Fase 0/1 | Sí |
| `f1pro06.config.yaml` | Rutas, layout, columnas y regex | Orquestador | Sí |

## Procedimiento

Estados (adaptados de FAS-001 §4.4): `PENDIENTE → EN_AUDITORIA → {PASS | WARN | FAIL}`. `FAIL → EN_CORRECCION → EN_AUDITORIA`, con un máximo de 3 iteraciones.

1. **Clasificar entradas.** Confirma que existen las tres ramas y las dos referencias. Si falta una ruta, el resultado es `ERR_INPUT_MISSING` y no se emite veredicto.
2. **Sellar el original.** Calcula los SHA-256 de PK-V5 contra `manifest-pk-v5.yaml` **antes** de tocar nada. Los desajustes del original son C3: la integridad no se corrige, se escala.
3. **GATE-PRE (precondiciones de cada rama).** Si falla, el resultado es `FAIL`.
4. **GATE-REF (referencia común).** Si falla, el resultado es `FAIL`.
5. **GATE-ID (identidad 1:1 de los conjuntos RF y CU).** Si falla, el resultado es `FAIL`.
6. **GATE-TRACE (trazabilidad V4 → RF → ACC → CU).** Si falla, el resultado es `FAIL`.
7. **GATE-SEM (coherencia semántica).** Si falla, el resultado es `WARN`.
8. **Consolidar** (FAS-001 §4.2, paso 6): cualquier `FAIL` da `FAIL`; si no hay `FAIL` pero sí `WARN`, da `WARN`; si todo cumple, da `PASS`.
9. **Clasificar las correcciones** de cada hallazgo según el catálogo (abajo): C1, C2 o C3.
10. **Aplicar C1/C2 automáticamente** sobre **copias de trabajo** (`<out>/work/`), nunca sobre las ramas congeladas. Re-sella con COR-08 solo los archivos de PK que se modificaron.
11. **Re-verificar** las copias desde el paso 3. Repite 9–11 hasta que no queden C1/C2 pendientes o se alcancen 3 iteraciones.
12. **Emitir** `DICTAMEN-F1-06-final.md/.json`, `hallazgos-final.csv`, `correcciones-aplicadas.csv` y la lista de escalamientos C3.

El paso determinista (2–12) lo ejecuta la herramienta `scripts/audit_f1pro06.py`:

```bash
python3 -I scripts/audit_f1pro06.py audit --config f1pro06.config.yaml --out F1-ART-05-ALINEACION/
python3 -I scripts/audit_f1pro06.py fix   --config f1pro06.config.yaml --out F1-ART-05-ALINEACION/ --max-iter 3
# exit: 0 PASS · 10 WARN · 20 FAIL · 2 ERR_*
```

La revisión de juicio que el script no cubre (pasos J-01…J-04, más abajo) la hace el auditor.

## Reglas incorporadas

### Mecanismo (adaptado de FAS-001)

| REG | Regla (forma verificable) | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-001 | La liberación a la Fase 2 solo ocurre con un veredicto de compuerta `PASS` o `WARN`; con `FAIL`, se bloquea. | DEBE | `gate_verdict` en el dictamen |
| REG-002 | Los gates se ejecutan en orden PRE → REF → ID → TRACE → SEM, sin omitir ninguno. | DEBE | `gates` del JSON contiene los 5 |
| REG-003 | Consolidación: un `FAIL` da `FAIL`; sin `FAIL` y con `WARN`, da `WARN`; si todo cumple, da `PASS`. | DEBE | `Report.verdict()` |
| REG-004 | Los gates de integridad (PRE, REF, ID, TRACE) tienen `on_fail: FAIL`; el gate de calidad (SEM) tiene `on_fail: WARN`. | DEBE | Matriz de gates |
| REG-005 | Estados `PENDIENTE → EN_AUDITORIA → {PASS, WARN, FAIL}`; `FAIL` solo sale de vuelta a `EN_AUDITORIA` tras corregir. | DEBE | Procedimiento, línea de estados |
| REG-006 | No se inventan datos faltantes: un campo ausente se trata como `null` y se registra en `cobertura_parcial` o como `[POR VERIFICAR]`. | NO DEBE inventar | CHK-06 |
| REG-007 | La salida contiene `gate_verdict ∈ {PASS, WARN, FAIL}` y `violations: list`. | DEBE | Esquema del dictamen |
| REG-008 | Toda entrada upstream tiene una política ante fallo: si falta una rama o una referencia, `ERR_INPUT_MISSING` (sin veredicto); si falta la evidencia de far04, `WARN [POR VERIFICAR]`. | DEBE | Exit 2 / cobertura parcial |
| REG-009 | La aceptación se comprueba con el checklist binario CHK-01…CHK-08. | DEBE | Sección Verificación |
| REG-00A | Las afirmaciones no derivadas de las entradas se etiquetan `[INF]`, `[SUP-NNN]` o `[POR VERIFICAR]`. | DEBE | Revisión del dictamen |
| REG-00C | `WARN` permite liberar con un plan de mejora registrado por el orquestador. | DEBERÍA | Gate 004 → Fase 2 |

### Precondiciones de la Rama RF (PK-V5)

| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-010 | Existen los 8 artefactos de PK-V5: matriz, DICTAMEN-F1-03, metricas.json, hallazgos.csv, validacion-estructural.md, manifest-pk-v5.yaml, 00_INDICE_PK_V5.md y cola.csv. | DEBE | GATE-PRE |
| REG-011 | Hay 1 `.md` por RF vigente, con ID `RF-MOD-SUB-NNN`, **exactamente 6 secciones**, requisito EARS, rutas RP-01, RA-01, RE-01, RE-02 y RE-03, y ACC con DADO/CUANDO/ENTONCES e ID propio. | DEBE | GATE-PRE |
| REG-012 | DICTAMEN-F1-03 declara `APROBADO` y metricas.json contiene IC_V4, ICE, TAL, ICRE, IV y DDE. | DEBE | GATE-PRE |
| REG-013 | Cada hallazgo de F1-03 está `CERRADO`, o `ESCALADO` con documento de escalamiento no vacío. | DEBE | GATE-PRE |
| REG-014 | `_estado/cola.csv` da TERMINADO en todas las filas (`no_terminales: 0`). | DEBE | GATE-PRE |
| REG-015 | Cada `.md` de PK-V5 (salvo el índice) tiene un SHA-256 en el manifest, y el hash coincide. | DEBE | GATE-PRE (sobre el original) |

### Precondiciones de la Rama CU (Lt-V5 / Lt-V6)

| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-016 | `audit_far04.py` termina con exit 0 (PAR-01..07 en umbral, 0 RF huérfanos, 0 CU vacíos, 0 ciclos, 0 flechas UML invertidas, 0 extend sin punto, 0 RF excluidos colados). | DEBE | GATE-PRE (si falta la evidencia: `WARN`) |
| REG-017 | Lt-V5 tiene un diccionario CU con `module_id` cerrado y al menos 1 diagrama Mermaid por módulo. | DEBE | GATE-PRE |
| REG-018 | Lt-V6 tiene 1 `.md` por CU, con **exactamente 20 secciones** y CHK-S01…CHK-S16 cerrados (`[x]`). | DEBE | GATE-PRE |

### Referencia común (solo lectura)

| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-020 | El `manifest_version` de domain-manifest es el mismo en Lt-V5 (diccionario), en PK-V5 (`domain_manifest_version`) y en cada CU de Lt-V6 que lo declare. | DEBE | GATE-REF |
| REG-021 | Todo módulo del manifest tiene `db_schema` presente y distinto de `"public"`. | DEBE | GATE-REF |
| REG-022 | Todo `module_id` usado por un CU existe en domain-manifest. | DEBE | GATE-REF |
| REG-023 | El `tipo` de cada CU está en `{command, query}`. | DEBE | GATE-REF |
| REG-024 | Ningún RF de EXC-wont-have está vigente en PK-V5 ni aparece en Lt-V5 o Lt-V6. | NO DEBE | GATE-REF |
| REG-025 | `domain-manifest.yaml` y `EXC-wont-have.yaml` no se modifican nunca, ni siquiera en las copias. | NO DEBE | Diff de las referencias (antes = después) |
| REG-026 | Las ramas congeladas (PK-V5, Lt-V5 y Lt-V6) no se modifican; las correcciones van solo a `<out>/work/`. | NO DEBE | Guarda `ERR_OUT_INSIDE_FROZEN` + hash del original |

### Identidad y trazabilidad RF ↔ CU

| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-030 | El conjunto de RF vigentes no excluidos de PK-V5 es igual al conjunto de RF agrupados en Lt-V5: 0 huérfanos, 0 fantasmas y 0 no vigentes agrupados. | DEBE | GATE-ID |
| REG-031 | Todo CU de Lt-V5 agrupa al menos 1 RF vigente. | DEBE | GATE-ID |
| REG-032 | El conjunto de CU de Lt-V5 es igual al de Lt-V6 (identidad exacta 1:1). | DEBE | GATE-ID |
| REG-033 | Para cada CU, `module_id`, `tipo` y la lista de RF de Lt-V6 coinciden con Lt-V5. | DEBE | GATE-ID |
| REG-034 | Los ID de CU cumplen el formato configurado (por defecto `^CU-[A-Z0-9]+(-[A-Z0-9]+)*-\d{3}$`) `[SUP-006]`. | DEBE | GATE-ID |
| REG-035 | La matriz V4↔RF↔ACC contiene todos los RF vigentes y ningún RF inexistente. | DEBE | GATE-ID |
| REG-040 | Para cada RF, el conjunto de ACC de su especificación es igual al conjunto de ACC de la matriz. | DEBE | GATE-TRACE |
| REG-041 | Toda fila de la matriz tiene un V4 no vacío. | DEBE | GATE-TRACE |
| REG-042 | Todo ACC de los RF agrupados en un CU aparece trazado en la especificación de ese CU. | DEBE `[INF]` | GATE-TRACE |
| REG-043 | Un CU no cita ACC ajenos a sus RF (`FAIL` si el ACC no existe; `WARN` si es de otro RF). | NO DEBE | GATE-TRACE |

### Coherencia semántica (calidad)

| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-050 | Un CU no debería agrupar RF de segmentos MOD distintos sin una justificación de vínculo. | DEBERÍA `[INF]` | GATE-SEM + J-01 |
| REG-051 | Los textos RF/CU usan el término canónico de `ubiquitous_glossary` y no sus sinónimos `prohibidos`. | DEBERÍA `[INF]` | GATE-SEM |
| REG-052 | El `tipo` (command/query) es coherente con el verbo EARS de sus RF: escritura implica command; consulta implica query. | DEBERÍA `[INF]` | J-02 |
| REG-053 | Cada flujo o escenario del CU que cubre un ACC preserva su DADO/CUANDO/ENTONCES (sin contradecirlo). | DEBERÍA `[INF]` | J-03 |

### Corrección autónoma

| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-060 | Las correcciones C1/C2 se aplican automáticamente, sin pedir confirmación al usuario. | DEBE (instrucción del usuario) | `correcciones-aplicadas.csv` |
| REG-061 | Solo se aplican correcciones del catálogo COR-01…COR-09; todo lo demás es C3 y se escala. | DEBE | Columna `clase` |
| REG-062 | Ciclo de corrección y re-verificación: máximo 3 iteraciones. | LÍMITE | `iteraciones ≤ 3` |
| REG-063 | Quien corrige no dictamina su propio trabajo: el auditor re-verifica las copias de forma independiente. | DEBE | Orquestador, paso 4 |
| REG-064 | Cada corrección queda registrada con iteración, COR, hallazgo, regla, archivo, antes y después. | DEBE | Esquema del CSV |

## Catálogo de correcciones

Fuente de verdad para decidir el valor correcto: **domain-manifest** (F1-E-02) por encima de **Lt-V5 (G1)**, y Lt-V5 por encima de **Lt-V6 (G2)**. Lt-V6 debe ser idéntica a Lt-V5, y ambas se rigen por el manifest. Las especificaciones RF de PK-V5 son la fuente de los ACC.

| COR | Clase | Disparador | Acción automática (sobre la copia) | Pasa a C3 (escalar) si… |
| :--- | :--- | :--- | :--- | :--- |
| COR-01 | C1 | REG-033 `module_id` Lt-V6 ≠ Lt-V5 | Sustituir el `module_id` de Lt-V6 por el de Lt-V5 | El `module_id` de Lt-V5 tampoco existe en el manifest |
| COR-02 | C1 | REG-033 `tipo` distinto | `tipo` de Lt-V6 ← Lt-V5 | — |
| COR-03 | C1 | REG-033 lista RF distinta | `rf` de Lt-V6 ← Lt-V5 (sin los excluidos) | — |
| COR-04 | C2 | REG-035/040: falta la fila o el ACC en la matriz | Añadir las filas `v4_id,rf_id,acc_id` tomando el V4 del frontmatter del RF | El RF no declara `v4` |
| COR-05 | C2 | REG-042: el CU no traza un ACC | Añadir la línea `- ACC-… — trazado por F1-PRO-06 (COR-05)` en la sección "Trazabilidad" del CU | El CU no tiene una sección "Trazabilidad" (no se altera la estructura de 20 secciones) |
| COR-06 | C2 | REG-024: RF excluido en Lt-V5/Lt-V6 | Retirar el RF excluido de la lista | El CU quedaría vacío (es una decisión de modularización) |
| COR-07 | C2 | REG-051: sinónimo prohibido | Sustituirlo por el término canónico | — |
| COR-08 | C1 | Archivo de PK modificado por el corrector | Re-sellar su SHA-256 en el manifest de la copia + marca `sello_f1_pro_06` | Nunca se re-sellan desajustes del original (REG-015 → C3) |
| COR-09 | C2 | REG-020: `manifest_version` distinto en Lt-V5/Lt-V6 | Fijar el valor de domain-manifest | Desajuste en PK-V5 (requiere re-empaquetar con `empaquetar_pk_v5.py`) |

**Siempre C3 (no se corrigen automáticamente):** RF huérfano o fantasma, CU vacío, CU sin especificación o especificación sin CU, `module_id` inexistente en Lt-V5, `db_schema` public, hash original roto o `.md` sin sellar, cola con no terminales, far04 ≠ 0, dictamen F1-03 no aprobado, hallazgos F1-03 abiertos, secciones ≠ 6/20, CHK abiertos, ACC de la matriz inexistentes en el RF, V4 vacío, ACC inexistente citado por un CU, y cualquier cambio en domain-manifest o EXC. La razón es que cada uno exige rehacer una decisión de F1-PRO-02…05 o tocar una referencia congelada.

## Revisión de juicio (auditor)

| ID | Qué revisa | Resultado posible |
| :--- | :--- | :--- |
| J-01 | Que la justificación por vínculo de Lt-V5 explique los CU señalados por REG-050 | `WARN` + observación |
| J-02 | REG-052: `tipo` frente a los verbos EARS | `WARN`; C3 si contradice (cambia el tipo de un CU de G1) |
| J-03 | REG-053: escenarios del CU frente a DADO/CUANDO/ENTONCES | `WARN` o C3 |
| J-04 | Que cada COR aplicado por el corrector conserve el sentido (diff antes/después) | Revertir y escalar si altera el significado |

## Artefactos de salida

| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-01 | `DICTAMEN-F1-06-{inicial,final}.md` | Informe/dictamen | `.md` | Orquestador, Fase 2 |
| OUT-02 | `dictamen-{inicial,final}.json` | Contrato de veredicto | `.json` (`gate_verdict`, `gates`, `violations`, `cobertura_parcial`) | CI/tablero |
| OUT-03 | `hallazgos-{inicial,final}.csv` | Hallazgos | `id,gate,nivel,regla,hallazgo,ubicacion,evidencia,correccion,clase` | Auditor, orquestador |
| OUT-04 | `correcciones-aplicadas.csv` | Registro de cambios | `iteracion,correccion,hallazgo,regla,archivo,antes,despues` | Auditor (J-04), orquestador |
| OUT-05 | `work/{rf_pk,cu_mod,cu_spec}/` | Copias corregidas | Mismo formato que las ramas | Re-congelamiento (PK-V5.1 / Lt-V5.1 / Lt-V6.1) |
| OUT-06 | `INFORME-REVISION-JUICIO.md` | Informe J-01…J-04 | `.md` (contrato de salida del subagente) | Orquestador |

Plantilla mínima de OUT-01: identificación, `gate_verdict`, tabla Gate → resultado, cobertura parcial, conteo FAIL/WARN, iteraciones, correcciones aplicadas, escalamientos C3 y nota de re-congelamiento.

## Verificación

- [ ] CHK-01 (REG-010…018): GATE-PRE en `PASS` sobre las copias finales.
- [ ] CHK-02 (REG-020…024): GATE-REF en `PASS`; mismo `manifest_version` en las 3 fuentes.
- [ ] CHK-03 (REG-030…035): 0 huérfanos, 0 fantasmas, 0 CU vacíos y CU de Lt-V5 = CU de Lt-V6 con atributos idénticos.
- [ ] CHK-04 (REG-040…043): ACC spec = ACC matriz por RF; todo ACC trazado en su CU.
- [ ] CHK-05 (REG-050…053): GATE-SEM y J-01…J-03 en `PASS`, o registrados como `WARN`.
- [ ] CHK-06 (REG-006): ningún dato fue inventado; la cobertura parcial está declarada.
- [ ] CHK-07 (REG-025/026): los hashes de las ramas originales y de las referencias no cambiaron.
- [ ] CHK-08 (REG-060…064): `correcciones-aplicadas.csv` completo, iteraciones ≤ 3, C3 escalados.

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Una corrección automática cambia el significado de un requisito | Solo COR mecánicos o derivables; revisión J-04 independiente | Diff que altera EARS/ACC → revertir y escalar |
| Mutar artefactos congelados | Copias de trabajo + guarda `ERR_OUT_INSIDE_FROZEN` | `--out` dentro de una rama |
| El formato real difiere de SUP-001…SUP-012 | Todo es configurable en `f1pro06.config.yaml`; probar con `tests/make_fixture.py` | `ERR_CONFIG_MISSING` o 0 RF/CU leídos → `FAIL` en GATE-PRE |
| Ocultar manipulación de hashes | COR-08 solo re-sella lo que modificó el corrector; el hash original se compara siempre | REG-015 sobre el original → C3 |
| Bucle de corrección infinito | `--max-iter 3` | Iteración 3 sin convergencia → dictamen con escalamientos |

## Trazabilidad

Origen: IN-01 §3.5, §4.2, §4.4, §4.5, §5.3, §8.4; IN-02 (entrada F1-PRO-06, tablas 1–3 y función) · Consumidores: AGT-F1-ALIGN-AUDIT-001, AGT-F1-ALIGN-FIX-001, ORQUESTADOR · Dependencias: ninguna skill; herramienta `scripts/audit_f1pro06.py` (Python ≥ 3.9 + PyYAML) · Prueba de regresión: `tests/make_fixture.py` (8 defectos sembrados → `FAIL` inicial; tras `fix` → `PASS` final con 9 correcciones).

## Ejemplos (A/B/C) y Handoff

- **Caso A (Válido):** 5 compuertas (`PRE`, `REF`, `ID`, `TRACE`, `SEM`) en `PASS`, `0` RF huérfanos, hashes SHA-256 intactos → `PASS` (`exit 0`).
- **Caso B (Borde):** `8` defectos C1/C2 corregibles en modo `fix` sobre copias → `FAIL` inicial → `2` iteraciones (`9` correcciones `COR-01..09`) → `PASS` proponiendo `PK-V5.1` / `Lt-V5.1` / `Lt-V6.1` sin mutar originales.
- **Caso C (Inválido):** `RF` huérfano, `.md` sin sello SHA-256 o `--out` dentro de rama congelada → `FAIL` (`C3` escalado / `ERR_OUT_INSIDE_FROZEN`).

**Handoff:** dictamen `PASS` (+ copias versionadas `PK-V5.1` / `Lt-V5.1` / `Lt-V6.1` si hubo `fix`) → **`F1-SUB-03`** (`F1-PRO-07` · `F1-PRO-08` · `F1-PRO-09`). Ante `FAIL` persistente o `C3` → `ESCALATE_HUMAN` (`AUDIT_LOOP_EXCEEDED`).
