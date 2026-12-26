# 🗺️ Arquitectura, Flujo Natural y Auditoría Completa de Skills

> **Inventario auditado:** **59 skills propias** (`.claude/skills/`) + **25 skills externas oficiales de Cloudflare** (`external/cloudflare-skills/`, read-only) = **84 skills instalables** + **2 librerías SDD de plantillas read-only** (`external/spec-kit` y `external/openspec`, consumidas por `/pt`).  
> **Vista por Capas y Submódulos (`L0`–`L5`):** Ver [`MAPA_CAPAS_Y_SUBMODULOS.md`](MAPA_CAPAS_Y_SUBMODULOS.md) (derivada 1:1 de [`skills-hierarchy.json`](../skills-hierarchy.json), `taxonomyVersion: 1.0.0`).  
> **Objetivo:** Ordenar el ecosistema por **necesidad real**, transparentar qué skills alimentan a qué otras skills (grafo de artefactos), y separar con honestidad qué es **Core**, qué es **Especialista**, qué es **Micro-patrón UI** y qué son **Atajos/Wrappers candidatos a consolidar**.

---

## 00. 🏛️ Esquema Maestro de Derivación Progresiva y Ciclos (`ISO/IEC/IEEE 29148:2018` · `15288:2023` · `25010:2023`)

> **Fuente de verdad verificada por máquina:** [`skills-hierarchy.json`](../skills-hierarchy.json) · **CLI ejecutable:** `seed ciclo <mapa|iniciar|crear|tokens|validar-doc|auditar|congelar|impacto>`.  
> La documentación y el desarrollo evolucionan mediante **derivación progresiva descendente** combinada con **bucles iterativos de validación y propagación ascendente vía RTM**, generando además la arquitectura híbrida **`docs/requirements/`** (`.md` + `.json`/`.yaml`/`.csv`/`.mmd`/`.feature`) con presupuesto estricto de **`4,000–9,000` tokens por turno**.

```mermaid
flowchart TD
    E0["⚡ E0 · Transversal: /pt + /iniciar-toolkit<br/>(Contexto + Orquestación sin alucinaciones)"]

    E1["1️⃣ E1 · Estrategia y Operación Global [MACRO]<br/>BRS + ConOps + Glosario<br/>(/spec-brs · /spec-conops · /repo-playbook · /crear-plan-maestro)"]
    E2["2️⃣ E2 · Necesidades y Escenarios [MESO]<br/>StRS + OpsCon<br/>(/spec-opscon · /spec-strs · /generador-requerimientos-csv · /screen-spec-architect)"]
    E3["3️⃣ E3 · Sistema Integrado [MACRO · opcional en SW puro]<br/>SyRS<br/>(/spec-syrs · /infra-as-is-to-be · /cl-flare)"]
    E4["4️⃣ E4 · Requisitos SW y Calidad [MESO]<br/>SRS + ISO/IEC 25010:2023 + Contratos<br/>(/spec-srs · /routes-architect · /db-guardian · /design-discovery · /design-tokens-source · /dark-theme-architect · /component-token-mapper · /design-system-docs · /design-orchestrator · /screen-designer-sdd)"]
    E5["5️⃣ E5 · Trazabilidad e Inspección [MESO]<br/>RTM (05-RTM.json) + Auditoría ISO 29148<br/>(seed ciclo auditar --strict · /appsec-engineering · /engineering-qa · /mock-free-audit)"]
    E6["6️⃣ E6 · Línea Base y Construcción [MESO/MICRO]<br/>Requirements Baseline (SHA-256) + Código Real<br/>(seed ciclo congelar · /backend-architect · /screen-builder-sdd · /token-codemod · Landing)"]
    E7["7️⃣ E7 · Bucle Cíclico y Evolución [MICRO/MESO]<br/>Change Governance + Contexto + Deploy<br/>(/change-governance · /actualizar-contexto · Guías/Manuales · Staging)"]

    E0 --> E1 --> E2 --> E3 --> E4 --> E5 --> E6 --> E7
    E2 -.->|"SW puro (SyRS consolidado)"| E4

    E7 -->|"⬆️ Propagación ascendente vía RTM<br/>(seed ciclo impacto → OpsCon/StRS → SRS → RTM)"| E2
    E7 -->|"🔄 Iteración incremental Delta (Sprint / Release)"| E2
```

### Sincronización de Ciclos a Tres Velocidades

| Horizonte | Frecuencia Típica | Documentos que se Crean / Actualizan | Objetivo del Bucle |
| :--- | :--- | :--- | :--- |
| **Ciclo Macro** *(Proyecto / Versión Mayor)* | Inicio del proyecto y cierres de fase | `01-BRS.md`, `01-ConOps.md`, `00-GLOSARIO.md`, `03-SyRS.md` | Fijar visión, alcance macro, restricciones legales y arquitectura de referencia. |
| **Ciclo Meso** *(Incremento / Release 4–8 sem)* | Cada entrega funcional | `02-StRS.md`, `02-OpsCon.md`, `04-SRS.md`, `05-RTM.json`, `baselines/` | Detallar, validar y congelar la línea base del bloque funcional que entra a construcción. |
| **Ciclo Micro** *(Sprint / Cambio 1–2 sem)* | Cada sprint o hallazgo técnico | Criterios Gherkin, Delta `SRS`, `05-RTM.json`, `CHG-XXXX` | Absorber aprendizajes de pruebas y demos sin perder consistencia con `BRS` ni `OpsCon`. |

### Tres Reglas Operativas Anti-Retrabajo (Validadas por `seed ciclo auditar --strict`)
1. **Derivación descendente estricta (`ISO-002`):** Ningún `RF` existe en el `SRS` / `RTM` sin su escenario en `OpsCon` o necesidad en `StRS` vinculada al `BRS`.
2. **Actualización ascendente ante cambios (`ISO-005` + `seed ciclo impacto`):** Si un ajuste técnico altera reglas o flujos, se actualiza primero `OpsCon`/`StRS`, luego `SRS` y finalmente la `RTM` (`changeHistory` + nueva línea base).
3. **Detalle progresivo *"justo a tiempo"* (`ISO-003`):** `BRS + ConOps` cubren el 100% macro; `OpsCon + SRS + RTM` se detallan con precisión granular (`Gherkin`, `module`, `qaVerification`) solo para el incremento `ACTIVO` (el resto queda `DIFERIDO`).

### Jerarquía de las 59 Skills por Etapa Normativa (`E0..E7`)

