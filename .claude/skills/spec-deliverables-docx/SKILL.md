---
name: spec-deliverables-docx
description: Compilador editorial de Fase 1.1 bajo ISO/IEC/IEEE 29148:2018 e ISO/IEC/IEEE 15289:2019. Transforma artefactos atómicos validados de Fase 1 (docs/requirements/) en entregables consolidados Microsoft Word (.docx) listos para revisión y firma del Product Owner y Sponsor.
---

# `spec-deliverables-docx` — Compilador Editorial Fase 1.1 (`docs/deliverables/phase-1.1/`)

## 1. Cambio de Granularidad: Fase 1 (IA) vs. Fase 1.1 (Cliente / PO)
- **Fase 1 (`docs/requirements/`):** Fragmenta en fichas atómicas (`RF-XXX.md`, `ESC-XXX.md`, `RF-XXX.feature`, `.json`, `.csv`, `.mmd`) para que los agentes de IA trabajen sin saturar su ventana de contexto (`<= 9,000` tokens/turno).
- **Fase 1.1 (`docs/deliverables/phase-1.1/`):** **NO** crea un Word por cada `RF-XXX.md`; ensambla **1 documento `.docx` consolidado por entregable normativo ISO/IEEE**, traduciendo metadatos técnicos a fichas tabulares, prosa formal, diagramas PNG `300 DPI` y actas de aprobación.

## 2. Compuerta de Entrada Bloqueante
Antes de generar cualquier `.docx`, el motor ejecuta la validación estricta de Fase 1 (`auditar --strict` + integridad referencial cruzada). Si existen requisitos huérfanos, `forbidden_aliases` o referencias rotas, **aborta con código 1** sin emitir entregables inconsistentes.

## 3. Catálogo de Entregables Word (`.docx`)
1. `01-BRS-Especificacion-Requisitos-Negocio.docx` (`brs.md` + `scope-constraints.json` + `glossary.json`)
2. `02-ConOps-Concepto-Operaciones.docx` (`conops.md` + `context-map.mmd` renderizado a PNG `300 DPI`)
3. `03-StRS-Requisitos-Interesados.docx` (`stakeholders.csv` + `strs-rules.md`)
4. `04-OpsCon-Concepto-Operacional-Sistema.docx` (`opscon/ESC-*.md` ordenados + `stakeholders.csv`)
5. `05-SyRS-Requisitos-Sistema.docx` *(condicional: solo si existe `syrs.md` + `system-interfaces.yaml`)*
6. `06-SRS-Especificacion-Requisitos-Software.docx` (`index.md`, fichas tabulares `RF-*.md` con `rationale`, `rnf-iso25010.json` agrupado en las 9 características ISO/IEC 25010:2023, `security-policies.md` y glosario)
7. `07-RTM-Matriz-Trazabilidad-y-Aceptacion.docx` (`rtm.csv`, hashes `baseline.json` y escenarios `RF-*.feature` en tablas ejecutivas)

## 4. Ejecución y Auditoría QA OOXML
```bash
autopilot ciclo exportar-docx --org "Nombre Organización" --author "Arquitecto"
autopilot ciclo auditar-docx --strict
```
También puedes invocar directamente `scripts/export-docx.mjs`. Consulta las reglas editoriales y de inspección OOXML (`DOCX-QA-001..004`) en `references/editorial-standard-iso15289.md`.
