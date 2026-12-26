# 🧭 Mapa Maestro de Capas y Submódulos (`L0`–`L5`)

> **Fuente única de verdad (AR-05):** Generado 1:1 desde [`skills-hierarchy.json`](../skills-hierarchy.json) (`taxonomyVersion: 1.0.0`).  
> **Cobertura exacta:** **59 skills propias** · **6 Capas (`L0`–`L5`)** · **19 Submódulos (`L0.1`–`L5.4`)** · **25 skills externas Cloudflare** · **2 librerías SDD read-only** (`spec-kit`, `openspec`).  
> **Nota de línea base P00:** `node tests/verify-toolkit.mjs` (`task-39`) → **`237 aprobadas, 0 fallidas`** previo a este reordenamiento taxonómico.  
> **Nota de conteo de submódulos:** El encabezado original del PEF estimaba `15`, mientras que la matriz aprobada `L0.1`–`L5.4` contiene exactamente **`19` submódulos** (`2+3+3+2+5+4`).

---

## 1. 🏛️ Tabla Maestra de Capas y Submódulos

| Capa | Submódulo | Nombre del Submódulo | Skills Propias | Dependencias Externas Read-Only | Conteo |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **`L0`** · Kernel y Orquestación | `L0.1` | Bootstrap y Configuración | `iniciar-toolkit` | — | 1 |
| **`L0`** · Kernel y Orquestación | `L0.2` | Orquestador Táctico y SDD | `pt` | `external/spec-kit`, `external/openspec` | 1 |
| **`L1`** · Estrategia y Especificación | `L1.1` | Onboarding y Planificación | `repo-playbook`, `crear-plan-maestro` | — | 2 |
| **`L1`** · Estrategia y Especificación | `L1.2` | Cadena Normativa ISO 29148 | `spec-brs`, `spec-conops`, `spec-opscon`, `spec-strs`, `spec-syrs`, `spec-srs` | — | 6 |
| **`L1`** · Estrategia y Especificación | `L1.3` | Catálogos y Entregables Req. | `generador-requerimientos-csv`, `spec-deliverables-docx` | — | 2 |
| **`L2`** · Contratos, Datos e Infra | `L2.1` | Arquitectura de Rutas | `routes-architect` | — | 1 |
| **`L2`** · Contratos, Datos e Infra | `L2.2` | Gobernanza y Soporte BD | `db-guardian`, `support-db`, `diccionario-datos` | — | 3 |
| **`L2`** · Contratos, Datos e Infra | `L2.3` | Infraestructura y Cloud | `infra-as-is-to-be`, `cl-flare` | `external/cloudflare-skills (25 skills read-only)` | 2 |
| **`L3`** · Sistema de Diseño (D0–D6) | `L3.1` | Pipeline de Diseño D0–D5 | `design-tokens-source`, `design-discovery`, `dark-theme-architect`, `component-token-mapper`, `design-system-docs`, `design-orchestrator` | — | 6 |
| **`L3`** · Sistema de Diseño (D0–D6) | `L3.2` | Migración de Tokens D6 | `token-codemod` | — | 1 |
| **`L4`** · Construcción de Producto | `L4.1` | Ingeniería Backend | `backend-architect` | — | 1 |
| **`L4`** · Construcción de Producto | `L4.2` | Pipeline SDD Pantallas UI | `screen-spec-architect`, `screen-designer-sdd`, `screen-builder-sdd` | — | 3 |
| **`L4`** · Construcción de Producto | `L4.3` | Especialistas UI y Motion | `system-state-screens`, `enterprise-sidebar`, `motion-design-engineer`, `frontend-standards`, `frontend-review` | — | 5 |
| **`L4`** · Construcción de Producto | `L4.4` | Micro-Patrones UI | `responsividad`, `mejorar-vista-fija`, `tabla-orden-dinamico`, `resaltar-fila-abierta` | — | 4 |
| **`L4`** · Construcción de Producto | `L4.5` | Web Pública, Landing y SEO | `website-landing-cloner`, `landing-design-guardian`, `busqueda`, `landing-page-optimization-engineering`, `landing-uniformizar`, `landing-recopilar`, `landing-auditar`, `landing-aplicar`, `landing-verificar`, `landing-actualizar` | — | 10 |
| **`L5`** · Calidad, Gobierno y Ops | `L5.1` | Seguridad, QA y Anti-Mock | `appsec-engineering`, `engineering-qa`, `mock-free-audit` | — | 3 |
| **`L5`** · Calidad, Gobierno y Ops | `L5.2` | Gobierno de Cambios y Contexto | `change-governance`, `actualizar-contexto` | — | 2 |
| **`L5`** · Calidad, Gobierno y Ops | `L5.3` | Documentación y Reportes | `crear-guia-tecnica`, `crear-manual-usuario`, `reporte-semanal-resumen` | — | 3 |
| **`L5`** · Calidad, Gobierno y Ops | `L5.4` | Git y Operaciones Staging | `resolver-conflicto-merge`, `update-main-staging`, `diagnostico-staging` | — | 3 |
| **Total** | **19 submódulos** | **Ecosistema Completo** | **59 skills propias** | **25 CF + 2 SDD** | **59** |

