# Capa de Diseño — Arquitectura, Sub-capas y Contrato Compartido

> Documento rector de la **Capa de Diseño** del toolkit *Seed to Plants*. Toda skill de diseño
> (existente o nueva) DEBE respetar el contrato de esta página: rutas, esquema `design-tokens.json` v2,
> nombres canónicos de tokens semánticos y convenciones de CLI. Cada skill copia en su propia carpeta
> `references/` la parte del contrato que necesita, porque las skills se instalan de forma independiente.

## 1. Sub-capas de la Capa de Diseño

| Sub-capa | Propósito | Skill | Comando `seed` | Salida principal (bajo `docs/diseno/`) |
| :--- | :--- | :--- | :--- | :--- |
| **D0 · Orquestación y gobierno** | Conduce el rediseño de punta a punta con puertas de aprobación y estado persistente. | `design-orchestrator` | `seed rediseno <estado\|iniciar\|siguiente\|aprobar\|reporte>` | `redesign-state.json`, `REDISENO.md` |
| **D1 · Pre-extracción (descubrimiento)** | Inventario del frontend: stack, librería UI, mecanismo de cambio de tema, archivos de estilo/tema, métricas de dispersión visual (deuda de diseño). No interpreta, solo mide. | `design-discovery` | `seed descubrir-diseno [--json]` | `00-descubrimiento/discovery.json`, `DESCUBRIMIENTO.md` |
| **D2 · Extracción y fuente única** | Extrae tokens reales **por esquema (claro y oscuro)** y consolida `design-tokens.json` v2. Genera CSS y auditoría WCAG por esquema. | `design-tokens-source` (v2) | `seed tokens <iniciar\|extraer\|generar\|auditar> [--scheme light\|dark\|all]` | `01-extraccion/extracted-tokens.json`, `design-tokens.json`, `design-tokens.generated.css`, `DESIGN_TOKENS.md` |
| **D3 · Diseño de temas (oscuro)** | Diagnostica el tema oscuro actual y propone uno nuevo con reglas de elevación, saturación y contraste; tras aprobación, lo escribe en `schemes.dark`. | `dark-theme-architect` | `seed tema-oscuro <diagnosticar\|proponer\|aplicar>` | `02-diagnostico/dark-diagnosis.json`, `03-propuesta/dark-proposal.json` + MD |
| **D4 · Parametrización** | Tokens en 3 niveles (primitivo → semántico → componente) y adaptadores para cada librería UI (PrimeNG, Tailwind/shadcn, Angular Material, MUI). | `component-token-mapper` | `seed parametrizar <mapear\|adaptar\|validar>` | `04-parametrizacion/component-tokens.json`, `04-parametrizacion/adapters/*` |
| **D5 · Documentación (humanos + IA)** | Sistema de diseño legible: catálogo, guía de temas, vista previa HTML claro/oscuro lado a lado y **reglas de diseño para agentes de IA**. | `design-system-docs` | `seed docs-diseno <generar\|verificar>` | `05-documentacion/DESIGN_SYSTEM.md`, `DESIGN_RULES_AI.md`, `theme-preview.html` |
| **D6 · Migración / aplicación** | Sustituye valores sueltos (hex, rgb, px de radios/sombras) por tokens semánticos con *dry-run*, parche revisable y aplicación controlada. | `token-codemod` | `seed migrar-tokens <escanear\|planificar\|aplicar> [--dry-run]` | `06-migracion/migration-plan.json`, `MIGRACION.md` |
| **D7 · Verificación** | Puerta final: `seed tokens auditar --scheme all --strict`, `seed parametrizar validar`, `seed docs-diseno verificar`, `seed migrar-tokens escanear` (0 fugas) y `/frontend-review`. | (orquestada por `design-orchestrator`) | `seed rediseno verificar` | `07-verificacion/verification-report.json` |

Consumidores aguas abajo (no cambian, solo leen tokens): `screen-designer-sdd`, `screen-builder-sdd`,
`frontend-standards`, `system-state-screens`, `enterprise-sidebar`, `motion-design-engineer`,
`landing-design-guardian`, `next-themes`, `primeng`, `shadcn-ui`, `director-de-arte`.

```mermaid
flowchart LR
  D1["D1 design-discovery"] --> D2["D2 design-tokens-source v2"]
  D2 --> D3["D3 dark-theme-architect"]
  D3 -->|"aprobación"| D2
  D2 --> D4["D4 component-token-mapper"]
  D4 --> D5["D5 design-system-docs"]
  D4 --> D6["D6 token-codemod"]
  D5 --> D7["D7 verificación"]
  D6 --> D7
  D0["D0 design-orchestrator"] -.-> D1 & D2 & D3 & D4 & D5 & D6 & D7
```

