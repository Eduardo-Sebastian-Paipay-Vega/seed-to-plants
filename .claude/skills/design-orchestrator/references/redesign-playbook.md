# Guion del rediseño (qué decir y qué preguntar en cada fase)

## Inicio
- Confirma el alcance: ¿solo el tema oscuro (`--scope dark`) o también el claro (`--scope full`)?
- Confirma qué queda fuera: el portal público (landing) y las pantallas que el usuario excluya.

## D2 — Extracción
Resume en 4 líneas:
1. Mecanismo de tema (clase `.dark`, atributo `data-theme`, `prefers-color-scheme`, preset PrimeNG…) y dónde se activa.
2. Tokens del tema claro / oscuro y cuántos faltan en el oscuro.
3. Colores fijos en el código (los que no cambiarán con el tema).
4. Si hay presets de librería en TypeScript cuyos colores no se pudieron leer.

## D3 — Diagnóstico y propuesta
- Traduce las reglas a lo que el usuario ve: "el fondo es negro puro y el texto blanco deslumbra",
  "tarjetas y fondo tienen el mismo tono, no se distingue qué está encima", "el azul vibra".
- Al presentar la propuesta, muestra: puntuación antes → después, los 5–8 cambios más visibles y la vista previa.
- Pregunta de aprobación, cerrada y explícita: *"¿Apruebas esta propuesta de tema oscuro para escribirla en
  design-tokens.json?"*. Opciones de ajuste: más/menos profundo (`--bg-lightness`), más cálido/frío (`--hue`),
  más/menos tinte (`--neutral-saturation`), más/menos separación entre niveles (`--elevation-step`).

## D6 — Aplicación
- Con `token-codemod`: resume totales (automáticos/manuales/archivos), enseña 2–3 ejemplos de `MIGRACION.md` y pregunta:
  *"¿Apruebas aplicar las N sustituciones automáticas del plan <planId>?"*. Tras aplicar, los manuales siguen el
  mismo procedimiento por pantalla que se describe abajo.
- Sin `token-codemod`: presenta el plan: nº de hallazgos por grupo y el orden (compartidos primero, luego pantallas por nº de hallazgos).
- Pregunta de aprobación: *"¿Apruebas empezar a modificar componentes siguiendo MIGRACION.md?"*.
- Instrucción tipo para `/screen-builder-sdd`:
  > Pantalla SCR-XXX: sustituye los valores listados en `docs/diseno/06-migracion/MIGRACION.md` por tokens
  > semánticos de `design-tokens.json` (`bg-card`, `text-muted-foreground`, `hsl(var(--border))`…). No introduzcas
  > hex nuevos ni cambies estructura o comportamiento. Verifica la pantalla en claro y en oscuro.
- Tras cada pantalla: `/frontend-review` sobre los archivos tocados y `seed rediseno cerrar --screen SCR-XXX`.

## D7 — Cierre
- Muestra el resultado de `seed rediseno verificar` (V1–V5) y pide al usuario la revisión visual final en ambos temas.
- Propón registrar el cambio con `/change-governance` si afectó a varios módulos.
