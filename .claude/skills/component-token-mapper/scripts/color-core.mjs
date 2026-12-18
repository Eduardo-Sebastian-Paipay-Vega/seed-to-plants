/**
 * color-core.mjs — Núcleo de color de la Capa de Diseño (sin dependencias).
 *
 * COPIA IDÉNTICA en cada skill de la Capa de Diseño que la usa (design-tokens-source, dark-theme-architect,
 * design-discovery, component-token-mapper, design-system-docs, token-codemod).
 * Las skills se instalan de forma independiente, por eso cada una lleva su copia.
 * Para cambiarla: edita la de design-tokens-source y cópiala al resto.
 * `tests/verify-toolkit.mjs` comprueba que ambas copias sean byte a byte iguales.
 *
 * Contrato: docs/arquitectura/CAPA_DE_DISENO.md §4–§5 (tokens canónicos, pares de contraste, referencias).
 */

export const CANONICAL_TOKENS = [
  'background', 'foreground',
  'surface-0', 'surface-1', 'surface-2', 'surface-3', 'surface-4', 'overlay',
  'card', 'card-foreground', 'popover', 'popover-foreground',
  'primary', 'primary-foreground', 'primary-hover', 'secondary', 'secondary-foreground', 'accent', 'accent-foreground',
  'muted', 'muted-foreground',
  'border', 'border-strong', 'input', 'ring',
  'destructive', 'destructive-foreground', 'success', 'success-foreground',
  'warning', 'warning-foreground', 'info', 'info-foreground',
  'link', 'link-hover',
  'sidebar-bg', 'sidebar-foreground', 'sidebar-active-bg', 'sidebar-active-foreground', 'sidebar-border',
  'shadow-color',
];

export const CONTRAST_PAIRS = [
  ['foreground', 'background', 4.5],
  ['card-foreground', 'card', 4.5],
  ['popover-foreground', 'popover', 4.5],
  ['muted-foreground', 'background', 4.5],
  ['muted-foreground', 'muted', 4.5],
  ['primary-foreground', 'primary', 4.5],
  ['secondary-foreground', 'secondary', 4.5],
  ['accent-foreground', 'accent', 4.5],
  ['destructive-foreground', 'destructive', 4.5],
  ['success-foreground', 'success', 4.5],
  ['warning-foreground', 'warning', 4.5],
  ['info-foreground', 'info', 4.5],
  ['link', 'background', 4.5],
  ['sidebar-foreground', 'sidebar-bg', 4.5],
  ['sidebar-active-foreground', 'sidebar-active-bg', 4.5],
  ['ring', 'background', 3],
  ['border-strong', 'background', 3],
  ['input', 'background', 3],
].map(([fg, bg, min]) => ({ fg, bg, min }));

/** Alias frecuentes en proyectos reales → nombre canónico. */
export const TOKEN_ALIASES = {
  bg: 'background', 'body-bg': 'background', 'app-bg': 'background', 'page-bg': 'background',
  text: 'foreground', fg: 'foreground', 'text-color': 'foreground', 'body-color': 'foreground',
  surface: 'surface-0', 'surface-ground': 'background', 'surface-card': 'card', 'surface-overlay': 'popover',
  'card-bg': 'card', 'popover-bg': 'popover',
  danger: 'destructive', error: 'destructive', 'danger-foreground': 'destructive-foreground', 'error-foreground': 'destructive-foreground',
  'border-color': 'border', 'input-border': 'input', 'focus-ring': 'ring',
  'text-muted': 'muted-foreground', 'muted-text': 'muted-foreground',
  'link-color': 'link', 'sidebar-background': 'sidebar-bg', 'sidebar-text': 'sidebar-foreground',
  'sidebar-accent': 'sidebar-active-bg', 'sidebar-accent-foreground': 'sidebar-active-foreground',
  'primary-hover-bg': 'primary-hover', shadow: 'shadow-color',
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* -------------------- Conversión -------------------- */

export function rgbToHex({ r, g, b }) {
  const h = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function hexToRgb(hex) {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(clean)) return null;
  const full = clean.length <= 4 ? clean.split('').map((c) => c + c).join('') : clean;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
    a: full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1,
  };
}

