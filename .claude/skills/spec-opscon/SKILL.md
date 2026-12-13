---
name: spec-opscon
description: Concepto Operacional del Sistema (OpsCon) bajo ISO/IEC/IEEE 29148:2018 Anexo A (Normativo), ISO 15288 e INCOSE. Modela el Sistema de Interés (SoI), sus 6 modos operacionales, clases de usuarios y escenarios paso a paso OPS-XX / OPS-ESC-XX.
---

# `spec-opscon` — Concepto Operacional del Sistema (`02-OpsCon.md` · Etapa `E2` · Ciclo `MESO`)

## 1. Propósito y Alcance (Anexo A ISO/IEC/IEEE 29148)
Genera y valida `docs/requisitos/02-OpsCon.md` bajo **ISO/IEC/IEEE 29148:2018 Anexo A**, **ISO/IEC/IEEE 15288:2023 Cláusula 6.3** y **ANSI/AIAA G-043B**.
A diferencia del `ConOps` (organizacional), el `OpsCon` describe el **Sistema de Interés (`SoI`)**: quiénes lo operan, bajo qué modos funciona y cómo se ejecuta cada escenario paso a paso.

## 2. Matriz RACI
- **R:** Systems Engineer / Business Analyst (`/spec-opscon`).
- **A:** Product Owner / Líder Operativo.
- **C:** Usuarios finales, Soporte Técnico, Seguridad, SRE/Operaciones.
- **I:** Arquitectura de Software, Desarrollo y QA.

## 3. Procedimiento en 6 Pasos (9 Secciones Normativas)
1. **Paso 0 · Contexto y Regla 3:** Verifica `01-BRS.md`, `01-ConOps.md` y `02-StRS.md`. Detalla con precisión granular los escenarios del incremento `ACTIVO` (`INC-XX`) y marca los futuros como `DIFERIDO`.
2. **Paso 1 · Alcance, Referencias y Situación Actual (Secciones 1–3):** Incluye diagrama de contexto del `SoI`, modos actuales y soporte vigente.
3. **Paso 2 · Justificación y Prioridad de Cambios (Sección 4):** Prioriza qué cambia respecto al sistema actual y documenta cambios explícitamente descartados.
4. **Paso 3 · Conceptos Propuestos, 6 Modos y Clases de Usuarios (Sección 5):**
   - Documenta los **6 modos operacionales** y sus transiciones: `Normal`, `Pico`, `Degradado`, `Emergencia/Fail-safe`, `Mantenimiento` y `Capacitación`.
   - Detalla cada **Clase de Usuario** (`nivel de experiencia`, `frecuencia de uso`, `entorno físico`, `accesibilidad`).
5. **Paso 4 · Escenarios Operacionales (`OPS-01..` / `OPS-ESC-01..`, Sección 6):** Cada escenario responde **Quién, Qué, Cuándo, Dónde, Por qué y Cómo**, con **Precondición**, **Disparador**, **Flujo Principal**, **Flujos Alternos / Excepciones** y **Postcondición**, trazado a `STRS-XX`.
6. **Paso 5 · Impactos, Trade-offs y Validación (Secciones 7–9):** Documenta impactos de transición/migración, `trade-offs` y limitaciones, y valida con:
   ```bash
   autopilot ciclo validar-doc opscon --strict
   ```

## 4. Artefactos Ejecutables para IA, Script de Creación y Presupuesto de Tokens
Además de `docs/requisitos/02-OpsCon.md`, esta skill genera escenarios atómicos por flujo en `docs/requirements/02-operational/opscon/`:
- **`ESC-XXX-<slug>.md`** (un archivo por flujo con YAML frontmatter, precondición, disparador, pasos y excepciones).
- **Presupuesto de Tokens:** **`~700–1,400` tokens por escenario** (techo estricto `1,600` tokens/archivo).
- **Creación ejecutable:** Usa `scripts/create-opscon.mjs` (o `autopilot ciclo crear esc --id ESC-002 --title "..." --slug liquidacion`).

## 5. Guardrails Inquebrantables
- Todo escenario `OPS-XX` debe vincularse a una necesidad `STRS-XX` existente (en `05-RTM.json` / `02-StRS.md`).
- Consulta la plantilla completa de 9 secciones, máquina de estados de modos y checklist de 8 puntos en `references/opscon-annex-a-template.md`.