<details>
<summary><b>⚡ E0 · Orquestación y Contexto Transversal (2 skills)</b></summary>
`/pt` *(Core)* · `/iniciar-toolkit` *(Core)*
</details>
<details>
<summary><b>1️⃣ E1 · Estrategia y Operación Global — BRS + ConOps + Glosario (4 skills · Ciclo Macro)</b></summary>
`/spec-brs` *(Core)* · `/spec-conops` *(Core)* · `/repo-playbook` *(Core)* · `/crear-plan-maestro` *(Core)*
</details>
<details>
<summary><b>2️⃣ E2 · Necesidades y Escenarios de Uso — StRS + OpsCon (4 skills · Ciclo Meso)</b></summary>
`/spec-opscon` *(Core)* · `/spec-strs` *(Core)* · `/generador-requerimientos-csv` *(Core)* · `/screen-spec-architect` *(Core)*
</details>
<details>
<summary><b>3️⃣ E3 · Sistema Integrado — SyRS condicional (3 skills · Ciclo Macro)</b></summary>
`/spec-syrs` *(Core)* · `/infra-as-is-to-be` *(Core)* · `/cl-flare` *(Core · orquesta 25 skills externas Cloudflare)*
</details>
<details>
<summary><b>4️⃣ E4 · Requisitos SW, Calidad ISO 25010 y Contratos (12 skills · Ciclo Meso)</b></summary>
`/spec-srs` *(Core)* · `/routes-architect` *(Core)* · `/db-guardian` *(Core)* · `/support-db` *(Especialista)* · `/diccionario-datos` *(Especialista)* · `/design-discovery` *(Especialista)* · `/design-tokens-source` *(Core)* · `/dark-theme-architect` *(Especialista)* · `/component-token-mapper` *(Core)* · `/design-system-docs` *(Especialista)* · `/design-orchestrator` *(Core)* · `/screen-designer-sdd` *(Core)*
</details>
<details>
<summary><b>5️⃣ E5 · Trazabilidad Bidireccional e Inspección — RTM + Calidad (3 skills · Ciclo Meso/Micro)</b></summary>
`/appsec-engineering` *(Core)* · `/engineering-qa` *(Core)* · `/mock-free-audit` *(Core)*
</details>
<details>
<summary><b>6️⃣ E6 · Línea Base y Construcción Controlada (21 skills · Ciclo Meso/Micro)</b></summary>
`/backend-architect` *(Core)* · `/screen-builder-sdd` *(Core)* · `/token-codemod` *(Core)* · `/system-state-screens` *(Core)* · `/enterprise-sidebar` *(Especialista)* · `/motion-design-engineer` *(Especialista)* · `/frontend-standards` *(Especialista)* · `/frontend-review` *(Especialista)* · 4 Micro-patrones (`responsividad`, `mejorar-vista-fija`, `tabla-orden-dinamico`, `resaltar-fila-abierta`) · `/website-landing-cloner` *(Core)* · `/landing-design-guardian` *(Core)* · `/busqueda` *(Core)* · `/landing-page-optimization-engineering` *(Core)* · 6 Atajos `landing-*`
</details>
<details>
<summary><b>7️⃣ E7 · Bucle Cíclico, Evolución y Despliegue (8 skills · Ciclo Micro/Meso)</b></summary>
`/change-governance` *(Core)* · `/actualizar-contexto` *(Core)* · `/crear-guia-tecnica` *(Especialista)* · `/crear-manual-usuario` *(Especialista)* · `/reporte-semanal-resumen` *(Especialista)* · `/resolver-conflicto-merge` *(Especialista)* · `/update-main-staging` *(Especialista)* · `/diagnostico-staging` *(Especialista)*
</details>

---

## 0. 🔄 Ciclo de Vida Completo del Software (SDLC End-to-End con `/pt`, Spec Kit y OpenSpec)

Así entra **`/pt`** junto con **`external/spec-kit`** (proyectos nuevos) y **`external/openspec`** (repositorios existentes/mantenimiento) dentro del ciclo completo de ingeniería de software, desde el día 0 hasta producción y evolución continua:

```mermaid
flowchart TD
    REQ(["💡 Idea, Feature, Bug o Repo Ajeno"])
    PT["⚡ FASE 0 · Entrada Táctica: /pt<br/>seed pt contexto → 0 alucinaciones<br/>(#ejecutar | #plan | #prompt | #skill)"]

    REQ --> PT

    subgraph F1["FASE 1 · Reconocimiento y Fundamento"]
        direction LR
        GF["🌱 Proyecto Nuevo (Greenfield)<br/>/iniciar-toolkit → /crear-plan-maestro"]
        BF["🏗️ Repo Existente / Ajeno (Brownfield)<br/>/repo-playbook → /iniciar-toolkit"]
    end

    subgraph F2["FASE 2 · Especificación SDD y Contratos"]
        direction TB
        SK["📘 external/spec-kit<br/>spec.md → plan.md → tasks.md"]
        OS["📙 external/openspec<br/>proposal.md → spec delta → design.md → tasks.md"]
        CON["📐 Contratos Compartidos<br/>/routes-architect (routes-map.json)<br/>/db-guardian (DICCIONARIO_BD.md)<br/>/design-tokens-source (design-tokens.json)"]
        SK --> CON
        OS --> CON
    end

    subgraph F3["FASE 3 · Construcción Especializada en Paralelo"]
        direction LR
        FE["🎨 Frontend SDD<br/>/screen-spec-architect → /screen-designer-sdd<br/>→ /screen-builder-sdd → /system-state-screens"]
        BE["🗄️ Backend & Datos<br/>/backend-architect + /db-guardian<br/>(+ /support-db)"]
        PUB["🌐 Sitio Público<br/>/landing-design-guardian → /busqueda (SEO/GEO)<br/>→ /landing-page-optimization-engineering"]
    end

    subgraph F4["FASE 4 · Seguridad AppSec, Engineering QA, Cero Mocks y Gobernanza"]
        QA["🛡️ /appsec-engineering (--strict) + /engineering-qa (--strict) + /mock-free-audit (--strict)"]
        CHG["📋 /change-governance (CHG-XXXX + commits)"]
        QA --> CHG
    end

    subgraph F5["FASE 5 · Despliegue y Cierre Documental"]
        direction LR
        DEP["☁️ Deploy & Git<br/>/cl-flare (25 skills CF) | GCP staging<br/>+ /resolver-conflicto-merge"]
        DOC["📚 Documentación Viva<br/>/actualizar-contexto → /crear-guia-tecnica<br/>+ /crear-manual-usuario + /reporte-semanal-resumen"]
    end

    PT -->|"Proyecto nuevo"| GF --> SK
    PT -->|"Repo existente / cambio"| BF --> OS

    CON --> FE
    CON --> BE
    CON --> PUB

    FE --> QA
    BE --> QA
    PUB --> QA

    CHG --> DEP
    CHG --> DOC

    DEP -.->|"🔄 Nueva iteración / mantenimiento"| PT
```

---

## 0B. 🁢 Mini-Orquestadores por Capa (Efecto Dominó · Pestañas Interactivas)

Despliega cada capa para ver su **inventario exacto**, su **diagrama de procedimiento tipo dominó** (qué entra, en qué orden actúan las skills y qué compuerta dispara la siguiente capa):

<details open>
<summary><b>🁣 CAPA 0 · Arranque, Orquestación y Contexto Base (5 skills)</b></summary>

* **Propósito:** Establecer la identidad técnica y las reglas de negocio del repositorio antes de tocar código o definir contratos.
* **Inventario:** `/pt` *(Orquestador + Loop)* · `/iniciar-toolkit` · `/repo-playbook` · `/crear-plan-maestro` · `/generador-requerimientos-csv`.