export function hslToRgb(h, s, l) {
  const hh = ((Number(h) % 360) + 360) % 360;
  const ss = clamp(Number(s), 0, 100) / 100;
  const ll = clamp(Number(l), 0, 100) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let rgb = [0, 0, 0];
  if (hh < 60) rgb = [c, x, 0];
  else if (hh < 120) rgb = [x, c, 0];
  else if (hh < 180) rgb = [0, c, x];
  else if (hh < 240) rgb = [0, x, c];
  else if (hh < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return { r: (rgb[0] + m) * 255, g: (rgb[1] + m) * 255, b: (rgb[2] + m) * 255 };
}

export function hslToHex(h, s, l) {
  return rgbToHex(hslToRgb(h, s, l));
}

export function hexToHsl(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h, s: s * 100, l: l * 100 };
}

/** "H S% L%" para shadcn/ui y Tailwind (`hsl(var(--x))`). */
export function hexToHslString(hex) {
  const hsl = hexToHsl(hex);
  if (!hsl) return null;
  return `${Math.round(hsl.h)} ${Math.round(hsl.s)}% ${Math.round(hsl.l)}%`;
}

function oklchToRgb(L, C, H) {
  const hr = (H * Math.PI) / 180;
  const a = C * Math.cos(hr);
  const b = C * Math.sin(hr);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const gamma = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  const [r, g, bb] = lin.map((x) => clamp(gamma(x), 0, 1) * 255);
  return { r, g, b: bb };
}

const NAMED = { white: '#FFFFFF', black: '#000000' };

function parseAlpha(raw) {
  if (raw === undefined || raw === null || raw === '') return 1;
  const s = String(raw).trim();
  return s.endsWith('%') ? clamp(parseFloat(s) / 100, 0, 1) : clamp(parseFloat(s), 0, 1);
}

/**
 * Interpreta un valor CSS de color: #hex (3/4/6/8), rgb()/rgba(), hsl()/hsla(),
 * triple HSL desnuda de shadcn ("222 47% 11%"), oklch() y white/black.
 * Devuelve { hex: '#RRGGBB', alpha } o null (transparent, var(), gradientes, etc.).
 */
export function parseColor(raw) {
  const s = String(raw ?? '').trim().replace(/\s*!important$/i, '').toLowerCase();
  if (!s) return null;
  if (NAMED[s]) return { hex: NAMED[s], alpha: 1 };
  if (s.startsWith('#')) {
    const rgb = hexToRgb(s);
    return rgb ? { hex: rgbToHex(rgb), alpha: rgb.a } : null;
  }
  let m = s.match(/^rgba?\((.+)\)$/);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean);
    if (p.length < 3) return null;
    const ch = (v) => (v.endsWith('%') ? (parseFloat(v) / 100) * 255 : parseFloat(v));
    const vals = p.slice(0, 3).map(ch);
    if (vals.some(Number.isNaN)) return null;
    return { hex: rgbToHex({ r: vals[0], g: vals[1], b: vals[2] }), alpha: parseAlpha(p[3]) };
  }
  m = s.match(/^hsla?\((.+)\)$/);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean);
    if (p.length < 3) return null;
    const h = parseFloat(p[0]);
    const sat = parseFloat(p[1]);
    const lig = parseFloat(p[2]);
    if ([h, sat, lig].some(Number.isNaN)) return null;
    return { hex: hslToHex(h, sat, lig), alpha: parseAlpha(p[3]) };
  }
  m = s.match(/^(-?[\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%(?:\s*\/\s*([\d.]+%?))?$/);
  if (m) {
    return { hex: hslToHex(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])), alpha: parseAlpha(m[4]) };
  }
  m = s.match(/^oklch\((.+)\)$/);
  if (m) {
    const p = m[1].split(/[\s/]+/).filter(Boolean);
    if (p.length < 3) return null;
    const L = p[0].endsWith('%') ? parseFloat(p[0]) / 100 : parseFloat(p[0]);
    const C = p[1].endsWith('%') ? (parseFloat(p[1]) / 100) * 0.4 : parseFloat(p[1]);
    const H = p[2] === 'none' ? 0 : parseFloat(p[2]);
    if ([L, C, H].some(Number.isNaN)) return null;
    return { hex: rgbToHex(oklchToRgb(L, C, H)), alpha: parseAlpha(p[3]) };
  }
  return null;
}

