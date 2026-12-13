---
name: spec-brs
description: Especificación de Requisitos de Negocio (BRS) bajo ISO/IEC/IEEE 29148:2018, BABOK v3 y PMI. Define objetivos SMART (OBJ-XX), KPIs (KPI-XX), alcance In-Scope/Out-of-Scope y requisitos de negocio MoSCoW (BR-XX) libres de sesgo técnico.
---

# `spec-brs` — Especificación de Requisitos de Negocio (`01-BRS.md` · Etapa `E1` · Ciclo `MACRO`)

## 1. Propósito y Frontera Normativa
Genera y audita `docs/requisitos/01-BRS.md` bajo **ISO/IEC/IEEE 29148:2018**, **BABOK v3** y **PMI**.
Responde exclusivamente al **por qué** y al **qué resultado de negocio se persigue**; **prohíbe** imponer tablas SQL, endpoints HTTP, frameworks o arquitectura técnica.

| Documento | Nivel | Qué responde |
| :--- | :--- | :--- |
| **`01-BRS.md`** (`/spec-brs`) | Negocio / Estrategia | Por qué invertir, `OBJ-XX`, `KPI-XX`, `BR-XX`, ROI y alcance macro |
| `01-ConOps.md` (`/spec-conops`) | Organización (Caja Negra) | Cómo opera el negocio con el sistema visto desde afuera |
| `02-StRS.md` (`/spec-strs`) | Interesados (`STK-XX`) | Qué necesita cada actor y con qué `MoE` cuantificable |
| `04-SRS.md` (`/spec-srs`) | Software (`RF`/`RNF`) | Qué debe hacer el software verificable (`EARS` + `Gherkin`) |

## 2. Matriz RACI
- **R (Responsable):** Business Analyst / Product Analyst (`/spec-brs`).
- **A (Aprobador):** Sponsor Ejecutivo / Dirección.
- **C (Consultados):** Product Owner, Legal/Compliance, Finanzas, Arquitectura (solo viabilidad macro).
- **I (Informados):** Equipo de Desarrollo y QA.

## 3. Procedimiento de Ejecución
1. **Paso 0 · Contexto:** Verifica `docs/requisitos/00-GLOSARIO.md` y `PROJECT_PLAYBOOK.md` (si es brownfield). Si no existe `docs/requisitos/`, inicializa con `autopilot ciclo iniciar`.
2. **Paso 1 · Problema / Oportunidad (`As-Is` → `To-Be`):** Documenta la situación actual (`As-Is`), los puntos de dolor medibles, el impacto de no actuar y el estado futuro deseado (`To-Be`).
3. **Paso 2 · Objetivos SMART y KPIs:**
   - Redacta objetivos `OBJ-01..` (Específico, Medible, Alcanzable, Relevante, Temporal).
   - Define `KPI-01..` con **Línea Base**, **Meta**, **Fuente de Medición** y **Plazo**.
4. **Paso 3 · Alcance y Requisitos de Negocio (`BR-XX`):**
   - Delimita explícitamente **`Dentro del Alcance (In-Scope)`** y **`Fuera del Alcance (Out-of-Scope)`**.
   - Redacta cada `BR-01..` en lenguaje de negocio con prioridad **MoSCoW** (`Must`, `Should`, `Could`, `Won't`) y trazabilidad obligatoria a un `OBJ-XX`.
5. **Paso 4 · Restricciones, Supuestos, Dependencias y Riesgos:** Documenta restricciones (presupuestarias, legales, temporales, operativas), `SUP-01..`, `DEP-01..` y `RSK-01..` (probabilidad, impacto y mitigación).
6. **Paso 5 · Validación Mecánica Obligatoria:** Ejecuta:
   ```bash
   autopilot ciclo validar-doc brs --strict
   ```
   Asegura `0` errores antes de pasar a `/spec-conops` (E1) o `/spec-strs` (E2).

## 4. Artefactos Ejecutables para IA, Script de Creación y Presupuesto de Tokens
Además de `docs/requisitos/01-BRS.md`, esta skill genera la vista determinista para agentes en `docs/requirements/`:
- **`docs/requirements/01-business/brs.md`** + **`scope-constraints.json`** (`in_scope`, `out_of_scope` explícito para frenar *scope creep*) + **`00-governance/glossary.json`** (`code_entity`, `db_table`, `forbidden_aliases`).
- **Presupuesto de Tokens:** `~1,500–3,000` tokens (`brs.md` + `scope-constraints.json`, techo estricto `3,500`; `glossary.json` techo `1,800`).
- **Creación ejecutable:** Usa `scripts/create-brs.mjs` o `autopilot ciclo crear brs`, y audita con `autopilot ciclo tokens --strict`.

## 5. Guardrails Inquebrantables
- **Cero sesgo técnico:** Nunca incluir `CREATE TABLE`, `SELECT`, rutas `/api/...`, librerías ni nombres de servidores en `01-BRS.md`.
- **Cero `BR-XX` huérfanos:** Todo `BR-XX` debe apuntar a un `OBJ-XX` existente y alimentar posteriormente a `02-StRS.md` y `05-RTM.json`.
- Consulta la plantilla completa de 12 secciones, anti-patrones y checklist DoD en `references/brs-template-and-rules.md`.