```mermaid
flowchart LR
    IN(["📥 Entrada: Repo nuevo o ajeno"]) --> PT["⚡ /pt (seed pt contexto)<br/>Detecta Greenfield vs Brownfield"]
    PT -->|"Brownfield"| RP["📘 /repo-playbook<br/>PROJECT_PLAYBOOK.md + AGENTS.md"]
    PT -->|"Greenfield"| IT["🚀 /iniciar-toolkit<br/>toolkit.config.json"]
    RP --> IT
    IT --> PM["📜 /crear-plan-maestro<br/>RF · CU · RBAC · Out-of-Scope"]
    PM --> CSV["📊 /generador-requerimientos-csv<br/>3 Hojas CSV (Catálogo + BDD)"]
    CSV -->|"✅ Gate C0: Contexto + Reglas + CSVs listos"| NEXT(["➡️ Dispara CAPA 1"])
```

</details>

<details>
<summary><b>🁤 CAPA 1 · Contratos Técnicos — Fuentes Únicas de Verdad (5 skills)</b></summary>

* **Propósito:** Congelar rutas, esquema de base de datos y tokens visuales para que Frontend, Backend y QA no inventen nombres.
* **Inventario:** `/routes-architect` · `/db-guardian` · `/support-db` · `/diccionario-datos` · `/design-tokens-source`.

```mermaid
flowchart LR
    IN(["📥 Desde CAPA 0"]) --> RA["🗺️ /routes-architect<br/>routes-map.json + CATALOGO_RUTAS.md"]
    IN --> DBG["🗄️ /db-guardian (+ /support-db, /diccionario-datos)<br/>DICCIONARIO_BD.md + ER Mermaid"]
    IN --> DTS["🎨 /design-tokens-source<br/>design-tokens.json (WCAG 2.2 AA)"]
    RA --> GATE{"🔒 Gate C1<br/>rutas + bd + tokens OK?"}
    DBG --> GATE
    DTS --> GATE
    GATE -->|"✅ PASS"| NEXT(["➡️ Dispara CAPA 2"])
```

</details>

<details>
<summary><b>🁥 CAPA 2 · Planificación SDD y Diseño de Pantallas (3 skills + 2 libs externas)</b></summary>

* **Propósito:** Convertir los contratos de Capa 1 en especificaciones verificables, diseño por pantalla y tareas atómicas (`tasks.md`).
* **Inventario:** `/pt #plan` (`external/spec-kit` o `external/openspec`) · `/screen-spec-architect` · `/screen-designer-sdd`.

```mermaid
flowchart LR
    IN(["📥 Desde CAPA 1"]) --> PLAN["📋 /pt #plan<br/>Spec Kit (nuevo) | OpenSpec (existente)"]
    PLAN -->|"tasks.md + spec/proposal"| SSA["📐 /screen-spec-architect<br/>SCR-XXX por módulo"]
    SSA --> SDS["🖌️ /screen-designer-sdd<br/>00_relacional.md + 01_frontend.md"]
    SDS -->|"✅ Gate C2: Plan y Diseño aprobados"| NEXT(["➡️ Dispara CAPA 3"])
```

</details>

<details>
<summary><b>🁦 CAPA 3 · Construcción Especializada — Código Real (20 skills)</b></summary>

* **Propósito:** Implementar código real de Frontend, Backend, Sitio Público y Animaciones sin desviarse de Capas 1 y 2.
* **Inventario:**
  * *Frontend:* `/screen-builder-sdd` · `/system-state-screens` · `/enterprise-sidebar` · `/motion-design-engineer` · `/frontend-standards` · `/responsividad` · `/mejorar-vista-fija` · `/tabla-orden-dinamico` · `/resaltar-fila-abierta`.
  * *Backend:* `/backend-architect`.
  * *Sitio Público:* `/website-landing-cloner` · `/landing-design-guardian` *(+ 6 atajos `landing-*`)* · `/busqueda` · `/landing-page-optimization-engineering`.

```mermaid
flowchart LR
    IN(["📥 Desde CAPA 2"]) --> BE["⚙️ /backend-architect<br/>Capas · Transacciones · Fronteras"]
    IN --> FE["🧱 /screen-builder-sdd<br/>+ /system-state-screens + /enterprise-sidebar<br/>+ /motion-design-engineer + micro-patrones"]
    IN --> PUB["🌐 /website-landing-cloner / /landing-design-guardian<br/>→ /busqueda (SEO) → /landing-page-optimization-engineering"]
    BE --> GATE{"🔒 Gate C3<br/>Código compilado?"}
    FE --> GATE
    PUB --> GATE
    GATE -->|"✅ PASS"| NEXT(["➡️ Dispara CAPA 4"])
```

</details>

<details>
<summary><b>🁧 CAPA 4 · Calidad, Seguridad, Anti-Mock e Infraestructura (9 skills + 25 Cloudflare)</b></summary>

* **Propósito:** Validar seguridad OWASP, pruebas reales, ausencia de mocks, arquitectura AS-IS/TO-BE y preparar despliegue.
* **Inventario:** `/appsec-engineering` · `/engineering-qa` · `/mock-free-audit` · `/frontend-review` · `/infra-as-is-to-be` · `/cl-flare` *(25 skills Cloudflare)* · `/update-main-staging` · `/diagnostico-staging` · `/resolver-conflicto-merge`.

```mermaid
flowchart LR
    IN(["📥 Desde CAPA 3"]) --> GATE["🔁 seed pt gate --strict<br/>/backend-architect + /appsec-engineering<br/>+ /engineering-qa + /mock-free-audit"]
    GATE -->|"❌ FAIL (auto-fix)"| FIX["🔧 Auto-corrección (máx 3 fallos)"] --> GATE
    GATE -->|"✅ PASS"| INF["🏗️ /infra-as-is-to-be → /cl-flare | GCP staging<br/>(+ /resolver-conflicto-merge)"]
    INF -->|"✅ Gate C4: Verificado y desplegable"| NEXT(["➡️ Dispara CAPA 5"])
```

</details>

<details>
<summary><b>🁨 CAPA 5 · Cierre Documental, Gobierno de Cambios y Entrega (5 skills)</b></summary>

* **Propósito:** Dejar trazabilidad formal, documentación viva sincronizada con `git diff` y entregables para equipo y gerencia.
* **Inventario:** `/change-governance` · `/actualizar-contexto` · `/crear-guia-tecnica` · `/crear-manual-usuario` · `/reporte-semanal-resumen`.

```mermaid
flowchart LR
    IN(["📥 Desde CAPA 4"]) --> CHG["📋 /change-governance<br/>Ficha CHG-XXXX + CHANGELOG_INTERNO.md"]
    CHG --> ACT["🔄 /actualizar-contexto<br/>git diff → docs/arquitectura"]
    ACT --> DOC["📚 /crear-guia-tecnica → /crear-manual-usuario (.docx)"]
    ACT --> REP["📊 /reporte-semanal-resumen"]
    DOC --> END(["🏁 Cierre Completo"])
    REP --> END
```