---

## 2. 🗺️ Diagrama Maestro de Capas, Submódulos y Flujo de Orquestación

```mermaid
flowchart TD
    subgraph L0["L0 · Kernel y Orquestación (2)"]
        L01["L0.1 · Bootstrap y Configuración<br/>iniciar-toolkit"]
        L02["L0.2 · Orquestador Táctico y SDD<br/>pt"]
        EXT_SDD["external/spec-kit + external/openspec<br/>(2 libs SDD read-only)"]
        L02 -.-> EXT_SDD
    end

    subgraph L1["L1 · Estrategia y Especificación (10)"]
        L11["L1.1 · Onboarding y Planificación (2)<br/>repo-playbook · crear-plan-maestro"]
        L12["L1.2 · Cadena Normativa ISO 29148 (6)<br/>spec-brs · spec-conops · spec-strs<br/>spec-opscon · spec-syrs · spec-srs"]
        L13["L1.3 · Catálogos y Entregables Req. (2)<br/>generador-requerimientos-csv · spec-deliverables-docx"]
    end

    subgraph L2["L2 · Contratos, Datos e Infra (6)"]
        L21["L2.1 · Arquitectura de Rutas (1)<br/>routes-architect"]
        L22["L2.2 · Gobernanza y Soporte BD (3)<br/>db-guardian · support-db · diccionario-datos"]
        L23["L2.3 · Infraestructura y Cloud (2)<br/>infra-as-is-to-be · cl-flare"]
        EXT_CF["external/cloudflare-skills<br/>(25 skills read-only)"]
        L23 -.-> EXT_CF
    end

    subgraph L3["L3 · Sistema de Diseño D0–D6 (7)"]
        L31["L3.1 · Pipeline de Diseño D0–D5 (6)<br/>design-orchestrator · design-discovery<br/>design-tokens-source · dark-theme-architect<br/>component-token-mapper · design-system-docs"]
        L32["L3.2 · Migración de Tokens D6 (1)<br/>token-codemod"]
    end

    subgraph L4["L4 · Construcción de Producto (23)"]
        L41["L4.1 · Ingeniería Backend (1)<br/>backend-architect"]
        L42["L4.2 · Pipeline SDD Pantallas UI (3)<br/>screen-spec-architect · screen-designer-sdd · screen-builder-sdd"]
        L43["L4.3 · Especialistas UI y Motion (5)<br/>enterprise-sidebar · system-state-screens<br/>motion-design-engineer · frontend-standards · frontend-review"]
        L44["L4.4 · Micro-Patrones UI (4)<br/>responsividad · mejorar-vista-fija<br/>resaltar-fila-abierta · tabla-orden-dinamico"]
        L45["L4.5 · Web Pública, Landing y SEO (10)<br/>Core (4): landing-design-guardian · website-landing-cloner<br/>busqueda · landing-page-optimization-engineering<br/>Wrappers (6): landing-recopilar · auditar · aplicar<br/>verificar · actualizar · uniformizar"]
    end

    subgraph L5["L5 · Calidad, Gobierno y Ops (11)"]
        L51["L5.1 · Seguridad, QA y Anti-Mock (3)<br/>appsec-engineering · engineering-qa · mock-free-audit"]
        L52["L5.2 · Gobierno de Cambios y Contexto (2)<br/>change-governance · actualizar-contexto"]
        L53["L5.3 · Documentación y Reportes (3)<br/>crear-guia-tecnica · crear-manual-usuario · reporte-semanal-resumen"]
        L54["L5.4 · Git y Operaciones Staging (3)<br/>resolver-conflicto-merge · update-main-staging · diagnostico-staging"]
    end

    L0 --> L1
    L1 --> L2
    L1 --> L3
    L2 --> L4
    L3 --> L4
    L4 --> L5
    L5 -.->|"Retroalimentación / Siguiente Iteración"| L02
```

