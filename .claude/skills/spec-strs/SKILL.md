---
name: spec-strs
description: Especificación de Requisitos de los Interesados (StRS) bajo ISO/IEC/IEEE 29148:2018 Cláusula 9.3, ISO 15288 e INCOSE. Modela stakeholders visibles e invisibles (STK-XX) y necesidades STRS-XX con Medidas de Efectividad (MoE) cuantificables.
---

# `spec-strs` — Especificación de Requisitos de los Interesados (`02-StRS.md` · Etapa `E2` · Ciclo `MESO`)

## 1. Propósito y Puente Normativo
Genera y valida `docs/requisitos/02-StRS.md` bajo **ISO/IEC/IEEE 29148:2018 Cláusula 9.3**, **ISO/IEC/IEEE 15288:2023**, **INCOSE (`MoE`)** y **BABOK v3**.
Actúa como puente en **lenguaje de dominio** (libre de soluciones técnicas prematuras) entre el `BRS` (`BR-XX` / `OBJ-XX`) y la ingeniería del sistema (`SyRS` / `SRS`), integrándose directamente con `/generador-requerimientos-csv` (`01_informacion_adicional.csv`, `02_catalogo_requerimientos.csv`, `03_criterios_aceptacion.csv`).

## 2. Matriz RACI
- **R:** Business Analyst / Requirements Engineer (`/spec-strs`).
- **A:** Product Owner / Sponsor de Dominio.
- **C:** Stakeholders directos e **"invisibles"** (Operaciones, Soporte N1/N2, Seguridad/AppSec, Auditores, Reguladores, Mantenimiento).
- **I:** Arquitectura, Desarrollo y QA (`UAT`).

## 3. Procedimiento en 5 Pasos
1. **Paso 0 · Contexto:** Lee `01-BRS.md`, `01-ConOps.md` y, si existe, `docs/requerimientos/01_informacion_adicional.csv`.
2. **Paso 1 · Catálogo de Stakeholders (`STK-XX`, incluyendo invisibles):** Registra cada rol/entidad con su categoría, nivel de participación y objetivo general.
3. **Paso 2 · Entorno Operacional, Regulatorio y Supuestos:** Documenta restricciones `REST-01..`, normas legales y condiciones de uso real.
4. **Paso 3 · Redacción de Necesidades (`STRS-XX`) en 7 Categorías + `MoE` Obligatorio:**
   - Categorías: *Operacional, Interacción/Usabilidad, Entorno/Despliegue, Ciclo de Vida, Regulatorio/Legal, Calidad de Servicio, Restricciones*.
   - Todo `STRS-XX` **DEBE** incluir una **Medida de Efectividad (`MoE`) cuantificable** (ej. *"95% de solicitantes completan el registro en <= 3 min sin asistencia"*), su `STK-XX` y su enlace a `BR-XX` / `OBJ-XX`.
5. **Paso 4 · Auditoría de los 8 Atributos ISO 29148 y Validación CLI:**
   Verifica que cada requisito sea *Necesario, Apropiado, No ambiguo, Completo, Singular, Viable, Verificable y Correcto*, y ejecuta:
   ```bash
   seed ciclo validar-doc strs --strict
   ```

## 4. Artefactos Ejecutables para IA, Script de Creación y Presupuesto de Tokens
Además de `docs/requisitos/02-StRS.md`, esta skill genera en `docs/requirements/02-operational/`:
- **`stakeholders.csv`** (RFC 4180 canónico de 7 columnas: `stakeholder_id,role_code,name,category,interest_level,influence_level,acceptance_criteria`) + **`strs-rules.md`** (reglas regulatorias y de dominio por perfil).
- **Presupuesto de Tokens:** `~1,200–2,500` tokens conjuntos (techo estricto `2,800`).
- **Creación ejecutable:** Usa `scripts/create-strs.mjs` o `seed ciclo crear strs`.

## 5. Guardrails Inquebrantables
- **Prohibida la arquitectura técnica prematura:** Nunca imponer tablas SQL, endpoints ni frameworks en `02-StRS.md`.
- **Cero `STRS-XX` sin `MoE`:** Toda necesidad debe declarar cómo medir su éxito en lenguaje operativo.
- Consulta la plantilla de 7 bloques, lista de stakeholders invisibles y matriz de trazabilidad en `references/strs-iso29148-template.md`.