</details>

---

## 1. 🧩 Gráficas Separadas por Capa (Vistas Especializadas)

Para no depender de un solo diagrama grande, aquí tienes el flujo natural separado por cada capa técnica del software:

### 1.1 ⚡ Capa de Orquestación Autónoma, Loop de Auto-Revisión y SDD (`/pt`)

```mermaid
flowchart LR
    USER(["💬 /pt #auto + objetivo"]) --> CTX["seed pt contexto<br/>+ loop init (docs/pt/loop-state.json)"]
    CTX --> MODE{"¿Tipo de repo?"}

    MODE -->|"🌱 Nuevo (Greenfield)"| IT1["/iniciar-toolkit → /crear-plan-maestro"] --> SK["📘 external/spec-kit<br/>spec → plan → tasks"]
    MODE -->|"🏗️ Ajeno / Existente (Brownfield)"| RP["/repo-playbook → /iniciar-toolkit"] --> OS["📙 external/openspec<br/>proposal → delta → tasks"]
    MODE -->|"🧰 Crear nueva skill"| ANTI["Guardrail Anti-Chatarra (#skill)"] --> NEW["Nueva skill validada"]

    SK --> EXEC["⚙️ Ejecuta tarea de tasks.md<br/>con Skills Core exactas"]
    OS --> EXEC
    EXEC --> GATE["🔁 Self-Review Gate<br/>seed pt gate --strict<br/>(Backend + AppSec + QA + Anti-Mock)"]
    GATE -->|"❌ FAIL (< 3 fallos)"| FIX["🔧 Auto-corrección<br/>(loop step FAIL)"] --> EXEC
    GATE -->|"🛑 ≥ 3 fallos / max iter"| CB["Circuit Breaker (HALTED)<br/>Escala al humano"]
    GATE -->|"✅ PASS"| NEXT["Marca [x] en tasks.md<br/>→ loop finish / CHG-XXXX"]
```

### 1.2 🗄️ Capa de Backend, APIs, Base de Datos, Seguridad AppSec y QA

> **Estado actual del Backend, AppSec & QA:** Ecosistema **100% completo** en **contratos (`/routes-architect`)**, **arquitectura interna y fronteras (`/backend-architect`)**, **ciberseguridad OWASP/DevSecOps (`/appsec-engineering`)**, **pruebas sistemáticas (`/engineering-qa`)**, **gobierno de esquema BD (`/db-guardian`)**, **verificación anti-mock (`/mock-free-audit`)** y **edge serverless (`/cl-flare`)**.

```mermaid
flowchart LR
    PLAN["/pt #plan<br/>(Spec Kit / OpenSpec)"] --> RA["/routes-architect<br/>(seed rutas)<br/>REST, WS, OpenAPI, RBAC"]
    PLAN --> DBG["/db-guardian<br/>(seed bd)<br/>ER Mermaid, DB-XXXX, drift, RLS"]

    SDB["/support-db<br/>(consulta ORM read-only)"] -.-> DBG
    DD["/diccionario-datos<br/>(doc ORM + Word)"] -.-> DBG

    RA --> BA["/backend-architect<br/>(seed backend)<br/>Capas · Transacciones · Idempotencia<br/>Fronteras BE-001..BE-008"]
    DBG --> BA

    BA --> SEC["/appsec-engineering<br/>(seed seguridad --strict)<br/>OWASP · JWT HttpOnly · RBAC/ABAC<br/>SEC-001..SEC-010"]
    SEC --> EQA["/engineering-qa<br/>(seed qa --strict)<br/>Unit · Integration · Contract · E2E<br/>QA-001..QA-006"]
    EQA --> MFA["/mock-free-audit<br/>(seed escanear --strict)<br/>CRUD round-trip + Chaos Test"]
    MFA --> CHG["/change-governance<br/>(CHG-XXXX)"]
    BA -.->|"Si despliega en Edge/Workers"| CF["/cl-flare → 25 Skills Cloudflare"]
```

### 1.3 🎨 Capa de Frontend SDD, Identidad Visual y UI/UX

```mermaid
flowchart LR
    IT["toolkit.config.json"] --> DTS["/design-tokens-source<br/>(seed tokens)<br/>WCAG 2.2 AA · cero hex"]
    RA["routes-map.json"] --> SSA["/screen-spec-architect<br/>(seed pantallas)<br/>SCR-XXX por módulo"]
    DBG["DICCIONARIO_BD.md"] --> SSA
    DTS --> SSA

    SSA --> SDS["/screen-designer-sdd<br/>(seed disenar)<br/>00_relacional + 01_frontend"]
    SDS --> SBS["/screen-builder-sdd<br/>(seed construir)<br/>Multi-agente Frontend-First"]

    ES["/enterprise-sidebar<br/>(RBAC + WCAG)"] -.-> SBS
    MDES["/motion-design-engineer<br/>(SVG + CSS + WAAPI)"] -.-> SSS["/system-state-screens<br/>(15 estados/errores)"]
    SBS --> SSS

    MP["Micro-patrones UI<br/>responsividad · vista-fija<br/>orden-dinamico · resaltar-fila"] -.-> SBS
    FS["/frontend-standards"] -.-> SBS
    SBS --> FR["/frontend-review"] --> MFA["/mock-free-audit"]
```

### 1.4 🌐 Capa de Sitio Público, Landing Cloner, SEO y Rendimiento

```mermaid
flowchart LR
    WLC["/website-landing-cloner (seed clonar)<br/>Chrome DevTools + Playwright · Fases 0..8<br/>(#auditar | #extraer | #planificar | #reconstruir | #validar | #comparar)"] -->|"TOKENS.json + DESIGN.md"| DTS["/design-tokens-source"]
    DTS --> LDG["/landing-design-guardian<br/>(aísla landing del sistema privado)"]
    ATAJOS["6 Atajos landing-*<br/>(recopilar · auditar · aplicar<br/>verificar · actualizar · uniformizar)"] -.-> LDG

    RA["routes-map.json"] --> BUS["/busqueda<br/>(seed busqueda)<br/>SEO Full-Stack + GEO/AEO + JSON-LD"]
    LDG -->|"scope.json + tokens"| BUS

    BUS -->|"score 0-100 + Soft-404"| LPO["/landing-page-optimization-engineering<br/>(seed optimizar)<br/>CWV · activos · CRO · lighthouserc"]
    LDG --> LPO
```

### 1.5 📝 Capa de Documentación Viva y Gobierno de Cambios (Docs)

```mermaid
flowchart LR
    RP["/repo-playbook<br/>PROJECT_PLAYBOOK.md + AGENTS.md + ADRs"] --> PM["/crear-plan-maestro<br/>RF · CU · RBAC · Out-of-Scope"]
    CODE["Cambios en código (C2–C4)"] --> CHG["/change-governance<br/>(seed cambio)<br/>CHG-XXXX · CHANGELOG_INTERNO"]
    CHG --> ACT["/actualizar-contexto<br/>(desde git diff → docs/arquitectura)"]
    ACT --> GT["/crear-guia-tecnica<br/>(técnica + Mermaid)"]
    GT --> MU["/crear-manual-usuario<br/>(usuario final + .docx)"]
    ACT --> REP["/reporte-semanal-resumen<br/>(commits → informe gerencial)"]
```

