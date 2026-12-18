---
name: design-tokens-source
description: Fuente única de verdad para crear, extraer, editar, auditar y propagar todos los tokens de identidad visual de un proyecto (colores de marca, neutros, estados, tokens HSL shadcn/ui, paleta del portal público/landing, tipografía, espaciado, radios, sombras, tema Prime/MUI, layout/sidebar, movimiento MDES y foco/accesibilidad WCAG 2.2 AA). Trabaja con dos esquemas (claro y oscuro): extrae cada tema en su propio bloque (`:root`, `.dark`, `[data-theme=dark]`, `prefers-color-scheme`, `darkModeSelector` de PrimeNG), genera `:root` + bloque oscuro y audita contraste WCAG por esquema, paridad de tokens y colores que no cambian con el tema. Evita hex sueltos y desincronización entre landing, sistema interno, animaciones y librería UI. Incluye el CLI `scripts/tokens-cli.mjs` (`init`, `extract`, `generate`, `audit --scheme`). Úsala cuando se necesite inventariar el diseño actual, crear una identidad nueva o cambiar colores/tipografías en todo el sistema de forma controlada.
---

# Design Tokens Source — Fuente Única de Identidad Visual

Centraliza, audita y propaga **toda la identidad visual** del proyecto — tanto del **portal público (landing)** como del **sistema interno (intranet/dashboard)**, librerías UI, sidebar y animaciones MDES — desde una **única fuente de verdad (`design-tokens.json`)**.

> [!IMPORTANT]
> **Regla de fuente única:** ninguna otra skill (`enterprise-sidebar`, `system-state-screens`, `motion-design-engineer`, `frontend-standards`) debe inventar colores ni tipografías si existe `design-tokens.json` o `docs/diseno/DESIGN_TOKENS.md`. Todas consumen sus tokens.
>
> Referencias (*progressive disclosure*):
> - `references/token-architecture.md` — Las 15 secciones canónicas del inventario visual, mapeo Landing ↔ Sistema Interno, conversión Hex→HSL (shadcn/ui), puente con MDES/Sidebar/Prime y checklist WCAG 2.2 AA.
> - `references/design-layer-contract.md` — Contrato de la Capa de Diseño que esta skill implementa (sub-capa D2): esquema `design-tokens.json` v2, tokens canónicos y pares de contraste obligatorios.
> - `scripts/tokens-cli.mjs` — CLI sin dependencias (`init`, `extract`, `generate`, `audit`).
> - `scripts/color-core.mjs` — Núcleo de color compartido (hex/rgb/hsl/oklch, WCAG, referencias `{color.x.y}`).

---

## Los 5 Modos de Operación

| Modo | Cuándo usarlo | Comando CLI |
| :--- | :--- | :--- |
| **1. Extraer e inventariar** | El proyecto ya tiene CSS/Tailwind/temas (y/o evidencia de `landing-design-guardian`) y quieres documentar la realidad exacta de **cada tema** + detectar anomalías. `--merge` vuelca los tokens canónicos a `schemes.light` / `schemes.dark`. | `node .claude/skills/design-tokens-source/scripts/tokens-cli.mjs extract --merge` |
| **2. Crear desde cero** | Proyecto nuevo: definir paleta de marca, neutros, tipografías y generar `docs/diseno/design-tokens.json` (precarga evidencia del landing si existe). El esquema oscuro se crea vacío: lo diseña `dark-theme-architect`. | `node .claude/skills/design-tokens-source/scripts/tokens-cli.mjs init --schemes light,dark` |
| **3. Sincronizar Landing (Nivel A)** | Ya ejecutaste `/landing-recopilar` (`capture-landing.mjs`) y quieres importar colores, fuentes y `:root` computados al bloque aislado `landingOverrides` sin tocar el sistema interno. | `node .claude/skills/design-tokens-source/scripts/tokens-cli.mjs sync-landing` |
| **4. Editar y propagar** | Cambió un color, radio o fuente: editar `design-tokens.json` y regenerar CSS + MD + puente `tokens-bridge.json`. | `node .claude/skills/design-tokens-source/scripts/tokens-cli.mjs generate` |
| **5. Auditar contraste y fugas** | Verificar WCAG 2.2 AA **por esquema** (sistema + CTA landing), paridad claro/oscuro, tokens que no cambian con el tema, variables duplicadas, divergencias CSS vs navegador y hex hardcodeados. | `node .claude/skills/design-tokens-source/scripts/tokens-cli.mjs audit --scheme all --strict` |

