---
name: dds-skill-auditor
description: Audita skills del repositorio verificando que actúen como bloques eficientes de Entrada→Salida para DDS (Desarrollo Dirigido por Especificaciones) y que generen los artefactos formales correctos en lugar de depender únicamente de prosa `.md`. Evalúa los 7 tipos de artefactos clave (fichas atómicas `.md`+YAML, contratos rígidos OpenAPI/JSON Schema/SQL/TS/Zod, Gherkin `.feature`, diagramas Mermaid/PlantUML, specs UI/Tokens, matrices CSV/YAML y memoria `AGENTS.md`/`handoff.yaml`), los 5 mecanismos anti-alucinación (frontmatter, RFC 2119, Tabla de Ambigüedad Cero, trío de ejemplos A/B/C y checklist binario `CHK-XX`) y la continuidad E/S entre skills. Incluye CLI `scripts/audit-skills.mjs`.
---

# `/dds-skill-auditor` — Auditoría de Skills para Flujos DDS Anti-Alucinación

Verifica que cada skill del ecosistema sea un **bloque natural y eficiente de Entrada → Salida**, y que **elija los formatos de artefacto correctos** (no `.md` narrativo cuando corresponde `YAML`, `JSON Schema`, `OpenAPI`, `SQL DDL`, `TypeScript`/`Zod`, `Gherkin .feature`, `CSV`, `Mermaid` o `handoff.yaml`).

> Referencia (*progressive disclosure*):
> - [`references/rubrica-7-artefactos.md`](references/rubrica-7-artefactos.md) — los 7 tipos de artefacto DDS, los 5 mecanismos anti-alucinación obligatorios dentro de cada `.md` y la estructura recomendada del repositorio.
> - [`scripts/audit-skills.mjs`](scripts/audit-skills.mjs) — CLI determinista sin dependencias.

---

## 1. Reglas de Auditoría (`DDS-AUD-01` .. `DDS-AUD-08`)

| Código | Qué evalúa | Severidad |
| :---: | :--- | :---: |
| `DDS-AUD-01` | **Frontmatter válido:** `name` coincide con la carpeta y `description` en una sola línea (compatible con `verify-toolkit.mjs`) | 🔴 Alta |
| `DDS-AUD-02` | **Contrato Entrada → Salida explícito:** declara rutas exactas de entrada y salida (no solo descripciones vagas) | 🔴 Alta |
| `DDS-AUD-03` | **Formato de artefacto correcto (anti-prosa):** si la skill produce datos estructurados, inventarios (50+ ítems), APIs, BD, reglas verificables o UI, NO debe limitarse a `.md` narrativo; debe emitir el formato rígido (`YAML`, `JSON Schema`, `OpenAPI`, `SQL DDL`, `TS/Zod`, `Gherkin .feature`, `CSV`, `Mermaid`) | 🔴 Alta |
| `DDS-AUD-04` | **Mecanismos anti-alucinación en `.md`:** exige los 5 bloques (frontmatter YAML, RFC 2119 `DEBE`/`NO DEBE`, Tabla de Ambigüedad Cero, trío de ejemplos A/B/C y checklist binario `CHK-XX`) | 🟡 Media |
| `DDS-AUD-05` | **Memoria y continuidad multi-sesión:** declara estado/handoff (`handoff.yaml`, ADR o archivo de estado persistente) para no perder el hilo entre sesiones | 🟡 Media |
| `DDS-AUD-06` | **Modularidad / *progressive disclosure*:** mantiene `SKILL.md` ligero y delega plantillas/bancos extensos a `references/` o `scripts/` | ⚪ Baja |
| `DDS-AUD-07` | **Trazabilidad entre bloques:** la salida de esta skill encaja directamente con la entrada de la siguiente etapa o declara su handoff | 🟡 Media |
| `DDS-AUD-08` | **Cero omisiones en volumen:** cuando maneja listas grandes (`RF`, `CU`, `RBAC`, glosario, evidencia), usa `CSV`, `YAML` o `JSON` como anexo estructurado además del `.md` | 🟡 Media |

---

## 2. Uso del CLI (`scripts/audit-skills.mjs`)

```bash
# Auditar una o varias skills específicas
node .claude/skills/dds-skill-auditor/scripts/audit-skills.mjs f0-inicial dds-dag-bootstrap f0-investigacion-evidencia f0-unificacion-req-v1

# Auditar todas las skills de .claude/skills/
node .claude/skills/dds-skill-auditor/scripts/audit-skills.mjs --all

# Salida JSON para automatización o reportes
node .claude/skills/dds-skill-auditor/scripts/audit-skills.mjs f0-unificacion-req-v1 --json
```

---

## 3. Veredicto por Skill

- **`✅ APTO DDS`** (`score ≥ 85` y `0` hallazgos `🔴 Alta`): el bloque consume y genera artefactos formales correctos y está listo para encadenarse.
- **`🟡 MEJORAR ARTEFACTOS`** (`score 60–84` o `1` hallazgo `🔴 Alta`): funciona conceptualmente, pero usa `.md` donde falta un anexo estructurado (`YAML`/`CSV`/`JSON Schema`/`.feature`/`handoff.yaml`) o le falta alguno de los 5 mecanismos anti-alucinación.
- **`🔴 REDISEÑAR CONTRATO`** (`score < 60`): sin E/S verificable o dependiente de prosa libre ambigua.

---

## 4. Estándar Obligatorio al Crear Cualquier Skill o Subagente

Toda skill o subagente nuevo en este repositorio **DEBE** diseñarse bajo estos principios antes de darse por terminado:

1. **Calidad sobre cantidad de documentos:** no importa cuántos archivos genere un proceso, sino que cada dato viva en el **formato más confiable y útil** para el ecosistema.
2. **Derecho explícito a múltiples artefactos y formatos:** si una skill o subagente necesita emitir `.md` + `.yaml` + `.csv` + `.json` + `.feature` + `Mermaid` + `handoff.yaml` para cumplir bien su rol, **tiene el derecho y el deber de hacerlo**. Prohibido comprimir información estructurada en un solo `.md` narrativo solo por generar "menos archivos".
3. **Mentalidad de fuente de información del ecosistema:** cada skill o subagente se diseña pensando en **quién consume su salida** (otras skills, subagentes o agentes en futuras sesiones), no como un proceso aislado.
4. **Auditoría obligatoria:** toda skill nueva debe pasar `node .claude/skills/dds-skill-auditor/scripts/audit-skills.mjs <nombre-skill>` con veredicto **`✅ APTO DDS`**.
5. **Extensión documental obligatoria para sistemas Go (`R-DOC-FAS002`):** **todo artefacto documental** (no solo specs de módulos), skill o subagente que diseñe, especifique o audite cualquier parte de un backend Go debe alinearse con [`docs/plan-de-sistema/regla-arquitectura-fas-002.md`](../../../docs/plan-de-sistema/regla-arquitectura-fas-002.md) (*Bounded Contexts*, `command`/`query`, `public/`, `db_schema` aislado, `context.Context`, Outbox, sin `shared/domain`) y aprobar [`/go-hexagonal-auditor`](../go-hexagonal-auditor/SKILL.md) (`validate-fas002.mjs`) cuando valide módulos o código Go.

> **Regla de oro:** al *auditar* skills existentes, la auditoría es **solo lectura** primero. Solo se refactoriza una skill cuando el usuario aprueba la propuesta concreta de artefactos.
