# Referencia Técnica de `/pt` — 12 Parámetros, Puentes SDD Externos y Handoff Multi-Agente

> Esta referencia evita reinventar metodologías: adapta los templates oficiales read-only de **`external/spec-kit`** (Greenfield) y **`external/openspec`** (Brownfield) junto con el patrón de handoff por roles inspirado en **BMAD Method**.

---

## 1. Estándar de Prompt de Ingeniería (12 Parámetros Obligatorios)

Todo prompt generado por `/pt #prompt` o usado internamente en `/pt #ejecutar` debe incluir estos 12 bloques (validables por `seed pt verificar <archivo.md> --strict`):

1. **`ROLE`**: Rol técnico exacto (ej. *Senior Fullstack Architect*, *Staff Backend Engineer*).
2. **`OBJECTIVE`**: Resultado medible y verificable en 1–3 líneas.
3. **`CONTEXT`**: Artefactos reales del repo (`toolkit.config.json`, `PROJECT_PLAYBOOK.md`, `routes-map.json`, `design-tokens.json`, `DICCIONARIO_BD.md`) + etiqueta `CONFIRMADO` / `POR DEFINIR`.
4. **`SCOPE`**: Qué módulos/archivos SÍ se tocan y qué queda explícitamente **fuera de alcance (Out-of-Scope)**.
5. **`CONSTRAINTS`**: Restricciones inquebrantables (cero mocks, cero hex hardcoded, zonas protegidas de `AGENTS.md`, sin romper contratos existentes).
6. **`ARCHITECTURE`**: Patrón real del repositorio y skills del toolkit que gobiernan la tarea (solo skills verificadas).
7. **`WORKFLOW`**: Secuencia obligatoria `Explore → Plan → Code → Verify → Commit` (nunca editar antes de leer y planificar en cambios C2–C4).
8. **`TOOLS`**: Comandos CLI reales del proyecto y del toolkit (`seed ...`, tests, linter, build).
9. **`EVIDENCE`**: Qué salidas de comando, diffs o capturas deben demostrarse.
10. **`VALIDATION`**: Suite de pruebas, checks estrictos (`--strict`) y verificación de no-regresión.
11. **`ACCEPTANCE`**: Criterios de aceptación binarios (PASS/FAIL) en formato checklist.
12. **`DELIVERABLES`**: Archivos exactos a crear/actualizar y formato del resumen final.

---

## 2. Puente a Plantillas SDD Externas Read-Only

Cuando el usuario ejecuta `/pt #plan <objetivo>`, selecciona la fuente externa según el estado del repositorio:

### A. Proyecto Nuevo o Feature Mayor Greenfield → `external/spec-kit/templates/`
- `constitution-template.md` → principios arquitectónicos (puente con `crear-plan-maestro`).
- `spec-template.md` → requisitos funcionales, historias y criterios de aceptación.
- `plan-template.md` → diseño técnico, stack y contratos (puente con `routes-architect` + `db-guardian`).
- `tasks-template.md` → tareas atómicas ordenadas por dependencia y paralelismo `[P]`.
- `checklist-template.md` → verificación final antes de cerrar.

### B. Repositorio Existente / Ajeno (Brownfield) → `external/openspec/schemas/spec-driven/templates/`
- Prerrequisito si no existe `PROJECT_PLAYBOOK.md`: invocar `/repo-playbook`.
- `proposal.md` → por qué se hace el cambio, impacto y riesgos (puente con `change-governance`).
- `spec.md` → delta exacto (`ADDED / MODIFIED / REMOVED`) sobre el comportamiento actual.
- `design.md` → decisiones técnicas y zonas protegidas de `AGENTS.md`.
- `tasks.md` → pasos quirúrgicos con verificación tras cada bloque.

---

## 3. Handoff Multi-Agente Ligero (Patrón inspirado en BMAD)

Para tareas complejas (C3–C4), `/pt` estructura el plan en 4 roles claros sin crear skills duplicadas:

1. **Analista / Spec (`Explore`):** Lee contexto real y cierra `spec.md` / `proposal.md` sin escribir código.
2. **Arquitecto (`Plan`):** Define contratos (`routes-architect`, `db-guardian`, `design-tokens-source`) y `tasks.md`.
3. **Implementador (`Code`):** Ejecuta solo las tareas aprobadas respetando `AGENTS.md` y librerías reales.
4. **Verificador (`Verify`):** Corre tests, `mock-free-audit --strict`, linters y prepara el cierre en `change-governance`.

---

## 4. Checklist Anti-Chatarra para `/pt #skill`

Antes de crear cualquier nueva skill:
1. Revisar si ya existe en los 6 dominios de `docs/ARQUITECTURA_Y_FLUJO_SKILLS.md`.
2. Si existe solapamiento ≥60%, proponer **extender la skill existente** o agregar un subcomando a su CLI.
3. Si es genuinamente nueva, exigir:
   - Dominio único asignado (1 de los 6 dominios).
   - Nivel definido (`Core` con CLI o `Especialista`).
   - Qué artefacto consume y qué artefacto produce.
   - Integración en `scripts/seed.mjs` (si es Core) y test en `tests/verify-toolkit.mjs`.
