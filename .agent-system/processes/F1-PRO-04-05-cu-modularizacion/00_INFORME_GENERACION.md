# 00 · Informe de Generación — Ecosistema F1-SUB-02 (F1-PRO-04 → F1-PRO-07)

## 1. Identificación

| Campo | Valor |
| :--- | :--- |
| Fecha | 2026-12-26 |
| Generador | DDS-GEN-001 v1.0.0 (dds-creador-skills-subagentes) |
| Entradas | IN-00 (instrucción del usuario), IN-01 (estándares F1-PRO-04/05), IN-02..IN-08 (paquete Lt-V.4 y Fase 0, declarados), IN-09 (línea base AGT) |
| Dictamen global | **APROBADO CON OBSERVACIONES** |

## 2. Meta deducida

Desde **F1-ART-01 (Lt-V.4)** vía **F1-E-02**: (1) agrupar todos los RF en CU con cardinalidad libre y justificación por vínculo, auditar en ciclo hasta cobertura bidireccional total y congelar **F1-ART-04 (Lt-V.5)**; (2) especificar cada CU en su propio `.md` y congelar **F1-ART-05 (Lt-V.6)**.

## 3. Resumen del ecosistema

| Tipo | Cantidad | Elementos |
| :--- | :---: | :--- |
| Skills | 3 | `cu-estandar-modularizacion` (estándar + checklist), `cu-modularizacion-rf` (procedimiento + plantillas FAR04), `cu-especificacion-detallada` (plantilla de 20 secciones + checklist) |
| Subagentes | 4 | AGT-REQ-CUMOD-001 (F1-PRO-04, write_scoped) · AGT-REQ-CUAUD-001 (F1-PRO-05, review_only) · AGT-REQ-CUSPEC-001 (F1-PRO-06, write_scoped, una instancia por CU) · AGT-REQ-CUSPECAUD-001 (F1-PRO-07, review_only, por lotes) |
| Herramientas | 1 | `audit_far04.py` (PAR-01..07, ciclos, direcciones UML, nomenclatura, lista cerrada de módulos, exclusiones) — probado con datos sintéticos |
| Orquestador | 1 | Gates G0 (dag_validated), G1 (congelar Lt-V.5), G2 (congelar Lt-V.6) |
| Reglas | 62 | REG-001..062 (59 obligatorias, 3 recomendadas) |

## 4. Decisiones

| DEC | Capacidad | Filtro / S–A | Decisión |
| :--- | :--- | :--- | :--- |
| DEC-001 | Estándar de modularización | S5 / A0 | Skill |
| DEC-002 | Construir FAR04 | S3 / A5 | Subagente write_scoped + skill |
| DEC-003 | Métricas PAR | F2 | Herramienta |
| DEC-004 | Auditar modularización | S1 / A7 | Subagente review_only |
| DEC-005 | Especificar un CU | S5 / A7 | Subagente write_scoped + skill |
| DEC-006 | Auditar especificaciones | S1 / A7 | Subagente review_only |
| DEC-007 | Validar formatos | F3 | Fusionada en la herramienta |
| DEC-008 | Coordinar | F1 | Orquestador |
| DEC-009 | Diagrama por módulo | F4 | Paso de SKL-F1-CU-002 |

## 5. Supuestos (a confirmar por el usuario cuando convenga; no bloquean)

| SUP | Supuesto |
| :--- | :--- |
| SUP-001 | "FAR04 LTV5" = **F1-ART-04 (Lt-V.5)** en `dds-f1-cu-modularizacion/`. |
| SUP-002 | Especificación = **F1-PRO-06**, su auditoría = **F1-PRO-07**, paquete **F1-ART-05 (Lt-V.6)** en `dds-f1-cu-especificacion/`. Numeración provisional. |
| SUP-003 | `rf-inventario.csv` con columnas `rf_id` / `estado` = `incluido` (configurables en el script). |
| SUP-004 | Módulo Core/Transversal detectado por nombre (`core`, `shared`, `transversal`, `common`) o `--core-modules`. |
| SUP-005 | Plantilla de especificación *fully dressed* (Cockburn) + BABOK 10.47 + extension points UML 2.5.1: el documento de estándares no traía estándar de especificación. |

## 6. Contradicciones y ambigüedades resueltas

- **CON-001:** el algoritmo permite extraer compartidos con `<<extend>>`; se aplica lo más restrictivo: obligatorio → include, condicional → extend.
- **CON-002:** "1 a 1 o 1 a 2" del usuario vs 4 patrones del estándar → se admiten los 4 (cardinalidad libre).
- **AMB-001:** cobertura bloqueante a nivel atómico `RF-XXX.N`.
- **AMB-002:** RF huérfanos y excluidos de F1-PRO-01 quedan fuera del universo; vincularlos es hallazgo.
- **AMB-004:** PAR-04 cuenta arcos (A→B→C = 2).
- **AMB-005:** F1-PRO-04 entrega bosquejo de flujo para medir PAR-05; F1-PRO-07 lo vuelve a medir sobre la especificación final.

## 7. Verificaciones V-01…V-12

12 / 12 **Cumple** (detalle en `04_MATRIZ_TRAZABILIDAD.md` §4).

## 8. Iteraciones de corrección

| # | Falla | Corrección |
| :--- | :--- | :--- |
| 1 | V-08: las 4 fichas `agent.yaml` no tenían el campo `dependencies` | Añadido y comprobado por script (25/25 campos) |
| 2 | Plantilla FAR04 con bloque mermaid anidado rompía el bloque de código | Bloque externo cambiado a `~~~` |
| 3 | La skill de especificación necesitaba reglas de identidad y anti-invención no registradas | REG-061 y REG-062 añadidas al registro con fuerza justificada |

## 9. Dictamen por artefacto

| Artefacto | Dictamen |
| :--- | :--- |
| SKL-F1-CU-001 + `audit_far04.py` | APROBADO |
| SKL-F1-CU-002 | APROBADO |
| SKL-F1-CU-003 | APROBADO CON OBSERVACIONES (SUP-005) |
| AGT-REQ-CUMOD-001 / AGT-REQ-CUAUD-001 | APROBADO |
| AGT-REQ-CUSPEC-001 / AGT-REQ-CUSPECAUD-001 | APROBADO CON OBSERVACIONES (SUP-002) |
| ORQUESTADOR | APROBADO CON OBSERVACIONES (SUP-002) |

Bloqueos: **ninguno**.

## 10. Observaciones y riesgos residuales

- **O-01.** El script se probó con datos sintéticos, no con el paquete real Lt-V.4 (no adjunto). En la primera ejecución real puede requerir `--rf-id-col` / `--estado-col`; si no encuentra columnas sale con código 2 y las lista.
- **O-02.** El adaptador Claude Code del auditor de modularización incluye `Bash` para ejecutar el script; no está verificado que el campo `tools` del frontmatter acepte restringir Bash a un solo comando en la versión instalada, así que la restricción va en las instrucciones. Si se quiere garantía técnica, configurar un permiso `allow` específico para `python3 -I */audit_far04.py` en `settings.json` del proyecto.
- **O-03.** La extracción de atómicos `RF-XXX.N` desde las fichas es por patrón de texto: el auditor contrasta muestras.
- **O-04.** OBS-SRC-01: la prueba EBP suele atribuirse a Larman; la regla se mantiene igual.
