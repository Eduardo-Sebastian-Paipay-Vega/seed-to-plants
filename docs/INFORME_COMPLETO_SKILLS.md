# Informe Completo del Ecosistema de Skills — Seed to Plants

> **Generado:** 2026-12-20  
> **Fuentes verificadas:** [`skills-hierarchy.json`](../skills-hierarchy.json), [`docs/ARQUITECTURA_Y_FLUJO_SKILLS.md`](ARQUITECTURA_Y_FLUJO_SKILLS.md), [`docs/arquitectura/CAPA_DE_DISENO.md`](arquitectura/CAPA_DE_DISENO.md), [`scripts/seed.mjs`](../scripts/seed.mjs) y los `59` archivos `SKILL.md` en `.claude/skills/`.

---

## 1. Resumen Ejecutivo e Inventario Total

El ecosistema actual está compuesto por **96 piezas** organizadas en 4 bloques:

| Bloque | Ubicación | Cantidad | Naturaleza |
| :--- | :--- | :---: | :--- |
| **Skills Propias del Toolkit** | `.claude/skills/` | **59** | Núcleo operativo (`28` Core, `19` Especialistas, `4` Micro-patrones UI, `6` Wrappers `landing-*`, `2` Core de ciclo ISO/DOCX — ver desglose por `tier` en `skills-hierarchy.json`). |
| **Skills Externas Cloudflare** | `external/cloudflare-skills/skills/` | **25** | Submódulo oficial *read-only* orquestado por `/cl-flare`. |
| **Librerías SDD Externas** | `external/spec-kit`, `external/openspec` | **2** | Plantillas *read-only* consumidas por `/pt` (`#plan` / `#auto`). |
| **Skills Globales Adicionales** | `C:\Users\HP\.gemini\config\skills\` | **10** | Complementos globales instalados fuera del repo maestro (`director-de-arte`, `framer-motion`, `graphify`, `multimodal-requirements-analysis`, `next-themes`, `primeng`, `radix-ui`, `sdd-authoring`, `security`, `shadcn-ui`). |

> **Nota de inventario:** `README.md` menciona `24` skills externas de Cloudflare, pero la inspección directa de `external/cloudflare-skills/skills/` confirma **25** carpetas instalables.

---

## 2. Arquitectura por Capas y Ciclos

El toolkit organiza sus **59 skills propias** bajo **dos vistas complementarias** (una normativa ISO y otra operativa de ejecución) más una **sub-arquitectura especializada de Diseño (`D0–D7`)**:

### 2.1 Vista Normativa ISO/IEC/IEEE 29148 + 15288 + 25010 (`E0–E7`)

Opera en **3 velocidades de ciclo**:
* **MACRO** (inicio de proyecto y cierres de fase): `00-GLOSARIO.md`, `01-BRS.md`, `01-ConOps.md`, `03-SyRS.md`.
* **MESO** (cada incremento funcional de 4–8 semanas): `02-StRS.md`, `02-OpsCon.md`, `04-SRS.md`, `05-RTM.json`, `baselines/baseline-<INC>.json`.
* **MICRO** (cada sprint de 1–2 semanas o solicitud de cambio): criterios Gherkin, Delta SRS, `05-RTM.json`, `CHG-XXXX`, `CHANGELOG_INTERNO.md`.

| Etapa | Nombre | Ciclo | Skills asignadas (`skills-hierarchy.json`) |
| :---: | :--- | :---: | :--- |
| **E0** | Orquestación y Contexto Transversal | `TRANSVERSAL` | `pt`, `iniciar-toolkit` |
| **E1** | Estrategia y Operación Global | `MACRO` | `spec-brs`, `spec-conops`, `repo-playbook`, `crear-plan-maestro` |
| **E2** | Necesidades y Escenarios de Uso | `MESO` | `spec-opscon`, `spec-strs`, `generador-requerimientos-csv`, `screen-spec-architect` |
| **E3** | Sistema Integrado (opcional en SW puro) | `MACRO` | `spec-syrs`, `infra-as-is-to-be`, `cl-flare` |
| **E4** | Requisitos SW, Calidad ISO 25010 y Contratos | `MESO` | `spec-srs`, `routes-architect`, `db-guardian`, `support-db`, `diccionario-datos`, `design-tokens-source`, `design-discovery`, `dark-theme-architect`, `component-token-mapper`, `design-system-docs`, `design-orchestrator`, `screen-designer-sdd` |
| **E5** | Trazabilidad Bidireccional e Inspección | `MESO` / `MICRO` | `appsec-engineering`, `engineering-qa`, `mock-free-audit` |
| **E6** | Línea Base y Construcción Controlada | `MESO` / `MICRO` | `spec-deliverables-docx`, `backend-architect`, `screen-builder-sdd`, `token-codemod`, `system-state-screens`, `enterprise-sidebar`, `motion-design-engineer`, `frontend-standards`, `frontend-review`, `responsividad`, `mejorar-vista-fija`, `tabla-orden-dinamico`, `resaltar-fila-abierta`, `website-landing-cloner`, `landing-design-guardian`, `busqueda`, `landing-page-optimization-engineering`, `landing-uniformizar`, `landing-recopilar`, `landing-auditar`, `landing-aplicar`, `landing-verificar`, `landing-actualizar` |
| **E7** | Bucle Cíclico, Evolución y Despliegue | `MICRO` / `MESO` | `change-governance`, `actualizar-contexto`, `crear-guia-tecnica`, `crear-manual-usuario`, `reporte-semanal-resumen`, `resolver-conflicto-merge`, `update-main-staging`, `diagnostico-staging` |

### 2.2 Vista Operativa por Capas de Ejecución (`Capa 0 – Capa 5`)

```mermaid
flowchart TD
    C0["CAPA 0 · Arranque y Requisitos<br/>/pt → /repo-playbook → /iniciar-toolkit → /spec-* → /crear-plan-maestro → /generador-requerimientos-csv"]
    C1["CAPA 1 · Contratos Únicos<br/>/routes-architect · /db-guardian (+ support-db, diccionario-datos) · /design-tokens-source"]
    C2["CAPA 2 · Planificación SDD y Diseño<br/>/pt #plan (spec-kit | openspec) → /screen-spec-architect → /screen-designer-sdd"]
    C3["CAPA 3 · Construcción Real<br/>Backend: /backend-architect | Frontend: /screen-builder-sdd + UI | Público: /website-landing-cloner / /landing-design-guardian → /busqueda → /landing-page-optimization-engineering"]
    C4["CAPA 4 · Calidad, Seguridad e Infra<br/>seed pt gate --strict (/backend-architect + /appsec-engineering + /engineering-qa + /mock-free-audit) + /frontend-review → /infra-as-is-to-be → /cl-flare | GCP"]
    C5["CAPA 5 · Cierre Documental<br/>/change-governance → /actualizar-contexto → /crear-guia-tecnica → /crear-manual-usuario + /reporte-semanal-resumen"]

    C0 -->|"Gate C0"| C1 -->|"Gate C1"| C2 -->|"Gate C2"| C3 -->|"Gate C3"| C4 -->|"Gate C4"| C5
    C5 -.->|"Nueva iteración / Propagación RTM"| C0