/** '#RRGGBB' (opaco) o '#RRGGBBAA' (con alfa); null si no es un color utilizable. */
export function normalizeToHex(raw) {
  const c = parseColor(raw);
  if (!c || c.alpha === 0) return null;
  if (c.alpha >= 1) return c.hex;
  return `${c.hex}${Math.round(c.alpha * 255).toString(16).padStart(2, '0').toUpperCase()}`;
}

/* -------------------- WCAG 2.2 -------------------- */

/** Mezcla un color con alfa sobre un fondo opaco. */
export function composite(fgHex, bgHex) {
  const f = hexToRgb(fgHex);
  const b = hexToRgb(bgHex);
  if (!f || !b) return null;
  const a = f.a;
  return rgbToHex({ r: f.r * a + b.r * (1 - a), g: f.g * a + b.g * (1 - a), b: f.b * a + b.b * (1 - a) });
}

export function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const toLinear = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

/** Ratio W3C; si el primer plano tiene alfa se compone sobre el fondo. */
export function contrastRatio(fgHex, bgHex) {
  const bg = hexToRgb(bgHex);
  if (!bg) return null;
  const bgOpaque = rgbToHex(bg);
  const fgRgb = hexToRgb(fgHex);
  if (!fgRgb) return null;
  const fg = fgRgb.a < 1 ? composite(fgHex, bgOpaque) : rgbToHex(fgRgb);
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bgOpaque);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/** Devuelve el primer candidato que cumple `min`; si ninguno cumple, el de mayor contraste. */
export function pickForeground(bgHex, candidates, min = 4.5) {
  const list = candidates.filter(Boolean);
  for (const c of list) {
    const r = contrastRatio(c, bgHex);
    if (r !== null && r >= min) return c;
  }
  let best = null;
  let bestRatio = -1;
  for (const c of list) {
    const r = contrastRatio(c, bgHex) ?? -1;
    if (r > bestRatio) { best = c; bestRatio = r; }
  }
  return best;
}

/**
 * Mueve la luminosidad HSL de `hex` (alejándola del fondo) hasta alcanzar `min` contra `bgHex`.
 * Conserva tono y saturación. Devuelve { hex, ratio, steps }.
 */
export function ensureContrast(hex, bgHex, min, { maxSteps = 100, step = 1 } = {}) {
  const hsl = hexToHsl(hex);
  if (!hsl) return { hex, ratio: null, steps: 0 };
  const bgL = relativeLuminance(bgHex) ?? 0;
  const dir = bgL < 0.18 ? 1 : -1;
  let { l } = hsl;
  let current = hslToHex(hsl.h, hsl.s, l);
  let ratio = contrastRatio(current, bgHex);
  let steps = 0;
  while (ratio !== null && ratio < min && steps < maxSteps) {
    l = clamp(l + dir * step, 0, 100);
    current = hslToHex(hsl.h, hsl.s, l);
    ratio = contrastRatio(current, bgHex);
    steps += 1;
    if (l === 0 || l === 100) break;
  }
  return { hex: current, ratio, steps };
}

/* -------------------- Referencias {color.x.y} / {semantic.x} -------------------- */

function getPath(obj, parts) {
  let cur = obj;
  for (const p of parts) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
    cur = cur[p];
  }
  return cur;
}

/**
 * Resuelve un valor de token: hex literal, {color.<familia>.<paso>} (primitives),
 * {semantic.<token>} (mismo esquema) o {ruta.v1} (p. ej. {brand.primary}). Máximo 5 saltos.
 */
export function resolveTokenValue(value, tokensFile, semantic = {}) {
  let current = value;
  const seen = new Set();
  for (let hop = 0; hop <= 5; hop++) {
    if (typeof current !== 'string') return { hex: null, error: `valor no textual (${JSON.stringify(current)})` };
    const ref = current.trim().match(/^\{([\w.-]+)\}$/);
    if (!ref) {
      const hex = normalizeToHex(current);
      return hex ? { hex, error: null } : { hex: null, error: `valor no reconocido como color: "${current}"` };
    }
    if (seen.has(ref[1])) return { hex: null, error: `referencia cíclica en {${ref[1]}}` };
    seen.add(ref[1]);
    const parts = ref[1].split('.');
    if (parts[0] === 'color') current = getPath(tokensFile?.primitives?.color, parts.slice(1));
    else if (parts[0] === 'semantic') current = semantic?.[parts.slice(1).join('.')];
    else current = getPath(tokensFile, parts);
    if (current === undefined) return { hex: null, error: `referencia inexistente {${ref[1]}}` };
  }
  return { hex: null, error: `más de 5 saltos de referencia desde "${value}"` };
}