### 1.6 ☁️ Capa de Infraestructura AS-IS/TO-BE, Cloud, DevOps y Git

```mermaid
flowchart LR
    INF["/infra-as-is-to-be (seed infra)<br/>AS-IS (PRE) → TO-BE (6 Capas + Caché 4 Niveles)<br/>→ GAP_ROADMAP (Fases 1..6)"] --> READY["Rama y arquitectura de infra listas"]
    GIT["/resolver-conflicto-merge<br/>(resolución determinista CLI)"] --> READY
    READY --> CLOUD{"¿Destino Cloud?"}

    CLOUD -->|"Cloudflare / Híbrido"| CF["/cl-flare (seed cf)<br/>#crear | #subida | #actualización"] --> CF24["25 Skills Oficiales Cloudflare<br/>(Workers, R2, Queues, KV, DO, Hyperdrive)"]
    CLOUD -->|"Google Cloud (GCP)"| UMS["/update-main-staging<br/>(CI/CD Cloud Build + migraciones + smoke)"] --> DS["/diagnostico-staging<br/>(Cloud Run, Cloud SQL, logs)"]
```

---

## 2. 🧭 Flujo Natural por Necesidad (Vista Unificada Completa)

Esta gráfica muestra el recorrido natural completo con las **21 skills Core** desde que abres un repositorio hasta que despliegas y documentas el cierre:

```mermaid
flowchart TD
    START(["🎯 Inicio: ¿Qué necesitas hacer?"])
    PT["⚡ /pt (seed pt)<br/>#ejecutar | #plan (Spec Kit/OpenSpec) | #skill | #prompt"]

    START --> PT
    PT --> N1["🔍 Entender repo ajeno / heredado"]
    PT --> N2["🚀 Arrancar / configurar proyecto"]
    PT --> N3["🏛️ Arquitectura, Backend, BD, AppSec y QA"]
    PT --> N4["🎨 Diseñar y construir Frontend SDD"]
    PT --> N5["🌐 Optimizar Landing, SEO y Rendimiento"]
    PT --> N6["☁️ Desplegar / DevOps / Git"]
    PT --> N7["📝 Gobernar cambios y documentar cierre"]

    subgraph D1["1. Arranque, Enrutamiento y Contexto"]
        RP["/repo-playbook<br/>(seed playbook)"]
        IT["/iniciar-toolkit<br/>(seed iniciar)"]
        RP -->|"PROJECT_PLAYBOOK.md + AGENTS.md"| IT
    end

    subgraph D2["2. Arquitectura, Backend, BD, AppSec y QA"]
        PM["/crear-plan-maestro"]
        RA["/routes-architect<br/>(seed rutas)"]
        DBG["/db-guardian<br/>(seed bd)"]
        BA["/backend-architect<br/>(seed backend)"]
        SEC["/appsec-engineering<br/>(seed seguridad)"]
        EQA["/engineering-qa<br/>(seed qa)"]
        MFA["/mock-free-audit<br/>(seed escanear)"]
        PM -->|"RF, CU, RBAC"| RA
        PM -->|"Entidades"| DBG
        RA -->|"routes-map.json"| BA
        DBG -->|"DICCIONARIO_BD.md"| BA
        BA --> SEC --> EQA --> MFA
    end

    subgraph D3["3. Identidad Visual y Frontend SDD"]
        DTS["/design-tokens-source<br/>(seed tokens)"]
        SSA["/screen-spec-architect<br/>(seed pantallas)"]
        SDS["/screen-designer-sdd<br/>(seed disenar)"]
        SBS["/screen-builder-sdd<br/>(seed construir)"]
        SSS["/system-state-screens"]
        DTS -->|"design-tokens.json"| SSA
        SSA -->|"SCR-XXX por módulo"| SDS
        SDS -->|"00_relacional + 01_frontend"| SBS
        SBS --> SSS
    end

    subgraph D4["4. Sitio Público, Landing y SEO"]
        LDG["/landing-design-guardian<br/>(+ 6 atajos landing-*)"]
        BUS["/busqueda<br/>(seed busqueda)"]
        LPO["/landing-page-optimization-engineering<br/>(seed optimizar)"]
        LDG -->|"scope.json + tokens"| BUS
        BUS -->|"seo-audit + JSON-LD"| LPO
    end

    subgraph D5["5. DevOps, Cloud y Git"]
        CF["/cl-flare<br/>(seed cf)"]
        CFEXT["25 Skills Oficiales<br/>Cloudflare (read-only)"]
        GCP["/update-main-staging<br/>+ /diagnostico-staging"]
        GIT["/resolver-conflicto-merge"]
        CF --> CFEXT
    end

    subgraph D6["6. Gobierno de Cambios y Documentación"]
        CHG["/change-governance<br/>(seed cambio)"]
        ACT["/actualizar-contexto"]
        DOC["/crear-guia-tecnica<br/>+ /crear-manual-usuario"]
        REP["/reporte-semanal-resumen"]
        CHG --> ACT --> DOC --> REP
    end

    N1 --> RP
    N2 --> IT
    N3 --> PM
    N4 --> DTS
    N5 --> LDG
    N6 --> CF
    N6 --> GCP
    N6 --> GIT
    N7 --> CHG

    IT -->|"toolkit.config.json"| PM
    IT -->|"toolkit.config.json"| DTS
    RA -->|"routes-map.json"| SSA
    RA -->|"routes-map.json"| BUS
    DTS -->|"design-tokens.json"| LDG
    SBS -->|"código UI real"| SEC
    MFA -->|"verificado sin mocks"| CHG
```

---

## 3. 🔗 Grafo de Interconexiones (Skills que usan otras Skills)

El toolkit no es una lista aislada de prompts: las skills **Core** se pasan **artefactos JSON/Markdown verificables** entre sí:

