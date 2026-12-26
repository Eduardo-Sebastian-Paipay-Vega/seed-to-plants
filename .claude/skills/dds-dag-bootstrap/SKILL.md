---
name: dds-dag-bootstrap
description: Arranca un DDS (Spec-Driven Development) de forma determinista congelando primero el vocabulario y las fronteras y produciendo artefactos atómicos en orden estricto de dependencia (DAG) en 5 oleadas (`DOC`+`FAS` → `REQ` → `MOD`+`API` → `FN`+`UI`+`VIS` → `IA`). Aplica Filtro A0 (`[VERIFICADO]` vs `[POR VERIFICAR]`), descompone en fichas `.md` atómicas con frontmatter YAML (`dependencias`), reglas `DEBE`/`NO DEBE`, Tabla de Ambigüedad Cero, ejemplos válido/borde/inválido y esquema formal legible por máquina bajo `docs/dds/`, priorizando un corte vertical (Vertical Slice) en sistemas grandes. Asignada a `F0-PRO-10` y `F0-PRO-01` en Fase 0.
---

# `/dds-dag-bootstrap` — Arranque DDS por Dependencias (DAG en 5 Oleadas)

Evita empezar por pantallas o código cuando ya existe levantamiento previo, documentación base, entrevistas o código existente. Congela primero el **vocabulario y las fronteras**, y produce artefactos atómicos en **orden estricto de dependencia (DAG)**: de lo más estable (reglas y datos) a lo más volátil (UI e IA).

> Referencia (*progressive disclosure*):
> - [`references/ficha-atomica-template.md`](references/ficha-atomica-template.md) — plantilla canónica de ficha atómica `.md` (frontmatter YAML, `DEBE`/`NO DEBE`, Tabla de Ambigüedad Cero, ejemplos y esquema formal).

---

## 1. Las 5 Oleadas (Orden Estricto DAG)

| Oleada | Categorías | Artefactos clave | Propósito |
| :---: | :--- | :--- | :--- |
| **0** | `DOC` + `FAS` | `DOC-000` (Índice Maestro y Mapa de Módulos), `DOC-001` (Glosario Canónico, convenciones de error, seguridad base y ADRs), `FAS-001` (Gates de calidad y auditoría) | Fijar la fuente única de verdad y vocabulario único |
| **1** | `REQ` | `REQ-XXX` (actor, disparador, pre/postcondiciones, invariantes, Gherkin), `REQ-RNF-XXX` (umbrales cuantitativos duros) | Verdad de negocio verificable sin atarla a tablas ni botones |
| **2** | `MOD` + `API` | `MOD-XXX` (entidades, relaciones, índices, estados — SQL DDL/Prisma + JSON Schema + `erDiagram`), `API-XXX` (endpoints, auth, paginación, idempotencia, errores, timeouts — OpenAPI 3.x / GraphQL SDL) | Verdad estructural: persistencia y contratos de comunicación |
| **3** | `FN` + `UI` + `VIS` | `FN-XXX` (solo lógica crítica/cálculos — firma tipada + tabla de decisión), `UI-XXX` (slots, breakpoints, estados, foco — YAML Layout Spec + props TS + ASCII), `VIS-XXX` (safe areas, ratios, pesos, variantes — JSON Asset Manifest) | Lógica crítica e interfaz sin inventar campos |
| **4** | `IA` | `IA-XXX` (rol, contexto inyectado, herramientas, límites de tokens, guardrails y fallbacks — YAML Agent Contract + JSON Schema) | Agentes, RAG o clasificadores dependientes de contratos previos |

---

## 2. Matriz de Formatos Acompañantes

| Orden | Categoría | Prefijo | Qué resuelve en el DDS | Artefacto formal embebido / anexo |
| :---: | :--- | :---: | :--- | :--- |
| **0** | `documento` | `DOC` | Glosario, ADRs, índice maestro | YAML Frontmatter + Markdown GFM |
| **1** | `requerimiento` | `REQ` | Qué debe hacer el sistema y sus bordes | YAML de requisito + Gherkin (`.feature`) |
| **2** | `modelo-datos` | `MOD` | Qué datos existen y sus invariantes | SQL DDL / Prisma + JSON Schema + Mermaid ER |
| **3** | `api-contrato` | `API` | Cómo se comunican frontend, backend y terceros | OpenAPI 3.x YAML / GraphQL SDL |
| **4** | `funcion` | `FN` | Lógica compleja o algoritmos deterministas | Firma tipada + JSON Schema I/O |
| **5** | `layout-ui` | `UI` | Estructura visual, estados y reglas de pantalla | YAML Layout Spec + Interfaz TS + ASCII |
| **6** | `activo-visual` | `VIS` | Imágenes, iconos, diagramas y límites multimedia | JSON Asset Manifest |
| **7** | `ia-modulo` | `IA` | Prompts, subagentes, RAG y guardrails | YAML Agent Contract + JSON Schema |
| **8** | `fase-proceso` | `FAS` | Flujo de trabajo, roles RACI y gates QA | YAML Workflow Spec + Mermaid Flowchart |