## 2. Árbol de directorios (contrato de rutas)

Raíz configurable con `toolkit.config.json → design.layer_dir` (por defecto `docs/diseno`).
Ruta de `design-tokens.json`: `design.tokens_file` (por defecto `docs/diseno/design-tokens.json`).

```
docs/diseno/
├── design-tokens.json              # FUENTE ÚNICA (esquema v2)
├── design-tokens.generated.css     # :root (claro) + selector oscuro
├── DESIGN_TOKENS.md                # inventario 15 secciones (+ columnas por esquema)
├── redesign-state.json             # estado del orquestador (D0)
├── REDISENO.md
├── 00-descubrimiento/  discovery.json, DESCUBRIMIENTO.md
├── 01-extraccion/      extracted-tokens.json
├── 02-diagnostico/     dark-diagnosis.json, DIAGNOSTICO_TEMA_OSCURO.md
├── 03-propuesta/       dark-proposal.json, PROPUESTA_TEMA_OSCURO.md
├── 04-parametrizacion/ component-tokens.json, PARAMETRIZACION.md, adapters/
├── 05-documentacion/   DESIGN_SYSTEM.md, DESIGN_RULES_AI.md, theme-preview.html
├── 06-migracion/       migration-plan.json, MIGRACION.md, patches/
└── 07-verificacion/    verification-report.json
```

## 3. `discovery.json` (salida D1, entrada de D2/D3/D6)

```json
{
  "schemaVersion": 1,
  "generatedAt": "ISO-8601",
  "stack": { "framework": "angular|react|next|vue|svelte|unknown", "uiLibraries": ["primeng"], "cssFramework": "tailwind|scss|css", "tailwindConfig": "ruta|null" },
  "theme": {
    "mechanism": "class|data-attribute|media|prime-preset|mixed|none",
    "darkSelectors": [".dark", "[data-theme=\"dark\"]"],
    "lightSelectors": [":root"],
    "toggleFiles": [{ "file": "src/app/theme.service.ts", "line": 12, "evidence": "classList.toggle('dark')" }],
    "storageKey": "theme|null"
  },
  "styleFiles": [{ "file": "src/styles.scss", "kind": "global|theme|component|tailwind-config|prime-preset", "cssVarCount": 40, "hasDarkBlock": true }],
  "metrics": {
    "uniqueColors": 87, "uniqueRadii": 9, "uniqueShadows": 12, "uniqueFontSizes": 14, "uniqueSpacings": 22,
    "hardcodedColorRefs": 312, "cssVarRefs": 540, "tokenCoverage": 0.63
  },
  "hotspots": [{ "file": "src/app/x.component.scss", "hardcodedColors": 41 }]
}
```

## 4. `design-tokens.json` — esquema v2 (retrocompatible con v1)

Los campos v1 (`brand`, `utilities`, `landingOverrides`, `typography`, `geometry`, `focus`, `observations`)
SE CONSERVAN y equivalen al esquema claro. v2 añade:

```json
{
  "schemaVersion": 2,
  "colorSchemes": ["light", "dark"],
  "themeStrategy": { "mechanism": "class", "lightSelector": ":root", "darkSelector": ".dark", "storageKey": "theme" },
  "primitives": {
    "color": {
      "brand":   { "50": "#EFF6FF", "100": "#...", "...": "...", "950": "#172554" },
      "neutral": { "0": "#FFFFFF", "50": "#...", "...": "...", "950": "#020617", "1000": "#000000" },
      "success": { "...": "..." }, "warning": { "...": "..." }, "danger": { "...": "..." }, "info": { "...": "..." }
    }
  },
  "schemes": {
    "light": { "origin": "extracted|designed|approved", "semantic": { "background": "{color.neutral.0}", "foreground": "#0F172A" } },
    "dark":  { "origin": "extracted|designed|approved", "semantic": { "background": "#0B1120" } }
  }
}
```

**Reglas de valores:** un token semántico vale un hex `#RRGGBB`/`#RRGGBBAA` **o** una referencia `{color.<familia>.<paso>}`
a `primitives`. Toda herramienta debe resolver referencias (máximo 5 saltos, error si hay ciclo).

**`extracted-tokens.json`** (D2) guarda la evidencia cruda por esquema:
`{ "schemes": { "light": { "--primary": { "value": "...", "file": "...", "line": 3, "selector": ":root" } }, "dark": { ... } }, "unscoped": {...} }`.