```mermaid
flowchart LR
    PT["/pt"] -->|contexto real + 12 params| IT["/iniciar-toolkit"]
    PT -->|Greenfield SDD| SK["external/spec-kit"]
    PT -->|Brownfield SDD| OS["external/openspec"]
    RP["/repo-playbook"] -->|PROJECT_PLAYBOOK.md| IT
    RP -.->|referencia| RA["/routes-architect"]
    RP -.->|referencia| DBG["/db-guardian"]

    IT -->|toolkit.config.json| PM["/crear-plan-maestro"]
    IT -->|toolkit.config.json| DTS["/design-tokens-source"]

    PM -->|plan-maestro.md| RA
    RA -->|routes-map.json| BA["/backend-architect"]
    RA -->|routes-map.json| SSA["/screen-spec-architect"]
    RA -->|routes-map.json| SSS["/system-state-screens"]
    RA -->|routes-map.json| BUS["/busqueda"]
    RA -->|routes-map.json| LDG["/landing-design-guardian"]

    DBG -->|DICCIONARIO_BD.md| BA
    DBG -->|DICCIONARIO_BD.md| SSA
    SDB["/support-db"] -.->|consulta ORM| DBG
    DD["/diccionario-datos"] -.->|doc ORM/Word| DBG

    BA -->|BACKEND_ARCHITECTURE.md| SEC["/appsec-engineering"]
    SEC -->|APPSEC_BASELINE.md| EQA["/engineering-qa"]
    EQA -->|QA_STRATEGY.md| MFA["/mock-free-audit"]

    DTS -->|design-tokens.json| SSA
    DTS -->|design-tokens.json| ES["/enterprise-sidebar"]
    DTS -->|design-tokens.json| MDES["/motion-design-engineer"]
    DTS -->|design-tokens.json| LDG
    DTS -->|design-tokens.json| BUS

    SSA -->|SCR-XXX| SDS["/screen-designer-sdd"]
    SDS -->|00_relacional + 01_frontend| SBS["/screen-builder-sdd"]
    ES -.->|sidebar RBAC| SBS
    SSS -.->|15 estados/errores| SBS
    MDES -.->|animaciones SVG/CSS| SSS
    MP["Micro-patrones UI<br/>(responsividad, vista-fija,<br/>orden-dinamico, resaltar-fila)"] -.->|recetas puntuales| SBS

    SBS -->|UI + DTOs| SEC
    MFA -->|auditoría real| CHG["/change-governance"]
    CHG -->|CHG-XXXX| ACT["/actualizar-contexto"]

    LDG -->|tokens landing| LPO["/landing-page-optimization-engineering"]
    BUS -->|auditoría SEO/GEO| LPO

    CF["/cl-flare"] -->|orquesta| CF24["25 Skills Cloudflare"]
    CF -.->|usa rutas y BD| RA
    CF -.->|usa rutas y BD| DBG
```

---

## 4. 🧩 Separación por Dominios y Nivel de Madurez

Para evitar la sensación de "demasiadas skills sin orden", cada una de las **59 skills propias** pertenece a **1 Capa (`L0`–`L5`)**, **1 Submódulo (`L0.1`–`L5.4`)** y tiene **1 nivel jerárquico** (ver [`MAPA_CAPAS_Y_SUBMODULOS.md`](MAPA_CAPAS_Y_SUBMODULOS.md)):

| Nivel | Significado | Cantidad Real |
| :--- | :--- | :---: |
| **🟢 Core (Motor Principal)** | Tiene CLI propio o gobierna un flujo completo con artefactos compartidos. Es lo que usas en el día a día. | **34** |
| **🔵 Especialista** | Resuelve una necesidad específica y clara sin solaparse con el flujo principal (ej. sidebar, motion, GCP, Git, manuales). | **15** |
| **🟡 Micro-patrón UI** | Receta puntual de UI/Tablas (sin CLI). La consumen `screen-builder-sdd` y `frontend-standards`, o se invoca en mantenimiento puntual. | **4** |
| **🟠 Atajo / Wrapper** | Wrapper ligero (15–32 líneas) que invoca una fase de `landing-design-guardian`. Candidato a consolidar si quieres menos ruido. | **6** |
| **☁️ Externa Read-Only** | Submódulo oficial `cloudflare/skills` coordinado por `/cl-flare`. | **25** |

---

## 5. 🔎 Auditoría Completa de las 59 Skills Propias

### Dominio 1 · Arranque, Enrutamiento Táctico y Contexto (3 skills)

| Skill | Nivel | CLI Global | Interconexiones | Diagnóstico de Auditoría |
| :--- | :---: | :--- | :--- | :--- |
| **`pt`** | 🟢 Core | `seed pt` | Lee el contexto real + catálogo de las 64 skills y las plantillas read-only de `external/spec-kit` (Greenfield) y `external/openspec` (Brownfield) | **Esencial.** Capa rápida de entrada (`#ejecutar`, `#plan`, `#skill`, `#prompt`) que evita alucinaciones y solapamientos. |
| **`iniciar-toolkit`** | 🟢 Core | `seed iniciar` | Alimenta a todo el toolkit vía `toolkit.config.json` | **Esencial.** Puerta de entrada para proyectos propios/nuevos. |
| **`repo-playbook`** | 🟢 Core | `seed playbook` | Conecta con `iniciar-toolkit`, `routes-architect`, `db-guardian`, `design-tokens-source`, `busqueda`, `change-governance` | **Esencial.** Puerta de entrada para repos ajenos/heredados (Vibe Coding seguro). |

### Dominio 2 · Arquitectura, Rutas, Backend, Base de Datos, Seguridad y QA (9 skills)

| Skill | Nivel | CLI Global | Interconexiones | Diagnóstico de Auditoría |
| :--- | :---: | :--- | :--- | :--- |
| **`crear-plan-maestro`** | 🟢 Core | — | Alimenta a `routes-architect`, `screen-spec-architect`, `crear-guia-tecnica` | **Esencial.** Fuente primaria de RF, CU, RBAC y Out-of-Scope. |
| **`routes-architect`** | 🟢 Core | `seed rutas` | Consume Plan Maestro; alimenta a `backend-architect`, `screen-spec-architect`, `busqueda`, `system-state-screens`, `landing-design-guardian` | **Esencial.** Fuente única de rutas FE/API/WS (`routes-map.json`). |
| **`backend-architect`** | 🟢 Core | `seed backend` | Consume `routes-map.json` + `DICCIONARIO_BD.md`; audita capas, SQLi, timeouts y fronteras de módulos (`BE-001..BE-008`); entrega a `appsec-engineering` y `engineering-qa` | **Esencial.** Gobierna el interior del backend y fronteras arquitectónicas. |
| **`appsec-engineering`** | 🟢 Core | `seed seguridad` | Seguridad transversal sobre Backend, Frontend y BD (OWASP Top 10, JWT HttpOnly, RBAC/ABAC, multi-tenant, secretos, CORS, TLS `SEC-001..SEC-010`) | **Esencial.** Security-by-Design integrado al ciclo principal. |
| **`engineering-qa`** | 🟢 Core | `seed qa` | Valida Unit/Integration/Contract/E2E contra `tasks.md` y audita salud real de tests (`QA-001..QA-006`) antes de `change-governance` | **Esencial.** Verification-Before-Completion sistemático. |
| **`db-guardian`** | 🟢 Core | `seed bd` | Coordina `support-db`, `diccionario-datos`; alimenta a `screen-spec-architect`, `change-governance` | **Esencial.** Guardián activo de esquema, ER Mermaid y `DB-XXXX`. |
| **`mock-free-audit`** | 🟢 Core | `seed escanear` | Consume `support-db`, `system-state-screens`; valida antes de `change-governance` | **Esencial.** Único verificador anti-mock (`MK-001`–`MK-015`). |
| **`support-db`** | 🔵 Especialista | — | Apoya a `db-guardian` y `mock-free-audit` | **Conservar como apoyo.** Consulta rápida read-only de modelos ORM. *Solapamiento parcial con `db-guardian`.* |
| **`diccionario-datos`** | 🔵 Especialista | — | Apoya a `db-guardian` | **Conservar o fusionar.** Su valor diferencial hoy es documentar comentarios ORM/PostgreSQL y exportar a Word. *Solapamiento parcial con `db-guardian`.* |

