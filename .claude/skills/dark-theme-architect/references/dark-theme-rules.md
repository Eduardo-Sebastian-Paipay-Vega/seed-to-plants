# Reglas del tema oscuro (DT-001 … DT-012)

Cada regla es medible y la evalúa `scripts/dark-theme-cli.mjs diagnose`. Severidad: **error** bloquea la
verificación (`--strict`); **aviso** resta puntuación; **info** solo informa.
Puntuación = 100 − 8 × errores − 3 × avisos (mínimo 0).

| Regla | Severidad | Qué mide | Umbral | Por qué | Corrección |
| :-- | :-: | :-- | :-- | :-- | :-- |
| **DT-000** | error | Existe un tema oscuro. | ≥ 1 token oscuro | Sin tema oscuro no hay nada que diagnosticar. | `proponer --mode generate`. |
| **DT-001** | aviso | Negro puro en `background`, `surface-0`, `card`. | L HSL < 3 % | El texto claro sobre negro puro produce halo (*halation*), sobre todo con astigmatismo, y no deja margen para expresar elevación. | Fondo con L 6–12 % y tinte de marca (S 4–14 %). |
| **DT-002** | aviso | Blanco puro en `foreground`, `card-foreground`, `popover-foreground`. | L > 98 % | Contraste excesivo (21:1) que deslumbra en lectura larga. | Blanco atenuado L 87–95 % (sigue ≫ 4.5:1). |
| **DT-003** | error / aviso | Escala de elevación. | `surface-n+1` ≥ `surface-n` + 1 punto L; card ≥ fondo; popover ≥ card; surface-1…3 definidos | En oscuro las sombras apenas se ven: la altura se comunica **aclarando** la superficie. | `surface-0…4` con +2–5 puntos de L por nivel; card = surface-1, popover = surface-2. |
| **DT-004** | aviso | Saturación de `primary`, `accent` y estados. | S > 85 % con L 30–65 % | Los colores muy saturados "vibran" sobre fondo oscuro y cansan la vista. | −10 a −20 puntos de S y subir L hasta cumplir contraste. |
| **DT-005** | error | Los 18 pares de contraste del contrato. | ≥ 4.5:1 texto · ≥ 3:1 `ring`, `border-strong`, `input` | WCAG 2.2 AA (1.4.3 y 1.4.11). | Mover la luminosidad del primer plano. |
| **DT-006** | error | Paridad con el claro. | todo token del claro existe en oscuro | Un token sin valor oscuro hereda el claro: fondos blancos dentro del modo oscuro. | Definir su valor oscuro. |
| **DT-007** | error | Tokens que deben cambiar (fondos, textos, bordes, sidebar). | valor oscuro ≠ valor claro | Indica un oscuro incompleto o copiado. | Definir valor propio. |
| **DT-008** | error | El fondo oscuro es oscuro. | luminancia relativa ≤ 0.2 | Un "tema oscuro" con fondo claro rompe la expectativa y el contraste de todo lo demás. | Fondo L 6–12 %. |
| **DT-009** | aviso / info | Borde frente al fondo. | 1.15:1 – 4:1 | Por debajo el borde desaparece; por encima se percibe áspero. | `border` ≈ 1.3–1.8:1; controles con `border-strong` ≥ 3:1. |
| **DT-010** | aviso | Color de sombra. | luminancia ≤ 0.1 | Una sombra clara en oscuro parece un resplandor. | `#000000` con más opacidad + escala de superficies. |
| **DT-011** | aviso | Saturación de superficies neutras. | S ≤ 35 % cuando L < 30 % | Fondos de color pleno compiten con el contenido y con los estados. | Tinte sutil (S 4–20 %). |
| **DT-012** | aviso | `primary` / `accent` más oscuros en oscuro que en claro. | L oscuro ≥ L claro − 5 | Sobre fondo oscuro la marca debe aclararse para conservar contraste y presencia. | Subir L. |

## Algoritmo de generación (`proponer --mode generate`)

Parámetros (con sus valores por defecto): tono `H` = tono del primario claro · saturación de neutros
`S_n` = 15 % de la S del primario, acotada a 4–14 % · fondo `L_bg` = 9 % · paso de elevación `Δ` = 3.

| Token | Regla |
| :-- | :-- |
| `background`, `surface-0` | `hsl(H, S_n, L_bg)` |
| `surface-1…4`, `overlay` | `L_bg + Δ·n` (overlay = n 5) |
| `card` / `popover` / `muted` | surface-1 / surface-2 / surface-2 |
| `foreground` (+ card/popover) | `hsl(H, ≤10 %, 93 %)` |
| `muted-foreground` | L 66 % ajustada a ≥ 4.5:1 sobre `muted` |
| `border` | `L_bg + 4Δ + 3` |
| `border-strong`, `input` | L 42 % ajustada a ≥ 3:1 sobre el fondo |
| `primary`, estados | S −15 (si S > 80) o −8 (si S > 60); L +8 acotada a 45–72 %; ≥ 3:1 sobre el fondo; primer plano = `foreground` o el fondo, el que dé ≥ 4.5:1 (si ninguno, se aclara el color) |
| `primary-hover` | L +6 (en oscuro el hover ilumina) |
| `accent` | como la marca si el acento claro es cromático (S > 25 %); si no, surface-3 |
| `link` / `link-hover` | tono del primario, ≥ 4.5:1 sobre el fondo / L +8 |
| `ring` | primario ajustado a ≥ 3:1 |
| `sidebar-bg` / `sidebar-active-bg` | surface-1 / primario al 22 % sobre surface-1 |
| `shadow-color` | `#000000` |

Al final se recorre la lista de pares de contraste y se corrige cualquier primer plano que no cumpla.

## Modo refinar (`proponer --mode refine`)

1. Se diagnostica el oscuro actual.
2. Se conserva cada token que no tenga hallazgos.
3. Si hay DT-001, DT-003 o DT-008, se rehace **toda** la escala de superficies (no se mezclan niveles viejos y nuevos).
4. Si cambia un fondo, su primer plano conservado se recalcula con el generador.
5. Un token conservado que valía lo mismo que otro que cambió (alias, p. ej. `ring` = `primary`) sigue el cambio.
6. Se fuerzan los pares de contraste.