*(También disponible globalmente desde cualquier proyecto vía `seed tokens <iniciar|extraer|sincronizar-landing|generar|auditar>` — resuelve rutas automáticamente desde `toolkit.config.json → design`).*

---

## Claro y oscuro (esquema v2)

| Pieza | Qué hace la herramienta |
| :--- | :--- |
| **Clasificación por esquema** (`extract`) | Cada variable CSS se asigna a *claro* (`:root`, `html`, `:host`, `.light`, `[data-theme=light]`), *oscuro* (`.dark`, `html.dark`, `.app-dark`, `.dark-theme`, `[data-theme/mode/bs-theme=dark]`, `@media (prefers-color-scheme: dark)` y los selectores de `toolkit.config.json → design.dark_selectors`) o *sin esquema* (variables de componente). |
| **Mecanismo de tema** | Detecta `classList.toggle('dark')`, `setAttribute('data-theme', …)`, `<ThemeProvider attribute=…>` (next-themes), `darkMode` de Tailwind, `darkModeSelector` de PrimeNG y la clave de `localStorage`. Los presets Prime escritos en TypeScript se señalan, pero sus colores no se leen (no son CSS). |
| **Valores** | Acepta hex (3/4/6/8), `rgb()`, `hsl()`, triple HSL de shadcn (`222 47% 11%`), `oklch()` y `var(--x)` (resuelto dentro del mismo esquema). Un token claro definido como `var(--x)` cuenta como presente en oscuro si `--x` tiene valor oscuro. |
| **Evidencia** | `docs/diseno/01-extraccion/extracted-tokens.json` con `schemes.light`, `schemes.dark`, `unscoped`, paridad y colores fijos. |
| **Fuente única** | `design-tokens.json` v2: `schemes.<esquema>.semantic` con los nombres canónicos del contrato; `origin` = `extracted` · `designed` · `approved`. `extract --merge` nunca pisa un esquema `approved` sin `--force`. |
| **Generación** | `:root` (claro) + bloque oscuro en `themeStrategy.darkSelector` (o `@media` si `mechanism = media`). Cada token sale como `--<token>` (HSL para shadcn/Tailwind) y `--<token>-hex`; también se re-mapean `--brand-*`, `--utility-*`, el foco y el puente MDES. Si `colorSchemes` incluye `dark` pero `schemes.dark` está vacío, **no** se inventa el bloque: avisa y remite a `dark-theme-architect`. |
| **Auditoría** | `audit --scheme light|dark|all`: los 18 pares de contraste del contrato en cada esquema, tokens del claro que faltan en el oscuro (error), tokens de fondo/texto iguales en ambos (aviso), colores fijos en CSS y clases `bg-white`/`text-gray-*` sin variante `dark:` (avisos). |

> [!NOTE]
> Los adaptadores por librería (variables `--p-*` de PrimeNG, `theme.palette` de MUI, Angular Material) pertenecen a la sub-capa D4 (`component-token-mapper`). Esta skill entrega los tokens semánticos por esquema que esos adaptadores consumen.

---

## Procedimiento obligatorio (5 pasos)