### Dominio 3 · Identidad Visual, Diseño y Frontend SDD (13 skills)

| Skill | Nivel | CLI Global | Interconexiones | Diagnóstico de Auditoría |
| :--- | :---: | :--- | :--- | :--- |
| **`design-tokens-source`** | 🟢 Core | `seed tokens` | Alimenta a `screen-spec-architect`, `screen-builder-sdd`, `enterprise-sidebar`, `motion-design-engineer`, `landing-design-guardian`, `busqueda` | **Esencial.** Fuente única de verdad visual (`design-tokens.json` v2 claro + oscuro + WCAG por esquema). |
| **`dark-theme-architect`** | 🔵 Especialista | `seed tema-oscuro` | Lee y escribe `schemes.dark` de `design-tokens-source`; orquestada por `design-orchestrator` | **Capa de Diseño D3.** Tema oscuro como tokens con reglas DT-001…DT-012 y puerta de aprobación. |
| **`design-discovery`** | 🔵 Especialista | `seed descubrir-diseno` | Alimenta a `design-tokens-source` (D2) y a `design-orchestrator` | **Capa de Diseño D1.** Inventario de stack, mecanismo de tema y deuda visual; solo lectura. |
| **`component-token-mapper`** | 🟢 Core | `seed parametrizar` | Lee `design-tokens.json`; sus adaptadores los consumen PrimeNG, Tailwind/shadcn, Angular Material y MUI | **Capa de Diseño D4.** Tokens por componente validados en claro y oscuro; puerta de aprobación. |
| **`design-system-docs`** | 🔵 Especialista | `seed docs-diseno` | Lee tokens y component tokens; sus reglas las leen los agentes (`CLAUDE.md`/`AGENTS.md`) | **Capa de Diseño D5.** `DESIGN_SYSTEM.md`, `DESIGN_RULES_AI.md` y vista previa con control de frescura. |
| **`token-codemod`** | 🟢 Core | `seed migrar-tokens` | Usa los tokens de `design-tokens-source`; los manuales se resuelven con `screen-builder-sdd` | **Capa de Diseño D6.** Plan, parches y `aplicar --approved` para sustituir valores fijos por tokens. |
| **`design-orchestrator`** | 🟢 Core | `seed rediseno` | Conduce `design-tokens-source` → `dark-theme-architect` → `screen-builder-sdd` → `frontend-review` | **Capa de Diseño D0.** Rediseño con estado persistente, puertas D3/D4/D6 y verificación D7. Ver `docs/arquitectura/CAPA_DE_DISENO.md`. |
| **`screen-spec-architect`** | 🟢 Core | `seed pantallas` | SDD #1: consume `routes-map.json` + `design-tokens.json` + `DICCIONARIO_BD.md` → genera `SCR-XXX` | **Esencial.** Especificación modular Frontend-First. |
| **`screen-designer-sdd`** | 🟢 Core | `seed disenar` | SDD #2: consume `SCR-XXX` → genera `00_relacional.md` + `01_frontend.md` (UI-STD-001) | **Esencial.** Diseño multi-agente por pantalla. |
| **`screen-builder-sdd`** | 🟢 Core | `seed construir` | SDD #3: consume `00_relacional` + `01_frontend` + `design-tokens.json` → programa pantallas reales | **Esencial.** Constructor multi-agente Frontend-First. |
| **`system-state-screens`** | 🟢 Core | — | Consume `routes-architect` y `motion-design-engineer`; usado por `screen-builder-sdd` y `mock-free-audit` | **Esencial.** Cablea las 15 pantallas de estado/error/transición. |
| **`enterprise-sidebar`** | 🔵 Especialista | — | Consume `design-tokens-source` y `motion-design-engineer`; usado por `screen-builder-sdd` | **Conservar.** Resuelve un patrón complejo (RBAC + WCAG + Flyout/Drawer). |
| **`motion-design-engineer`** | 🔵 Especialista | CLI interno MDES | Consume `design-tokens-source` y `landing-design-guardian`; apoya a `system-state-screens` | **Conservar.** Sistema completo (38 archivos) de animaciones vectoriales. |
| **`frontend-standards`** | 🔵 Especialista | — | Referencia `design-tokens-source` y los 4 micro-patrones UI | **Revisar peso (603 líneas).** Muy enfocada originalmente en Angular/PrimeNG; útil como estándar, pero conviene mantenerla alineada al stack agnóstico de `screen-builder-sdd`. |
| **`frontend-review`** | 🔵 Especialista | — | Referenciada por `crear-plan-maestro` | **Conservar.** Auditoría puntual de un componente ya existente. |
| **`responsividad`** | 🟡 Micro-patrón UI | — | Referenciada por `screen-spec-architect`, `screen-builder-sdd`, `system-state-screens`, `frontend-standards` | **Conservar como micro-patrón.** Útil para fixes móviles puntuales (`<768px`). |
| **`mejorar-vista-fija`** | 🟡 Micro-patrón UI | — | Referenciada por `screen-spec-architect`, `screen-builder-sdd`, `frontend-standards` | **Conservar como micro-patrón.** Útil para tablas densas con sticky header. |
| **`tabla-orden-dinamico`** | 🟡 Micro-patrón UI | — | Referenciada por `screen-spec-architect` | **Conservar como micro-patrón.** Receta puntual para reordenar/redimensionar columnas. |
| **`resaltar-fila-abierta`** | 🟡 Micro-patrón UI | — | Referenciada por `screen-spec-architect`, `frontend-standards` | **Conservar como micro-patrón.** Receta puntual para feedback visual en modales sobre tablas. |

### Dominio 4 · Sitio Público, Landing Cloner, SEO y Rendimiento (10 skills)

