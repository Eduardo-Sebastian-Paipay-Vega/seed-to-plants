---
name: spec-srs
description: Especificación de Requisitos de Software (SRS) bajo ISO/IEC/IEEE 29148:2018 e ISO/IEC 25010:2023. Redacta RF-XXX con RFC 2119, sintaxis EARS y BDD Gherkin, más RNF-XXX cuantificados, modelo de datos, RTM y 0 TBD críticos.
---

# `spec-srs` — Especificación de Requisitos de Software (`04-SRS.md` · Etapa `E4` · Ciclo `MESO/MICRO`)

## 1. Propósito y Estándares Aplicados
Genera y audita `docs/requisitos/04-SRS.md` bajo **ISO/IEC/IEEE 29148:2018** (reemplaza IEEE 830), **ISO/IEC 25010:2023** (9 características de calidad), **RFC 2119** (`DEBE`/`NO DEBE`/`DEBERÍA`/`PUEDE`), sintaxis **EARS** y **BDD Gherkin** (`Dado`/`Cuando`/`Entonces`).

## 2. Puentes Obligatorios con Contratos Técnicos
El `SRS` alimenta directamente la capa de contratos del toolkit:
- **Rutas y APIs:** `/routes-architect` (`routes-map.json`)
- **Base de Datos y PII/Retención:** `/db-guardian` (`DICCIONARIO_BD.md`)
- **Identidad Visual y Pantallas:** `/design-tokens-source` (`design-tokens.json`) + `/screen-spec-architect` (`SCR-XXX`) + `/screen-designer-sdd`

## 3. Procedimiento en 6 Pasos (8 Secciones Normativas)
1. **Paso 0 · Regla 1 y Regla 3:** Verifica `02-StRS.md`, `02-OpsCon.md` y (si aplica) `03-SyRS.md`. Detalla con precisión granular el incremento `ACTIVO` y marca el resto como `DIFERIDO`.
2. **Paso 1 · Introducción y Descripción General (Secciones 1–2):** Delimita `In-Scope`/`Out-of-Scope`, C4 Nivel 1, clases de usuarios, entorno y restricciones.
3. **Paso 2 · Requisitos Funcionales (`RF-XX` / `RF-XXX`, Sección 3):**
   - Agrupa por módulo con prioridad **MoSCoW** y origen (`STRS-XX` / `OPS-XX` / `SYS-XXX`).
   - Redacta usando **EARS** (*Ubicuo, Eventos, No deseado, Estado*) + **RFC 2119** (`DEBE`), reglas de negocio `RN-XX` y escenario **Gherkin** (`Dado`/`Cuando`/`Entonces`).
4. **Paso 3 · Requisitos No Funcionales (`RNF-XX` / `RNF-XXX`, Sección 4):**
   - Clasifica bajo las **9 características de ISO/IEC 25010:2023**: *Adecuación Funcional, Eficiencia de Desempeño, Compatibilidad, Capacidad de Interacción, Fiabilidad, Seguridad, Mantenibilidad, Flexibilidad, Protección (Safety)*.
   - **Prohibidos términos vagos sin métrica:** todo `RNF` debe incluir número/umbral medible y método de verificación (`Test`, `Análisis`, `Inspección`).
5. **Paso 4 · Interfaces Externas y Modelo de Datos (Secciones 5–6):** UI, APIs, HW, Comms, diagrama Mermaid ER, diccionario base, retención/PII y RPO/RTO.
6. **Paso 5 · RTM, Cero `TBD` Críticos y Validación (Secciones 7–8):**
   - Sincroniza `05-RTM.json` y verifica que no queden `[TBD-CRITICO]` abiertos antes de congelar la línea base. Ejecuta:
   ```bash
   autopilot ciclo validar-doc srs --strict
   autopilot ciclo auditar --strict
   ```

## 4. Guardrails Inquebrantables
- **Cero `RF` huérfanos:** Todo `RF` debe derivar de `STRS-XX` / `OPS-XX` (o `SYS-XXX`).
- **Singularidad y no ambigüedad:** Prohibido `"y además debe"` y adjetivos vagos sin métrica (`rápido`, `intuitivo`, `etc.`).
- Consulta la plantilla de 8 secciones, tabla EARS y catálogo ISO 25010 en `references/srs-ears-gherkin-template.md`.
