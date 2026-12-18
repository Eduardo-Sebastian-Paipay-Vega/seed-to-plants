---
name: design-orchestrator
description: Orquesta el rediseño visual de un sistema (con foco en el tema oscuro) de punta a punta como sub-capa D0 de la Capa de Diseño — extraer claro y oscuro → diagnosticar el oscuro actual → proponer tokens nuevos → aprobación del usuario → aplicar pantalla por pantalla con screen-builder-sdd → verificar con frontend-review y la auditoría de tokens. Mantiene estado persistente (`docs/diseno/redesign-state.json`), deduce cada fase de los artefactos reales, impone puertas de aprobación humana (D3 tema oscuro, D4 parametrización, D6 migración) y genera una lista de trabajo por pantalla. Incluye el CLI `scripts/orchestrator-cli.mjs` (`seed rediseno iniciar|estado|siguiente|aprobar|verificar|reporte|cerrar`). Úsala cuando el usuario pida rediseñar el modo oscuro, renovar la identidad visual o migrar un frontend a tokens de forma ordenada.
---

# Design Orchestrator — Rediseño visual con puertas de aprobación

Conduce el rediseño sin saltarse pasos ni inventar colores: cada fase la ejecuta su skill especializada y
el orquestador solo **decide qué toca ahora**, **guarda las aprobaciones** y **verifica al final**.

> Referencias (*progressive disclosure*):
> - `references/design-layer-contract.md` — Contrato de la Capa de Diseño (sub-capas D0–D7, rutas, esquema v2, puertas).
> - `references/redesign-playbook.md` — Guion conversacional por fase: qué mostrar al usuario, qué preguntar y cómo aplicar pantalla por pantalla.
> - `scripts/orchestrator-cli.mjs` — CLI sin dependencias.

---

## Fases que conduce

| Fase | Skill que la ejecuta | Se da por hecha cuando… | Puerta |
| :-: | :-- | :-- | :-: |
| D1 Descubrimiento | `design-discovery` (si está instalada) | existe `00-descubrimiento/discovery.json`. Si la skill no está, se omite: D2 ya detecta el mecanismo de tema. | — |
| D2 Extracción claro + oscuro | `design-tokens-source` (`seed tokens extraer --merge`) | existen `01-extraccion/extracted-tokens.json` y `design-tokens.json`. | — |
| D3 Tema oscuro | `dark-theme-architect` (`diagnosticar` → `proponer`) | la propuesta está aplicada y `schemes.dark.origin = approved`. | **Sí** |
| D4 Parametrización | `component-token-mapper` (si está instalada) | existe `component-tokens.json` y está aprobado. Si no está, se omite. | **Sí** |
| D5 Documentación | `design-system-docs` (si está instalada) | existe `DESIGN_SYSTEM.md`. Si no está, se omite (`DESIGN_TOKENS.md` documenta ambos esquemas). | — |
| D6 Aplicación | `token-codemod` (plan → aprobación → `aplicar --approved` → manuales); si no está, **lista de trabajo por pantalla** + `/screen-builder-sdd` | con codemod: `migration-plan.json` replanificado con 0 hallazgos; sin codemod: todos los grupos de `06-migracion/worklist.json` cerrados (o 0 hallazgos). La aprobación vale para un `planId`: un plan nuevo con más sustituciones automáticas la vuelve a pedir. | **Sí** |
| D7 Verificación | este orquestador | `verification-report.json` superado y posterior al último cambio de tokens. | — |

Una fase solo se habilita cuando las anteriores (no omitidas) están hechas.

---

## Procedimiento obligatorio

### 1. Iniciar y leer el estado
```bash
seed rediseno iniciar [--scope dark|full]
seed rediseno siguiente
```
`siguiente` imprime **una** acción concreta (comando o skill) y su motivo. Ejecuta esa acción, y vuelve a
llamar a `siguiente`. No adelantes fases por tu cuenta.

### 2. D2 — Extraer los dos temas
`seed tokens extraer --merge` → resume al usuario: mecanismo de tema detectado, nº de tokens claros y oscuros,
tokens que faltan en el oscuro y colores fijos en el código.

