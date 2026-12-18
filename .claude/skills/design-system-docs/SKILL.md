---
name: design-system-docs
description: Documenta el sistema de diseño como sub-capa D5 de la Capa de Diseño a partir de `design-tokens.json` y `component-tokens.json`. Genera `DESIGN_SYSTEM.md` para personas (cambio de tema, tokens semánticos con valores claro/oscuro y contraste WCAG, escala de elevación, tipografía, geometría, foco, componentes y cómo consumir los tokens por stack), `DESIGN_RULES_AI.md` con reglas obligatorias para agentes de IA (sin colores literales, tokens permitidos con su uso, parejas texto/fondo, reglas del tema oscuro, elevación, radios y ejemplos correcto/incorrecto) y `theme-preview.html` con claro y oscuro lado a lado. Cada archivo lleva una huella sha256 de los tokens y `verify` detecta documentación desactualizada. Incluye el CLI `scripts/docs-cli.mjs` (`seed docs-diseno generar|verificar`). Úsala después de aprobar los tokens para que personas y agentes los usen bien.
---

# Design System Docs — Que personas y agentes usen los tokens bien

Los tokens solo sirven si quien escribe la interfaz sabe cuál usar. Esta skill produce tres vistas de la misma
fuente: una guía para personas, unas reglas para agentes de IA y una vista previa visual de ambos temas.

> Referencias (*progressive disclosure*):
> - `references/design-layer-contract.md` — Contrato de la Capa de Diseño.
> - `scripts/docs-cli.mjs` — CLI sin dependencias.
> - `scripts/color-core.mjs` — Núcleo de color compartido (copia idéntica en todas las skills de la capa).

## Uso

```bash
seed docs-diseno generar             # escribe docs/diseno/05-documentacion/{DESIGN_SYSTEM.md, DESIGN_RULES_AI.md, theme-preview.html}
seed docs-diseno verificar --strict  # sale con 1 si falta algo o los tokens cambiaron desde la última generación
```

| Archivo | Para quién | Contenido |
| :-- | :-- | :-- |
| `DESIGN_SYSTEM.md` | Personas | Mecanismo de tema, tabla de tokens (uso, claro, oscuro, contraste), elevación, tipografía/geometría/foco, componentes D4 y consumo por stack. |
| `DESIGN_RULES_AI.md` | Agentes de IA | 10 reglas obligatorias, tokens disponibles con clase Tailwind, parejas texto/fondo permitidas, variables de componente y ejemplos ❌/✅. |
| `theme-preview.html` | Revisión visual | Sidebar, tarjeta, campo, botones, insignias, escala de superficies y muestrario, en claro y oscuro lado a lado. |

## Frescura

Cada archivo incluye `tokens-hash: <sha256>` calculado sobre `design-tokens.json` + `component-tokens.json`.
`verificar` recalcula la huella: si los tokens cambiaron y la documentación no, falla. También comprueba que
`DESIGN_RULES_AI.md` lista todos los tokens que tienen valor.

## Procedimiento

1. Ejecuta `seed docs-diseno generar` tras aprobar el tema (D3) y la parametrización (D4).
2. Abre `theme-preview.html` con el usuario para una última revisión visual.
3. Propón enlazar `DESIGN_RULES_AI.md` desde `CLAUDE.md` / `AGENTS.md` del proyecto (pide permiso antes de editar
   esos archivos).
4. Cada vez que cambien los tokens, vuelve a generar; `design-orchestrator` lo exige en la verificación final.

## Reglas

- No edites los archivos generados a mano: se sobrescriben.
- Solo escribe en `docs/diseno/05-documentacion/`.
