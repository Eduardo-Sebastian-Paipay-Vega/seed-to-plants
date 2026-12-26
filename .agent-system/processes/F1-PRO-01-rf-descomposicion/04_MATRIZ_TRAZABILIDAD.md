---
id: "GEN-F1RF-04"
nombre: "Matriz de trazabilidad y verificación"
version: "1.0.0"
fase_generador: "V"
origen: "02_REGISTRO_NORMATIVO.md, 03_MAPA_CAPACIDADES_Y_DECISIONES.md, artefactos generados"
consumidor: "00_INFORME_GENERACION.md"
---

# 04 · Matriz de trazabilidad y verificación

La cobertura se calculó escaneando las referencias `REG-NNN` (y sus rangos) en cada artefacto generado. Abreviaturas: **INV** = `rf-inventario-canonico`, **DEC** = `rf-descomposicion-atomica`, **QUAL** = `rf-calidad-g-rf`, **A-INV / A-DEC / A-QA** = subagentes, **ORQ** = orquestador.

## 1. Matriz de incorporación de reglas (REG → artefacto)

| REG | Enunciado corto | Fuerza | Incorporada en | Verificación en | Estado |
| --- | --- | --- | --- | --- | --- |
| REG-001 | Atomicidad sin diseño ni sobre-especificación | obl. | DEC, A-DEC | A-QA | ✔ |
| REG-002 | Cadena NEED→…→ACC/TEST | obl. | DEC, A-DEC, A-QA | Sección 11 | ✔ |
| REG-003 | Validar padre | obl. | DEC, A-DEC | Sección 1 | ✔ |
| REG-004 | Huérfano → candidato a descarte | obl. | INV, DEC, A-INV, A-DEC | Inventario `estado` | ✔ |
| REG-005…007 | Actores, disparador, E/S | obl. | DEC, A-DEC | Sección 2 | ✔ |
| REG-008 | Técnicas (6) | obl. | DEC, A-DEC | Sección 3 | ✔ |
| REG-009 | Sintaxis 29148 | obl. | QUAL, DEC, A-DEC | A-QA | ✔ |
| REG-010 | "debe"; sin modales | obl. | QUAL, DEC, A-DEC | `validar_fichas.py` | ✔ |
| REG-011 | Voz activa | obl. | QUAL, DEC, A-DEC | A-QA | ✔ |
| REG-012 | Un verbo principal | obl. | QUAL, DEC, A-DEC, A-QA | Script (aviso) + A-QA | ✔ |
| REG-013 | Sin palabras ambiguas | obl. | QUAL, DEC, A-DEC | Script | ✔ |
| REG-014 | ≥ 1 ACC | obl. | QUAL, DEC, A-DEC | Script | ✔ |
| REG-015 | Prioridad, riesgo, método | obl. | QUAL, DEC, A-DEC | Script | ✔ |
| REG-016 | Criterio de parada (3) | obl. | QUAL, DEC, A-DEC, A-QA | Sección 7 + A-QA | ✔ |
| REG-017 | 8 criterios 29148 | obl. | QUAL, DEC, A-DEC, A-QA | Sección 8 + A-QA | ✔ |
| REG-018 | Método ∈ {P, I, A, D} | obl. | QUAL, DEC, A-DEC | Script | ✔ |
| REG-019…022 | Antipatrones | obl. | QUAL, DEC, A-DEC, A-QA | A-QA | ✔ |
| REG-023 | Huérfano → hipótesis o descarte | obl. | INV, DEC, QUAL, A-INV, A-DEC | Inventario + ficha | ✔ |
| REG-024 | Encabezado de ficha | obl. | QUAL, DEC, A-DEC | Script | ✔ |
| REG-025 | Columnas y prioridad | obl. | QUAL, DEC, A-DEC | Script | ✔ |
| REG-026 | IDs `RF-XXX.N` / `ACC-XXX.N` | obl. (SUP-003) | QUAL, DEC, A-DEC | Script | ✔ |
| REG-027 | Gate G-RF | obl. | QUAL, DEC, A-DEC, A-QA | Sección 10 + A-QA | ✔ |
| REG-028 | Trazabilidad bidireccional | obl. | DEC, A-DEC, ORQ | `trazabilidad-rf.csv` | ✔ |
| REG-029 | No declarar conformidad ISO | obl. | QUAL, DEC, A-DEC, A-QA | A-QA | ✔ |
| REG-030 | Un `.md` por RF | obl. | DEC, QUAL, INV, A-DEC, ORQ | Script (conteo) | ✔ |
| REG-031 | Solo descomposición | obl. | QUAL, DEC, A-DEC, A-QA | A-QA | ✔ |
| REG-032 | Insumo para fases siguientes | obl. | DEC, QUAL, A-DEC, ORQ | Frontmatter `consumidores` | ✔ |
| REG-033 | F1-GATE-00 | obl. | ORQ | T0 | ✔ |
| REG-034…036 | pk-v4 vigente, won't-have, conflictos | obl. | INV, A-INV | CHK-02/03 de INV | ✔ |
| REG-037 | Glosario canónico | obl. | INV, DEC, QUAL, los 3 agentes | A-QA | ✔ |
| REG-038, REG-039 | Actores DOC-002/POV, NEED por rol | obl. | INV, DEC, A-INV, A-DEC | Secciones 1–2 | ✔ |
| REG-040 | Unicornio solo aprobados | obl. | INV, A-INV | Inventario | ✔ |
| REG-041 | `RL` como STD | obl. | INV, DEC, A-INV, A-DEC | Frontmatter `std` | ✔ |
| REG-042 | Observaciones heredadas | rec. | INV, DEC, A-INV, A-DEC, ORQ | Sección 9 | ✔ |
| REG-043 | 100 % sin truncar | obl. | INV, QUAL, A-INV, ORQ | Conciliación + script | ✔ |
| REG-044 | Sin datos personales | obl. | INV, DEC, QUAL, los 3 agentes | A-QA (P0) | ✔ |
| REG-045 | Metadatos de artefacto | obl. | DEC, QUAL, A-INV, A-DEC | Script (frontmatter) | ✔ |
| REG-046 | Dictamen | obl. | DEC, los 3 agentes, ORQ | Script | ✔ |
| REG-047 | Modos y un escritor por archivo | obl. | Los 3 agentes, ORQ | Fichas + anti-colisión | ✔ |
| REG-048 | Evidencia; hechos frente a inferencias | obl. | Los 3 agentes | Contrato de salida | ✔ |
| REG-049 | Responsabilidades del orquestador | obl. | ORQ | §9 ORQ | ✔ |
| REG-050 | Contrato de 12 secciones | obl. | Los 3 agentes | Informes | ✔ |
| REG-051 | Ficha de 25 campos | obl. | Los 3 agentes | Parseo YAML: 25/25 campos en cada `agent.yaml` | ✔ |
| REG-052 | Discrepancias por evidencia | obl. | A-QA, ORQ | §7 ORQ | ✔ |
| REG-053 | No destruir trabajo; sin commit | obl. | A-INV, A-DEC, ORQ | Permisos | ✔ |

