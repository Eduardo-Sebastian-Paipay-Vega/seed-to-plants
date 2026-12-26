---
id: "GEN-F1RF-00"
nombre: "Informe de generación — Ecosistema de descomposición de RF"
version: "1.0.0"
estado_dictamen: "APROBADO CON OBSERVACIONES"
fecha: "2026-12-26"
generado_por: "dds-creador-skills-subagentes (DDS-GEN-001 v1.0.0)"
entradas: "IN-01 Guía de descomposición de RF · IN-02/IN-03 descripción del baseline F0 y upstream · IN-04 instrucción del usuario · IN-05 DDS-FND-001 · IN-06 Arquitectura de subagentes"
consumidores: "Usuario; agente principal que ejecutará la corrida sobre /dds-baseline-f0/"
---

# 00 · Informe de generación

## 1. Meta deducida

Generar el ecosistema que, a partir del baseline de Fase 0, produce **un `.md` de descomposición por cada RF vigente** (50 RF → 50 fichas). Cada ficha lleva RF atómicos, ACC, método, prioridad, riesgo, excepciones y trazabilidad, y queda aprobada por el gate G-RF como insumo para las fases siguientes. **Solo descomposición.**

## 2. Ecosistema generado

| Tipo | Elemento | Archivo |
| --- | --- | --- |
| Orquestador | AGT-CORE-ORCHESTRATOR-001 | `orchestrator/ORQUESTADOR.md` |
| Skill | rf-inventario-canonico | `skills/rf-inventario-canonico/SKILL.md` |
| Skill | rf-descomposicion-atomica | `skills/rf-descomposicion-atomica/SKILL.md` |
| Skill | rf-calidad-g-rf | `skills/rf-calidad-g-rf/SKILL.md` |
| Herramienta | validar_fichas.py | `skills/rf-calidad-g-rf/scripts/validar_fichas.py` |
| Subagente | AGT-REQ-INVENTORY-001 (write_scoped) | `agents/AGT-REQ-INVENTORY-001/` + `adapters/claude-code/agents/rf-inventariador.md` |
| Subagente | AGT-REQ-DECOMP-001 (write_scoped, por lote) | `agents/AGT-REQ-DECOMP-001/` + `adapters/claude-code/agents/rf-descomponedor.md` |
| Subagente | AGT-REQ-QA-001 (review_only) | `agents/AGT-REQ-QA-001/` + `adapters/claude-code/agents/rf-auditor-g-rf.md` |
| Catálogo | registry.yaml | `catalog/registry.yaml` |
| Ejemplo | Ficha RF-010 + inventario | `examples/` |

**Totales:** 3 skills · 3 subagentes · 1 herramienta · 1 orquestador · 53 reglas incorporadas.

## 3. Decisiones (resumen; detalle en `03`)

| DEC | Capacidad | Filtro / S–A | Decisión |
| --- | --- | --- | --- |
| DEC-01 | Gate de arranque | F1 | Orquestador (T0) |
| DEC-02 | Inventario canónico | S=4 / A=7 | Subagente + Skill |
| DEC-03 | Descomponer un RF | S=5 / A=7 | Subagente (por lote) + Skill |
| DEC-04 | Validación mecánica | F2 | Herramienta |
| DEC-05 | Auditoría G-RF | S=2 / A=6 | Subagente review_only |
| DEC-06 | Estándar de calidad compartido | S=5 / A=0 | Skill de estándar |
| DEC-07 | Integración e índice | F1 | Orquestador (T7) |
| DEC-08 | Diseño, CU, pruebas, código | Fuera de alcance | No crear |

## 4. Supuestos

| SUP | Supuesto |
| --- | --- |
| SUP-001 | Salida en tiempo de ejecución: `dds-f1-rf-descomposicion/` (`inventario/`, `fichas/`, `reports/`). |
| SUP-002 | Lotes de ≤ 10 RF por instancia del descomponedor (50 RF → 5 instancias en paralelo). |
| SUP-003 | IDs `RF-XXX.N` / `ACC-XXX.N` obligatorios. |
| SUP-004 | Nombre de archivo = ID del RF padre (`RF-010.md`). |
| SUP-005 | Riesgo ∈ {Alto, Medio, Bajo}. |
| SUP-006 | Plataforma: ficha portable + adaptador Claude Code, a verificar contra la versión instalada. |

## 5. Ambigüedades y contradicciones resueltas

- **AMB-001:** cada RF de la lista es un RF padre. Si ya es atómico, su ficha contiene un único `RF-XXX.1`.
- **AMB-002 / CON-001:** "solo descomposición" incluye ACC y método (son parte de la plantilla de la guía), pero no casos `TEST` desarrollados. `TEST` queda como enlace pendiente.
- **AMB-003:** `RL` se trata como reglas/límites citados como `STD`.
- **AMB-004:** "Fases 8–9" de NDF frente a la F1 de DDS: prefijos `NDF/` y `DDS/`.
- **AMB-005:** sin `FUN` explícito → "No identificado en fuente" y dictamen con observaciones.
- **CON-002:** FAS-002 y la arquitectura políglota no se aplican (son diseño).

## 6. Iteraciones de corrección

| Iteración | Fallo | Corrección |
| --- | --- | --- |
| 1 | V-01: REG-051 (ficha de 25 campos) sin referencia explícita en ningún artefacto, aunque las fichas sí tenían los 25 campos | Añadida a `incorporated_rules` de los 3 `agent.yaml`; nuevo escaneo con 53/53 |
| 1 | QA `review_only` declaraba que entregaba un archivo en `reports/qa/` sin permiso de escritura | La misión y las instrucciones aclaran que el orquestador transcribe el informe |

## 7. Dictamen

| Artefacto | Dictamen |
| --- | --- |
| Orquestador, 3 skills, 3 subagentes, herramienta | APROBADO |
| Adaptadores Claude Code | APROBADO CON OBSERVACIONES: Claude Code no limita la escritura por ruta; ese límite lo refuerzan las instrucciones y la revisión del orquestador |
| **Global** | **APROBADO CON OBSERVACIONES** |

Sin bloqueos.

## 8. Riesgos residuales

1. **Esquemas reales del baseline no vistos.** Los nombres de columnas y campos de pk-v4, `EXC-wont-have.yaml`, `evaluacion-propuestas.csv` y `baseline-fase-0.yaml` se infirieron de su descripción. El inventariador debe leer las cabeceras reales y registrar el mapeo como `[INF]`.
2. **Heurística de conjunciones.** Genera avisos en casos válidos ("subtotales e impuestos"); el auditor los clasifica.
3. **Prueba con datos reales pendiente.** La herramienta se probó con el ejemplo de la guía y una ficha corrupta, no con los 50 RF reales.

## 9. Cómo ejecutar la corrida

1. Instala o copia las 3 skills y los 3 adaptadores en tu entorno (en Claude Code: `.claude/skills/` y `.claude/agents/`), después de verificar los campos con tu versión.
2. Pide al agente principal: *"Actúa como `orchestrator/ORQUESTADOR.md` sobre `/dds-baseline-f0/`"*.
3. Resultado: `dds-f1-rf-descomposicion/fichas/RF-XXX.md` (una por RF), más `00_INDICE_DESCOMPOSICION.md` y `trazabilidad-rf.csv` para las fases siguientes.
