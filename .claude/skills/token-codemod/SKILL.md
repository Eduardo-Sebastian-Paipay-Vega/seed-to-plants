---
name: token-codemod
description: Migra el código de un frontend a tokens de diseño como sub-capa D6 de la Capa de Diseño, con plan previo, parches revisables y aprobación humana. Detecta colores literales en CSS/SCSS/Less y en bloques `<style>`, hex arbitrarios de Tailwind (`bg-[#fff]`, también con variantes como `hover:`), neutros de Tailwind sin `dark:` (`bg-white`, `text-gray-900`), colores en estilos en línea, radios y sombras fijos. Para cada hallazgo propone la sustitución por el token semántico equivalente según su papel (texto, fondo o borde), conservando el alfa y usando el contexto de la regla; solo marca como automáticas las equivalencias casi exactas y no ambiguas. Genera `migration-plan.json`, `MIGRACION.md` y parches `.diff`; `aplicar` exige `--approved`, admite `--dry-run` y omite las líneas que cambiaron desde el plan. Incluye el CLI `scripts/codemod-cli.mjs` (`seed migrar-tokens escanear|planificar|aplicar`). Úsala para eliminar colores fijos y preparar un frontend para el tema oscuro.
---

# Token Codemod — Sustituir valores sueltos por tokens, sin sorpresas

Un color fijo en un componente es un color que no cambia con el tema. Esta skill los encuentra, propone el token
equivalente y solo toca el código cuando el usuario ha aprobado el plan.

> Referencias (*progressive disclosure*):
> - `references/design-layer-contract.md` — Contrato de la Capa de Diseño.
> - `scripts/codemod-cli.mjs` — CLI sin dependencias.
> - `scripts/color-core.mjs` — Núcleo de color compartido (copia idéntica en todas las skills de la capa).

## Uso

```bash
seed migrar-tokens escanear [--strict]          # inventario de valores sueltos (sale con 1 si hay alguno con --strict)
seed migrar-tokens planificar                   # migration-plan.json + MIGRACION.md + patches/*.diff (no toca el código)
seed migrar-tokens aplicar --approved --dry-run # simula
seed migrar-tokens aplicar --approved --by "Ana"   # aplica SOLO los elementos automáticos
```

## Qué detecta y cómo lo resuelve

| Tipo | Ejemplo | Propuesta | Automático cuando… |
| :-- | :-- | :-- | :-- |
| `css-color` | `color: #0F172A` | `hsl(var(--foreground))` | Δ RGB ≤ 20 con un único significado (o el contexto lo resuelve). |
| `css-color` translúcido | `rgba(15,23,42,.5)` | `hsl(var(--foreground) / 0.5)` | Igual; conserva el alfa. |
| `tw-arbitrary` | `hover:bg-[#F1F5F9]` | `hover:bg-muted` | Δ ≤ 20, sin ambigüedad. |
| `tw-neutral` | `bg-white`, `text-gray-900`, `border-gray-200` | `bg-background`, `text-foreground`, `border-border` | Regla fija; los casos dudosos (`text-white`, grises intermedios) son manuales. |
| `radius` / `tw-radius` | `border-radius: 8px`, `rounded-[8px]` | `var(--radius)`, `rounded-lg` | Coincide con la escala `radius`, `radius-2px`, `radius-4px`. |
| `shadow` | `box-shadow: … rgba(0,0,0,.3)` | `hsl(var(--shadow-color) / α)` | Nunca (manual). |
| `inline-style` | `style="color:#333"` | variable o clase | Nunca (manual). |

- **Papel de la propiedad:** `color`/`fill`/`text-*` solo compiten con tokens de primer plano; `border-*`/`ring-*` con
  bordes y estados; el resto con fondos.
- **Contexto:** si la misma regla pinta el fondo con `var(--primary)`, un texto blanco se resuelve como
  `primary-foreground`.
- **Ambigüedad:** si varios tokens con significado distinto encajan igual (un blanco puede ser `primary-foreground`
  o `destructive-foreground`), el elemento pasa a manual con la lista de alternativas.
- **Bloque oscuro:** un color dentro de `.dark {…}` es manual: con tokens, esa regla suele sobrar.
- No cuenta las definiciones de variables (`--x: #fff`, `$x: #fff`) ni los fallbacks de `var(--x, #fff)`.

## Procedimiento

1. `seed migrar-tokens planificar` y resume al usuario: totales, automáticos frente a manuales y archivos afectados.
2. **Puerta D6:** muestra `MIGRACION.md` y los parches. Sin el "sí" del usuario no ejecutes `aplicar`.
   Con el orquestador: el usuario aprueba con `seed rediseno aprobar --phase D6`.
3. `seed migrar-tokens aplicar --approved --dry-run`, luego `aplicar --approved`.
4. Resuelve los manuales archivo por archivo (o pantalla por pantalla con `/screen-builder-sdd`) y vuelve a
   `planificar` hasta llegar a 0 hallazgos.
5. Comprueba con `seed tokens auditar --scheme all --strict`.

## Reglas

- `aplicar` nunca se ejecuta por iniciativa del agente: `--approved` representa la decisión del usuario.
- Solo se aplican elementos `auto` cuya línea sigue conteniendo el valor original; el resto se reporta como
  `stale` y exige volver a planificar.
- Escribe el plan en `docs/diseno/06-migracion/`; el código del proyecto solo se modifica con `aplicar --approved`.