### Paso 1: Detectar el punto de partida
1. Comprueba si ya existe `design-tokens.json` en la raíz del proyecto (o en `docs/diseno/design-tokens.json`).
2. Si **no existe** y el proyecto ya tiene código frontend (`globals.css`, `styles.scss`, `tailwind.config.*`, temas Prime/MUI, `mdes-base.css`, `layout.tsx`), ejecuta `extract` para leer los tokens reales del código fuente sin inventar nada.
3. Si es un **proyecto nuevo**, ejecuta `init` y pide al usuario los datos base de marca (color primario, secundario, acento, superficie/fondo, fuentes de texto/títulos, si soporta modo oscuro o solo claro, y si el portal público usa una variante de acento distinta a la intranet).

### Paso 2: Consolidar la Fuente Única (`design-tokens.json`)
Estructura todos los tokens en `design-tokens.json` cubriendo:
- **Identidad de marca:** primario, oscuro, profundo, claro/foco, acento, superficie y variantes de portal público (`landing`) vs. sistema interno (`app`).
- **Paletas:** neutros/grises, acentos, enlaces, utilidades de estado (`success`, `error`, `warning`, `info`) y escalas de dominio específicas del negocio (si aplican).
- **Tipografía:** familias (sans, heading, display/landing, mono), pesos y escalas responsivas.
- **Geometría:** radios (`--radius`, botones, tarjetas), sombras, contenedores y breakpoints.
- **Movimiento y accesibilidad:** curvas, duraciones, foco global (`outline`, `outline-offset`) y tema `brand` para `motion-design-engineer` (`--motion-*`).

### Paso 3: Generar artefactos sincronizados (`generate`)
Ejecuta `generate` para producir a partir de `design-tokens.json`:
1. **`design-tokens.generated.css`:**
   - Variables base en `:root` (claro) y bloque oscuro en `themeStrategy.darkSelector` cuando `colorSchemes` incluye `dark` y `schemes.dark` tiene tokens.
   - Bloque semántico **HSL automático** para `shadcn/ui` / Tailwind (`--primary`, `--secondary`, `--accent`, `--destructive`, `--border`, `--ring`, `--radius`) sin duplicaciones conflictivas.
   - Bloque de portal público (`.landing-page` / `.bbd-page` si el proyecto define overrides públicos aislados).
   - Puente automático `[data-motion-theme="brand"]` para `motion-design-engineer` y `--sidebar-*` para `enterprise-sidebar`.
2. **`docs/diseno/DESIGN_TOKENS.md`:** inventario completo y legible en Markdown con las 15 secciones (ver `references/token-architecture.md`) y fecha de extracción/actualización.

### Paso 4: Auditar contraste WCAG 2.2 AA y anomalías (`audit`)
Ejecuta `audit --scheme all` (o `light` / `dark`) para detectar automáticamente:
- **Contraste insuficiente:** ratio calculado con luminancia relativa W3C (`< 4.5:1` en texto normal o `< 3:1` en elementos gráficos/foco).
- **Paridad entre temas:** tokens que existen en claro y faltan en oscuro, y tokens de fondo/texto que no cambian con el tema.
- **Variables CSS duplicadas** en el mismo bloque (ej. un bloque hex sobrescrito silenciosamente por un bloque HSL).
- **Valores hex sueltos hardcodeados** en componentes (`text-[#...]`, `bg-[#...]`, `border-[#...]`) que deberían usar tokens semánticos.
- **Desalineación MDES / Librería UI:** alertar si `motion-design-engineer` sigue usando azul por defecto en vez de `data-motion-theme="brand"`.

### Paso 5: Gobernanza y convivencia con otras skills
- Si el proyecto usa `landing-design-guardian`, respeta el aislamiento de `scope.json`: los overrides del portal público viven en su contenedor (ej. `.landing-page` / `.bbd-page`) y nunca rompen el sistema interno.
- Si un cambio de identidad afecta múltiples módulos (`C2–C3`), regístralo con `/change-governance` (`CHG-XXXX`) y actualiza `docs/CHANGELOG_INTERNO.md`.
- No sobrescribas archivos de tema del proyecto ni hagas commits sin autorización explícita.
