# Deuda Técnica y Mantenimiento del Repositorio (`Fase 0`)

> Elementos de **gestión del toolkit/repositorio** separados intencionalmente de [`AUDITORIA_COMPLETA_FASE_0.md`](AUDITORIA_COMPLETA_FASE_0.md) para no mezclar mantenimiento interno con la especificación del flujo DDS.

---

## 1. Meta-Skills Transversales (Herramientas para Construir/Auditar el Toolkit)

No son pasos del flujo de datos DDS de un proyecto; sirven para crear y auditar el propio ecosistema:

| Skill | Función | CLI | Score DDS |
| :--- | :--- | :--- | :---: |
| [`/diagram-reviewer`](../../.claude/skills/diagram-reviewer/SKILL.md) | Audita y etiqueta archivos Draw.io (`.json` / `.drawio`) | `.claude/skills/diagram-reviewer/scripts/diagram-cli.mjs` (`inspect`, `tag`) | `100/100` |
| [`/dds-skill-auditor`](../../.claude/skills/dds-skill-auditor/SKILL.md) | Audita skills/subagentes bajo los 7 artefactos DDS y 5 mecanismos anti-alucinación | `.claude/skills/dds-skill-auditor/scripts/audit-skills.mjs` (`<skill...>` \| `--all`) | `100/100` |

---

## 2. Deuda Técnica y Observaciones del Repositorio

| ID | Prioridad | Observación | Acción recomendada |
| :--- | :---: | :--- | :--- |
| `OBS-01` | 🟡 Media | El conteo global en `README.md` raíz, `docs/MANUAL_DE_USO.md`, `docs/CONFIGURACION_AGENTES.md` y `skills-hierarchy.json` sigue declarando **`59` skills** (antes de `subagent-architect` y las `14` skills nuevas). | Sincronizar conteos globales y correr `node tests/verify-toolkit.mjs`. |
| `OBS-02` | 🟡 Media | `.claude/skills/subagent-architect/SKILL.md` (preexistente) usa `description: >-` multilínea, lo que falla el parser de frontmatter de `verify-toolkit.mjs`. | Convertir `description:` a una sola línea. |
| `OBS-03` | ⚪ Baja | Carpeta física `.agent-system/processes/DOC-001-stakeholders/` conserva su slug histórico mientras su ID canónico ya se renombró a **`DOC-002`** en `MANIFEST.yaml` para evitar colisión con el glosario `DOC-001`. | Renombrar carpeta física a `DOC-002-stakeholders/` en una limpieza futura si se desea consistencia 1:1. |
| `OBS-05` | ⚪ Baja | Los directorios `docs/plan-de-sistema/`, `.agent-system/processes/`, `.claude/agents/f0-investigacion/` y las `14` skills nuevas aún no tienen commit en Git. | Confirmar commit cuando el equipo apruebe la revisión. |

---

## 3. Checklist de Mantenimiento del Repositorio

- [ ] Resolver `OBS-01` (actualizar `README.md`, `MANUAL_DE_USO.md`, `CONFIGURACION_AGENTES.md`, `skills-hierarchy.json`).
- [ ] Resolver `OBS-02` (`subagent-architect/SKILL.md` frontmatter en 1 línea).
- [ ] Ejecutar `node tests/verify-toolkit.mjs` y confirmar verde total.
- [ ] Decidir si renombrar físicamente la carpeta `DOC-001-stakeholders/` → `DOC-002-stakeholders/` (`OBS-03`).