| Skill | Nivel | CLI Global | Interconexiones | Diagnóstico de Auditoría |
| :--- | :---: | :--- | :--- | :--- |
| **`website-landing-cloner`** | 🟢 Core | `seed clonar` | Usa Chrome DevTools + Playwright en 8 fases (`#auditar..#comparar`), genera 13 docs en `docs/landing-clone/`, conecta `TOKENS.json` con `design-tokens-source` | **Esencial.** Motor completo de ingeniería inversa y reconstrucción fiel. |
| **`landing-design-guardian`** | 🟢 Core | CLI interno | Consume `design-tokens-source` y `routes-architect`; coordina las 6 `landing-*` | **Esencial.** Protege el sistema privado del diseño del landing público. |
| **`busqueda`** | 🟢 Core | `seed busqueda` | Consume `routes-map.json`, `design-tokens.json`, `scope.json`; alimenta a `landing-page-optimization-engineering` | **Esencial.** Ingeniería SEO Full-Stack + AI Search (GEO/AEO). |
| **`landing-page-optimization-engineering`** | 🟢 Core | `seed optimizar` | Consume `busqueda`, `design-tokens-source`, `landing-design-guardian` | **Esencial.** Optimización de Core Web Vitals, activos y CRO (`F0–F10`). |
| **`landing-uniformizar`** | 🟠 Atajo / Wrapper | — | Wrapper (20 líneas) de `landing-design-guardian` | **Candidata a consolidar.** Es un atajo de flujo completo; no tiene lógica ni script propio. |
| **`landing-recopilar`** | 🟠 Atajo / Wrapper | — | Wrapper (26 líneas) de `landing-design-guardian` | **Candidata a consolidar.** Subfase de extracción. |
| **`landing-auditar`** | 🟠 Atajo / Wrapper | — | Wrapper (19 líneas) de `landing-design-guardian` | **Candidata a consolidar.** Subfase de auditoría. |
| **`landing-aplicar`** | 🟠 Atajo / Wrapper | — | Wrapper (32 líneas) de `landing-design-guardian` | **Candidata a consolidar.** Subfase de aplicación. |
| **`landing-verificar`** | 🟠 Atajo / Wrapper | — | Wrapper (20 líneas) de `landing-design-guardian` | **Candidata a consolidar.** Subfase de verificación. |
| **`landing-actualizar`** | 🟠 Atajo / Wrapper | — | Wrapper (15 líneas) de `landing-design-guardian` | **Candidata a consolidar.** Subfase de versionado. |

### Dominio 5 · Documentación Viva, Requerimientos y Gobierno de Cambios (5 skills)

| Skill | Nivel | CLI Global | Interconexiones | Diagnóstico de Auditoría |
| :--- | :---: | :--- | :--- | :--- |
| **`generador-requerimientos-csv`** | 🟢 Core | `seed requerimientos` | Genera y valida el Catálogo Institucional de 3 Hojas CSV (`01_informacion_adicional.csv` [27 cols], `02_catalogo_requerimientos.csv` [18 cols], `03_criterios_aceptacion.csv` [8 cols BDD]) y `catalogo_completo_requerimientos.csv` (`RFC 4180`) | **Esencial.** Estandariza RF/RNF, responsables y criterios Dado/Cuando/Entonces en formato institucional. |
| **`change-governance`** | 🟢 Core | `seed cambio` | Cierra el ciclo de `mock-free-audit` y dispara `actualizar-contexto` | **Esencial.** Registro trazable `CHG-XXXX` (SIGCS) para cambios C2–C4. |
| **`actualizar-contexto`** | 🟢 Core | — | Disparada al cerrar cambios; enlaza con `db-guardian` | **Esencial.** Mantiene `docs/arquitectura` viva desde `git diff`. |
| **`crear-guia-tecnica`** | 🔵 Especialista | — | Enlaza con `crear-manual-usuario` | **Conservar.** Documentación técnica de módulo con Mermaid. |
| **`crear-manual-usuario`** | 🔵 Especialista | Conversor `.docx` | Complemento no técnico de `crear-guia-tecnica` | **Conservar.** Entregable final en Word para clientes/usuarios. |

### Dominio 6 · Git, Infraestructura AS-IS/TO-BE, DevOps, Cloud y Reportes (6 skills + 25 externas)

| Skill | Nivel | CLI Global | Interconexiones | Diagnóstico de Auditoría |
| :--- | :---: | :--- | :--- | :--- |
| **`infra-as-is-to-be`** | 🟢 Core | `seed infra` | Consume `toolkit.config.json`, `PROJECT_PLAYBOOK.md`, `BACKEND_ARCHITECTURE.md`; genera `INFRA_AS_IS.md`, `INFRA_TO_BE.md` (6 capas + caché 4 niveles) y `INFRA_GAP_ROADMAP.md`; entrega a `cl-flare` / `update-main-staging` | **Esencial.** Documenta la pre-arquitectura real y el roadmap escalable por fases. |
| **`cl-flare`** | 🟢 Core | `seed cf` | Orquesta las **25 skills externas de Cloudflare**; se apoya en `routes-architect`, `db-guardian`, `busqueda`, `change-governance` | **Esencial.** Orquestador multi-agente para Cloudflare. |
| **`resolver-conflicto-merge`** | 🔵 Especialista | — | Utilidad Git independiente | **Conservar.** Alto valor táctico, cero solapamiento. |
| **`reporte-semanal-resumen`** | 🔵 Especialista | Script Git | Utilidad de gestión independiente | **Conservar.** Traduce commits semanales a lenguaje de gerencia. |
| **`diagnostico-staging`** | 🔵 Especialista | — | Apoya a `update-main-staging` | **Nicho GCP.** Conservar si usas Cloud Run / Cloud SQL; opcional si migras 100% a Cloudflare. |
| **`update-main-staging`** | 🔵 Especialista | — | Usa `diagnostico-staging` | **Nicho GCP.** Conservar si despliegas en GCP Cloud Build / Cloud Run. |
| **`external/cloudflare-skills` (25)** | ☁️ Externa | `seed externas` | Invocadas selectivamente por `/cl-flare` | **Read-Only.** Nunca editar manualmente; se actualizan con `sync-external.mjs`. |

---

## 6. 🧹 Veredicto de Auditoría: ¿Hay "skills chatarra"?

**Conclusión honesta:** No hay skills "rotas" ni basura pura, pero sí existe **inflación visual de catálogo** por 3 causas concretas:

1. **6 Atajos `landing-*` (15–32 líneas cada uno):** Representan el **14% del catálogo** (`6 de 43`) pero son en realidad **subcomandos de `landing-design-guardian`**. Si en el futuro decides consolidarlos dentro de `landing-design-guardian` (como `/landing-design-guardian recopilar|auditar|aplicar|verificar`), el catálogo baja de **43 a 37 skills** sin perder ni una sola capacidad.
2. **Solapamiento parcial en BD (`support-db` + `diccionario-datos` vs `db-guardian`):** Hoy `db-guardian` ya cubre el 80% de ambos con CLI y Mermaid ER. Conviene usar `db-guardian` siempre como puerta principal y dejar `support-db` / `diccionario-datos` solo para consultas rápidas de ORM o exportación a Word.
3. **4 Micro-patrones UI (`responsividad`, `mejorar-vista-fija`, `tabla-orden-dinamico`, `resaltar-fila-abierta`):** Son útiles para mantenimiento puntual en repos existentes, pero en proyectos nuevos bajo el flujo SDD ya los absorben `screen-spec-architect` y `screen-builder-sdd`. No deben competir visualmente al mismo nivel que las 21 skills Core.
4. **2 Skills de nicho GCP (`diagnostico-staging`, `update-main-staging`):** Valiosas solo en proyectos con Google Cloud Platform (Cloud Run / Cloud SQL).

> **Resumen numérico tras ordenar:**  
> De las **43 skills propias**, realmente solo necesitas dominar **21 skills Core** divididas en **6 dominios**. Las otras 22 son **12 especialistas puntuales**, **4 micro-patrones UI** y **6 atajos de `landing-design-guardian`**.
