<p align="center">
  <img src="assets/logo.png" alt="Seed to Plants Logo" width="180" />
</p>

<h1 align="center">🌱 Seed to Plants — Enterprise & Fullstack AI Toolkit</h1>

> **Kit integral de 59 skills de ingeniería de software, diseño visual, motion engineering, gobierno de cambios y DevOps para agentes de IA (Claude Code, Cursor, Antigravity, Gemini CLI, Windsurf).**  
> Diseñado para que cualquier desarrollador pueda llegar a cualquier proyecto, empresa o cliente y disponer de un copiloto con estándares de clase mundial sin fricción ni configuraciones manuales.

---

## 📚 Documentación Rápida
* 📋 **[PLAN DE SISTEMA — Fases de Evolución (`Fase 0`)](docs/plan-de-sistema/README.md)**
* 🧭 **[Mapa Maestro de Capas y Submódulos (`L0`–`L5` · 19 submódulos · 59 skills)](docs/MAPA_CAPAS_Y_SUBMODULOS.md)**
* 🗺️ **[Arquitectura, Flujo Natural por Necesidad y Auditoría Completa de Skills](docs/ARQUITECTURA_Y_FLUJO_SKILLS.md)**
* 📖 **[Manual de Uso para el Desarrollador (Guía paso a paso y Cheat Sheet)](docs/MANUAL_DE_USO.md)**
* ⚙️ **[Guía de Configuración para Agentes (Claude, Cursor, Antigravity, Windsurf, Copilot)](docs/CONFIGURACION_AGENTES.md)**

---

## 🗺️ Ciclo de Vida Completo del Software (Flujo Natural con `/pt`, Spec Kit y OpenSpec)