**Cobertura:** 53/53 reglas incorporadas (52 obligatorias, 1 recomendada). La primera pasada encontró REG-051 sin referencia explícita; se corrigió (ver informe, iteración 1).

## 2. Trazabilidad inversa (artefacto → NEC → REG)

| Artefacto | NEC | REG principales |
| --- | --- | --- |
| `ORQUESTADOR.md` | NEC-01, NEC-06 | 028, 030, 032, 033, 042, 043, 046, 047, 049, 052, 053 |
| `rf-inventario-canonico` | NEC-02, NEC-07 | 004, 023, 034…044 |
| `rf-descomposicion-atomica` | NEC-03, NEC-04, NEC-07 | 001…032, 037…039, 041, 042, 044…046 |
| `rf-calidad-g-rf` + script | NEC-04, NEC-05 | 009…027, 029…031, 037, 043, 044 |
| `AGT-REQ-INVENTORY-001` | NEC-02 | 004, 023, 034…048, 050, 051, 053 |
| `AGT-REQ-DECOMP-001` | NEC-03, NEC-04 | 001…032, 037…039, 041, 042, 044…048, 050, 051, 053 |
| `AGT-REQ-QA-001` | NEC-05 | 002, 012, 016, 017, 019…022, 027, 029, 031, 037, 044, 046…048, 050, 051 |

## 3. Resultados V-01…V-12

| ID | Verificación | Resultado | Evidencia |
| --- | --- | --- | --- |
| V-01 | Cobertura normativa | ✔ 100 % | §1 (escaneo automático) |
| V-02 | Trazabilidad inversa | ✔ | §2 |
| V-03 | No duplicación | ✔ | Los criterios de calidad viven solo en `rf-calidad-g-rf`; DEC los referencia y no los redefine. Misiones distintas: inventariar, descomponer, auditar. |
| V-04 | Dependencias acíclicas | ✔ | T0→T1→T2→T3→T4→T5→(T6→T4)→T7. T6 es un bucle de corrección acotado a 3 iteraciones, no una dependencia entre artefactos. Skills: DEC→QUAL; INV y QUAL sin dependencias. |
| V-05 | Privilegio mínimo | ✔ | QA `review_only` sin escritura; INV y DEC `write_scoped` a rutas concretas; red, commit y deploy en `false`. |
| V-06 | Propiedad de archivos | ✔ | ORQ §7: `inventario/` (T1), `fichas/<RF>` (instancia del lote), índice (ORQ), `reports/qa/` (ORQ). |
| V-07 | Autocontención | ✔ | Cada skill copia sus reglas en forma verificable; los agentes referencian skills por nombre. |
| V-08 | Contratos completos | ✔ | Las 3 skills tienen Entradas, Procedimiento, Reglas, Salida, Verificación, Riesgos y Trazabilidad; agentes 25/25 campos. |
| V-09 | Límites exactos | ✔ | 6 técnicas, 8 criterios, 3 condiciones de parada, 6 checks G-RF, 4 métodos, 3 prioridades, 6 categorías de excepción: sin alterar. |
| V-10 | Honestidad | ✔ | Adaptadores con aviso de verificación de versión y nota de que Claude Code no limita la escritura por ruta; herramientas declaradas por función. |
| V-11 | Riesgos | ✔ | Sección de riesgos y condiciones de parada en las 3 skills y los 3 agentes. |
| V-12 | Orquestación | ✔ | `ORQUESTADOR.md` con matriz, orden (mermaid), gates y criterios por tarea. |

## 4. Prueba funcional de la herramienta

| Prueba | Entrada | Resultado esperado | Resultado obtenido |
| --- | --- | --- | --- |
| P-01 Ficha válida | `examples/fichas/RF-010.md` + inventario de ejemplo (1 incluido, 1 won't-have) | 0 ERROR; el won't-have no exige ficha | 0 ERROR, 3 AVISO (conjunciones revisadas en la sección 9), código 0 ✔ |
| P-02 Ficha corrupta | Copia con "podría … rápidamente", método "Revisión", prioridad "Urgente"; inventario con un RF sin ficha | Detecta los 5 defectos y la ficha faltante | 6 ERROR (incluida "Faltan fichas para RF-011"), código 1 ✔ |