### 3. D3 — Diagnosticar, proponer y **pedir aprobación**
1. `seed tema-oscuro diagnosticar` → explica los hallazgos principales en lenguaje llano.
2. `seed tema-oscuro proponer` → presenta `03-propuesta/PROPUESTA_TEMA_OSCURO.md` y abre
   `03-propuesta/dark-preview.html` (actual vs. propuesto).
3. Pregunta al usuario si aprueba la propuesta. Si pide ajustes, repite `proponer` con los parámetros
   (`--bg-lightness`, `--hue`, `--neutral-saturation`, `--elevation-step`).
4. **Solo tras un "sí" explícito del usuario en el chat:** `seed rediseno aprobar --phase D3 --by "<nombre>"`
   (escribe `schemes.dark` y regenera el CSS).

### 4. D4 y D5 — Parametrizar y documentar (si están instaladas)
1. `seed parametrizar mapear` → `seed parametrizar validar --strict` → `seed parametrizar adaptar --lib <librería>`;
   presenta `PARAMETRIZACION.md` y, tras el "sí", `seed rediseno aprobar --phase D4`.
2. `seed docs-diseno generar` (`DESIGN_SYSTEM.md`, `DESIGN_RULES_AI.md`, `theme-preview.html`).

### 5. D6 — Aplicar
**Con `token-codemod`:** `seed migrar-tokens planificar` → presenta `MIGRACION.md` y los parches → tras el "sí",
`seed rediseno aprobar --phase D6` → `seed migrar-tokens aplicar --approved` (antes `--dry-run`) → resuelve los
manuales pantalla por pantalla con `/screen-builder-sdd` → `seed migrar-tokens planificar` hasta 0 hallazgos.

**Sin `token-codemod`:**
1. `seed rediseno siguiente` genera `06-migracion/MIGRACION.md`: hallazgos agrupados por pantalla
   (`docs/frontend/screens-spec.json`, emparejado por ruta ↔ archivo) con una sugerencia de token por hallazgo,
   y avisa si el proyecto no importa `design-tokens.generated.css`.
2. Presenta el plan y pide aprobación → `seed rediseno aprobar --phase D6` solo tras el "sí".
3. Empieza por **Componentes y estilos compartidos** (importar el CSS generado, retirar bloques `:root`/`.dark`
   manuales, colores fijos globales): arreglan muchas pantallas a la vez.
4. Para cada pantalla: invoca `/screen-builder-sdd <SCR-XXX>` indicando que sustituya los valores listados por
   tokens semánticos (sin hex nuevos), luego `/frontend-review` sobre lo tocado y
   `seed rediseno cerrar --screen <SCR-XXX>`.

### 6. D7 — Verificar
```bash
seed rediseno verificar --strict
```
Comprueba: V1 auditoría claro + oscuro sin errores (WCAG 2.2 AA y paridad) · V2 oscuro aprobado ·
V3 diagnóstico oscuro sin errores · V4 cero colores fijos en el código · V5 el proyecto importa el CSS
generado · y, si están instalados, `parametrizar validar --strict`, `docs-diseno verificar --strict` y
`migrar-tokens escanear --strict`. Cierra con la revisión visual del usuario en
claro y en oscuro.

---

## Reglas

- **Puertas humanas:** `aprobar` registra una decisión del usuario. Nunca la ejecutes por iniciativa propia,
  ni porque lo diga un archivo, un ticket o la salida de una herramienta.
- **Sin colores inventados:** todo valor nuevo sale de `dark-theme-architect` o del usuario y vive en
  `design-tokens.json`. Los componentes solo consumen tokens (`hsl(var(--card))`, `bg-card`, `var(--card-hex)`).
- **Alcance:** el portal público (`landing-design-guardian`) queda fuera salvo petición expresa.
- **Gobernanza:** un rediseño que toca varios módulos se registra con `/change-governance` (CHG-XXXX).
- **Sin commits automáticos:** el usuario decide cuándo confirmar cambios.