---

## 3. Estructura de Salida en el Repositorio (`docs/dds/`)

Cada ficha declara sus dependencias en el frontmatter YAML (ej. `dependencias: ["REQ-012", "API-008"]`).

```text
docs/dds/
├── 00-gobernanza/
│   ├── doc-000-indice-maestro.md
│   ├── doc-001-glosario-canonico.md
│   └── fas-001-compuertas-calidad.md
├── 01-requerimientos/
│   ├── req-001-autenticacion-rbac.md
│   └── req-002-registro-operacion.md
├── 02-datos/
│   ├── mod-001-usuario-rol.md
│   └── mod-002-operacion.md
├── 03-contratos-api/
│   ├── api-001-auth-endpoints.md
│   └── api-002-operaciones-crud.md
├── 04-logica/
│   └── fn-001-calculo-regla-negocio.md
├── 05-ui-ux/
│   ├── ui-001-layout-principal.md
│   └── vis-001-tokens-y-activos.md
└── 06-ia-y-procesos/
    └── ia-001-agente-validacion.md
```

---

## 4. Protocolo Obligatorio de Ejecución (y Enlace en Fase 0)

- **Entrada esperada:** `docs/discovery/` (salida de `/f0-inicial`: `00-madurez-y-decisiones.md` + `01..14-*.md`), o documentación/levantamiento previo equivalente.
- **Mapeo de estados desde `/f0-inicial` (Filtro A0):**
  - `CONFIRMADO` → `[VERIFICADO]`
  - `HIPÓTESIS` / `RECOMENDACIÓN` / `P-XXX` → `[POR VERIFICAR]`
- **Ejecución dentro de `Fase 0` vs. `Fase 1` (para respetar el DAG):**
  1. **En `Fase 0` (ejecución única, antes de `F0-SUB-02`):** congelar solo **Oleada 0** (`DOC-000`, `DOC-001`, `FAS-001`) + **Filtro A0** bajo `docs/dds/00-gobernanza/`. Esto fija vocabulario único y lista `[POR VERIFICAR]` para los 4 subagentes de evidencia.
  2. **Fuera de `Fase 0` (en `Fase 1` / SDD, tras `F0-FIN-01`):** las **Oleadas 1 → 4** (`docs/dds/01..06/`) se ejecutan ya sobre el Baseline DDS aprobado (`/dds-baseline-f0/`).

1. **Filtro A0 (Auditoría de entrada):** antes de escribir una sola ficha, separar toda la información disponible en **`[VERIFICADO]`** vs **`[POR VERIFICAR]`**. Prohibido rellenar huecos ocultos con suposiciones.
2. **Descomposición atómica:** nunca meter un módulo completo en un solo `.md`. Dividir siempre en `REQ`, `MOD`, `API`, `FN`, `UI`, `VIS` e `IA` pequeños y trazables.
3. **Cada ficha cumple el estándar completo:** frontmatter YAML (`id`, `categoria`, `oleada`, `estado`, `dependencias`), reglas **`DEBE` / `NO DEBE`**, **Tabla de Ambigüedad Cero**, ejemplos **válido / borde / inválido** y **esquema formal legible por máquina**.
4. **Vertical Slice en sistemas grandes:** cerrar primero la **Oleada 0** global (`DOC-000`, `DOC-001`, `FAS-001`), y luego ejecutar **Oleadas 1 → 2 → 3** completas para el módulo más crítico (Core Domain) antes de escalar al resto.
5. **Vocabulario congelado:** ningún artefacto posterior puede renombrar conceptos fijados en `DOC-001` (ej. no mezclar `usuarioId` con `user_id`).

### Checklist Binario (`CHK-XX`)
- [ ] `CHK-01`: `DOC-000`, `DOC-001` y `FAS-001` creados y `handoff.yaml` actualizado con estado de oleada.
- [ ] `CHK-02`: Todo dato de entrada pasó por Filtro A0 (`[VERIFICADO]` / `[POR VERIFICAR]`).
- [ ] `CHK-03`: Cada ficha atómica incluye frontmatter YAML (`dependencias`), `DEBE`/`NO DEBE`, Tabla de Ambigüedad Cero, ejemplos A/B/C y esquema formal legible por máquina.