/** Resuelve un mapa semántico completo. Devuelve { tokens: {nombre: hex}, errors: [] }. */
export function resolveSemanticMap(semantic, tokensFile) {
  const tokens = {};
  const errors = [];
  for (const [name, val] of Object.entries(semantic || {})) {
    const r = resolveTokenValue(val, tokensFile, semantic);
    if (r.hex) tokens[name] = r.hex;
    else errors.push(`${name}: ${r.error}`);
  }
  return { tokens, errors };
}

/** Nombre de variable CSS → token canónico (o null). */
export function canonicalName(cssVar) {
  let n = String(cssVar).replace(/^--/, '').toLowerCase();
  n = n.replace(/^(color|clr|theme|c)-/, '').replace(/-(hex|color|colour)$/, '');
  if (CANONICAL_TOKENS.includes(n)) return n;
  if (TOKEN_ALIASES[n]) return TOKEN_ALIASES[n];
  return null;
}

/* -------------------- Tokens semánticos por esquema -------------------- */

/** Deriva los tokens canónicos del esquema claro a partir de los campos v1 (brand/utilities). */
export function deriveLightFromV1(t) {
  const b = t.brand || {};
  const u = t.utilities || {};
  const out = {};
  const set = (k, v) => { const hex = normalizeToHex(v); if (hex) out[k] = hex; };
  const bg = b.bodyBg || b.surface;
  set('background', bg);
  set('foreground', b.foreground);
  set('surface-0', b.surface);
  set('card', b.surface);
  set('card-foreground', b.foreground);
  set('popover', b.surface);
  set('popover-foreground', b.foreground);
  set('primary', b.primary);
  set('primary-hover', b.primaryDark);
  set('secondary', b.secondary);
  set('accent', b.accent);
  set('muted', b.muted);
  set('muted-foreground', b.mutedForeground);
  set('border', b.border);
  set('ring', b.primary);
  set('destructive', u.error);
  set('success', u.success);
  set('warning', u.warning);
  set('info', u.info);
  set('link', b.primary);
  set('link-hover', b.primaryDark);
  set('sidebar-bg', b.surface);
  set('sidebar-foreground', b.foreground);
  set('sidebar-active-bg', b.muted);
  set('sidebar-border', b.border);
  const fgDefault = out.foreground || '#0F172A';
  const fgFor = (bgKey, preferred) => {
    if (!out[bgKey]) return;
    out[`${bgKey === 'sidebar-active-bg' ? 'sidebar-active' : bgKey}-foreground`] = pickForeground(out[bgKey], [preferred, '#FFFFFF', fgDefault]);
  };
  fgFor('primary', '#FFFFFF');
  fgFor('secondary', out.primary);
  fgFor('accent', out.primary);
  fgFor('destructive', '#FFFFFF');
  fgFor('success', '#FFFFFF');
  fgFor('warning', '#FFFFFF');
  fgFor('info', '#FFFFFF');
  fgFor('sidebar-active-bg', out.primary);
  // Controles y capas que v1 no declara: se derivan con reglas fijas (no son colores nuevos de marca)
  if (out.border && out.background) {
    const strong = ensureContrast(out.border, out.background, 3).hex; // WCAG 1.4.11
    out['border-strong'] = strong;
    out.input = strong;
  }
  if (out.popover || out.card || out.background) out.overlay = out.popover || out.card || out.background;
  if (out.foreground) out['shadow-color'] = out.foreground;
  return out;
}

/** Devuelve { tokens, origin, errors, declared } del esquema pedido. */
export function buildScheme(t, scheme) {
  const declared = t.schemes?.[scheme];
  const resolved = resolveSemanticMap(declared?.semantic || {}, t);
  if (scheme === 'light') {
    return {
      tokens: { ...deriveLightFromV1(t), ...resolved.tokens },
      origin: declared?.origin || 'v1-brand',
      errors: resolved.errors,
      declared: Boolean(declared && Object.keys(declared.semantic || {}).length),
    };
  }
  return {
    tokens: resolved.tokens,
    origin: declared?.origin || 'none',
    errors: resolved.errors,
    declared: Boolean(declared && Object.keys(declared.semantic || {}).length),
  };
}
