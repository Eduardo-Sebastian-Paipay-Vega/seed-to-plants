# 🗺️ Mapa Total de Configuración, Jerarquía y Dependencias de Skills

> **Generado desde el estado real del repositorio** (`.claude/skills/`, `skills-hierarchy.json`, `scripts/seed.mjs` y `external/`).  
> **Propósito:** Servir como **fuente única de verdad documental** para auditar, limpiar y **reestructurar** todo el ecosistema de skills con datos exactos (padres, hijas, llamadas directas, dependencias cruzadas, artefactos, CLIs y anomalías).

---

## 1. 📊 Resumen Ejecutivo (Datos Reales Verificados)

| Métrica | Valor Real | Nota / Diferencia frente a docs previos |
| :--- | :---: | :--- |
| **Skills propias (`.claude/skills/`)** | **59** | 100% sincronizadas con `skills-hierarchy.json` (0 desajustes) |
| **Skills externas Cloudflare (`external/cloudflare-skills/`)** | **25** | ⚠️ Docs antiguos decían `24`; en disco hay **25** |
| **Librerías SDD externas read-only** | **2** | `external/spec-kit` y `external/openspec` (consumidas por `pt`) |
| **Total skills instalables** | **84** | `59 propias + 25 externas CF` |
| **Con CLI global `seed <cmd>`** | **26** | + `seed ciclo` (`scripts/iso-lifecycle-cli.mjs`) transversal ISO 29148 |
| **Desglose por Tier (`skills-hierarchy.json`)** | **34 core · 15 specialist · 6 wrapper · 4 micro-pattern** | ⚠️ `ARQUITECTURA_Y_FLUJO_SKILLS.md` aún citaba `46` en secciones 4–5 (`24 core / 12 specialist`) |
| **Desglose por Ciclo** | **2 TRANSVERSAL · 7 MACRO · 26 MESO · 24 MICRO** | Alinear con E0–E7 al reestructurar |
| **Skills huérfanas (0 entrantes y 0 salientes)** | **1** | `spec-deliverables-docx` |
| **Skills raíz puras (solo salientes)** | **1** | `website-landing-cloner` |
| **Skills hoja puras (solo entrantes)** | **10** | `crear-manual-usuario`, `diagnostico-staging`, `frontend-review`, `mejorar-vista-fija`, `reporte-semanal-resumen`, `resaltar-fila-abierta`, `resolver-conflicto-merge`, `responsividad`, `spec-opscon`, `tabla-orden-dinamico` |

---

## 2. 🚨 Hallazgos, Anomalías y Deuda Técnica para la Reestructuración

1. **Desfase documental en `docs/ARQUITECTURA_Y_FLUJO_SKILLS.md`:** Mezcla conteos históricos (`59` en cabecera, `46` en secciones 4 y 5, `24` externas en lugar de `25`, y `E4: 7 skills` cuando en realidad tiene **12**). Este documento reemplaza esa foto con el grafo real.
2. **Skill huérfana detectada (`spec-deliverables-docx`):** No referencia a ninguna otra skill en su `SKILL.md` ni ninguna otra skill la menciona. Debe conectarse explícitamente desde `spec-srs`, `spec-brs`, `spec-opscon` o `seed ciclo exportar-docx` (o fusionarse/documentarse como paso de cierre E6).
3. **6 Wrappers ligeros (`landing-*`):** Todos tienen entre **15 y 32 líneas**, sin scripts propios, y envuelven fases de `landing-design-guardian`:
   - `landing-recopilar` (26 líneas)
   - `landing-auditar` (19 líneas)
   - `landing-aplicar` (32 líneas)
   - `landing-verificar` (20 líneas)
   - `landing-actualizar` (15 líneas)
   - `landing-uniformizar` (20 líneas)
   *Decisión de reestructuración:* Consolidarlos como subcomandos/modos de `landing-design-guardian` (reduce 6 skills del menú global sin perder capacidad).
4. **Residuos en `.agents/skills/`:** Existen 4 carpetas vacías con solo archivos `__pycache__/*.pyc` (`crear-manual-usuario`, `iniciar-toolkit`, `reporte-semanal-resumen`, `turnstile-spin`). Se pueden eliminar con seguridad al limpiar el repo.
5. **Solapamiento funcional parcial detectado:**
   - Base de datos: `db-guardian` (Core con CLI) vs `support-db` (read-only ORM) y `diccionario-datos` (comentarios ORM + Word).
   - Documentación de requisitos: `spec-brs` / `spec-conops` / `spec-opscon` / `spec-strs` / `spec-syrs` / `spec-srs` vs `crear-plan-maestro` y `generador-requerimientos-csv`. Conviene definir explícitamente quién es **padre** y qué artefacto reemplaza o alimenta al otro.
   - Frontend: `frontend-standards` (orientada históricamente a Angular/PrimeNG) vs `screen-builder-sdd` (stack-agnóstica).
6. **Hiper-acoplamiento en `iniciar-toolkit` (36 referencias salientes):** Actúa como catálogo/enrutador masivo además de bootstrap. Al reestructurar, conviene que `iniciar-toolkit` solo cree `toolkit.config.json` y delegue el enrutamiento exclusivamente a `pt`.

---

## 3. 👑 Jerarquía Estructural: Padres (Orquestadores), Fundacionales e Hijas

### 3.1 Top Skills Padres / Orquestadores (más referencias salientes en `SKILL.md`)