---

## 3. 📑 Inventario Completo Etiquetado (59 Skills Propias)

| # | Skill | Capa | Submódulo | Etapa ISO | Ciclo | Tier | Etiquetas (`tags`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | `iniciar-toolkit` | `L0` | `L0.1` | `E0` | TRANSVERSAL | `core` | `l0`, `l0.1`, `core`, `e0`, `transversal` |
| 2 | `pt` | `L0` | `L0.2` | `E0` | TRANSVERSAL | `core` | `l0`, `l0.2`, `core`, `e0`, `transversal`, `orchestrator-sdd` |
| 3 | `crear-plan-maestro` | `L1` | `L1.1` | `E1` | MACRO | `core` | `l1`, `l1.1`, `core`, `e1`, `macro` |
| 4 | `repo-playbook` | `L1` | `L1.1` | `E1` | MACRO | `core` | `l1`, `l1.1`, `core`, `e1`, `macro` |
| 5 | `spec-brs` | `L1` | `L1.2` | `E1` | MACRO | `core` | `l1`, `l1.2`, `core`, `e1`, `macro`, `iso-29148` |
| 6 | `spec-conops` | `L1` | `L1.2` | `E1` | MACRO | `core` | `l1`, `l1.2`, `core`, `e1`, `macro`, `iso-29148` |
| 7 | `spec-opscon` | `L1` | `L1.2` | `E2` | MESO | `core` | `l1`, `l1.2`, `core`, `e2`, `meso`, `iso-29148` |
| 8 | `spec-srs` | `L1` | `L1.2` | `E4` | MESO | `core` | `l1`, `l1.2`, `core`, `e4`, `meso`, `iso-29148` |
| 9 | `spec-strs` | `L1` | `L1.2` | `E2` | MESO | `core` | `l1`, `l1.2`, `core`, `e2`, `meso`, `iso-29148` |
| 10 | `spec-syrs` | `L1` | `L1.2` | `E3` | MACRO | `core` | `l1`, `l1.2`, `core`, `e3`, `macro`, `iso-29148` |
| 11 | `generador-requerimientos-csv` | `L1` | `L1.3` | `E2` | MESO | `core` | `l1`, `l1.3`, `core`, `e2`, `meso` |
| 12 | `spec-deliverables-docx` | `L1` | `L1.3` | `E6` | MESO | `core` | `l1`, `l1.3`, `core`, `e6`, `meso`, `docx-export` |
| 13 | `routes-architect` | `L2` | `L2.1` | `E4` | MESO | `core` | `l2`, `l2.1`, `core`, `e4`, `meso` |
| 14 | `db-guardian` | `L2` | `L2.2` | `E4` | MESO | `core` | `l2`, `l2.2`, `core`, `e4`, `meso` |
| 15 | `diccionario-datos` | `L2` | `L2.2` | `E4` | MESO | `specialist` | `l2`, `l2.2`, `specialist`, `e4`, `meso` |
| 16 | `support-db` | `L2` | `L2.2` | `E4` | MESO | `specialist` | `l2`, `l2.2`, `specialist`, `e4`, `meso` |
| 17 | `cl-flare` | `L2` | `L2.3` | `E3` | MACRO | `core` | `l2`, `l2.3`, `core`, `e3`, `macro`, `orchestrator-cloudflare` |
| 18 | `infra-as-is-to-be` | `L2` | `L2.3` | `E3` | MACRO | `core` | `l2`, `l2.3`, `core`, `e3`, `macro` |
| 19 | `component-token-mapper` | `L3` | `L3.1` | `E4` | MESO | `core` | `l3`, `l3.1`, `core`, `e4`, `meso`, `design-layer` |
| 20 | `dark-theme-architect` | `L3` | `L3.1` | `E4` | MESO | `specialist` | `l3`, `l3.1`, `specialist`, `e4`, `meso`, `design-layer` |
| 21 | `design-discovery` | `L3` | `L3.1` | `E4` | MESO | `specialist` | `l3`, `l3.1`, `specialist`, `e4`, `meso`, `design-layer` |
| 22 | `design-orchestrator` | `L3` | `L3.1` | `E4` | MESO | `core` | `l3`, `l3.1`, `core`, `e4`, `meso`, `design-layer` |
| 23 | `design-system-docs` | `L3` | `L3.1` | `E4` | MESO | `specialist` | `l3`, `l3.1`, `specialist`, `e4`, `meso`, `design-layer` |
| 24 | `design-tokens-source` | `L3` | `L3.1` | `E4` | MESO | `core` | `l3`, `l3.1`, `core`, `e4`, `meso`, `design-layer` |
| 25 | `token-codemod` | `L3` | `L3.2` | `E6` | MICRO | `core` | `l3`, `l3.2`, `core`, `e6`, `micro`, `design-layer` |
| 26 | `backend-architect` | `L4` | `L4.1` | `E6` | MICRO | `core` | `l4`, `l4.1`, `core`, `e6`, `micro` |
| 27 | `screen-builder-sdd` | `L4` | `L4.2` | `E6` | MICRO | `core` | `l4`, `l4.2`, `core`, `e6`, `micro` |
| 28 | `screen-designer-sdd` | `L4` | `L4.2` | `E4` | MESO | `core` | `l4`, `l4.2`, `core`, `e4`, `meso` |
| 29 | `screen-spec-architect` | `L4` | `L4.2` | `E2` | MESO | `core` | `l4`, `l4.2`, `core`, `e2`, `meso` |
| 30 | `enterprise-sidebar` | `L4` | `L4.3` | `E6` | MICRO | `specialist` | `l4`, `l4.3`, `specialist`, `e6`, `micro` |
| 31 | `frontend-review` | `L4` | `L4.3` | `E6` | MICRO | `specialist` | `l4`, `l4.3`, `specialist`, `e6`, `micro` |
| 32 | `frontend-standards` | `L4` | `L4.3` | `E6` | MICRO | `specialist` | `l4`, `l4.3`, `specialist`, `e6`, `micro` |
| 33 | `motion-design-engineer` | `L4` | `L4.3` | `E6` | MICRO | `specialist` | `l4`, `l4.3`, `specialist`, `e6`, `micro` |
| 34 | `system-state-screens` | `L4` | `L4.3` | `E6` | MICRO | `core` | `l4`, `l4.3`, `core`, `e6`, `micro` |
| 35 | `mejorar-vista-fija` | `L4` | `L4.4` | `E6` | MICRO | `micro-pattern` | `l4`, `l4.4`, `micro-pattern`, `e6`, `micro` |
| 36 | `resaltar-fila-abierta` | `L4` | `L4.4` | `E6` | MICRO | `micro-pattern` | `l4`, `l4.4`, `micro-pattern`, `e6`, `micro` |
| 37 | `responsividad` | `L4` | `L4.4` | `E6` | MICRO | `micro-pattern` | `l4`, `l4.4`, `micro-pattern`, `e6`, `micro` |
| 38 | `tabla-orden-dinamico` | `L4` | `L4.4` | `E6` | MICRO | `micro-pattern` | `l4`, `l4.4`, `micro-pattern`, `e6`, `micro` |
| 39 | `busqueda` | `L4` | `L4.5` | `E6` | MESO | `core` | `l4`, `l4.5`, `core`, `e6`, `meso` |
| 40 | `landing-actualizar` | `L4` | `L4.5` | `E6` | MICRO | `wrapper` | `l4`, `l4.5`, `wrapper`, `e6`, `micro`, `wrapper-landing` |
| 41 | `landing-aplicar` | `L4` | `L4.5` | `E6` | MICRO | `wrapper` | `l4`, `l4.5`, `wrapper`, `e6`, `micro`, `wrapper-landing` |
| 42 | `landing-auditar` | `L4` | `L4.5` | `E6` | MICRO | `wrapper` | `l4`, `l4.5`, `wrapper`, `e6`, `micro`, `wrapper-landing` |
| 43 | `landing-design-guardian` | `L4` | `L4.5` | `E6` | MESO | `core` | `l4`, `l4.5`, `core`, `e6`, `meso` |
| 44 | `landing-page-optimization-engineering` | `L4` | `L4.5` | `E6` | MESO | `core` | `l4`, `l4.5`, `core`, `e6`, `meso` |
| 45 | `landing-recopilar` | `L4` | `L4.5` | `E6` | MICRO | `wrapper` | `l4`, `l4.5`, `wrapper`, `e6`, `micro`, `wrapper-landing` |
| 46 | `landing-uniformizar` | `L4` | `L4.5` | `E6` | MICRO | `wrapper` | `l4`, `l4.5`, `wrapper`, `e6`, `micro`, `wrapper-landing` |
| 47 | `landing-verificar` | `L4` | `L4.5` | `E6` | MICRO | `wrapper` | `l4`, `l4.5`, `wrapper`, `e6`, `micro`, `wrapper-landing` |
| 48 | `website-landing-cloner` | `L4` | `L4.5` | `E6` | MESO | `core` | `l4`, `l4.5`, `core`, `e6`, `meso` |
| 49 | `appsec-engineering` | `L5` | `L5.1` | `E5` | MESO | `core` | `l5`, `l5.1`, `core`, `e5`, `meso` |
| 50 | `engineering-qa` | `L5` | `L5.1` | `E5` | MESO | `core` | `l5`, `l5.1`, `core`, `e5`, `meso` |
| 51 | `mock-free-audit` | `L5` | `L5.1` | `E5` | MICRO | `core` | `l5`, `l5.1`, `core`, `e5`, `micro` |
| 52 | `actualizar-contexto` | `L5` | `L5.2` | `E7` | MICRO | `core` | `l5`, `l5.2`, `core`, `e7`, `micro` |
| 53 | `change-governance` | `L5` | `L5.2` | `E7` | MICRO | `core` | `l5`, `l5.2`, `core`, `e7`, `micro` |
| 54 | `crear-guia-tecnica` | `L5` | `L5.3` | `E7` | MESO | `specialist` | `l5`, `l5.3`, `specialist`, `e7`, `meso` |
| 55 | `crear-manual-usuario` | `L5` | `L5.3` | `E7` | MESO | `specialist` | `l5`, `l5.3`, `specialist`, `e7`, `meso` |
| 56 | `reporte-semanal-resumen` | `L5` | `L5.3` | `E7` | MICRO | `specialist` | `l5`, `l5.3`, `specialist`, `e7`, `micro` |
| 57 | `diagnostico-staging` | `L5` | `L5.4` | `E7` | MICRO | `specialist` | `l5`, `l5.4`, `specialist`, `e7`, `micro` |
| 58 | `resolver-conflicto-merge` | `L5` | `L5.4` | `E7` | MICRO | `specialist` | `l5`, `l5.4`, `specialist`, `e7`, `micro` |
| 59 | `update-main-staging` | `L5` | `L5.4` | `E7` | MESO | `specialist` | `l5`, `l5.4`, `specialist`, `e7`, `meso` |