> De las **59 skills propias** (+ **25 externas oficiales de Cloudflare** y **2 librerías SDD read-only**: `spec-kit` + `openspec` = **84 skills instalables**), el núcleo operativo son **34 skills Core** organizadas en **6 Capas (`L0`–`L5`) y 19 Submódulos (`L0.1`–`L5.4`)** — ver **[`docs/MAPA_CAPAS_Y_SUBMODULOS.md`](docs/MAPA_CAPAS_Y_SUBMODULOS.md)**.  
> **`/pt`** actúa como puerta de entrada táctica para todo el ciclo de vida del software: decide si usar **`spec-kit`** (proyecto nuevo) u **`OpenSpec`** (repo existente), arma prompts de 12 parámetros sin alucinaciones y coordina tus skills Core hasta producción.  
> Ver **esquema normativo ISO/IEC/IEEE 29148 + 15288 + 25010 (Etapas `E0–E7` y Ciclos Macro/Meso/Micro)** en **[`docs/ARQUITECTURA_Y_FLUJO_SKILLS.md`](docs/ARQUITECTURA_Y_FLUJO_SKILLS.md#00--esquema-maestro-de-derivación-progresiva-y-ciclos-isoiecieee-291482018--152882023--250102023)**, **gráficas separadas por capa** ([Entrada/SDD](docs/ARQUITECTURA_Y_FLUJO_SKILLS.md#11--capa-de-entrada-táctica-onboarding-y-sdd) · [Backend & BD](docs/ARQUITECTURA_Y_FLUJO_SKILLS.md#12--capa-de-backend-apis-y-base-de-datos) · [Frontend SDD](docs/ARQUITECTURA_Y_FLUJO_SKILLS.md#13--capa-de-frontend-sdd-identidad-visual-y-uiux) · [Landing & SEO](docs/ARQUITECTURA_Y_FLUJO_SKILLS.md#14--capa-de-sitio-público-landing-seo-y-rendimiento) · [Docs & Gobernanza](docs/ARQUITECTURA_Y_FLUJO_SKILLS.md#15--capa-de-documentación-viva-y-gobierno-de-cambios-docs) · [Cloud & DevOps](docs/ARQUITECTURA_Y_FLUJO_SKILLS.md#16--capa-de-infraestructura-cloud-devops-y-git)) y jerarquía máquina en **[`skills-hierarchy.json`](skills-hierarchy.json)**.

```mermaid
flowchart TD
    REQ(["💡 Idea, Feature, Bug o Repo Ajeno"])
    PT["⚡ FASE 0 · Orquestador /pt (seed pt)<br/>#auto/#loop | #ejecutar | #plan | #prompt | #skill"]

    REQ --> PT

    PT -->|"🌱 Proyecto nuevo (Greenfield)"| GF["/iniciar-toolkit → /crear-plan-maestro"]
    PT -->|"🏗️ Repo existente (Brownfield)"| BF["/repo-playbook → /iniciar-toolkit"]

    GF --> SK["📘 external/spec-kit<br/>spec.md → plan.md → tasks.md"]
    BF --> OS["📙 external/openspec<br/>proposal.md → delta → tasks.md"]

    SK --> CON["📐 Contratos Únicos<br/>/routes-architect · /db-guardian · /design-tokens-source"]
    OS --> CON

    CON --> FE["🎨 Frontend SDD<br/>/screen-spec → /screen-designer → /screen-builder → /system-state-screens"]
    CON --> BE["🗄️ Backend & BD<br/>/backend-architect + /db-guardian + /support-db"]
    CON --> PUB["🌐 Landing, SEO & CWV<br/>/landing-design-guardian → /busqueda → /landing-page-optimization-engineering"]

    FE --> GATE["🔁 Self-Review Gate: seed pt gate --strict<br/>/backend-architect · /appsec-engineering · /engineering-qa · /mock-free-audit"]
    BE --> GATE
    PUB --> GATE

    GATE -->|"❌ FAIL (auto-corrección · máx 3 fallos / Circuit Breaker)"| PT
    GATE -->|"✅ PASS"| CHG["📋 /change-governance (CHG-XXXX)"]
    CHG --> DEP["☁️ Infra AS-IS/TO-BE & Deploy: /infra-as-is-to-be → /cl-flare (25 skills CF) | GCP staging"]
    CHG --> DOC["📚 /actualizar-contexto → guías, manuales y reporte semanal"]

    DEP -.->|"🔄 Siguiente iteración"| PT
```

### 🁢 Mini-Orquestadores por Capa (Efecto Dominó · Pestañas Rápidas)

<details>
<summary><b>🁣 CAPA 0 · Arranque, Orquestación y Requisitos ISO 29148 (9 skills)</b></summary>

`Entrada` → `/pt` (`seed pt contexto`) → `/repo-playbook` *(si es ajeno)* → `/iniciar-toolkit` → `/spec-conops` + `/spec-brs` *(Macro)* → `/spec-opscon` + `/spec-strs` *(Meso)* → `/crear-plan-maestro` → `/generador-requerimientos-csv` → **Gate C0** (`seed ciclo validar-doc`) → *Dispara Capa 1*.

</details>

<details>
<summary><b>🁤 CAPA 1 · Sistema Integrado, SRS y Contratos Técnicos (7 skills)</b></summary>

`Desde Capa 0` → `/spec-syrs` *(si HW/IoT/híbrido)* → `/spec-srs` (`04-SRS.md` + `ISO 25010`) → `/routes-architect` (`routes-map.json`) + `/db-guardian` (`DICCIONARIO_BD.md`, apoyado por `/support-db` y `/diccionario-datos`) + `/design-tokens-source` (`design-tokens.json`) → **Gate C1** (`seed ciclo auditar --strict`) → *Dispara Capa 2*.

</details>

<details>
<summary><b>🁥 CAPA 2 · Planificación SDD y Diseño de Pantallas (3 skills + Spec Kit / OpenSpec)</b></summary>

`Desde Capa 1` → `/pt #plan` (`external/spec-kit` o `external/openspec` → `tasks.md`) → `/screen-spec-architect` (`SCR-XXX`) → `/screen-designer-sdd` (`00_relacional` + `01_frontend`) → **Gate C2** → *Dispara Capa 3*.

</details>

<details>
<summary><b>🁦 CAPA 3 · Construcción Especializada — Código Real (20 skills)</b></summary>

`Desde Capa 2` → **Backend:** `/backend-architect` · **Frontend:** `/screen-builder-sdd` + `/system-state-screens` + `/enterprise-sidebar` + `/motion-design-engineer` + `/frontend-standards` + 4 micro-patrones · **Público:** `/website-landing-cloner` / `/landing-design-guardian` *(+ 6 atajos)* → `/busqueda` → `/landing-page-optimization-engineering` → **Gate C3** → *Dispara Capa 4*.

</details>

<details>
<summary><b>🁧 CAPA 4 · Calidad, Seguridad, Anti-Mock e Infraestructura (9 skills + 24 Cloudflare)</b></summary>

`Desde Capa 3` → `seed pt gate --strict` (`/backend-architect` + `/appsec-engineering` + `/engineering-qa` + `/mock-free-audit`) + `/frontend-review` → *(Auto-fix si falla)* → `/infra-as-is-to-be` → `/cl-flare` *(24 CF)* | `/update-main-staging` + `/diagnostico-staging` + `/resolver-conflicto-merge` → **Gate C4** → *Dispara Capa 5*.

</details>

<details>
<summary><b>🁨 CAPA 5 · Cierre Documental y Entrega (5 skills)</b></summary>

`Desde Capa 4` → `/change-governance` (`CHG-XXXX`) → `/actualizar-contexto` (`git diff`) → `/crear-guia-tecnica` → `/crear-manual-usuario` (`.docx`) + `/reporte-semanal-resumen` → **🏁 Cierre**.

</details>

> Ver diagramas Mermaid detallados de cada capa en **[`docs/ARQUITECTURA_Y_FLUJO_SKILLS.md`](docs/ARQUITECTURA_Y_FLUJO_SKILLS.md#0b--mini-orquestadores-por-capa-efecto-dominó--pestañas-interactivas)**.

---

## 🚀 ¿Por dónde empezar? (La Skill Iniciadora)

Al abrir cualquier proyecto o repositorio nuevo, ejecuta un solo comando:

```text
/iniciar-toolkit
```

Esta skill inspecciona el repositorio en 2 segundos:
* Detecta el stack de frontend (Angular, React, Vue, Next.js, PrimeNG, Tailwind).
* Detecta el stack de backend (Django, FastAPI, NestJS, Express).
* Configura la identidad del desarrollador desde Git y ramas activas.
* Genera el archivo de contexto `toolkit.config.json`.
* Prepara las carpetas de documentación viva y activa la convivencia armónica entre todas las skills.

---

## 📦 Cómo instalar este Toolkit (sin rutas anidadas)

> [!IMPORTANT]
> Este repositorio contiene internamente `.claude/skills/`. **Nunca** lo agregues como submódulo directamente en `.claude/skills` (produciría `.claude/skills/.claude/skills/`). Usa el instalador oficial [`scripts/install.mjs`](scripts/install.mjs) que copia cada skill directamente a la ruta que espera tu agente.

### Opción 1: CLI Global Contextual (`seed`) — ¡Sin rutas largas!
Clona este repositorio **una sola vez** y enlázalo con `npm link`. A partir de ahí, puedes ejecutar `seed` desde **cualquier carpeta o proyecto** de tu PC y detectará automáticamente tanto dónde vive el toolkit como en qué proyecto estás parado:

```bash
git clone --recurse-submodules https://github.com/Eduardo-Sebastian-Paipay-Vega/developer-seed-skills.git ~/tools/seed-to-plants
cd ~/tools/seed-to-plants
npm link

# Ya desde CUALQUIER proyecto en tu terminal (soporta español e inglés):
seed donde                 # (where)       Verifica rutas detectadas automáticamente
seed actualizar-global     # (sync-global) Actualiza Claude + Antigravity + Codex + Cloudflare
seed actualizar            # (sync)        Instala/actualiza el proyecto actual (Claude + Codex + Cursor)
seed iniciar               # (init)        Detecta stack/UI/BD y crea toolkit.config.json en el proyecto actual
seed escanear --strict     # (scan)        Escaneo anti-mock en el proyecto actual
seed cambio metricas       # (chg metrics) Métricas SIGCS del registro de cambios del proyecto actual
seed ciclo mapa            # (iso)         Muestra jerarquía ISO 29148/15288 de las 59 skills (iniciar|crear|tokens|validar-doc|auditar|congelar|impacto|exportar-docx)
seed externas --check      # (external)    Verifica si hay nueva versión de Cloudflare Skills
seed nueva-skill mi-skill "Descripción clara de qué resuelve."
seed verificar             # (verify)      Corre todas las pruebas automatizadas del toolkit
```

### Opción 2: Submódulo aislado por Proyecto (Equipos)
Monta el repositorio en `.seed-to-plants/` y ejecuta el instalador hacia tu proyecto:

```bash
git submodule add https://github.com/Eduardo-Sebastian-Paipay-Vega/developer-seed-skills.git .seed-to-plants
node .seed-to-plants/scripts/install.mjs --target claude-project
# Otros targets: --target cursor | --target windsurf | --target cline
```

Para actualizar en cualquier momento:
```bash
git submodule update --remote --merge .seed-to-plants
node .seed-to-plants/scripts/install.mjs --target claude-project
```

### Opción 3: Verificación automatizada del repositorio
```bash
node tests/verify-toolkit.mjs
```
Valida frontmatter de las 59 skills propias, referencias internas, sintaxis JS/Python, archivos JSON, validadores MDES, CLIs integrados y `--dry-run` del instalador.

---

## 💬 Prompts Rápidos de Arranque (Copia y Pega)

Consulta el **[Manual de Uso Completo](docs/MANUAL_DE_USO.md#9-prompts-maestros-de-activación-y-actualización-universal-vs-equipo-cerrado)** para ver los 4 prompts detallados con sus instrucciones de actualización. Aquí tienes los dos de arranque rápido:

<details>
<summary><b>🔹 Caso 1: Modo Universal (Proyectos Propios / Freelance / Prototipos)</b></summary>

```text
Actúa como Senior Fullstack Architect. Vamos a trabajar en este proyecto utilizando el toolkit de automatización ubicado en .claude/skills/.
Por favor ejecuta /iniciar-toolkit para inspeccionar el repositorio, detectar el stack tecnológico (frontend, backend, base de datos y ramas de Git) y generar el archivo toolkit.config.json.
Una vez generado el contexto, muestra un resumen conciso del entorno detectado y las skills recomendadas para comenzar a construir funcionalidades con arquitectura limpia.
```
</details>

<details>
<summary><b>🔒 Caso 2: Modo Equipo Cerrado (Squads / Empresas / Sistemas Institucionales)</b></summary>

```text
Actúa como Tech Lead y Senior Software Engineer asignado a este proyecto de equipo. Tu objetivo es ejecutar tareas respetando estrictamente los contratos, roles y delimitaciones del proyecto:

1. PASO 1 (Contexto de Infraestructura): Ejecuta /iniciar-toolkit para asegurar que toolkit.config.json refleje las rutas exactas del frontend, backend y documentación del repositorio.
2. PASO 2 (Contrato Canónico e Información Primaria): Lee como FUENTE ÚNICA DE VERDAD el archivo maestro de planeación (docs/planeacion/plan-maestro.md o docs/planeacion/plan.md) y AGENTS.md. Si aún no existe el plan maestro, ejecútalo con /crear-plan-maestro.
3. PASO 3 (Límites Inquebrantables y Anti-Alucinación):
   - PROHIBIDO inventar roles o permisos fuera del catálogo oficial (rol_usuario_enum y permisos_core).
   - PROHIBIDO implementar funcionalidades marcadas como Out-of-Scope (ej. pasarelas de pago no aplicables, cobros comerciales o hardware propietario).
   - RESPETA el aislamiento multi-tenant obligatorio (withTenant), el sobre canónico HTTP (success, data, error) y el diseño protegido (landing-design-guardian).
   - Si falta información crítica de negocio, DETENTE y pregunta antes de asumir o programar.

Confirma que has asimilado estas reglas antes de comenzar a editar código.
```
</details>

---

## 🧭 Catálogo Maestro de Skills (59 Propias + 24 Externas = 83 Totales)

Organizado por **6 dominios funcionales** separando **🟢 Core** (motor diario), **🔵 Especialistas**, **🟡 Micro-patrones UI** y **🟠 Atajos**:

<details open>
<summary><b>1. 🚀 Arranque, Enrutamiento Táctico y Contexto (3 skills · 3 Core)</b></summary>

| Comando | Nivel | Descripción |
| :--- | :---: | :--- |
| **`/pt`** | 🟢 Core | **Orquestador Autónomo con Loop de Auto-Revisión** (`seed pt`): opera en bucle cerrado (`#auto`/`#loop`) con `seed pt gate --strict` (Backend + AppSec + QA + Anti-Mock) y Circuit Breaker, además de `#plan` (`spec-kit`/`openspec`), `#prompt` (12 parámetros) y `#skill` (anti-solapamiento). |
| **`/iniciar-toolkit`** | 🟢 Core | Arrancador automático (`seed iniciar`): detecta stack técnico real, genera `toolkit.config.json` y sincroniza el ecosistema. |
| **`/repo-playbook`** | 🟢 Core | **Engineering Repository Playbook** (`seed playbook`): reconoce repos ajenos/heredados en modo solo lectura (`F0–F7`) y genera `PROJECT_PLAYBOOK.md`, `AGENTS.md` y `docs/engineering/baseline.json` + ADRs. |

</details>

<details>
<summary><b>2. 🏛️ Arquitectura, Rutas, Backend, Base de Datos, Seguridad y QA (9 skills · 7 Core + 2 Especialistas)</b></summary>

| Comando | Nivel | Descripción |
| :--- | :---: | :--- |
| **`/crear-plan-maestro`** | 🟢 Core | Genera el Plan Maestro de Arquitectura y Dominio (Información Primaria): RFs, Casos de Uso, RBAC y delimitaciones Out-of-Scope. |
| **`/routes-architect`** | 🟢 Core | Fuente única de rutas FE/API/WS y errores (`seed rutas`): genera `routes-map.json` + `CATALOGO_RUTAS.md` con Mermaid y audita OpenAPI/RBAC. |
| **`/backend-architect`** | 🟢 Core | **Arquitectura Interna de Backend & Fronteras** (`seed backend`): gobierna capas Controller/Service/Domain/Repository, transacciones, idempotencia, concurrencia, colas y audita reglas `BE-001..BE-008`. |
| **`/appsec-engineering`** | 🟢 Core | **Ciberseguridad AppSec & DevSecOps** (`seed seguridad`): OWASP Top 10, JWT HttpOnly, RBAC/ABAC, multi-tenant, CORS/headers, secretos y auditoría `SEC-001..SEC-010`. |
| **`/engineering-qa`** | 🟢 Core | **Engineering QA & Verification-Before-Completion** (`seed qa`): pirámide Unit/Integration/Contract/E2E, trazabilidad con `tasks.md` y auditoría `QA-001..QA-006`. |
| **`/db-guardian`** | 🟢 Core | Guardián activo de BD (`seed bd`): registra cambios `DB-XXXX`, mantiene `docs/bd/DICCIONARIO_BD.md` con **diagrama ER Mermaid** y audita drift/operaciones destructivas/PII. |
| **`/mock-free-audit`** | 🟢 Core | Auditoría anti-mock e integración real con backend (`seed escanear`, `MK-001`–`MK-015`, CRUD round-trip y Chaos Test). |
| **`/support-db`** | 🔵 Especialista | Consulta rápida solo-lectura de modelos ORM (`models.py`, entidades), relaciones FK/M2M y enums. |
| **`/diccionario-datos`** | 🔵 Especialista | Documenta comentarios ORM/PostgreSQL y exporta el diccionario de datos a Markdown y Word (`.docx`). |

</details>

<details>
<summary><b>3. 🎨 Identidad Visual, Frontend SDD y UI/UX (19 skills · 8 Core + 7 Especialistas + 4 Micro-patrones)</b></summary>

| Comando | Nivel | Descripción |
| :--- | :---: | :--- |
| **`/design-tokens-source`** | 🟢 Core | Fuente única de identidad visual (`seed tokens`): tokens de marca, neutros, HSL, tipografía y contraste **WCAG 2.2 AA**, con **tema claro y oscuro** por separado (`extraer --merge`, `auditar --scheme`). |
| **`/dark-theme-architect`** | 🔵 Especialista | Diseño del tema oscuro como tokens (`seed tema-oscuro`): diagnóstico DT-001…DT-012, propuesta con vista previa y aplicación solo con aprobación. |
| **`/design-discovery`** | 🔵 Especialista | Pre-extracción D1 (`seed descubrir-diseno`): stack, mecanismo de tema y deuda visual medible (colores/radios/sombras únicos, cobertura de tokens, hotspots). |
| **`/component-token-mapper`** | 🟢 Core | Parametrización D4 (`seed parametrizar`): tokens primitivo → semántico → componente, validados en claro y oscuro, con adaptadores PrimeNG, Tailwind/shadcn, Angular Material y MUI. |
| **`/design-system-docs`** | 🔵 Especialista | Documentación D5 (`seed docs-diseno`): `DESIGN_SYSTEM.md`, `DESIGN_RULES_AI.md` para agentes y `theme-preview.html`, con control de frescura. |
| **`/token-codemod`** | 🟢 Core | Migración D6 (`seed migrar-tokens`): sustituye colores, radios y neutros fijos por tokens con plan, parches y `aplicar --approved`. |
| **`/design-orchestrator`** | 🟢 Core | Rediseño visual de punta a punta (`seed rediseno`): extraer → diagnosticar → proponer → aprobar → aplicar por pantalla → verificar, con puertas D3/D4/D6. |
| **`/screen-spec-architect`** | 🟢 Core | **Gestor Frontend SDD #1** (`seed pantallas`): genera especificaciones `SCR-XXX` por módulo desde `routes-map.json`, RF y RBAC. |
| **`/screen-designer-sdd`** | 🟢 Core | **Gestor Frontend SDD #2** (`seed disenar`): diseña cada pantalla en 3 niveles (`00_relacional.md`, `01_frontend.md` UI-STD-001) con subagentes. |
| **`/screen-builder-sdd`** | 🟢 Core | **Gestor Frontend SDD #3** (`seed construir`): construye pantallas reales Frontend-First multi-agente (cero hex, librería UI real, 5 estados, WCAG). |
| **`/system-state-screens`** | 🟢 Core | Genera y cablea las **15 pantallas de estado y error** (Loader, Skeleton, Empty ×3, HTTP `400–504`, Offline, Force Update). |
| **`/enterprise-sidebar`** | 🔵 Especialista | Sidebars empresariales (`260px`/`68px`, Flyout/Drawer, RBAC recursivo, WCAG 2.2 AA y `Ctrl+B`). |
| **`/motion-design-engineer`** | 🔵 Especialista | **MDES:** animaciones e ilustraciones vectoriales (`SVG + CSS + WAAPI`) sin GIF ni Lottie de pago, con tokens `--motion-*` y validadores CLI. |
| **`/frontend-standards`** | 🔵 Especialista | Estándares de arquitectura frontend, componentes reactivos, validación y manejo de errores. |
| **`/frontend-review`** | 🔵 Especialista | Auditoría y refactorización puntual de componentes: rendimiento, estado reactivo, A11y y desacoplamiento REST. |
| **`/responsividad`** | 🟡 Micro-patrón | Adaptación móvil (`<768px`) preservando escritorio pixel-perfect. |
| **`/mejorar-vista-fija`** | 🟡 Micro-patrón | Layout Flexbox para tablas con sticky header, filtros anclados y scroll vertical interno. |
| **`/tabla-orden-dinamico`** | 🟡 Micro-patrón | Reordenamiento de columnas, anchos redimensionables y persistencia de preferencias. |
| **`/resaltar-fila-abierta`** | 🟡 Micro-patrón | Feedback visual de fila activa al abrir/cerrar diálogos modales en tablas densas. |

</details>

<details>
<summary><b>4. 🌐 Sitio Público, Landing Cloner, SEO y Rendimiento (10 skills · 4 Core + 6 Atajos)</b></summary>

| Comando | Nivel | Descripción |
| :--- | :---: | :--- |
| **`/website-landing-cloner`** | 🟢 Core | **Motor de Ingeniería Inversa y Reconstrucción de Landings** (`seed clonar`): usa Chrome DevTools + Playwright en 8 fases (`#auditar`, `#extraer`, `#planificar`, `#reconstruir`, `#validar`, `#comparar`) con Gate 1 y rúbrica 0–100. |
| **`/landing-design-guardian`** | 🟢 Core | Extrae la identidad visual del landing público y aísla el sistema privado contra cambios accidentales de estilo. |
| **`/busqueda`** | 🟢 Core | Estándar integral de **SEO & AI Search (GEO/AEO)** (`seed busqueda`): `sitemap.xml`, `robots.txt`, `JSON-LD`, Soft-404 y score 0–100. |
| **`/landing-page-optimization-engineering`** | 🟢 Core | Optimización integral de Landing Pages (`seed optimizar`, `F0–F10`): presupuestos CWV, activos, CRO y `lighthouserc.json`. |
| **`/landing-uniformizar`** | 🟠 Atajo | Wrapper de flujo completo de `landing-design-guardian`. |
| **`/landing-recopilar`** | 🟠 Atajo | Wrapper de captura de tokens computados del landing con Playwright. |
| **`/landing-auditar`** | 🟠 Atajo | Wrapper de auditoría de divergencias en rutas públicas. |
| **`/landing-aplicar`** | 🟠 Atajo | Wrapper de aplicación de estilos en rutas públicas autorizadas. |
| **`/landing-verificar`** | 🟠 Atajo | Wrapper de verificación de regresiones visuales. |
| **`/landing-actualizar`** | 🟠 Atajo | Wrapper de versionado del diseño de referencia tras cambios aprobados. |

</details>

<details>
<summary><b>5. 📝 Documentación Viva, Requisitos ISO 29148 y Gobierno de Cambios (12 skills · 10 Core + 2 Especialistas)</b></summary>

| Comando | Nivel | Descripción |
| :--- | :---: | :--- |
| **`/spec-brs`** | 🟢 Core | **Especificación de Requisitos de Negocio (`01-BRS.md` · Macro):** objetivos SMART (`OBJ-XX`), `KPI-XX`, alcance `In-Scope`/`Out-of-Scope` y `BR-XX` MoSCoW sin sesgo técnico. |
| **`/spec-conops`** | 🟢 Core | **Concepto de Operaciones Organizacional (`01-ConOps.md` · Macro):** vista Caja Negra C4 Nivel 1 (`Inputs → Transformación → Outputs`), `CON-ESC-XX` e impactos (IEEE 1362). |
| **`/spec-opscon`** | 🟢 Core | **Concepto Operacional del Sistema (`02-OpsCon.md` · Meso):** ISO 29148 Anexo A, 6 modos operacionales, clases de usuarios y escenarios paso a paso `OPS-XX`. |
| **`/spec-strs`** | 🟢 Core | **Requisitos de los Interesados (`02-StRS.md` · Meso):** ISO 29148 Cláusula 9.3, stakeholders visibles/invisibles (`STK-XX`) y `STRS-XX` con `MoE` cuantificables. |
| **`/spec-syrs`** | 🟢 Core | **Requisitos del Sistema Integrado (`03-SyRS.md` · Macro):** sistemas sociotécnicos (SW+HW+Comms+Factor Humano), ICDs y Matriz RTVM (`I\|A\|D\|T`); consolidable en SW puro. |
| **`/spec-srs`** | 🟢 Core | **Requisitos de Software (`04-SRS.md` · Meso/Micro):** ISO 29148 + **ISO/IEC 25010:2023**, `RF-XX` con RFC 2119 + **EARS** + **Gherkin**, `RNF-XX` cuantificados y 0 `TBD` críticos. |
| **`/spec-deliverables-docx`** | 🟢 Core | **Compilador Editorial Fase 1.1 (`.docx` · ISO 15289):** ensambla los artefactos validados de `docs/requirements/` en 7 entregables Word consolidados (`01-BRS`..`07-RTM`) con diagramas PNG, fichas tabulares y actas de firma. |
| **`/generador-requerimientos-csv`** | 🟢 Core | **Catálogo Institucional de Requerimientos (3 Hojas CSV)** (`seed requerimientos`): genera y valida `01_informacion_adicional.csv` (27 cols), `02_catalogo_requerimientos.csv` (18 cols) y `03_criterios_aceptacion.csv` (8 cols BDD) más consolidado `catalogo_completo_requerimientos.csv` (`RFC 4180`). |
| **`/change-governance`** | 🟢 Core | **SIGCS** (`seed cambio`): registro trazable `CHG-XXXX` en 15 dimensiones, métricas reales, `CHANGELOG_INTERNO.md` y commits convencionales. |
| **`/actualizar-contexto`** | 🟢 Core | Analiza `git diff` al final de la sesión y actualiza `docs/arquitectura` sin perder historial. |
| **`/crear-guia-tecnica`** | 🔵 Especialista | Genera especificaciones técnicas de módulos para desarrollo y soporte con diagramas Mermaid. |
| **`/crear-manual-usuario`** | 🔵 Especialista | Redacta manuales en lenguaje no técnico para usuario final y exporta a Word (`.docx`). |

</details>

<details>
<summary><b>6. ⚙️ Git, Infraestructura AS-IS/TO-BE, DevOps, Cloud y Reportes (6 skills · 2 Core + 4 Especialistas)</b></summary>

| Comando | Nivel | Descripción |
| :--- | :---: | :--- |
| **`/infra-as-is-to-be`** | 🟢 Core | **Pre-Arquitectura (AS-IS) & Arquitectura Objetivo (TO-BE)** (`seed infra`): documenta infraestructura en 6 capas, jerarquía de caché de 4 niveles, distribución híbrida (Cloudflare + servicios administrados) y roadmap por fases `1..6`. |
| **`/cl-flare`** | 🟢 Core | **Orquestador Multi-Agente Cloudflare** (`seed cf`, `#crear`, `#subida`, `#actualización`): coordina las 25 skills oficiales de Cloudflare con 5 subagentes de evaluación. |
| **`/resolver-conflicto-merge`** | 🔵 Especialista | Resolución determinista de conflictos Git en CLI con verificación de hunks, grep de imports y tests. |
| **`/reporte-semanal-resumen`** | 🔵 Especialista | Extrae commits de Git de la semana y redacta el informe ejecutivo de avance en lenguaje de gerencia. |
| **`/diagnostico-staging`** | 🔵 Especialista | Diagnóstico en Google Cloud Platform: Cloud Run, Cloud SQL, sincronización de Jobs de migración y logs. |
| **`/update-main-staging`** | 🔵 Especialista | Pipeline completo de despliegue en GCP: validación local, Cloud Build, migraciones y smoke tests. |

</details>

<details>
<summary><b>7. ☁️ Fuentes Externas Oficiales — Read-Only (Cloudflare · 25 skills + Spec Kit & OpenSpec · 2 librerías SDD)</b></summary>

Integradas como **submódulos oficiales inmutables** en `external/` (solo lectura — nadie las modifica manualmente):

* **Skills instalables (`kind: "skills"`):** `external/cloudflare-skills` ([`cloudflare/skills`](https://github.com/cloudflare/skills), **25 skills**).
* **Plantillas SDD de referencia (`kind: "templates"`, consumidas por `/pt` sin inflar el menú de skills):**
  * `external/spec-kit` ([`github/spec-kit`](https://github.com/github/spec-kit)) — plantillas SDD Greenfield (`constitution`, `spec`, `plan`, `tasks`, `checklist`).
  * `external/openspec` ([`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec)) — plantillas SDD Brownfield (`proposal`, `spec` delta, `design`, `tasks`).

* **Comprobar si hay nueva versión oficial (sin modificar nada):**
  ```bash
  node scripts/sync-external.mjs --check
  ```
* **Actualizar a la última versión oficial (informa commit SHA y fecha):**
  ```bash
  node scripts/sync-external.mjs
  ```
* **Instalar junto con el toolkit principal:**
  ```bash
  node scripts/install.mjs --target claude-project --include-external
  ```

Incluye las **25 skills oficiales de Cloudflare**: `agents-sdk`, `artifacts`, `basin`, `cf-cli`, `cloudflare`, `cloudflare-app-bootstrap`, `cloudflare-email-service`, `cloudflare-one`, `cloudflare-one-migrations`, `durable-objects`, `flagship`, `frameworks-on-cloudflare`, `gateway-workers`, `k2`, `nextjs-on-cloudflare`, `programmable-flow-protection`, `sandbox-migrate-to-next`, `sandbox-next`, `sandbox-stable`, `turnstile-spin`, `web-perf`, `workers-best-practices`, `workers-development`, `workers-profiling` y `wrangler`.

</details>

---

## 🛠️ Estructura del Repositorio

```text
seed-to-plants/
├── .claude/
│   ├── landing-design/            # Configuración de scope y evidencias visuales
│   └── skills/                    # Directorio unificado de las 39 skills
│       ├── iniciar-toolkit/
│       ├── motion-design-engineer/
│       ├── system-state-screens/
│       ├── crear-plan-maestro/
│       ├── frontend-standards/
│       ├── resolver-conflicto-merge/
│       ├── landing-design-guardian/
│       └── ...
├── docs/
│   ├── MANUAL_DE_USO.md           # Manual por pestañas de funcionalidad y prompts maestros
│   └── CONFIGURACION_AGENTES.md   # Setup para Claude, Cursor, Antigravity, Windsurf, Copilot
├── toolkit.config.template.json   # Plantilla de configuración agnóstica
└── README.md                      # Este documento
```

---

## 📄 Licencia

MIT License — Creado y mantenido por **Eduardo Sebastián Paipay Vega**.  
Úsalo libremente en tus proyectos personales, profesionales y empresariales.