| Skill | Etapa | Tier | Hijas / Referencias Salientes | Entrantes | Rol Estructural |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `iniciar-toolkit` | E0 | 🟢 core | **36** | 5 | Bootstrap + catálogo (candidato a aligerar) |
| `pt` | E0 | 🟢 core | **23** | 3 | Orquestador táctico maestro (#auto/#plan/#skill) |
| `screen-spec-architect` | E2 | 🟢 core | **12** | 3 | Orquestador SDD Pantalla #1 (SCR-XXX) |
| `design-orchestrator` | E4 | 🟢 core | **10** | 3 | Orquestador de Capa de Diseño (D0→D6) |
| `design-tokens-source` | E4 | 🟢 core | **9** | 16 | Coordinador / hub intermedio |
| `screen-builder-sdd` | E6 | 🟢 core | **9** | 6 | Orquestador SDD Construcción UI |
| `backend-architect` | E6 | 🟢 core | **8** | 4 | Coordinador / hub intermedio |
| `landing-design-guardian` | E6 | 🟢 core | **8** | 14 | Padre de los 6 wrappers `landing-*` |
| `engineering-qa` | E5 | 🟢 core | **7** | 1 | Coordinador / hub intermedio |
| `repo-playbook` | E1 | 🟢 core | **7** | 5 | Coordinador / hub intermedio |
| `appsec-engineering` | E5 | 🟢 core | **6** | 2 | Coordinador / hub intermedio |
| `infra-as-is-to-be` | E3 | 🟢 core | **6** | 2 | Coordinador / hub intermedio |
| `routes-architect` | E4 | 🟢 core | **6** | 15 | Coordinador / hub intermedio |
| `busqueda` | E6 | 🟢 core | **5** | 7 | Coordinador / hub intermedio |
| `dark-theme-architect` | E4 | 🔵 specialist | **5** | 2 | Coordinador / hub intermedio |

### 3.2 Top Skills Fundacionales (más llamadas/citadas por otras)

| Skill | Etapa | Tier | Referenciada por (Entrantes) | Salientes | Artefacto / Contrato que aporta |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `design-tokens-source` | E4 | 🟢 core | **16** | 9 | `CHANGELOG_INTERNO.md`, `CHG-XXXX`, `design-tokens.json` |
| `routes-architect` | E4 | 🟢 core | **15** | 6 | `CATALOGO_RUTAS.md`, `CHG-XXXX`, `routes-map.json` |
| `change-governance` | E7 | 🟢 core | **14** | 2 | `05-RTM.json`, `CHANGELOG_INTERNO.md`, `CHG-XXXX` |
| `landing-design-guardian` | E6 | 🟢 core | **14** | 8 | `DESIGN.md`, `TOKENS.json`, `design-tokens.json` |
| `db-guardian` | E4 | 🟢 core | **11** | 4 | `CHG-XXXX`, `DB-XXXX`, `DICCIONARIO_BD.md` |
| `mock-free-audit` | E5 | 🟢 core | **8** | 2 | `plan.md`, `toolkit.config.json` |
| `busqueda` | E6 | 🟢 core | **7** | 5 | `CHG-XXXX`, `design-tokens.json`, `plan.md` |
| `landing-recopilar` | E6 | 🟠 wrapper | **7** | 2 | `DESIGN.md`, `TOKENS.json`, `design-tokens.json` |
| `system-state-screens` | E6 | 🟢 core | **7** | 2 | `AGENTS.md`, `design-tokens.json`, `plan.md` |
| `screen-builder-sdd` | E6 | 🟢 core | **6** | 9 | `00_relacional.md`, `01_frontend.md`, `CHG-XXXX` |
| `actualizar-contexto` | E7 | 🟢 core | **5** | 1 | `05-RTM.json`, `CATALOGO_RUTAS.md`, `DB-XXXX` |
| `enterprise-sidebar` | E6 | 🔵 specialist | **5** | 2 | `design-tokens.json`, `routes-map.json`, `toolkit.config.json` |
| `iniciar-toolkit` | E0 | 🟢 core | **5** | 36 | `01_frontend.md`, `AGENTS.md`, `CHG-XXXX` |
| `repo-playbook` | E1 | 🟢 core | **5** | 7 | `AGENTS.md`, `CATALOGO_RUTAS.md`, `CHANGELOG_INTERNO.md` |
| `responsividad` | E6 | 🟡 micro-pattern | **5** | 0 | — |

### 3.3 Skills Raíz, Hoja y Huérfanas

- **Raíz pura** (llama a otras, nadie la llama): `website-landing-cloner`
- **Hojas puras** (solo reciben llamadas, no llaman a otras): `crear-manual-usuario`, `diagnostico-staging`, `frontend-review`, `mejorar-vista-fija`, `reporte-semanal-resumen`, `resaltar-fila-abierta`, `resolver-conflicto-merge`, `responsividad`, `spec-opscon`, `tabla-orden-dinamico`
- **Huérfana total** (aislada, 0 conexiones en `SKILL.md` ni `references/`): `spec-deliverables-docx`

---

## 4. 🧩 Diagramas de Dependencias Padres ↔ Hijas (Mermaid)

### 4.1 Vista Macro del Ecosistema (Orquestación Principal)

```mermaid
flowchart TD
    PT["/pt (E0)<br/>Orquestador Maestro + Loop"]
    IT["/iniciar-toolkit (E0)<br/>toolkit.config.json"]
    RP["/repo-playbook (E1)<br/>PROJECT_PLAYBOOK.md"]

    PT --> IT
    PT --> RP
    RP --> IT
    PT --> SK["external/spec-kit<br/>(Greenfield)"]
    PT --> OS["external/openspec<br/>(Brownfield)"]

    subgraph ISO["Familia Especificación ISO 29148"]
        BRS["/spec-brs (E1)"] --> CONOPS["/spec-conops (E1)"]
        BRS --> STRS["/spec-strs (E2)"]
        CONOPS --> OPSCON["/spec-opscon (E2)"]
        STRS --> SYRS["/spec-syrs (E3)"]
        OPSCON --> SYRS
        SYRS --> SRS["/spec-srs (E4)"]
        DOCX["/spec-deliverables-docx (E6)<br/>⚠️ HUÉRFANA"]
    end

    subgraph DATA["Contratos & Backend / Calidad"]
        RA["/routes-architect (E4)"]
        DBG["/db-guardian (E4)"]
        BA["/backend-architect (E6)"]
        SEC["/appsec-engineering (E5)"]
        QA["/engineering-qa (E5)"]
        MFA["/mock-free-audit (E5)"]
        RA --> BA
        DBG --> BA
        BA --> SEC --> QA --> MFA
    end

    subgraph DESIGN["Capa de Diseño D0–D6"]
        DO["/design-orchestrator (D0)"]
        DD1["/design-discovery (D1)"]
        DTS["/design-tokens-source (D2)"]
        DTA["/dark-theme-architect (D3)"]
        CTM["/component-token-mapper (D4)"]
        DSD["/design-system-docs (D5)"]
        TC["/token-codemod (D6)"]
        DO --> DD1 --> DTS --> DTA --> CTM --> DSD --> TC
    end

    subgraph UI["Frontend SDD & UI"]
        SSA["/screen-spec-architect (E2)"] --> SDS["/screen-designer-sdd (E4)"] --> SBS["/screen-builder-sdd (E6)"]
        SSS["/system-state-screens (E6)"] --> SBS
    end

    subgraph PUB["Landing, SEO & Performance"]
        WLC["/website-landing-cloner (E6)"] --> DTS
        LDG["/landing-design-guardian (E6)"] --> WR["6 wrappers landing-*"]
        LDG --> BUS["/busqueda (E6)"] --> LPO["/landing-page-optimization-engineering (E6)"]
    end

    subgraph CLOUD["Infraestructura & Cloud"]
        INF["/infra-as-is-to-be (E3)"] --> CF["/cl-flare (E3)"] --> CF25["25 Skills Cloudflare<br/>(read-only)"]
    end

    subgraph GOV["Gobierno & Cierre"]
        CHG["/change-governance (E7)"] --> ACT["/actualizar-contexto (E7)"]
        ACT --> GT["/crear-guia-tecnica (E7)"] --> MU["/crear-manual-usuario (E7)"]
        ACT --> REP["/reporte-semanal-resumen (E7)"]
    end

    IT --> DATA
    IT --> DESIGN
    DTS --> SSA
    RA --> SSA
    DBG --> SSA
    MFA --> CHG
```

### 4.2 Familia Base de Datos, Backend, Seguridad y QA

```mermaid
flowchart LR
    PM["/crear-plan-maestro"] --> RA["/routes-architect"]
    PM --> DBG["/db-guardian"]
    SDB["/support-db (hija)"] -.-> DBG
    DD["/diccionario-datos (hija)"] -.-> DBG
    RA -->|"routes-map.json"| BA["/backend-architect"]
    DBG -->|"DICCIONARIO_BD.md"| BA
    BA -->|"BACKEND_ARCHITECTURE.md"| SEC["/appsec-engineering"]
    SEC -->|"APPSEC_BASELINE.md"| QA["/engineering-qa"]
    QA -->|"QA_STRATEGY.md"| MFA["/mock-free-audit"]
    MFA --> CHG["/change-governance"]
```

### 4.3 Familia Landing Design Guardian + 6 Wrappers (Candidatos a consolidar)

```mermaid
flowchart TD
    LDG["/landing-design-guardian (PADRE)"]
    W1["/landing-recopilar (26 L)"]
    W2["/landing-auditar (19 L)"]
    W3["/landing-aplicar (32 L)"]
    W4["/landing-verificar (20 L)"]
    W5["/landing-actualizar (15 L)"]
    W6["/landing-uniformizar (20 L)"]

    W6 --> W1 & W2 & W3 & W4
    W1 & W2 & W3 & W4 & W5 --> LDG
    W1 --> DTS["/design-tokens-source"]
    WLC["/website-landing-cloner"] --> DTS
    LDG --> BUS["/busqueda"] --> LPO["/landing-page-optimization-engineering"]
```

---

## 5. 📑 Inventario Total y Grafo Exacto de las 59 Skills Propias

> **Cómo leer esta tabla:**  
> - **Llama / Ref. directas (Hijas):** Skills citadas dentro de `SKILL.md`.  
> - **Llamada por (Padres):** Skills cuyo `SKILL.md` cita a esta skill.  
> - **Extras en `references/`:** Referencias secundarias que solo aparecen en subarchivos de `references/`.

### E0 · Orquestación y Contexto Transversal (2 skills)

| Skill | Tier | Ciclo | Líneas | CLI `seed` | Recursos | Llama a (Hijas / Salientes) | Es llamada por (Padres / Entrantes) | Artefactos clave |
| :--- | :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **`iniciar-toolkit`** | 🟢 core | TRANSVERSAL | 129 | `seed iniciar` (`init`) | S:1 | **36 skills** *(ver §5.1)* | `backend-architect`, `crear-plan-maestro`, `infra-as-is-to-be`, `pt`, `repo-playbook` | `01_frontend.md`, `AGENTS.md`, `CHG-XXXX`, `PROJECT_PLAYBOOK.md`, `toolkit.config.json` |
| **`pt`** | 🟢 core | TRANSVERSAL | 91 | `seed pt` (`prompt`, `tactico`) | S:1 R:1 | `actualizar-contexto`, `appsec-engineering`, `backend-architect`, `busqueda`, `change-governance`, `cl-flare`, `db-guardian`, `design-tokens-source` *(+15)* | `backend-architect`, `engineering-qa`, `infra-as-is-to-be` | `05-RTM.json`, `CHG-XXXX`, `PROJECT_PLAYBOOK.md`, `loop-state.json`, `opscon` *(+5)* |

### E1 · Estrategia y Operación Global (BRS + ConOps + Playbook) (4 skills)

| Skill | Tier | Ciclo | Líneas | CLI `seed` | Recursos | Llama a (Hijas / Salientes) | Es llamada por (Padres / Entrantes) | Artefactos clave |
| :--- | :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **`crear-plan-maestro`** | 🟢 core | MACRO | 122 | — | solo MD | `crear-guia-tecnica`, `frontend-review`, `iniciar-toolkit`, `routes-architect` | `generador-requerimientos-csv`, `iniciar-toolkit`, `routes-architect`, `screen-spec-architect` | `05-RTM.json`, `CATALOGO_RUTAS.md`, `routes-map.json` |
| **`repo-playbook`** | 🟢 core | MACRO | 69 | `seed playbook` (`onboarding`, `reconocer`) | S:1 R:1 | `busqueda`, `change-governance`, `db-guardian`, `design-tokens-source`, `iniciar-toolkit`, `routes-architect`, `support-db` | `backend-architect`, `generador-requerimientos-csv`, `infra-as-is-to-be`, `iniciar-toolkit`, `pt` | `AGENTS.md`, `CATALOGO_RUTAS.md`, `CHANGELOG_INTERNO.md`, `DICCIONARIO_BD.md`, `PROJECT_PLAYBOOK.md` *(+2)* |
| **`spec-brs`** | 🟢 core | MACRO | 51 | — | S:1 R:1 | `spec-conops`, `spec-srs`, `spec-strs` | `generador-requerimientos-csv`, `pt` | `05-RTM.json`, `PROJECT_PLAYBOOK.md`, `brs.md` |
| **`spec-conops`** | 🟢 core | MACRO | 41 | — | S:1 R:1 | `spec-opscon` | `pt`, `spec-brs` | `conops.md`, `opscon` |

### E2 · Necesidades, Escenarios y Especificación (StRS + OpsCon + CSV + SCR) (4 skills)

| Skill | Tier | Ciclo | Líneas | CLI `seed` | Recursos | Llama a (Hijas / Salientes) | Es llamada por (Padres / Entrantes) | Artefactos clave |
| :--- | :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **`generador-requerimientos-csv`** | 🟢 core | MESO | 71 | `seed requerimientos` (`req-csv`, `stakeholders`) | S:1 R:1 | `crear-plan-maestro`, `repo-playbook`, `routes-architect`, `spec-brs`, `spec-srs` | `pt`, `spec-strs` | `PROJECT_PLAYBOOK.md` |
| **`screen-spec-architect`** | 🟢 core | MESO | 70 | `seed pantallas` (`screens`, `ui-spec`) | S:1 R:1 | `crear-plan-maestro`, `db-guardian`, `design-tokens-source`, `enterprise-sidebar`, `mejorar-vista-fija`, `mock-free-audit`, `resaltar-fila-abierta`, `responsividad` *(+4)* | `iniciar-toolkit`, `screen-builder-sdd`, `spec-srs` | `00_relacional.md`, `01_frontend.md`, `SCR-XXX`, `design-tokens.json`, `routes-map.json` *(+1)* |
| **`spec-opscon`** | 🟢 core | MESO | 40 | — | S:1 R:1 | — | `pt`, `spec-conops` | `05-RTM.json`, `opscon` |
| **`spec-strs`** | 🟢 core | MESO | 41 | — | S:1 R:1 | `generador-requerimientos-csv` | `pt`, `spec-brs` | `strs-rules.md` |

### E3 · Sistema Integrado e Infraestructura (SyRS + AS-IS/TO-BE + Cloud) (3 skills)

| Skill | Tier | Ciclo | Líneas | CLI `seed` | Recursos | Llama a (Hijas / Salientes) | Es llamada por (Padres / Entrantes) | Artefactos clave |
| :--- | :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **`cl-flare`** | 🟢 core | MACRO | 125 | `seed cf` (`cl-flare`, `cloudflare`) | S:1 R:1 | `busqueda`, `change-governance`, `db-guardian`, `routes-architect` | `infra-as-is-to-be`, `iniciar-toolkit`, `pt`, `spec-syrs` | `CHG-XXXX`, `routes-map.json`, `scope.json`, `toolkit.config.json` |
| **`infra-as-is-to-be`** | 🟢 core | MACRO | 59 | `seed infra` (`as-is-to-be`) | S:1 R:1 | `backend-architect`, `cl-flare`, `iniciar-toolkit`, `pt`, `repo-playbook`, `update-main-staging` | `pt`, `spec-syrs` | `BACKEND_ARCHITECTURE.md`, `INFRA_AS_IS.md`, `INFRA_GAP_ROADMAP.md`, `INFRA_TO_BE.md`, `PROJECT_PLAYBOOK.md` *(+2)* |
| **`spec-syrs`** | 🟢 core | MACRO | 41 | — | S:1 R:1 | `cl-flare`, `infra-as-is-to-be` | `pt` | `syrs.md` |

### E4 · Requisitos SW, Contratos y Capa de Diseño (SRS + Rutas + BD + Diseño D0–D5) (12 skills)

| Skill | Tier | Ciclo | Líneas | CLI `seed` | Recursos | Llama a (Hijas / Salientes) | Es llamada por (Padres / Entrantes) | Artefactos clave |
| :--- | :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **`component-token-mapper`** | 🟢 core | MESO | 64 | `seed parametrizar` (`component-tokens`) | S:3 R:1 T:1 | `design-discovery` | `dark-theme-architect`, `design-orchestrator`, `design-tokens-source` | `design-tokens.json` |
| **`dark-theme-architect`** | 🔵 specialist | MESO | 96 | `seed tema-oscuro` (`dark-theme`) | S:3 R:2 T:1 | `change-governance`, `component-token-mapper`, `design-orchestrator`, `design-tokens-source`, `landing-design-guardian` | `design-orchestrator`, `design-tokens-source` | `design-tokens.json` |
| **`db-guardian`** | 🟢 core | MESO | 65 | `seed bd` (`db`, `database`) | S:1 R:1 | `change-governance`, `diccionario-datos`, `routes-architect`, `support-db` | `actualizar-contexto`, `appsec-engineering`, `backend-architect`, `cl-flare`, `diccionario-datos`, `iniciar-toolkit`, `pt`, `repo-playbook` *(+3)* | `CHG-XXXX`, `DB-XXXX`, `DICCIONARIO_BD.md`, `toolkit.config.json` |
| **`design-discovery`** | 🔵 specialist | MESO | 49 | `seed descubrir-diseno` (`design-discovery`) | S:3 R:1 T:1 | `design-orchestrator` | `component-token-mapper`, `design-orchestrator` | `design-tokens.json` |
| **`design-orchestrator`** | 🟢 core | MESO | 99 | `seed rediseno` (`redesign`) | S:2 R:2 T:1 | `change-governance`, `component-token-mapper`, `dark-theme-architect`, `design-discovery`, `design-system-docs`, `design-tokens-source`, `frontend-review`, `landing-design-guardian` *(+2)* | `dark-theme-architect`, `design-discovery`, `design-system-docs` | `CHG-XXXX`, `DESIGN_RULES_AI.md`, `DESIGN_SYSTEM.md`, `SCR-XXX`, `design-tokens.json` |
| **`design-system-docs`** | 🔵 specialist | MESO | 47 | `seed docs-diseno` (`design-docs`) | S:3 R:1 T:1 | `design-orchestrator` | `design-orchestrator` | `AGENTS.md`, `CLAUDE.md`, `DESIGN_RULES_AI.md`, `DESIGN_SYSTEM.md`, `design-tokens.json` |
| **`design-tokens-source`** | 🟢 core | MESO | 88 | `seed tokens` (`diseno`) | S:3 R:2 T:1 | `change-governance`, `component-token-mapper`, `dark-theme-architect`, `enterprise-sidebar`, `frontend-standards`, `landing-design-guardian`, `landing-recopilar`, `motion-design-engineer` *(+1)* | `busqueda`, `dark-theme-architect`, `design-orchestrator`, `enterprise-sidebar`, `frontend-standards`, `iniciar-toolkit`, `landing-design-guardian`, `landing-page-optimization-engineering` *(+8)* | `CHANGELOG_INTERNO.md`, `CHG-XXXX`, `design-tokens.json`, `scope.json`, `toolkit.config.json` |
| **`diccionario-datos`** | 🔵 specialist | MESO | 94 | — | solo MD | `db-guardian` | `db-guardian`, `iniciar-toolkit` | `DB-XXXX` |
| **`routes-architect`** | 🟢 core | MESO | 78 | `seed rutas` (`routes`, `mapa`) | S:1 R:1 | `actualizar-contexto`, `change-governance`, `crear-plan-maestro`, `enterprise-sidebar`, `landing-design-guardian`, `system-state-screens` | `appsec-engineering`, `backend-architect`, `busqueda`, `cl-flare`, `crear-plan-maestro`, `db-guardian`, `engineering-qa`, `generador-requerimientos-csv` *(+7)* | `CATALOGO_RUTAS.md`, `CHG-XXXX`, `routes-map.json`, `scope.json`, `toolkit.config.json` |
| **`screen-designer-sdd`** | 🟢 core | MESO | 91 | `seed disenar` (`design-screen`, `sdd-ui`) | S:1 R:2 | `screen-builder-sdd` | `iniciar-toolkit`, `pt`, `screen-builder-sdd`, `screen-spec-architect`, `spec-srs` | `00_relacional.md`, `01_frontend.md`, `SCR-XXX`, `design-tokens.json`, `routes-map.json` *(+1)* |
| **`spec-srs`** | 🟢 core | MESO | 47 | — | S:1 R:1 | `db-guardian`, `design-tokens-source`, `routes-architect`, `screen-designer-sdd`, `screen-spec-architect` | `generador-requerimientos-csv`, `pt`, `spec-brs` | `05-RTM.json`, `DICCIONARIO_BD.md`, `SCR-XXX`, `design-tokens.json`, `rf-catalog.json` *(+3)* |
| **`support-db`** | 🔵 specialist | MESO | 66 | — | solo MD | `db-guardian` | `db-guardian`, `iniciar-toolkit`, `mock-free-audit`, `repo-playbook` | — |

### E5 · Trazabilidad, Seguridad, QA y Anti-Mock (3 skills)

| Skill | Tier | Ciclo | Líneas | CLI `seed` | Recursos | Llama a (Hijas / Salientes) | Es llamada por (Padres / Entrantes) | Artefactos clave |
| :--- | :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **`appsec-engineering`** | 🟢 core | MESO | 66 | `seed seguridad` (`appsec`, `security`) | S:1 R:1 | `backend-architect`, `change-governance`, `db-guardian`, `mock-free-audit`, `routes-architect`, `screen-builder-sdd` | `engineering-qa`, `pt` | `APPSEC_BASELINE.md`, `CHG-XXXX` |
| **`engineering-qa`** | 🟢 core | MESO | 60 | `seed qa` (`pruebas`, `testing`) | S:1 R:1 | `appsec-engineering`, `backend-architect`, `change-governance`, `frontend-review`, `mock-free-audit`, `pt`, `routes-architect` | `pt` | `BACKEND_ARCHITECTURE.md`, `CHG-XXXX`, `QA_STRATEGY.md`, `routes-map.json`, `spec.md` *(+1)* |
| **`mock-free-audit`** | 🟢 core | MICRO | 97 | `seed escanear` (`scan`) | S:1 R:1 | `support-db`, `system-state-screens` | `appsec-engineering`, `backend-architect`, `change-governance`, `engineering-qa`, `iniciar-toolkit`, `pt`, `screen-builder-sdd`, `screen-spec-architect` | `plan.md`, `toolkit.config.json` |

### E6 · Línea Base, Construcción UI/BE, Landing/SEO y Micro-patrones (23 skills)

| Skill | Tier | Ciclo | Líneas | CLI `seed` | Recursos | Llama a (Hijas / Salientes) | Es llamada por (Padres / Entrantes) | Artefactos clave |
| :--- | :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **`backend-architect`** | 🟢 core | MICRO | 81 | `seed backend` (`be`) | S:1 R:1 | `actualizar-contexto`, `change-governance`, `db-guardian`, `iniciar-toolkit`, `mock-free-audit`, `pt`, `repo-playbook`, `routes-architect` | `appsec-engineering`, `engineering-qa`, `infra-as-is-to-be`, `pt` | `AGENTS.md`, `BACKEND_ARCHITECTURE.md`, `CHG-XXXX`, `DICCIONARIO_BD.md`, `PROJECT_PLAYBOOK.md` *(+3)* |
| **`busqueda`** | 🟢 core | MESO | 75 | `seed busqueda` (`seo`) | S:1 R:5 T:1 | `change-governance`, `design-tokens-source`, `landing-design-guardian`, `routes-architect`, `system-state-screens` | `cl-flare`, `frontend-standards`, `iniciar-toolkit`, `landing-page-optimization-engineering`, `pt`, `repo-playbook`, `website-landing-cloner` | `CHG-XXXX`, `design-tokens.json`, `plan.md`, `routes-map.json`, `scope.json` *(+1)* |
| **`enterprise-sidebar`** | 🔵 specialist | MICRO | 91 | — | R:2 | `design-tokens-source`, `motion-design-engineer` | `design-tokens-source`, `iniciar-toolkit`, `routes-architect`, `screen-builder-sdd`, `screen-spec-architect` | `design-tokens.json`, `routes-map.json`, `toolkit.config.json` |
| **`frontend-review`** | 🔵 specialist | MICRO | 65 | — | solo MD | — | `crear-plan-maestro`, `design-orchestrator`, `engineering-qa`, `iniciar-toolkit` | `design-tokens.json`, `toolkit.config.json` |
| **`frontend-standards`** | 🔵 specialist | MICRO | 603 | — | solo MD | `busqueda`, `design-tokens-source`, `mejorar-vista-fija`, `resaltar-fila-abierta`, `responsividad` | `design-tokens-source`, `iniciar-toolkit` | `design-tokens.json`, `toolkit.config.json` |
| **`landing-actualizar`** | 🟠 wrapper | MICRO | 15 | — | solo MD | `landing-aplicar`, `landing-auditar`, `landing-design-guardian`, `landing-recopilar` | `landing-design-guardian` | `DESIGN.md`, `TOKENS.json`, `scope.json` |
| **`landing-aplicar`** | 🟠 wrapper | MICRO | 32 | — | solo MD | `landing-design-guardian`, `landing-recopilar` | `iniciar-toolkit`, `landing-actualizar`, `landing-design-guardian`, `landing-uniformizar` | `DESIGN.md`, `TOKENS.json`, `scope.json` |
| **`landing-auditar`** | 🟠 wrapper | MICRO | 19 | — | solo MD | `landing-design-guardian`, `landing-recopilar` | `iniciar-toolkit`, `landing-actualizar`, `landing-design-guardian`, `landing-uniformizar` | `DESIGN.md`, `scope.json` |
| **`landing-design-guardian`** | 🟢 core | MESO | 94 | — | S:2 | `design-tokens-source`, `landing-actualizar`, `landing-aplicar`, `landing-auditar`, `landing-recopilar`, `landing-uniformizar`, `landing-verificar`, `routes-architect` | `busqueda`, `dark-theme-architect`, `design-orchestrator`, `design-tokens-source`, `landing-actualizar`, `landing-aplicar`, `landing-auditar`, `landing-page-optimization-engineering` *(+6)* | `DESIGN.md`, `TOKENS.json`, `design-tokens.json`, `routes-map.json`, `scope.json` *(+1)* |
| **`landing-page-optimization-engineering`** | 🟢 core | MESO | 62 | `seed optimizar` (`optimize`, `lpo`) | S:1 R:3 | `busqueda`, `design-tokens-source`, `landing-design-guardian` | `iniciar-toolkit`, `website-landing-cloner` | `baseline.json`, `design-tokens.json`, `routes-map.json`, `scope.json`, `toolkit.config.json` |
| **`landing-recopilar`** | 🟠 wrapper | MICRO | 26 | — | solo MD | `design-tokens-source`, `landing-design-guardian` | `design-tokens-source`, `iniciar-toolkit`, `landing-actualizar`, `landing-aplicar`, `landing-auditar`, `landing-design-guardian`, `landing-uniformizar` | `DESIGN.md`, `TOKENS.json`, `design-tokens.json`, `scope.json`, `toolkit.config.json` |
| **`landing-uniformizar`** | 🟠 wrapper | MICRO | 20 | — | solo MD | `landing-aplicar`, `landing-auditar`, `landing-design-guardian`, `landing-recopilar`, `landing-verificar` | `iniciar-toolkit`, `landing-design-guardian` | `scope.json` |
| **`landing-verificar`** | 🟠 wrapper | MICRO | 20 | — | solo MD | `landing-design-guardian` | `iniciar-toolkit`, `landing-design-guardian`, `landing-uniformizar` | — |
| **`mejorar-vista-fija`** | 🟡 micro-pattern | MICRO | 111 | — | solo MD | — | `frontend-standards`, `iniciar-toolkit`, `screen-builder-sdd`, `screen-spec-architect` | `toolkit.config.json` |
| **`motion-design-engineer`** | 🔵 specialist | MICRO | 96 | — | S:3 R:13 | `design-tokens-source`, `landing-design-guardian` | `design-tokens-source`, `enterprise-sidebar`, `iniciar-toolkit`, `system-state-screens` | `design-tokens.json`, `toolkit.config.json` |
| **`resaltar-fila-abierta`** | 🟡 micro-pattern | MICRO | 80 | — | solo MD | — | `frontend-standards`, `iniciar-toolkit`, `screen-spec-architect` | `toolkit.config.json` |
| **`responsividad`** | 🟡 micro-pattern | MICRO | 130 | — | solo MD | — | `frontend-standards`, `iniciar-toolkit`, `screen-builder-sdd`, `screen-spec-architect`, `website-landing-cloner` | — |
| **`screen-builder-sdd`** | 🟢 core | MICRO | 74 | `seed construir` (`build-ui`, `builder`) | S:1 R:1 | `change-governance`, `design-tokens-source`, `enterprise-sidebar`, `mejorar-vista-fija`, `mock-free-audit`, `responsividad`, `screen-designer-sdd`, `screen-spec-architect` *(+1)* | `appsec-engineering`, `design-orchestrator`, `iniciar-toolkit`, `pt`, `screen-designer-sdd`, `token-codemod` | `00_relacional.md`, `01_frontend.md`, `CHG-XXXX`, `design-tokens.json`, `routes-map.json` *(+1)* |
| **`spec-deliverables-docx`** | 🟢 core | MESO | 30 | — | S:1 R:1 | — | — | `baseline.json`, `brs.md`, `conops.md`, `opscon`, `rnf-iso25010.json` *(+3)* |
| **`system-state-screens`** | 🟢 core | MICRO | 117 | — | R:3 | `motion-design-engineer`, `routes-architect` | `busqueda`, `design-tokens-source`, `iniciar-toolkit`, `mock-free-audit`, `routes-architect`, `screen-builder-sdd`, `screen-spec-architect` | `AGENTS.md`, `design-tokens.json`, `plan.md`, `routes-map.json`, `toolkit.config.json` |
| **`tabla-orden-dinamico`** | 🟡 micro-pattern | MICRO | 112 | — | solo MD | — | `iniciar-toolkit`, `screen-spec-architect` | `toolkit.config.json` |
| **`token-codemod`** | 🟢 core | MICRO | 62 | `seed migrar-tokens` (`token-codemod`) | S:3 R:1 T:1 | `screen-builder-sdd` | `design-orchestrator` | — |
| **`website-landing-cloner`** | 🟢 core | MESO | 53 | `seed clonar` (`cloner`, `clone-landing`) | S:1 R:1 | `busqueda`, `design-tokens-source`, `landing-design-guardian`, `landing-page-optimization-engineering`, `responsividad` | — | `DESIGN.md`, `TOKENS.json`, `design-tokens.json` |

### E7 · Bucle Cíclico, Gobierno de Cambios, Documentación y DevOps/Git (8 skills)

| Skill | Tier | Ciclo | Líneas | CLI `seed` | Recursos | Llama a (Hijas / Salientes) | Es llamada por (Padres / Entrantes) | Artefactos clave |
| :--- | :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **`actualizar-contexto`** | 🟢 core | MICRO | 74 | — | solo MD | `db-guardian` | `backend-architect`, `change-governance`, `iniciar-toolkit`, `pt`, `routes-architect` | `05-RTM.json`, `CATALOGO_RUTAS.md`, `DB-XXXX`, `DICCIONARIO_BD.md`, `routes-map.json` |
| **`change-governance`** | 🟢 core | MICRO | 103 | `seed cambio` (`chg`) | S:1 R:2 | `actualizar-contexto`, `mock-free-audit` | `appsec-engineering`, `backend-architect`, `busqueda`, `cl-flare`, `dark-theme-architect`, `db-guardian`, `design-orchestrator`, `design-tokens-source` *(+6)* | `05-RTM.json`, `CHANGELOG_INTERNO.md`, `CHG-XXXX` |
| **`crear-guia-tecnica`** | 🔵 specialist | MESO | 160 | — | solo MD | `crear-manual-usuario` | `crear-plan-maestro`, `iniciar-toolkit` | `CLAUDE.md` |
| **`crear-manual-usuario`** | 🔵 specialist | MESO | 148 | — | S:1 | — | `crear-guia-tecnica`, `iniciar-toolkit` | — |
| **`diagnostico-staging`** | 🔵 specialist | MICRO | 103 | — | solo MD | — | `iniciar-toolkit`, `update-main-staging` | `toolkit.config.json` |
| **`reporte-semanal-resumen`** | 🔵 specialist | MICRO | 65 | — | S:1 | — | `iniciar-toolkit` | `toolkit.config.json` |
| **`resolver-conflicto-merge`** | 🔵 specialist | MICRO | 119 | — | solo MD | — | `iniciar-toolkit` | — |
| **`update-main-staging`** | 🔵 specialist | MESO | 115 | — | solo MD | `diagnostico-staging` | `infra-as-is-to-be`, `iniciar-toolkit` | `toolkit.config.json` |

### 5.1 Detalle de Referencias Salientes de `iniciar-toolkit` (36 skills)

`actualizar-contexto` · `busqueda` · `change-governance` · `cl-flare` · `crear-guia-tecnica` · `crear-manual-usuario` · `crear-plan-maestro` · `db-guardian` · `design-tokens-source` · `diagnostico-staging` · `diccionario-datos` · `enterprise-sidebar` · `frontend-review` · `frontend-standards` · `landing-aplicar` · `landing-auditar` · `landing-page-optimization-engineering` · `landing-recopilar` · `landing-uniformizar` · `landing-verificar` · `mejorar-vista-fija` · `mock-free-audit` · `motion-design-engineer` · `repo-playbook` · `reporte-semanal-resumen` · `resaltar-fila-abierta` · `resolver-conflicto-merge` · `responsividad` · `routes-architect` · `screen-builder-sdd` · `screen-designer-sdd` · `screen-spec-architect` · `support-db` · `system-state-screens` · `tabla-orden-dinamico` · `update-main-staging`

### 5.2 Detalle de Referencias Salientes de `pt` (23 skills)

`actualizar-contexto` · `appsec-engineering` · `backend-architect` · `busqueda` · `change-governance` · `cl-flare` · `db-guardian` · `design-tokens-source` · `engineering-qa` · `generador-requerimientos-csv` · `infra-as-is-to-be` · `iniciar-toolkit` · `mock-free-audit` · `repo-playbook` · `routes-architect` · `screen-builder-sdd` · `screen-designer-sdd` · `spec-brs` · `spec-conops` · `spec-opscon` · `spec-srs` · `spec-strs` · `spec-syrs`

### 5.3 Relaciones Secundarias (solo en `references/*.md`)

- **`component-token-mapper`** → `dark-theme-architect`, `design-orchestrator`, `design-system-docs`, `design-tokens-source`, `enterprise-sidebar`, `frontend-review`, `frontend-standards`, `landing-design-guardian`, `motion-design-engineer`, `screen-builder-sdd`, `screen-designer-sdd`, `system-state-screens`, `token-codemod`
- **`dark-theme-architect`** → `design-discovery`, `design-system-docs`, `enterprise-sidebar`, `frontend-review`, `frontend-standards`, `motion-design-engineer`, `screen-builder-sdd`, `screen-designer-sdd`, `system-state-screens`, `token-codemod`
- **`design-discovery`** → `component-token-mapper`, `dark-theme-architect`, `design-system-docs`, `design-tokens-source`, `enterprise-sidebar`, `frontend-review`, `frontend-standards`, `landing-design-guardian`, `motion-design-engineer`, `screen-builder-sdd`, `screen-designer-sdd`, `system-state-screens`, `token-codemod`
- **`design-orchestrator`** → `enterprise-sidebar`, `frontend-standards`, `motion-design-engineer`, `screen-designer-sdd`, `system-state-screens`
- **`design-system-docs`** → `component-token-mapper`, `dark-theme-architect`, `design-discovery`, `design-tokens-source`, `enterprise-sidebar`, `frontend-review`, `frontend-standards`, `landing-design-guardian`, `motion-design-engineer`, `screen-builder-sdd`, `screen-designer-sdd`, `system-state-screens`, `token-codemod`
- **`design-tokens-source`** → `design-discovery`, `design-orchestrator`, `design-system-docs`, `frontend-review`, `screen-builder-sdd`, `screen-designer-sdd`, `token-codemod`
- **`landing-page-optimization-engineering`** → `change-governance`, `routes-architect`
- **`pt`** → `crear-plan-maestro`
- **`screen-spec-architect`** → `change-governance`, `frontend-review`, `frontend-standards`, `motion-design-engineer`
- **`token-codemod`** → `component-token-mapper`, `dark-theme-architect`, `design-discovery`, `design-orchestrator`, `design-system-docs`, `design-tokens-source`, `enterprise-sidebar`, `frontend-review`, `frontend-standards`, `landing-design-guardian`, `motion-design-engineer`, `screen-designer-sdd`, `system-state-screens`

---

## 6. ⚙️ Mapa de Comandos Globales `seed` CLI → Skill

| Comando `seed` (ES / EN) | Skill / Script Destino | Propósito |
| :--- | :--- | :--- |
| `seed donde` (`where`) | `scripts/seed.mjs` | Rutas del toolkit y proyecto actual |
| `seed actualizar` (`sync`) | `scripts/install.mjs` | Sincroniza proyecto actual |
| `seed actualizar-global` (`sync-global`) | `scripts/install.mjs` | Sincroniza Claude + Antigravity + Codex global |
| `seed iniciar` (`init`) | `iniciar-toolkit/setup.py` | Detecta stack/UI/BD y crea `toolkit.config.json` |
| `seed pt` (`prompt`, `tactico`) | `pt/scripts/pt-cli.mjs` | Orquestador autónomo + loop + gate + SDD |
| `seed ciclo` (`iso`, `rtm`) | `scripts/iso-lifecycle-cli.mjs` | Ciclo ISO 29148/15288/25010 (auditar, congelar, impacto, docx) |
| `seed playbook` (`reconocer`) | `repo-playbook/scripts/playbook-cli.mjs` | Playbook de repo ajeno (`PROJECT_PLAYBOOK.md`) |
| `seed requerimientos` (`req-csv`) | `generador-requerimientos-csv/scripts/req-csv-cli.mjs` | Catálogo institucional 3 hojas CSV (RFC 4180) |
| `seed infra` (`as-is-to-be`) | `infra-as-is-to-be/scripts/infra-cli.mjs` | Infraestructura AS-IS / TO-BE (6 capas + caché) |
| `seed cf` (`cl-flare`) | `cl-flare/scripts/cl-flare-cli.mjs` | Orquestador Cloudflare (25 skills externas) |
| `seed rutas` (`routes`, `mapa`) | `routes-architect/scripts/routes-cli.mjs` | Arquitectura de rutas FE/API/WS |
| `seed bd` (`db`, `database`) | `db-guardian/scripts/db-guardian-cli.mjs` | Guardián activo de BD y ER |
| `seed rediseno` (`redesign`) | `design-orchestrator/scripts/orchestrator-cli.mjs` | D0 Orquestador de Capa de Diseño |
| `seed descubrir-diseno` (`design-discovery`) | `design-discovery/scripts/discovery-cli.mjs` | D1 Pre-extracción y deuda visual |
| `seed tokens` (`diseno`) | `design-tokens-source/scripts/tokens-cli.mjs` | D2 Tokens claro/oscuro WCAG |
| `seed tema-oscuro` (`dark-theme`) | `dark-theme-architect/scripts/dark-theme-cli.mjs` | D3 Tema oscuro DT-001..DT-012 |
| `seed parametrizar` (`component-tokens`) | `component-token-mapper/scripts/mapper-cli.mjs` | D4 Tokens por componente |
| `seed docs-diseno` (`design-docs`) | `design-system-docs/scripts/docs-cli.mjs` | D5 Documentación humanos + IA |
| `seed migrar-tokens` (`token-codemod`) | `token-codemod/scripts/codemod-cli.mjs` | D6 Migración segura a tokens |
| `seed pantallas` (`screens`) | `screen-spec-architect/scripts/screens-cli.mjs` | SDD #1 Especificación SCR-XXX |
| `seed disenar` (`sdd-ui`) | `screen-designer-sdd/scripts/screen-designer-cli.mjs` | SDD #2 Diseño 00_relacional + 01_frontend |
| `seed construir` (`build-ui`) | `screen-builder-sdd/scripts/screen-builder-cli.mjs` | SDD #3 Construcción Frontend-First |
| `seed backend` (`be`) | `backend-architect/scripts/backend-cli.mjs` | Arquitectura interna Backend BE-001..BE-008 |
| `seed seguridad` (`appsec`) | `appsec-engineering/scripts/appsec-cli.mjs` | AppSec OWASP SEC-001..SEC-010 |
| `seed qa` (`pruebas`) | `engineering-qa/scripts/qa-cli.mjs` | Engineering QA QA-001..QA-006 |
| `seed escanear` (`scan`) | `mock-free-audit/scripts/scan-mocks.mjs` | Auditoría anti-mock MK-001..MK-015 |
| `seed clonar` (`cloner`) | `website-landing-cloner/scripts/cloner-cli.mjs` | Cloner de landing (DevTools + Playwright) |
| `seed busqueda` (`seo`) | `busqueda/scripts/seo-cli.mjs` | SEO Full-Stack + GEO/AEO + JSON-LD |
| `seed optimizar` (`lpo`) | `landing-page-optimization-engineering/scripts/landing-opt-cli.mjs` | Optimización CWV / activos / CRO |
| `seed cambio` (`chg`) | `change-governance/scripts/change-registry.mjs` | Fichas CHG-XXXX y métricas SIGCS |
| `seed externas` (`external`) | `scripts/sync-external.mjs` | Submódulos read-only (Cloudflare + SDD) |
| `seed nueva-skill` (`new-skill`) | `scripts/seed.mjs` | Scaffolding validado de skill nueva |
| `seed verificar` (`verify`) | `tests/verify-toolkit.mjs` | Suite de verificación del toolkit |

---

## 7. ☁️ Dependencias Externas Read-Only (`external/`)

### 7.1 Cloudflare Skills (`external/cloudflare-skills/` — 25 skills, orquestadas por `/cl-flare`)

`agents-sdk` · `artifacts` · `basin` · `cf-cli` · `cloudflare` · `cloudflare-app-bootstrap` · `cloudflare-email-service` · `cloudflare-one` · `cloudflare-one-migrations` · `durable-objects` · `flagship` · `frameworks-on-cloudflare` · `gateway-workers` · `k2` · `nextjs-on-cloudflare` · `programmable-flow-protection` · `sandbox-migrate-to-next` · `sandbox-next` · `sandbox-stable` · `turnstile-spin` · `web-perf` · `workers-best-practices` · `workers-development` · `workers-profiling` · `wrangler`

### 7.2 Referencias SDD (`external/` — consumidas por `/pt`)

- `external/spec-kit` → Proyectos **Greenfield** (`spec.md → plan.md → tasks.md`)
- `external/openspec` → Proyectos **Brownfield** (`proposal.md → spec delta → design.md → tasks.md`)

---

## 8. 🛠️ Plan Práctico Sugerido para Reestructurar

1. **Reducir ruido (59 → ~53 o menos skills):**
   - Consolidar los **6 wrappers** `landing-recopilar`, `landing-auditar`, `landing-aplicar`, `landing-verificar`, `landing-actualizar` y `landing-uniformizar` dentro de `landing-design-guardian`.
   - Evaluar si `support-db` y `diccionario-datos` pueden integrarse como modos/subcomandos de `db-guardian`.
2. **Desacoplar el enrutamiento:**
   - Dejar a `pt` como **único enrutador/orquestador global** y aligerar `iniciar-toolkit` para que solo cree `toolkit.config.json`.
3. **Conectar la skill huérfana:**
   - Referenciar `spec-deliverables-docx` desde `spec-srs` / `spec-brs` / `skills-hierarchy.json` y `seed ciclo exportar-docx`.
4. **Limpiar artefactos residuales:**
   - Borrar `.agents/skills/` (solo contiene `__pycache__/*.pyc`).
   - Actualizar conteos en `docs/ARQUITECTURA_Y_FLUJO_SKILLS.md` y `README.md` (`59` propias, `25` externas CF, tiers reales).
5. **Validar tras cada cambio:**
   - Ejecutar `seed verificar` y `seed sync-global --skip-pull --dry-run` antes de propagar.
