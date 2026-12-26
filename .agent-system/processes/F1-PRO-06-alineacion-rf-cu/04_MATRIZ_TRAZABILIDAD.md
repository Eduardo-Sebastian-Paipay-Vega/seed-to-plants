# 04: Matriz de trazabilidad y verificación

## Matriz de incorporación (REG → artefacto)

SKL = `skills/f1pro06-estandar-alineacion-rf-cu/SKILL.md` · TL = `scripts/audit_f1pro06.py` · AU = AGT-F1-ALIGN-AUDIT-001 · FX = AGT-F1-ALIGN-FIX-001 · OR = ORQUESTADOR

| REG | Enunciado corto | Fuerza | Incorporada en | Sección | Verificación en | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REG-001 | FAIL bloquea la liberación | oblig. | SKL, OR | Mecanismo; Gates | `gate_verdict` · OR gate 004 | ✔ |
| REG-002 | Gates en orden, sin omitir | oblig. | SKL, TL (`run_audit`), AU | Procedimiento | JSON con 5 gates | ✔ |
| REG-003 | Consolidación FAIL > WARN > PASS | oblig. | SKL, TL (`Report.verdict`), OR | Paso 8 | Prueba: inicial FAIL / final PASS | ✔ |
| REG-004 | `on_fail` por gate | oblig. | SKL, TL (`close_gate`) | Mecanismo | GATE-SEM con WARN en la prueba | ✔ |
| REG-005 | Matriz de estados | oblig. | SKL, OR | Procedimiento; flujo Mermaid | Revisión | ✔ |
| REG-006 | No inventar datos | oblig. | SKL, TL (`cobertura_parcial`), AU, FX | Mecanismo; CHK-06 | `cobertura_parcial` en el dictamen | ✔ |
| REG-007 | `gate_verdict` + `violations` | oblig. | SKL, TL (`write_outputs`) | Artefactos de salida | Esquema JSON | ✔ |
| REG-008 | Política ante fallo de entradas | oblig. | SKL, TL (`ERR_INPUT_MISSING`, WARN far04) | Mecanismo | exit 2 | ✔ |
| REG-009 | Checklist CHK | oblig. | SKL | Verificación | — | ✔ |
| REG-00A | Etiquetas epistemológicas | oblig. | SKL, 02 | Reglas [INF]/[SUP] | Revisión | ✔ |
| REG-00B | No modificar automáticamente (FAS-001) | — | — | — | CON-001 | Anulada por la instrucción del usuario |
| REG-00C | WARN con plan de mejora | recom. | SKL, OR | Gates entre fases | — | ✔ |
| REG-010…018 | Precondiciones PK-V5 / Lt-V5 / Lt-V6 | oblig. | SKL, TL (`gate_pre`, `check_hashes`), AU | Precondiciones | Prueba de escalamiento: `.md` sin hash → FAIL C3 | ✔ |
| REG-020…024 | Referencia común | oblig. | SKL, TL (`gate_ref`), AU, FX (COR-06/09) | Referencia común | Prueba: COR-06, COR-09 aplicadas | ✔ |
| REG-025/026 | Solo lectura / congelación | oblig. | SKL, TL (copias + `ERR_OUT_INSIDE_FROZEN`), AU, FX, OR | Corrección autónoma | Prueba: sha256 antes = después; guarda exit 2 | ✔ |
| REG-030…035 | Identidad RF/CU | oblig. | SKL, TL (`gate_id`), AU, FX (COR-01/02/03/04) | Identidad | Prueba: RF huérfano → C3; COR-01..04 aplicadas | ✔ |
| REG-040…043 | Trazabilidad ACC | oblig. | SKL, TL (`gate_trace`), AU, FX (COR-04/05) | Trazabilidad | Prueba: COR-05 aplicada | ✔ |
| REG-050…053 | Coherencia semántica | recom. | SKL, TL (`gate_sem`), AU (J-01…J-03), FX (COR-07) | Semántica | Prueba: COR-07 aplicada | ✔ |
| REG-060…064 | Corrección autónoma | oblig. | SKL, TL (`fix`), FX, AU (J-04), OR | Catálogo COR | `correcciones-aplicadas.csv` (9 filas) | ✔ |
| REG-X01 | R-01…R-10 SEO/SEM de FAS-001 | — | — | — | — | Fuera de alcance (dominio distinto; AMB-005) |

## NEC → CAP → artefacto

| NEC | CAP | Artefacto |
| :--- | :--- | :--- |
| NEC-001 | CAP-001, CAP-002, CAP-003 | SKL (GATE-PRE), TL, AU |
| NEC-002 | CAP-001, CAP-002, CAP-003 | SKL (GATE-REF/ID/TRACE/SEM), TL, AU |
| NEC-003 | CAP-004 (+ CAP-006 absorbida) | FX, catálogo COR de SKL, TL modo `fix` |
| NEC-004 | CAP-001, CAP-007 | SKL (contrato de dictamen), OR |

## Verificaciones V-01…V-12

| ID | Resultado | Evidencia |
| :--- | :--- | :--- |
| V-01 Cobertura normativa | PASS | Todas las REG obligatorias tienen artefacto; REG-00B anulada (CON-001); REG-X01 fuera de alcance con justificación |
| V-02 Trazabilidad inversa | PASS | Los 4 artefactos ejecutables tienen NEC y REG (tabla anterior; `incorporated_rules` en las fichas) |
| V-03 No duplicación | PASS | Las reglas se definen solo en SKL; las fichas las referencian por ID; misiones distintas (auditar ≠ corregir) |
| V-04 DAG | PASS | Skill ← AU/FX; los subagentes solo se comunican vía OR |
| V-05 Privilegio mínimo | PASS con observación | AU `review_only` y `write: []`, pero necesita Bash para ejecutar el script: el adaptador restringe Bash al modo `audit` por instrucción, no por mecanismo de plataforma |
| V-06 Propiedad de archivos | PASS | Solo FX escribe en `correccion/**`; nadie en las ramas ni en las referencias |
| V-07 Autocontención | PASS | Cada ficha y adaptador se ejecuta con su archivo + la skill nombrada |
| V-08 Contratos completos | PASS | Skill con entradas, procedimiento, reglas, salida y verificación; fichas con 25/25 campos (validado por script) |
| V-09 Límites exactos | PASS | 6 secciones RF, 20 secciones CU, CHK-S01..S16, PAR-01..07, `no_terminales: 0`, exit 0, ≤ 3 iteraciones, `db_schema != public` conservados |
| V-10 Honestidad | PASS | Los adaptadores llevan aviso de verificación de versión; las herramientas se declaran por función; el script se probó realmente |
| V-11 Riesgos | PASS | Tabla de riesgos y condiciones de parada en SKL y en las fichas (`stop_conditions`) |
| V-12 Orquestación | PASS | `ORQUESTADOR.md` con matriz de delegación, orden, gates y criterios de aceptación |
