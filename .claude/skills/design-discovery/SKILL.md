---
name: design-discovery
description: Pre-extracción del frontend (sub-capa D1 de la Capa de Diseño). Inventaría sin interpretar ni modificar nada el stack (framework, librerías UI como PrimeNG, shadcn, Angular Material o MUI, Tailwind/SCSS/CSS), el mecanismo de cambio de tema (clase `.dark`, atributo `data-theme`, `prefers-color-scheme`, preset PrimeNG, next-themes, clave de localStorage), los archivos de estilo y tema, y la deuda visual medible (colores, radios, sombras, tamaños de fuente y espaciados únicos, referencias de color fijas frente a tokens, cobertura de tokens y archivos más problemáticos). Escribe `docs/diseno/00-descubrimiento/discovery.json` y `DESCUBRIMIENTO.md`. Incluye el CLI `scripts/discovery-cli.mjs` (`seed descubrir-diseno`). Úsala como primer paso antes de extraer tokens o de planificar un rediseño visual.
---

# Design Discovery — Medir antes de tocar

Primer paso de la Capa de Diseño. Responde, con números, a: *¿qué tecnología de estilos hay?, ¿cómo cambia el
tema?, ¿cuánta deuda visual existe y dónde se concentra?* No propone ni corrige: eso lo hacen las sub-capas
siguientes.

> Referencias (*progressive disclosure*):
> - `references/design-layer-contract.md` — Contrato de la Capa de Diseño (§3: esquema de `discovery.json`).
> - `scripts/discovery-cli.mjs` — CLI sin dependencias.
> - `scripts/color-core.mjs` — Núcleo de color compartido (copia idéntica en todas las skills de la capa).

## Uso

```bash
seed descubrir-diseno                 # = scan
seed descubrir-diseno --json          # salida legible por máquina
seed descubrir-diseno --strict --min-coverage 0.8   # sale con 1 si la cobertura de tokens es menor
seed descubrir-diseno reporte         # regenera DESCUBRIMIENTO.md desde discovery.json
```

## Qué mide

| Bloque | Cómo |
| :-- | :-- |
| **Stack** | `package.json` (next, @angular/core, vue/nuxt, svelte, react; primeng, @angular/material, @mui/material, shadcn por `components.json`, vuetify, antd, bootstrap, chakra) y `tailwind.config.*` o `@import "tailwindcss"`/`@theme` (Tailwind v4). |
| **Tema** | Selectores oscuros en CSS/SCSS, `classList.toggle('dark')`, `setAttribute('data-theme')`, `<ThemeProvider attribute>`, `darkModeSelector`, `darkMode` de Tailwind, `palette.mode` de MUI y la clave de `localStorage`. Mecanismo: `class` · `data-attribute` · `media` · `prime-preset` · `mixed` · `none`. |
| **Deuda visual** | Colores únicos (normalizados a hex), radios, sombras, tamaños de fuente y espaciados únicos; referencias de color fijas (CSS, clases `bg-[#…]`, estilos en línea, clases neutras de Tailwind sin `dark:`) frente a referencias a tokens (`var(--…)`, `bg-primary`, `text-muted-foreground`…). |
| **Cobertura de tokens** | `referencias a tokens / (tokens + fijas)`. Indicador de partida del rediseño. |
| **Hotspots** | Los 15 archivos con más colores fijos: por dónde empezar la migración (D6). |

## Procedimiento

1. Ejecuta `seed descubrir-diseno` y resume al usuario en 4–5 líneas: stack, mecanismo de tema, cobertura de
   tokens y los 3 hotspots principales.
2. Si el mecanismo de tema es `mixed`, señálalo: conviven dos formas de activar el oscuro y habrá que elegir una
   (`themeStrategy` en `design-tokens.json`).
3. Continúa con `seed tokens extraer --merge` (D2) o con `seed rediseno siguiente` si el rediseño lo conduce
   `design-orchestrator`.

## Reglas

- Solo lectura sobre el código del proyecto; escribe únicamente en `docs/diseno/00-descubrimiento/`.
- Ignora `node_modules`, `.git`, `dist`, `build`, `.next`, `.angular`, `.nuxt`, `coverage`, `docs` y `.claude`.