## 5. Nombres canónicos de tokens semánticos (obligatorios en ambos esquemas)

| Grupo | Tokens |
| :--- | :--- |
| Lienzo | `background`, `foreground` |
| Elevación | `surface-0`, `surface-1`, `surface-2`, `surface-3`, `surface-4`, `overlay` |
| Contenedores | `card`, `card-foreground`, `popover`, `popover-foreground` |
| Marca | `primary`, `primary-foreground`, `primary-hover`, `secondary`, `secondary-foreground`, `accent`, `accent-foreground` |
| Atenuados | `muted`, `muted-foreground` |
| Bordes y foco | `border`, `border-strong`, `input`, `ring` |
| Estados | `destructive`, `destructive-foreground`, `success`, `success-foreground`, `warning`, `warning-foreground`, `info`, `info-foreground` |
| Enlaces | `link`, `link-hover` |
| Sidebar | `sidebar-bg`, `sidebar-foreground`, `sidebar-active-bg`, `sidebar-active-foreground`, `sidebar-border` |
| Sombra | `shadow-color` |

Variables CSS generadas: `--<token>` (HSL `H S% L%` para compatibilidad shadcn/Tailwind) y `--<token>-hex`.

**Pares de contraste obligatorios (WCAG 2.2 AA, ambos esquemas):** `foreground/background` ≥ 4.5,
`card-foreground/card` ≥ 4.5, `popover-foreground/popover` ≥ 4.5, `muted-foreground/background` ≥ 4.5,
`muted-foreground/muted` ≥ 4.5, `primary-foreground/primary` ≥ 4.5, `secondary-foreground/secondary` ≥ 4.5,
`accent-foreground/accent` ≥ 4.5, `destructive-foreground/destructive` ≥ 4.5, `success-foreground/success` ≥ 4.5,
`warning-foreground/warning` ≥ 4.5, `info-foreground/info` ≥ 4.5, `link/background` ≥ 4.5,
`sidebar-foreground/sidebar-bg` ≥ 4.5, `sidebar-active-foreground/sidebar-active-bg` ≥ 4.5,
`ring/background` ≥ 3, `border-strong/background` ≥ 3, `input/background` ≥ 3 (control UI).

## 6. `component-tokens.json` (salida D4)

```json
{
  "schemaVersion": 1,
  "components": {
    "button": { "primary": { "bg": "{semantic.primary}", "fg": "{semantic.primary-foreground}", "bg-hover": "{semantic.primary-hover}", "radius": "{geometry.radius}" } },
    "input":  { "bg": "{semantic.surface-1}", "border": "{semantic.input}", "border-focus": "{semantic.ring}" },
    "table":  { "header-bg": "{semantic.surface-2}", "row-hover": "{semantic.surface-1}", "border": "{semantic.border}" }
  }
}
```

Referencias `{semantic.<token>}` se resuelven **por esquema**; un componente nunca contiene hex literal.

## 7. `redesign-state.json` (D0)

```json
{ "schemaVersion": 1, "startedAt": "ISO", "currentPhase": "D3",
  "phases": { "D1": { "status": "done|pending|in_progress|awaiting_approval|blocked", "artifacts": [], "approvedBy": null, "approvedAt": null } } }
```

Puertas de aprobación humana obligatorias: **después de D3** (propuesta de tema oscuro), **después de D4** (parametrización)
y **antes de `token-codemod aplicar`**.

## 8. Convenciones de CLI (todas las skills de la capa)

- Node.js ESM, **cero dependencias**, en `.claude/skills/<skill>/scripts/<nombre>-cli.mjs`.
- Flags comunes: `--dir <proyecto>` (por defecto `process.cwd()`), `--json` (salida legible por máquina en stdout),
  `--strict` (código de salida 1 si hay hallazgos bloqueantes).
- Ignorar `node_modules`, `.git`, `dist`, `build`, `.next`, `.angular`, `.nuxt`, `coverage`.
- Mensajes al usuario en **español**. Nunca sobrescribir archivos del proyecto fuera de `docs/diseno/` salvo en
  `token-codemod aplicar` y adaptadores explícitamente solicitados con `--write`.
- Cada skill trae `tests/smoke.mjs`: crea un proyecto temporal (fixture con tema claro `:root` y oscuro `.dark`),
  ejecuta su CLI y termina con código 0 (ok) o 1 (fallo). `tests/verify-toolkit.mjs` los ejecuta todos.