```

### 2.3 Sub-capas de la Capa de Diseño (`D0–D7`)

Definida en [`docs/arquitectura/CAPA_DE_DISENO.md`](arquitectura/CAPA_DE_DISENO.md):

| Sub-capa | Skill | Comando `seed` | Función |
| :---: | :--- | :--- | :--- |
| **D0** | `design-orchestrator` | `seed rediseno` | Orquesta el rediseño completo con estado (`redesign-state.json`) y puertas humanas (`D3`, `D4`, `D6`). |
| **D1** | `design-discovery` | `seed descubrir-diseno` | Inventario read-only de stack, mecanismo de tema y deuda visual (`discovery.json`). |
| **D2** | `design-tokens-source` | `seed tokens` | Fuente única de tokens v2 claro/oscuro (`design-tokens.json`, `design-tokens.generated.css`) + WCAG 2.2 AA. |
| **D3** | `dark-theme-architect` | `seed tema-oscuro` | Diagnóstico (`DT-001..DT-012`), propuesta y aplicación controlada de `schemes.dark`. |
| **D4** | `component-token-mapper` | `seed parametrizar` | Mapeo 3 niveles (primitivo → semántico → componente) y adaptadores (PrimeNG, Tailwind/shadcn, Material M3, MUI). |
| **D5** | `design-system-docs` | `seed docs-diseno` | Documentación para humanos (`DESIGN_SYSTEM.md`), para IA (`DESIGN_RULES_AI.md`) y `theme-preview.html` con hash SHA-256. |
| **D6** | `token-codemod` | `seed migrar-tokens` | Escaneo, plan, parches `.diff` y sustitución controlada (`--approved`) de valores fijos por tokens. |
| **D7** | `design-orchestrator` + `frontend-review` | `seed rediseno verificar` | Verificación final sin fugas de hex ni regresiones visuales. |

---

## 3. Dependencias Padre → Hija (Qué Skill Activa a Qué Otras)

### 3.1 Diagrama de Orquestación Padre → Hija

```mermaid
flowchart LR
    PT["👑 /pt (Padre Universal)"]
    IT["🌱 /iniciar-toolkit (Padre Contexto)"]
    DO["🎨 /design-orchestrator (Padre Diseño D0)"]
    SSA["📐 /screen-spec-architect (Padre SDD #1)"]
    SDS["🖌️ /screen-designer-sdd (Padre SDD #2)"]
    SBS["🧱 /screen-builder-sdd (Padre SDD #3)"]
    DBG["🗄️ /db-guardian (Padre BD)"]
    LDG["🛡️ /landing-design-guardian (Padre Landing)"]
    CF["☁️ /cl-flare (Padre Cloudflare)"]
    UMS["🚀 /update-main-staging (Padre GCP)"]
    CHG["📋 /change-governance (Padre Cierre)"]

    PT -->|"Greenfield"| IT
    PT -->|"Brownfield"| RP["/repo-playbook"]
    PT -->|"Plan SDD"| EXT["spec-kit / openspec"]
    PT -->|"Gate --strict"| GATE["backend-architect + appsec-engineering + engineering-qa + mock-free-audit"]
    PT -->|"Despacho por dominio"| SSA & DBG & RA["/routes-architect"] & DTS["/design-tokens-source"] & CF & CHG

    IT -->|"toolkit.config.json"| PM["/crear-plan-maestro"] & DTS & RA & DBG

    DO --> D1["design-discovery"] --> DTS --> D3["dark-theme-architect"] --> D4["component-token-mapper"] --> D5["design-system-docs"] & D6["token-codemod"] --> SBS & FR["/frontend-review"]

    SSA -->|"SCR-XXX"| SDS -->|"00_relacional + 01_frontend"| SBS
    SBS -.->|"consume"| SSS["system-state-screens"] & ES["enterprise-sidebar"] & MP["4 Micro-patrones UI"] & FR
    SSS -.->|"animaciones"| MDES["motion-design-engineer"]

    DBG -.->|"apoyo ORM/Word"| SDB["support-db"] & DD["diccionario-datos"]

    LDG -->|"6 subcomandos"| L6["landing-recopilar / auditar / aplicar / verificar / actualizar / uniformizar"]
    WLC["website-landing-cloner"] -->|"TOKENS.json"| DTS
    LDG --> BUS["/busqueda"] --> LPO["/landing-page-optimization-engineering"]

    CF -->|"orquesta"| CF25["25 Skills Cloudflare"]
    UMS -->|"diagnostica"| DS["diagnostico-staging"]

    CHG -->|"dispara"| ACT["/actualizar-contexto"] --> GT["/crear-guia-tecnica"] --> MU["/crear-manual-usuario"]
