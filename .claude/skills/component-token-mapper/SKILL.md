---
name: component-token-mapper
description: Parametriza el sistema de diseño en tres niveles (primitivo → semántico → componente) como sub-capa D4 de la Capa de Diseño. Crea `component-tokens.json` con los tokens de botón, campo, select, checkbox, tarjeta, diálogo, menú, tabla, pestañas, insignias, sidebar, tooltip, enlace y foco, que solo referencian tokens semánticos (`{semantic.primary}`, `{geometry.radius}`), los valida en el tema claro y en el oscuro (referencias resolubles, cero colores literales, contraste WCAG 2.2 AA por componente) y genera adaptadores para PrimeNG (preset `definePreset` con `colorScheme` claro/oscuro), Tailwind v3, shadcn/Tailwind v4 (`@theme inline`), Angular Material M3 (`--mat-sys-*`) y MUI (`getDesignTokens(mode)`). Incluye el CLI `scripts/mapper-cli.mjs` (`seed parametrizar mapear|adaptar|validar`). Úsala tras definir los tokens semánticos y antes de migrar componentes.
---

# Component Token Mapper — Del token semántico al componente

Un componente nunca lleva un color propio: lleva una **referencia** a un token semántico, que a su vez cambia
con el tema. Así un botón primario es igual de correcto en claro y en oscuro sin escribir dos veces su estilo.

> Referencias (*progressive disclosure*):
> - `references/design-layer-contract.md` — Contrato de la Capa de Diseño (§6: `component-tokens.json`).
> - `scripts/mapper-cli.mjs` — CLI sin dependencias.
> - `scripts/color-core.mjs` — Núcleo de color compartido (copia idéntica en todas las skills de la capa).

## Los tres niveles

| Nivel | Dónde vive | Ejemplo |
| :-- | :-- | :-- |
| Primitivo | `design-tokens.json → primitives.color` | `brand.600 = #2563EB` |
| Semántico | `design-tokens.json → schemes.<light\|dark>.semantic` | `primary = {color.brand.600}` (claro) · `#5983E0` (oscuro) |
| Componente | `docs/diseno/04-parametrizacion/component-tokens.json` | `button.primary.bg = {semantic.primary}` |

## Uso

```bash
seed parametrizar mapear                       # crea o completa component-tokens.json (nunca pisa lo existente)
seed parametrizar validar --strict             # referencias, colores literales y contraste por componente en cada esquema
seed parametrizar adaptar --lib all            # adaptadores para las librerías detectadas (o todas)
seed parametrizar adaptar --lib primeng --write --out src/theme   # copia al proyecto (sin sobrescribir salvo --force)
```

### Validación
- Cada referencia `{semantic.x}` debe ser un token canónico con valor en **cada** esquema de `colorSchemes`.
- Ningún valor puede ser un color literal (hex, `rgb()`, `hsl()`, `oklch()`).
- Contraste por grupo: `fg`/`bg`, `x-fg`/`x-bg`, `fg`/`bg-hover`, `placeholder`/`bg` ≥ 4.5:1;
  `border-focus`/`bg` y `ring`/`bg` (en grupos sin texto, p. ej. `focus`) ≥ 3:1.
- Avisa de los tokens semánticos que ningún componente usa.

### Adaptadores (`04-parametrizacion/adapters/`)

| Archivo | Para | Cómo sigue al tema |
| :-- | :-- | :-- |
| `component-tokens.css` | Cualquier stack | `--button-primary-bg: hsl(var(--primary))`: referencia variables que ya cambian con el tema. |
| `tailwind.tokens.cjs` | Tailwind v3 | `colors.<token> = hsl(var(--token) / <alpha-value>)` + `darkMode` según `themeStrategy`. |
| `shadcn-theme.css` | shadcn / Tailwind v4 | `@theme inline { --color-<token>: hsl(var(--token)) }` + `@custom-variant dark`. |
| `primeng-preset.ts` | PrimeNG v18+ | `definePreset(Aura, { semantic: { primary, colorScheme: { light, dark } } })` con valores por esquema; `darkModeSelector` = `themeStrategy.darkSelector`. |
| `material-theme.scss` | Angular Material (M3) | `--mat-sys-*: var(--<token>-hex)`. |
| `mui-theme.ts` | MUI | `getDesignTokens(mode)` con paletas claro/oscuro. |

## Procedimiento

1. `seed parametrizar mapear` y `validar`. Corrige los errores en `design-tokens.json` (no en los componentes).
2. `seed parametrizar adaptar` para las librerías del proyecto (las detecta `design-discovery`).
3. **Puerta D4:** presenta `PARAMETRIZACION.md` al usuario. Solo tras su "sí": `seed rediseno aprobar --phase D4`.
4. Copia al proyecto con `--write --out` únicamente si el usuario lo pide; la migración de los componentes es D6.

## Reglas

- Para personalizar un componente, edita su referencia en `component-tokens.json` (otra referencia semántica),
  nunca un hex. `mapear` respeta los cambios hechos a mano.
- El selector oscuro de PrimeNG, Tailwind y next-themes debe ser el mismo que `themeStrategy.darkSelector`.
- No escribe fuera de `docs/diseno/` salvo con `--write --out`.
