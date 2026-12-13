---
name: spec-conops
description: Concepto de Operaciones Organizacional (ConOps) bajo ISO/IEC/IEEE 29148, IEEE Std 1362-1998 e INCOSE. Modela la organización y el sistema como Caja Negra C4 Nivel 1 (Inputs, Transformación, Outputs, Fronteras) con escenarios estratégicos CON-ESC-XX.
---

# `spec-conops` — Concepto de Operaciones Organizacional (`01-ConOps.md` · Etapa `E1` · Ciclo `MACRO`)

## 1. Propósito y Diferencia Crítica con `OpsCon`
Genera y valida `docs/requisitos/01-ConOps.md` bajo **ISO/IEC/IEEE 29148**, **IEEE Std 1362-1998** e **INCOSE**.
- **`ConOps` (`/spec-conops`, Etapa `E1`, Ciclo `MACRO`):** Nivel **organizacional / multisistema**. Describe cómo opera la empresa/entidad y cómo encaja el sistema visto como una **Caja Negra (C4 Nivel 1)**: `Inputs → Transformación → Outputs → Interfaces/Fronteras`.
- **`OpsCon` (`/spec-opscon`, Etapa `E2`, Ciclo `MESO`):** Nivel **Sistema de Interés (`SoI`)**. Detalla los escenarios operacionales paso a paso y modos internos de operación del sistema específico.

## 2. Anatomía Obligatoria de Caja Negra
Todo diagrama y descripción en `01-ConOps.md` debe explicitar:
1. **Entradas (`Inputs`):** Eventos, solicitudes, documentos o datos que ingresan desde actores o sistemas externos.
2. **Transformación (Caja Negra):** Valor agregado organizacional sin detallar arquitectura interna.
3. **Salidas (`Outputs`):** Entregables, notificaciones, reportes o estados producidos hacia el entorno.
4. **Interfaces y Fronteras:** Límites entre áreas, reguladores y sistemas vecinos.

## 3. Procedimiento de Ejecución (7 Secciones IEEE 1362)
1. **Paso 0 · Contexto:** Lee `01-BRS.md` y `00-GLOSARIO.md` para alinear con `OBJ-XX` y `BR-XX`.
2. **Paso 1 · Alcance, Visión y Referencias (Secciones 1–2):** Define el contexto organizacional y enlaza al `BRS` y políticas vigentes.
3. **Paso 2 · Situación Actual (`As-Is`) y Drivers del Cambio (Secciones 3–4):** Contrasta la operación actual y sus puntos de dolor frente a los cambios deseados y no deseados.
4. **Paso 3 · Concepto Propuesto (`To-Be`) y Modos Macro (Sección 5):** Dibuja el diagrama Mermaid C4 Nivel 1 de Caja Negra, define modos globales (Normal, Pico, Degradado, Recuperación ante Desastres) y roles/gobernanza organizacional.
5. **Paso 4 · Escenarios Operativos Estratégicos (`CON-ESC-XX`, Sección 6):** Redacta escenarios macro trazados a `OBJ-XX`/`BR-XX` sin mencionar endpoints ni tablas.
6. **Paso 5 · Resumen de Impactos y Validación (Sección 7):** Documenta impactos operativos (SLAs), organizacionales y financieros (ROI), y ejecuta:
   ```bash
   autopilot ciclo validar-doc conops --strict
   ```

## 4. Artefactos Ejecutables para IA, Script de Creación y Presupuesto de Tokens
Además de `docs/requisitos/01-ConOps.md`, esta skill genera en `docs/requirements/01-business/`:
- **`conops.md`** (YAML frontmatter + operación macro) + **`context-map.mmd`** (diagrama Mermaid puro C4 Nivel 1 de bajo costo en tokens).
- **Presupuesto de Tokens:** `~2,000–3,500` tokens conjuntos (techo estricto `3,500`).
- **Creación ejecutable:** Usa `scripts/create-conops.mjs` o `autopilot ciclo crear conops`.

## 5. Guardrails Inquebrantables
- **Cero jerga técnica de implementación:** Prohibido mencionar SQL, REST endpoints, JSON o frameworks internos.
- **Trazabilidad Macro:** Cada `CON-ESC-XX` debe vincularse a `OBJ-XX` o `BR-XX` del `BRS`.
- Consulta la plantilla completa IEEE 1362 y el diagrama C4 Nivel 1 en `references/conops-ieee1362-template.md`.