---

## 4. ☁️ Dependencias Externas Read-Only (Separadas de las 59 Propias · AR-04)

### 4.1 `external/cloudflare-skills` — 25 skills (vinculadas a `L2.3 · cl-flare`)

`agents-sdk` · `artifacts` · `basin` · `cf-cli` · `cloudflare` · `cloudflare-app-bootstrap` · `cloudflare-email-service` · `cloudflare-one` · `cloudflare-one-migrations` · `durable-objects` · `flagship` · `frameworks-on-cloudflare` · `gateway-workers` · `k2` · `nextjs-on-cloudflare` · `programmable-flow-protection` · `sandbox-migrate-to-next` · `sandbox-next` · `sandbox-stable` · `turnstile-spin` · `web-perf` · `workers-best-practices` · `workers-development` · `workers-profiling` · `wrangler`

### 4.2 Librerías SDD Read-Only — 2 repos (vinculadas a `L0.2 · pt`)

- `external/spec-kit` — Plantillas SDD Greenfield (`constitution`, `spec`, `plan`, `tasks`, `checklist`).
- `external/openspec` — Plantillas SDD Brownfield (`proposal`, `spec` delta, `design`, `tasks`).

---

## 5. 🔗 Ejes Ortogonales Preservados (AR-07)

La taxonomía funcional **`L0`–`L5`** no reemplaza ni elimina los ejes históricos de **`skills-hierarchy.json`**:

- **`stage` (`E0`–`E7`):** secuencia normativa ISO/IEC/IEEE 29148:2018 · 15288:2023 · 25010:2023.
- **`cycle` (`TRANSVERSAL` / `MACRO` / `MESO` / `MICRO`):** cadencia operativa.
- **`tier` (`core` / `specialist` / `micro-pattern` / `wrapper`):** nivel de madurez/rol técnico.

Para el grafo detallado de referencias cruzadas padre ↔ hija dentro de `SKILL.md`, ver [`MAPA_TOTAL_DEPENDENCIAS_SKILLS.md`](MAPA_TOTAL_DEPENDENCIAS_SKILLS.md).