```

### 3.2 Tabla Maestra de Skills Padre (Orquestadoras) y sus Hijas

| Skill Padre | Skills Hijas que Activa / Coordina | Contrato / Artefacto de Activación |
| :--- | :--- | :--- |
| **`pt`** | Todas las Core (`iniciar-toolkit`, `repo-playbook`, `spec-*`, `crear-plan-maestro`, `generador-requerimientos-csv`, `routes-architect`, `db-guardian`, `design-tokens-source`, `screen-spec-architect`, `screen-designer-sdd`, `screen-builder-sdd`, `backend-architect`, `appsec-engineering`, `engineering-qa`, `mock-free-audit`, `infra-as-is-to-be`, `cl-flare`, `busqueda`, `change-governance`, `actualizar-contexto`) + `external/spec-kit` y `external/openspec` | Prompt de 12 parámetros, `docs/pt/loop-state.json`, `seed pt gate --strict`, `tasks.md` |
| **`iniciar-toolkit`** | Prepara el entorno para todas las skills del proyecto (`crear-plan-maestro`, `routes-architect`, `db-guardian`, `design-tokens-source`, etc.) | `toolkit.config.json` + estructura `docs/` |
| **`design-orchestrator`** | `design-discovery` (D1) → `design-tokens-source` (D2) → `dark-theme-architect` (D3) → `component-token-mapper` (D4) → `design-system-docs` (D5) → `token-codemod` (D6) → `screen-builder-sdd` → `frontend-review` (D7) | `docs/diseno/redesign-state.json`, `06-migracion/worklist.json` |
| **`screen-spec-architect`** | Alimenta a `screen-designer-sdd`; referencia `enterprise-sidebar`, `system-state-screens`, `responsividad`, `mejorar-vista-fija`, `tabla-orden-dinamico`, `resaltar-fila-abierta` | `docs/frontend/screens-spec.json`, `00_INDICE_PANTALLAS.md`, `SCR-XXX` |
| **`screen-designer-sdd`** | Lanza subagentes por módulo y entrega a `screen-builder-sdd` | `00_relacional.md`, `01_frontend.md`, `02_backend.md`, `03_integraciones.md` |
| **`screen-builder-sdd`** | Consume `system-state-screens`, `enterprise-sidebar`, `responsividad`, `mejorar-vista-fija`; entrega a `mock-free-audit` y `change-governance` | Código UI productivo + adaptadores DTO |
| **`system-state-screens`** | Activa/coordina a `motion-design-engineer` (con fallback SVG/CSS propio) | 15 pantallas de estado/error + `mdes.config.json` |
| **`db-guardian`** | Coordina a `support-db` (lectura ORM) y `diccionario-datos` (comentarios PG + Word); alimenta a `backend-architect`, `screen-spec-architect`, `change-governance` | `docs/bd/db-schema.json`, `DICCIONARIO_BD.md`, `HISTORIAL_CAMBIOS_BD.md` |
| **`landing-design-guardian`** | Coordina los 6 wrappers `landing-recopilar`, `landing-auditar`, `landing-aplicar`, `landing-verificar`, `landing-actualizar`, `landing-uniformizar`; alimenta a `busqueda` y `landing-page-optimization-engineering` | `.claude/landing-design/scope.json`, `DESIGN.md`, `TOKENS.json`, `COMPONENTS.md` |
| **`landing-uniformizar`** | Ejecuta en cadena `landing-recopilar` → `landing-auditar` → `landing-aplicar` → `landing-verificar` | `.claude/landing-design/*` |
| **`website-landing-cloner`** | Alimenta `TOKENS.json` a `design-tokens-source`; enlaza con `landing-design-guardian`, `busqueda`, `landing-page-optimization-engineering`, `responsividad` | 13 entregables en `docs/landing-clone/` |
| **`cl-flare`** | Orquesta selectivamente las **25 skills oficiales** de `external/cloudflare-skills/skills/` mediante subagentes | `00_arquitectura_integrada.md`, `PLAN_MAESTRO_IMPLEMENTACION.md`, `01..05_evaluacion_*.md` |
| **`update-main-staging`** | Activa `diagnostico-staging` ante fallos o verificación post-deploy en GCP | Deploy Cloud Build / Cloud Run + smoke tests |
| **`change-governance`** | Cierra `mock-free-audit` / gates y dispara `actualizar-contexto` | `.change-management/changes/CHG-XXXX.md`, `CHANGELOG_INTERNO.md` |
| **`crear-guia-tecnica`** | Enlaza con su complemento no técnico `crear-manual-usuario` | `docs/manuales/GUIA_MODULO_<MODULO>.md` |

---

## 4. Qué Archivos y Qué Tokens Se Crean en un Proyecto

### 4.1 Árbol de Archivos Generados en el Proyecto Destino

```text
<proyecto>/
├── toolkit.config.json                              # iniciar-toolkit (stack, rutas, autor, cloud)
├── PROJECT_PLAYBOOK.md                              # repo-playbook (20 bloques)
├── AGENTS.md                                        # repo-playbook + design-system-docs
├── lighthouserc.json                                # landing-page-optimization-engineering
├── mdes.config.json                                 # motion-design-engineer
├── .github/pull_request_template.md                 # change-governance
├── .change-management/
│   ├── registry/changes.json                        # change-governance
│   └── changes/CHG-XXXX.md                          # change-governance
├── .claude/landing-design/
│   ├── scope.json, PAGE-INVENTORY.md, DESIGN.md     # landing-design-guardian / landing-*
│   ├── TOKENS.json, COMPONENTS.md, tokens-bridge.json
│   └── AUDIT.md, VERIFICATION.md, CHANGELOG.md
└── docs/
    ├── CHANGELOG_INTERNO.md                         # change-governance
    ├── pt/loop-state.json                           # pt (#auto / #loop)
    ├── planeacion/plan-maestro.md                   # crear-plan-maestro
    ├── engineering/
    │   ├── baseline.json                            # repo-playbook
    │   └── adr/ADR-XXX.md                           # repo-playbook / change-governance
    ├── arquitectura/
    │   ├── contexto-proyecto.md                     # actualizar-contexto / iniciar-toolkit
    │   ├── routes-map.json                          # routes-architect
    │   ├── CATALOGO_RUTAS.md                        # routes-architect
    │   └── diccionario-datos.md                     # diccionario-datos
    ├── bd/
    │   ├── db-schema.json                           # db-guardian
    │   ├── DICCIONARIO_BD.md                        # db-guardian (con ER Mermaid)
    │   └── HISTORIAL_CAMBIOS_BD.md                  # db-guardian (DB-XXXX)
    ├── backend/
    │   ├── BACKEND_ARCHITECTURE.md                  # backend-architect
    │   └── boundaries.json                          # backend-architect
    ├── seguridad/APPSEC_BASELINE.md                 # appsec-engineering
    ├── qa/QA_STRATEGY.md                            # engineering-qa
    ├── seo/SEO_REPORT.md                            # busqueda
    ├── diseno/                                      # Capa de Diseño D0-D7
    │   ├── design-tokens.json                       # D2 design-tokens-source (esquema v2)
    │   ├── design-tokens.generated.css              # D2 :root + selector oscuro
    │   ├── DESIGN_TOKENS.md                         # D2 inventario 15 secciones
    │   ├── redesign-state.json & REDISENO.md        # D0 design-orchestrator
    │   ├── 00-descubrimiento/ (discovery.json, DESCUBRIMIENTO.md)
    │   ├── 01-extraccion/extracted-tokens.json
    │   ├── 02-diagnostico/ (dark-diagnosis.json, DIAGNOSTICO_TEMA_OSCURO.md)
    │   ├── 03-propuesta/ (dark-proposal.json, PROPUESTA_TEMA_OSCURO.md, dark-preview.html)
    │   ├── 04-parametrizacion/ (component-tokens.json, PARAMETRIZACION.md, adapters/*)
    │   ├── 05-documentacion/ (DESIGN_SYSTEM.md, DESIGN_RULES_AI.md, theme-preview.html)
    │   ├── 06-migracion/ (migration-plan.json, MIGRACION.md, worklist.json, patches/*.diff)
    │   └── 07-verificacion/verification-report.json
    ├── frontend/
    │   ├── screens-spec.json                        # screen-spec-architect
    │   ├── 00_INDICE_PANTALLAS.md                   # screen-spec-architect
    │   └── modulos/<modulo>/ (00_relacional.md, 01_frontend.md, 02_backend.md, 03_integraciones.md)
    ├── landing-clone/                               # website-landing-cloner (13 entregables)
    │   ├── PROJECT_AUDIT.md, REFERENCE_AUDIT.md, SECTION_INVENTORY.md, INTERACTIONS.md
    │   ├── RESPONSIVE_ANALYSIS.md, DESIGN.md, TOKENS.json, COMPONENTS.md, ASSETS.md
    │   └── IMPLEMENTATION_PLAN.md, QA_REPORT.md, PERFORMANCE_REPORT.md, FINAL_REPORT.md
    ├── manuales/
    │   ├── GUIA_MODULO_<MODULO>.md                  # crear-guia-tecnica / crear-manual-usuario
    │   └── *.docx                                   # crear-manual-usuario
    ├── requerimientos/                              # generador-requerimientos-csv (RFC 4180)
    │   ├── 01_informacion_adicional.csv
    │   ├── 02_catalogo_requerimientos.csv
    │   ├── 03_criterios_aceptacion.csv
    │   └── catalogo_completo_requerimientos.csv
    ├── requisitos/ (y docs/requirements/)           # Ciclo ISO 29148
    │   ├── 00-GLOSARIO.md / glossary.json
    │   ├── 01-BRS.md / brs.md + scope-constraints.json
    │   ├── 01-ConOps.md / conops.md + context-map.mmd
    │   ├── 02-StRS.md / stakeholders.csv + strs-rules.md
    │   ├── 02-OpsCon.md / opscon/ESC-XXX.md
    │   ├── 03-SyRS.md / syrs.md + system-interfaces.yaml
    │   ├── 04-SRS.md / rf-catalog.json + rf/RF-XXX.md + rnf-iso25010.json
    │   └── 05-RTM.json / rtm.csv + features/RF-XXX.feature
    ├── deliverables/phase-1.1/*.docx                # spec-deliverables-docx
    └── INFRA_AS_IS.md, INFRA_TO_BE.md, INFRA_GAP_ROADMAP.md, infra-baseline.json
```

### 4.2 Tokens Visuales y Tokens/IDs de Trazabilidad Creados

#### A. Tokens Visuales y CSS (`design-tokens-source` v2 + Capa de Diseño + MDES + Sidebar)
* **Primitivos (`design-tokens.json → primitives.color`):** escalas `50..950` / `0..1000` para `brand`, `neutral`, `success`, `warning`, `danger`, `info`.
* **Semánticos canónicos (`schemes.light` y `schemes.dark`):**
  * **Lienzo:** `background`, `foreground`
  * **Elevación:** `surface-0`, `surface-1`, `surface-2`, `surface-3`, `surface-4`, `overlay`
  * **Contenedores:** `card`, `card-foreground`, `popover`, `popover-foreground`
  * **Marca:** `primary`, `primary-foreground`, `primary-hover`, `secondary`, `secondary-foreground`, `accent`, `accent-foreground`
  * **Atenuados:** `muted`, `muted-foreground`
  * **Bordes/Foco:** `border`, `border-strong`, `input`, `ring`
  * **Estados:** `destructive`, `destructive-foreground`, `success`, `success-foreground`, `warning`, `warning-foreground`, `info`, `info-foreground`
  * **Enlaces:** `link`, `link-hover`
  * **Sidebar:** `sidebar-bg`, `sidebar-foreground`, `sidebar-active-bg`, `sidebar-active-foreground`, `sidebar-border`
  * **Sombra:** `shadow-color`
* **Variables CSS generadas (`design-tokens.generated.css`):** `--<token>` (formato HSL `H S% L%` compatible con Tailwind/shadcn) y `--<token>-hex`, más `--brand-*`, `--utility-*`, `--radius`, `--p-*` (PrimeNG), `--mat-sys-*` (Angular Material M3).
* **Tokens de Componente (`component-tokens.json`):** referencias `{semantic.<token>}` y `{geometry.radius}` para `button`, `input`, `select`, `checkbox`, `card`, `dialog`, `menu`, `table`, `tabs`, `badge`, `sidebar`, `tooltip`, `link`, `focus`.
* **Tokens de Movimiento (`motion-design-engineer` / `system-state-screens`):** `--motion-primary`, `--motion-secondary`, `--motion-accent`, `--motion-danger`, `--motion-surface`, `--motion-stroke`, `--motion-ease-standard`, `--motion-dur-fast`.
* **Tokens de Micro-patrones UI:** `--fondo-cabecera` (`mejorar-vista-fija`), `--color-resaltado-fondo`, `--color-resaltado-texto` (`resaltar-fila-abierta`).

#### B. Tokens de Gobernanza, Auditoría y Trazabilidad
* **Requisitos e ISO 29148:** `OBJ-XX`, `KPI-XX`, `BR-XX` (`spec-brs`), `CON-ESC-XX` (`spec-conops`), `STK-XX`, `STRS-XX` (`spec-strs`), `OPS-XX`, `OPS-ESC-XX` (`spec-opscon`), `RF-XXX`, `RNF-XXX` (`spec-srs` / `crear-plan-maestro`), `CU-XXX` (`crear-plan-maestro` / `generador-requerimientos-csv`), `SCR-XXX` (`screen-spec-architect` / `screen-builder-sdd`).
* **Cambios y BD:** `CHG-XXXX` (`change-governance`), `DB-XXXX` (`db-guardian`), `ADR-XXX` (`repo-playbook`).
* **Reglas y Hallazgos de Auditoría:** `BE-001..BE-008` (`backend-architect`), `SEC-001..SEC-010` (`appsec-engineering`), `QA-001..QA-006` (`engineering-qa`), `MK-001..MK-015` (`mock-free-audit`), `DT-001..DT-012` (`dark-theme-architect`), `SEO-XX-001` (`busqueda`), `LP-01..LP-10` / `RULE-001..RULE-015` (`landing-page-optimization-engineering`).

---

## 5. Inventario Detallado de las 59 Skills Propias

### 5.1 Etapa E0 — Orquestación y Contexto Transversal (2 skills)

| Skill | Nivel | CLI / Scripts | Padre(s) / Hija(s) | Funciones, Archivos y Tokens |
| :--- | :---: | :--- | :--- | :--- |
| **`pt`** | Core | `seed pt` (`pt-cli.mjs`) | **Padre:** Entrada usuario<br>**Activa:** Todas las Core + `spec-kit`/`openspec` | Orquestador autónomo con Loop (`#auto`/`#loop`), traductor de 12 parámetros, Circuit Breaker (máx 3 fallos) y `seed pt gate --strict`. **Crea:** `docs/pt/loop-state.json`, `tasks.md`. |
| **`iniciar-toolkit`** | Core | `seed iniciar` (`setup.py`) | **Padre:** `pt`, `repo-playbook`<br>**Alimenta:** Todo el toolkit | Detecta stack FE/BE/BD/Git/Cloud y sincroniza skills. **Crea:** `toolkit.config.json`, carpetas `docs/`. |

### 5.2 Etapa E1 — Estrategia, Reconocimiento y Operación Global (4 skills)

| Skill | Nivel | CLI / Scripts | Padre(s) / Hija(s) | Funciones, Archivos y Tokens |
| :--- | :---: | :--- | :--- | :--- |
| **`spec-brs`** | Core | `seed ciclo` (`create-brs.mjs`) | **Padre:** `pt`<br>**Alimenta:** `spec-conops`, `spec-strs`, `spec-srs` | Especificación de Requisitos de Negocio ISO 29148 / BABOK. **Crea:** `01-BRS.md`, `brs.md`, `scope-constraints.json`, `glossary.json`. **Tokens:** `OBJ-XX`, `KPI-XX`, `BR-XX`. |
| **`spec-conops`** | Core | `seed ciclo` (`create-conops.mjs`) | **Padre:** `pt`, `spec-brs`<br>**Alimenta:** `spec-opscon` | Concepto de Operaciones Organizacional (Caja Negra C4 N1). **Crea:** `01-ConOps.md`, `conops.md`, `context-map.mmd`. **Tokens:** `CON-ESC-XX`. |
| **`repo-playbook`** | Core | `seed playbook` (`playbook-cli.mjs`) | **Padre:** `pt`<br>**Alimenta:** `iniciar-toolkit`, `routes-architect`, `db-guardian` | Reconocimiento read-only `F0–F7` de repos ajenos/heredados. **Crea:** `PROJECT_PLAYBOOK.md` (20 bloques), `AGENTS.md`, `docs/engineering/baseline.json`, `ADR-XXX.md`. **Tokens:** `ADR-XXX`, `DT-XXX`. |
| **`crear-plan-maestro`** | Core | — | **Padre:** `iniciar-toolkit`, `repo-playbook`<br>**Alimenta:** `routes-architect`, `screen-spec-architect`, `crear-guia-tecnica` | Fuente primaria de RF, CU, RBAC y Out-of-Scope. **Crea:** `docs/planeacion/plan-maestro.md`. **Tokens:** `RF-XX`, `CU-XX`. |

### 5.3 Etapa E2 — Necesidades, Escenarios y Especificación de Pantallas (4 skills)

| Skill | Nivel | CLI / Scripts | Padre(s) / Hija(s) | Funciones, Archivos y Tokens |
| :--- | :---: | :--- | :--- | :--- |
| **`spec-opscon`** | Core | `seed ciclo` (`create-opscon.mjs`) | **Padre:** `pt`, `spec-conops`<br>**Alimenta:** `spec-srs` | Concepto Operacional del Sistema (ISO 29148 Anexo A, 6 modos). **Crea:** `02-OpsCon.md`, `opscon/ESC-XXX.md`. **Tokens:** `OPS-XX`, `OPS-ESC-XX`. |
| **`spec-strs`** | Core | `seed ciclo` (`create-strs.mjs`) | **Padre:** `pt`, `spec-brs`<br>**Alimenta:** `generador-requerimientos-csv`, `spec-srs` | Requisitos de Interesados (visibles/invisibles) y MoE. **Crea:** `02-StRS.md`, `stakeholders.csv`, `strs-rules.md`. **Tokens:** `STK-XX`, `STRS-XX`. |
| **`generador-requerimientos-csv`** | Core | `seed requerimientos` (`req-csv-cli.mjs`) | **Padre:** `pt`, `crear-plan-maestro`, `spec-strs`<br>**Alimenta:** `spec-srs` | Catálogo institucional RFC 4180 en 3 hojas + consolidado BDD. **Crea:** `01_informacion_adicional.csv`, `02_catalogo_requerimientos.csv`, `03_criterios_aceptacion.csv`, `catalogo_completo_requerimientos.csv`. **Tokens:** `RF-XX`, `RNF-XX`, `CU-XXX`. |
| **`screen-spec-architect`** | Core | `seed pantallas` (`screens-cli.mjs`) | **Padre:** `routes-architect`, `db-guardian`, `design-tokens-source`<br>**Alimenta:** `screen-designer-sdd` | SDD #1 Frontend-First: propone pantallas por módulo/ruta. **Crea:** `docs/frontend/screens-spec.json`, `00_INDICE_PANTALLAS.md`, `modulos/<modulo>.md`. **Tokens:** `SCR-XXX`. |

### 5.4 Etapa E3 — Sistema Integrado e Infraestructura (3 skills)

| Skill | Nivel | CLI / Scripts | Padre(s) / Hija(s) | Funciones, Archivos y Tokens |
| :--- | :---: | :--- | :--- | :--- |
| **`spec-syrs`** | Core | `seed ciclo` (`create-syrs.mjs`) | **Padre:** `pt`<br>**Alimenta:** `spec-srs`, `infra-as-is-to-be` | Requisitos de sistema sociotécnico (SW+HW+Comms+Factor Humano) + RTVM. **Crea:** `03-SyRS.md`, `syrs.md`, `system-interfaces.yaml`. |
| **`infra-as-is-to-be`** | Core | `seed infra` (`infra-cli.mjs`) | **Padre:** `pt`, `backend-architect`<br>**Alimenta:** `cl-flare`, `update-main-staging` | Pre-arquitectura AS-IS y TO-BE en 6 capas + caché 4 niveles + roadmap. **Crea:** `INFRA_AS_IS.md`, `INFRA_TO_BE.md`, `INFRA_GAP_ROADMAP.md`, `infra-baseline.json`. |
| **`cl-flare`** | Core | `seed cf` (`cl-flare-cli.mjs`) | **Padre:** `pt`, `infra-as-is-to-be`<br>**Activa:** 25 skills Cloudflare | Orquestador multi-agente Cloudflare (`#crear`, `#subida`, `#actualización`). **Crea:** `00_arquitectura_integrada.md`, `PLAN_MAESTRO_IMPLEMENTACION.md`, `01..05_evaluacion_*.md`. |

### 5.5 Etapa E4 — SRS, Contratos Técnicos, BD y Capa de Diseño (12 skills)

| Skill | Nivel | CLI / Scripts | Padre(s) / Hija(s) | Funciones, Archivos y Tokens |
| :--- | :---: | :--- | :--- | :--- |
| **`spec-srs`** | Core | `seed ciclo` (`create-srs.mjs`) | **Padre:** `pt`, `spec-opscon`, `spec-strs`<br>**Alimenta:** `routes-architect`, `screen-spec-architect` | SRS ISO 29148 + ISO 25010 (EARS + Gherkin, 0 TBD críticos). **Crea:** `04-SRS.md`, `rf-catalog.json`, `rf/RF-XXX.md`, `rnf-iso25010.json`, `05-RTM.json`. **Tokens:** `RF-XXX`, `RNF-XXX`. |
| **`routes-architect`** | Core | `seed rutas` (`routes-cli.mjs`) | **Padre:** `crear-plan-maestro`, `pt`<br>**Alimenta:** `backend-architect`, `screen-spec-architect`, `system-state-screens`, `busqueda`, `landing-design-guardian` | Fuente única de rutas FE, REST, WS, RBAC y errores. **Crea:** `docs/arquitectura/routes-map.json`, `CATALOGO_RUTAS.md`. |
| **`db-guardian`** | Core | `seed bd` (`db-guardian-cli.mjs`) | **Padre:** `pt`, `crear-plan-maestro`<br>**Coordina:** `support-db`, `diccionario-datos` | Guardián de esquema, diff automático, ER Mermaid y auditoría de riesgos/PII. **Crea:** `docs/bd/db-schema.json`, `DICCIONARIO_BD.md`, `HISTORIAL_CAMBIOS_BD.md`. **Tokens:** `DB-0001..DB-XXXX`. |
| **`support-db`** | Especialista | — | **Apoya a:** `db-guardian`, `mock-free-audit` | Consulta read-only en tiempo real de modelos ORM (`models.py`, Prisma, TypeORM) y migraciones. **Crea:** Ninguno (solo lectura). |
| **`diccionario-datos`** | Especialista | — | **Apoya a:** `db-guardian` | Documenta `db_table_comment` / `db_comment` en ORM/PostgreSQL y genera diccionario. **Crea:** `docs/arquitectura/diccionario-datos.md` (+ `.docx`). |
| **`design-orchestrator`** | Core | `seed rediseno` (`orchestrator-cli.mjs`) | **Padre D0:** Activa `D1→D2→D3→D4→D5→D6→D7` | Conduce rediseño visual de punta a punta con puertas de aprobación. **Crea:** `docs/diseno/redesign-state.json`, `REDISENO.md`, `06-migracion/worklist.json`, `07-verificacion/verification-report.json`. |
| **`design-discovery`** | Especialista | `seed descubrir-diseno` (`discovery-cli.mjs`) | **Padre:** `design-orchestrator`<br>**Alimenta:** `design-tokens-source` | Sub-capa D1 read-only: inventaria stack, mecanismo de tema y deuda visual. **Crea:** `00-descubrimiento/discovery.json`, `DESCUBRIMIENTO.md`. |
| **`design-tokens-source`** | Core | `seed tokens` (`tokens-cli.mjs`) | **Padre:** `design-orchestrator`, `iniciar-toolkit`<br>**Alimenta:** Toda la UI y Landing | Sub-capa D2: tokens v2 claro/oscuro + auditoría WCAG 2.2 AA. **Crea:** `design-tokens.json`, `design-tokens.generated.css`, `DESIGN_TOKENS.md`, `01-extraccion/extracted-tokens.json`. **Tokens:** `--<token>`, `--<token>-hex`, `--brand-*`, `--utility-*`. |
| **`dark-theme-architect`** | Especialista | `seed tema-oscuro` (`dark-theme-cli.mjs`) | **Padre:** `design-orchestrator`<br>**Escribe en:** `design-tokens.json` | Sub-capa D3: diagnostica (`DT-001..DT-012`), propone y aplica `schemes.dark` tras aprobación. **Crea:** `02-diagnostico/dark-diagnosis.json`, `DIAGNOSTICO_TEMA_OSCURO.md`, `03-propuesta/dark-proposal.json`, `PROPUESTA_TEMA_OSCURO.md`, `dark-preview.html`. |
| **`component-token-mapper`** | Core | `seed parametrizar` (`mapper-cli.mjs`) | **Padre:** `design-orchestrator`<br>**Alimenta:** `design-system-docs`, `token-codemod` | Sub-capa D4: tokens por componente y adaptadores (PrimeNG, Tailwind/shadcn, Material M3, MUI). **Crea:** `04-parametrizacion/component-tokens.json`, `PARAMETRIZACION.md`, `adapters/*`. **Tokens:** `--button-*`, `--mat-sys-*`. |
| **`design-system-docs`** | Especialista | `seed docs-diseno` (`docs-cli.mjs`) | **Padre:** `design-orchestrator` | Sub-capa D5: docs para humanos e IA con huella SHA-256. **Crea:** `05-documentacion/DESIGN_SYSTEM.md`, `DESIGN_RULES_AI.md`, `theme-preview.html`. |
| **`screen-designer-sdd`** | Core | `seed disenar` (`screen-designer-cli.mjs`) | **Padre:** `screen-spec-architect`<br>**Alimenta:** `screen-builder-sdd` | SDD #2 multi-agente: diseña pantallas bajo UI-STD-001. **Crea:** `00_relacional.md`, `01_frontend.md`, `02_backend.md`, `03_integraciones.md`. |

### 5.6 Etapa E5 — Seguridad AppSec, QA y Verificación Anti-Mock (3 skills)

| Skill | Nivel | CLI / Scripts | Padre(s) / Hija(s) | Funciones, Archivos y Tokens |
| :--- | :---: | :--- | :--- | :--- |
| **`appsec-engineering`** | Core | `seed seguridad` (`appsec-cli.mjs`) | **Padre:** `pt` (gate), `backend-architect`<br>**Alimenta:** `engineering-qa` | OWASP Top 10, JWT HttpOnly, RBAC/ABAC, multi-tenant, secretos, CORS/TLS. **Crea:** `docs/seguridad/APPSEC_BASELINE.md`. **Tokens:** `SEC-001..SEC-010`. |
| **`engineering-qa`** | Core | `seed qa` (`qa-cli.mjs`) | **Padre:** `pt` (gate), `appsec-engineering`<br>**Alimenta:** `mock-free-audit` | Estrategia Unit/Integration/Contract/E2E y detector de `.only`/`.skip`/tautologías. **Crea:** `docs/qa/QA_STRATEGY.md`. **Tokens:** `QA-001..QA-006`. |
| **`mock-free-audit`** | Core | `seed escanear` (`scan-mocks.mjs`) | **Padre:** `pt` (gate), `engineering-qa`<br>**Entrega a:** `change-governance` | Escáner anti-mock, trazado UI→API→Controller→BD, round-trip y Chaos Test. **Crea:** Reportes de auditoría en stdout/JSON. **Tokens:** `MK-001..MK-015`. |

### 5.7 Etapa E6 — Construcción Real, Frontend, Landing y Entregables DOCX (23 skills)

| Skill | Nivel | CLI / Scripts | Padre(s) / Hija(s) | Funciones, Archivos y Tokens |
| :--- | :---: | :--- | :--- | :--- |
| **`spec-deliverables-docx`** | Core | `seed ciclo exportar-docx` (`export-docx.mjs`) | **Padre:** `pt`, `spec-*` | Compila artefactos de Fase 1 (`docs/requirements/`) en Word consolidados. **Crea:** `docs/deliverables/phase-1.1/01-BRS-*.docx` .. `05-SyRS-*.docx`. |
| **`backend-architect`** | Core | `seed backend` (`backend-cli.mjs`) | **Padre:** `routes-architect`, `db-guardian`, `pt` (gate)<br>**Entrega a:** `appsec-engineering` | Capas Controller/Service/Repository, transacciones, idempotencia, fronteras, RFC 9457. **Crea:** `docs/backend/BACKEND_ARCHITECTURE.md`, `boundaries.json`. **Tokens:** `BE-001..BE-008`. |
| **`screen-builder-sdd`** | Core | `seed construir` (`screen-builder-cli.mjs`) | **Padre:** `screen-designer-sdd`, `design-orchestrator`<br>**Usa:** `system-state-screens`, `enterprise-sidebar`, micro-patrones | SDD #3 multi-agente: construye código UI real + adaptadores DTO, 0 hex hardcoded. **Crea:** Componentes/páginas/servicios del stack real. |
| **`token-codemod`** | Core | `seed migrar-tokens` (`codemod-cli.mjs`) | **Padre:** `design-orchestrator` | Sub-capa D6: detecta hex/rgb/radios/sombras fijos y aplica parches tras `--approved`. **Crea:** `06-migracion/migration-plan.json`, `MIGRACION.md`, `patches/*.diff`. |
| **`system-state-screens`** | Core | — | **Padre:** `screen-builder-sdd`, `routes-architect`<br>**Activa:** `motion-design-engineer` | Cablea 15 pantallas de estado/error (400..504, offline, skeletons, empty states). **Crea:** Componentes de estado, Error Boundaries e interceptores HTTP. **Tokens:** `--motion-*`, `--utility-*`. |
| **`enterprise-sidebar`** | Especialista | — | **Padre:** `screen-builder-sdd`, `routes-architect`<br>**Usa:** `design-tokens-source`, `motion-design-engineer` | Sidebar empresarial RBAC (260px/68px Flyout/Drawer `<768px`, WCAG 2.2 AA, `Ctrl+B`). **Crea:** Componente sidebar + config de navegación. **Tokens:** `--sidebar-*`. |
| **`motion-design-engineer`** | Especialista | `audit-motion.mjs`, `validate-config.mjs` | **Padre:** `system-state-screens`, `enterprise-sidebar` | MDES: animaciones e ilustraciones originales SVG+CSS+WAAPI (`M1–M4`, `prefers-reduced-motion`). **Crea:** `mdes.config.json`, `mdes-base.css`, componentes SVG/CSS. **Tokens:** `--motion-*`, `--motion-ease-*`. |
| **`frontend-standards`** | Especialista | — | **Referenciada por:** `screen-builder-sdd` | Estándar Angular LTS + PrimeNG + Signals + TypeScript (603 líneas). |
| **`frontend-review`** | Especialista | — | **Padre:** `design-orchestrator` (D7), `crear-plan-maestro` | Auditoría y refactor puntual de componentes frontend existentes. |
| **`responsividad`** | Micro-patrón UI | — | **Usada por:** `screen-spec-architect`, `screen-builder-sdd` | Adapta componentes a `<768px` preservando escritorio (`>=768px`). **Token:** `--abierto`. |
| **`mejorar-vista-fija`** | Micro-patrón UI | — | **Usada por:** `screen-spec-architect`, `screen-builder-sdd` | Cabecera, filtros y paginación fijos en viewport con scroll en filas. **Token:** `--fondo-cabecera`. |
| **`tabla-orden-dinamico`** | Micro-patrón UI | — | **Usada por:** `screen-spec-architect` | Reordenamiento y ajuste de anchos de columnas con persistencia. |
| **`resaltar-fila-abierta`** | Micro-patrón UI | — | **Usada por:** `screen-spec-architect`, `frontend-standards` | Mantiene resaltada la fila de tabla tras cerrar modal. **Tokens:** `--color-resaltado-fondo`, `--color-resaltado-texto`. |
| **`website-landing-cloner`** | Core | `seed clonar` (`cloner-cli.mjs`) | **Alimenta:** `design-tokens-source`, `landing-design-guardian`, `busqueda`, `landing-page-optimization-engineering` | Ingeniería inversa en 8 fases (Chrome DevTools + Playwright) con score 0–100. **Crea:** 13 archivos en `docs/landing-clone/` (`PROJECT_AUDIT.md` .. `FINAL_REPORT.md`, `TOKENS.json`). |
| **`landing-design-guardian`** | Core | `capture-landing.mjs`, `guard-changes.mjs` | **Padre:** Coordina 6 `landing-*`; alimenta `busqueda`, `landing-page-optimization-engineering` | Aísla páginas públicas del sistema interno. **Crea:** `.claude/landing-design/scope.json`, `PAGE-INVENTORY.md`, `DESIGN.md`, `TOKENS.json`, `COMPONENTS.md`, `tokens-bridge.json`, `AUDIT.md`, `VERIFICATION.md`. |
| **`busqueda`** | Core | `seed busqueda` (`seo-cli.mjs`) | **Padre:** `routes-architect`, `landing-design-guardian`<br>**Alimenta:** `landing-page-optimization-engineering` | SEO Full-Stack + GEO/AEO (16 módulos, matriz 0–100, JSON-LD, sitemap). **Crea:** `docs/seo/SEO_REPORT.md` + metadatos/sitemaps. **Tokens:** `SEO-XX-001`. |
| **`landing-page-optimization-engineering`** | Core | `seed optimizar` (`landing-opt-cli.mjs`) | **Padre:** `busqueda`, `landing-design-guardian` | Optimización CWV, activos, CRO, WCAG y seguridad (`LP-01..LP-10`, `RULE-001..015`). **Crea:** `lighthouserc.json`, blueprints y reportes de optimización. |
| **`landing-uniformizar`** | Wrapper | — | **Padre:** `landing-design-guardian` | Ejecuta flujo completo (`recopilar → auditar → aplicar → verificar`). |
| **`landing-recopilar`** | Wrapper | — | **Padre:** `landing-design-guardian` | Extrae `DESIGN.md`, `TOKENS.json`, `COMPONENTS.md` y sincroniza tokens. |
| **`landing-auditar`** | Wrapper | — | **Padre:** `landing-design-guardian` | Genera `AUDIT.md` sin editar UI. |
| **`landing-aplicar`** | Wrapper | — | **Padre:** `landing-design-guardian` | Aplica tokens/componentes solo en páginas del `scope.json`. |
| **`landing-verificar`** | Wrapper | — | **Padre:** `landing-design-guardian` | Genera `VERIFICATION.md` con `guard-changes.mjs`. |
| **`landing-actualizar`** | Wrapper | — | **Padre:** `landing-design-guardian` | Actualiza `CHANGELOG.md` y docs del landing tras cambio deliberado. |

### 5.8 Etapa E7 — Gobierno de Cambios, Documentación Viva, Git y Staging (8 skills)

| Skill | Nivel | CLI / Scripts | Padre(s) / Hija(s) | Funciones, Archivos y Tokens |
| :--- | :---: | :--- | :--- | :--- |
| **`change-governance`** | Core | `seed cambio` (`change-registry.mjs`) | **Padre:** `mock-free-audit`, `pt`<br>**Dispara:** `actualizar-contexto` | SIGCS para cambios C2–C4, 15 dimensiones de impacto y métricas. **Crea:** `.change-management/registry/changes.json`, `CHG-XXXX.md`, `docs/CHANGELOG_INTERNO.md`, `.github/pull_request_template.md`. **Tokens:** `CHG-XXXX`. |
| **`actualizar-contexto`** | Core | — | **Padre:** `change-governance`<br>**Enlaza:** `db-guardian`, `routes-architect` | Actualiza docs vivas de arquitectura desde `git diff`. **Actualiza:** `docs/arquitectura/contexto-proyecto.md`, `estructura-proyecto.md`. |
| **`crear-guia-tecnica`** | Especialista | — | **Padre:** `actualizar-contexto`, `crear-plan-maestro`<br>**Enlaza:** `crear-manual-usuario` | Guía técnica de módulo con Mermaid para dev/soporte. **Crea:** `docs/manuales/GUIA_MODULO_<MODULO>.md`. |
| **`crear-manual-usuario`** | Especialista | `md_a_docx.py` | **Padre:** `crear-guia-tecnica` | Manual en lenguaje no técnico (2 fases con aprobación) + Word. **Crea:** `docs/manuales/*.md` y `docs/manuales/*.docx`. |
| **`reporte-semanal-resumen`** | Especialista | `recolectar.py` | **Padre:** `actualizar-contexto` / manual | Extrae commits semanales (domingo–sábado) y redacta informe gerencial. |
| **`resolver-conflicto-merge`** | Especialista | — | Independiente | Resolución determinista de conflictos Git por CLI + verificación grep/tests. |
| **`update-main-staging`** | Especialista | — | **Activa:** `diagnostico-staging` | CI/CD hacia staging GCP (tests, commits, merge, Cloud Build, Cloud Run, migraciones, smoke tests). |
| **`diagnostico-staging`** | Especialista | — | **Padre:** `update-main-staging` | Diagnóstico de Cloud Run, Cloud SQL, Cloud Jobs, logs y `--update-secrets` en GCP. |

---

## 6. Ecosistema Externo y Global Complementario

### 6.1 Las 25 Skills Externas de Cloudflare (`external/cloudflare-skills/skills/`)
Orquestadas por `/cl-flare` (`seed cf`), nunca deben editarse manualmente (`seed externas` las sincroniza):
`agents-sdk`, `artifacts`, `basin`, `cf-cli`, `cloudflare`, `cloudflare-app-bootstrap`, `cloudflare-email-service`, `cloudflare-one`, `cloudflare-one-migrations`, `durable-objects`, `flagship`, `frameworks-on-cloudflare`, `gateway-workers`, `k2`, `nextjs-on-cloudflare`, `programmable-flow-protection`, `sandbox-migrate-to-next`, `sandbox-next`, `sandbox-stable`, `turnstile-spin`, `web-perf`, `workers-best-practices`, `workers-development`, `workers-profiling`, `wrangler`.

### 6.2 Librerías SDD Externas (`external/`)
Consumidas por `/pt` (`#plan` / `#auto`):
* **`external/spec-kit`:** Flujo *Greenfield* (`spec.md` → `plan.md` → `tasks.md`).
* **`external/openspec`:** Flujo *Brownfield* (`proposal.md` → `spec delta` → `design.md` → `tasks.md`).

### 6.3 Las 10 Skills Globales Adicionales (`C:\Users\HP\.gemini\config\skills\`)
Instaladas en el entorno global del agente fuera de `.claude/skills/`:

| Skill Global | Función Principal | Relación con el Toolkit |
| :--- | :--- | :--- |
| **`director-de-arte`** | UI/UX senior, Bento boxes, HSL, Shadcn/Radix, Framer Motion | Consumidora de `design-tokens-source` (`CAPA_DE_DISENO.md`). |
| **`framer-motion`** | Microinteracciones, layout animations y física natural | Complemento React/Next.js de `motion-design-engineer`. |
| **`next-themes`** | Modo claro/oscuro sin FOUC en Next.js | Consumidora de `design-tokens-source` (`CAPA_DE_DISENO.md`). |
| **`primeng`** | Configuración `providePrimeNG()`, presets Aura/Lara/Nora + Tailwind | Consumidora de `component-token-mapper` / `design-tokens-source`. |
| **`radix-ui`** | Primitivas accesibles WAI-ARIA sin estilo | Base de `shadcn-ui` y componentes accesibles. |
| **`shadcn-ui`** | Componentes con código fuente propio, CVA y `cn()` | Consumidora de tokens HSL `--<token>`. |
| **`security`** | Auditoría OWASP Top 10, Zod, HttpOnly JWT, CORS, Rate Limiting | Equivalente/complemento global de `appsec-engineering`. |
| **`sdd-authoring`** | Elaboración de SDD IEEE 1016 / ISO 42010 | Complemento documental de `spec-srs` / `screen-designer-sdd`. |
| **`graphify`** | Grafo de conocimiento del codebase (`graphify-out/`) | Apoyo de análisis estructural sobre repositorios grandes. |
| **`multimodal-requirements-analysis`** | Análisis de requisitos desde fuentes multimodales | Apoyo previo a `spec-brs` / `crear-plan-maestro`. |

---

## 7. Referencia Rápida del CLI Global `seed` (`scripts/seed.mjs`)

Comandos disponibles desde cualquier proyecto:
* **Gestión del toolkit:** `seed where` (`donde`), `seed sync` (`actualizar`), `seed sync-global` (`actualizar-global`), `seed external` (`externas`), `seed new-skill` (`nueva-skill`), `seed verify` (`verificar`).
* **Arranque y ciclo ISO:** `seed init` (`iniciar`), `seed playbook`, `seed pt`, `seed ciclo` (`iso`), `seed requerimientos` (`req-csv`).
* **Arquitectura, BD y Contratos:** `seed rutas`, `seed bd`, `seed backend`, `seed seguridad`, `seed qa`, `seed scan` (`escanear` anti-mock), `seed infra`, `seed cf`.
* **Diseño y Frontend SDD:** `seed rediseno` (`D0`), `seed descubrir-diseno` (`D1`), `seed tokens` (`D2`), `seed tema-oscuro` (`D3`), `seed parametrizar` (`D4`), `seed docs-diseno` (`D5`), `seed migrar-tokens` (`D6`), `seed pantallas`, `seed disenar`, `seed construir`.
* **Landing, SEO y Gobernanza:** `seed clonar`, `seed busqueda`, `seed optimizar`, `seed chg` (`cambio`).
