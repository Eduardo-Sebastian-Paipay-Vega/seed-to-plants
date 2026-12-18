#!/usr/bin/env node
/**
 * Component Token Mapper — CLI sin dependencias (sub-capa D4 de la Capa de Diseño).
 *
 * Tres niveles: primitivo (primitives.color) → semántico (schemes.<esquema>.semantic) → componente.
 *   map      | mapear     Crea/completa docs/diseno/04-parametrizacion/component-tokens.json (nunca pisa lo existente).
 *   adapt    | adaptar    Genera adaptadores en 04-parametrizacion/adapters/ para --lib primeng|tailwind|shadcn|material|mui|all.
 *                         Con --write --out <carpeta> copia los adaptadores al proyecto (sin sobrescribir salvo --force).
 *   validate | validar    Referencias resolubles en cada esquema, cero hex literales y contraste fg/bg por componente.
 *
 * Flags: --dir <proyecto> --json --strict
 * Contrato: references/design-layer-contract.md §6
 */

import fs from 'node:fs';
import path from 'node:path';
import { CANONICAL_TOKENS, buildScheme, contrastRatio, hexToHsl, hslToHex } from './color-core.mjs';

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) flags[k] = true;
      else { flags[k] = next; i++; }
    }
  }
  return flags;
}
const readJsonSafe = (p) => { try { return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; } catch { return null; } };
function writeFile(p, text) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text, 'utf8'); }

function resolvePaths(root) {
  const tk = readJsonSafe(path.join(root, 'toolkit.config.json'));
  const d = tk?.design || {};
  const layer = path.join(root, d.layer_dir || path.join('docs', 'diseno'));
  const candidates = [d.tokens_file ? path.join(root, d.tokens_file) : null, path.join(root, 'docs', 'diseno', 'design-tokens.json'), path.join(root, 'design-tokens.json')].filter(Boolean);
  return {
    tokens: candidates.find((p) => fs.existsSync(p)) || candidates[0],
    componentTokens: path.join(layer, '04-parametrizacion', 'component-tokens.json'),
    md: path.join(layer, '04-parametrizacion', 'PARAMETRIZACION.md'),
    adapters: path.join(layer, '04-parametrizacion', 'adapters'),
    discovery: path.join(layer, '00-descubrimiento', 'discovery.json'),
  };
}

/* -------------------- Catálogo por defecto de componentes -------------------- */

const S = (t) => `{semantic.${t}}`;
const R = '{geometry.radius}';
const DEFAULT_COMPONENTS = {
  button: {
    primary: { bg: S('primary'), fg: S('primary-foreground'), 'bg-hover': S('primary-hover'), ring: S('ring'), radius: R },
    secondary: { bg: S('secondary'), fg: S('secondary-foreground'), 'bg-hover': S('muted'), radius: R },
    destructive: { bg: S('destructive'), fg: S('destructive-foreground'), radius: R },
    outline: { bg: S('background'), fg: S('foreground'), border: S('input'), 'bg-hover': S('muted'), radius: R },
    ghost: { bg: S('background'), fg: S('foreground'), 'bg-hover': S('muted'), radius: R },
  },
  input: { bg: S('background'), fg: S('foreground'), placeholder: S('muted-foreground'), border: S('input'), 'border-focus': S('ring'), radius: R },
  select: { bg: S('background'), fg: S('foreground'), border: S('input'), 'border-focus': S('ring'), 'option-hover-bg': S('muted'), 'option-hover-fg': S('foreground'), radius: R },
  checkbox: { border: S('input'), 'checked-bg': S('primary'), 'checked-fg': S('primary-foreground'), bg: S('background') },
  card: { bg: S('card'), fg: S('card-foreground'), border: S('border'), 'shadow-color': S('shadow-color'), radius: R },
  dialog: { bg: S('popover'), fg: S('popover-foreground'), border: S('border'), overlay: S('overlay'), radius: R },
  menu: { bg: S('popover'), fg: S('popover-foreground'), 'item-hover-bg': S('muted'), 'item-hover-fg': S('foreground'), border: S('border') },
  table: { 'header-bg': S('muted'), 'header-fg': S('muted-foreground'), 'row-bg': S('background'), 'row-fg': S('foreground'), 'row-hover-bg': S('muted'), 'row-hover-fg': S('foreground'), border: S('border') },
  tabs: { bg: S('background'), fg: S('muted-foreground'), 'active-fg': S('foreground'), 'active-indicator': S('primary'), border: S('border') },
  badge: {
    success: { bg: S('success'), fg: S('success-foreground') },
    warning: { bg: S('warning'), fg: S('warning-foreground') },
    info: { bg: S('info'), fg: S('info-foreground') },
    destructive: { bg: S('destructive'), fg: S('destructive-foreground') },
  },
  sidebar: { bg: S('sidebar-bg'), fg: S('sidebar-foreground'), 'active-bg': S('sidebar-active-bg'), 'active-fg': S('sidebar-active-foreground'), border: S('sidebar-border') },
  tooltip: { bg: S('foreground'), fg: S('background'), radius: R },
  link: { bg: S('background'), fg: S('link'), 'fg-hover': S('link-hover') },
  focus: { ring: S('ring'), bg: S('background'), 'ring-width': '{focus.outlineWidth}' },
};

/* -------------------- Resolución -------------------- */

const getPath = (obj, parts) => parts.reduce((o, p) => (o && typeof o === 'object' ? o[p] : undefined), obj);

/** Aplana { button: { primary: { bg } } } → [{ key: 'button.primary.bg', ref }] */
function flatten(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') out.push(...flatten(v, key));
    else out.push({ key, ref: v });
  }
  return out;
}

function resolveRef(ref, t, schemeTokens) {
  if (typeof ref !== 'string') return { error: `valor no textual ${JSON.stringify(ref)}` };
  if (/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(/i.test(ref)) return { error: `color literal "${ref}" (un componente solo referencia tokens)` };
  const m = ref.trim().match(/^\{([\w.-]+)\}$/);
  if (!m) return { value: ref, literal: true };
  const parts = m[1].split('.');
  if (parts[0] === 'semantic') {
    const name = parts.slice(1).join('.');
    if (!CANONICAL_TOKENS.includes(name)) return { error: `"${name}" no es un token semántico canónico` };
    const hex = schemeTokens[name];
    return hex ? { value: hex, color: true, token: name } : { error: `token semántico "${name}" sin valor en este esquema` };
  }
  const v = getPath(t, parts);
  return v === undefined ? { error: `referencia inexistente {${m[1]}}` } : { value: v, path: m[1] };
}

/** Pares de contraste dentro de un grupo (fg/bg, x-fg/x-bg, fg/bg-hover, placeholder/bg, border-focus/bg). */
function contrastPairs(group) {
  const keys = Object.keys(group);
  const pairs = [];
  for (const k of keys) {
    if (k === 'fg' || k.endsWith('-fg')) {
      const bg = k === 'fg' ? 'bg' : k.replace(/-fg$/, '-bg');
      if (keys.includes(bg)) pairs.push([k, bg, 4.5]);
    }
  }
  if (keys.includes('fg') && keys.includes('bg-hover') && !keys.includes('fg-hover')) pairs.push(['fg', 'bg-hover', 4.5]);
  if (keys.includes('fg-hover') && keys.includes('bg')) pairs.push(['fg-hover', 'bg', 4.5]);
  if (keys.includes('placeholder') && keys.includes('bg')) pairs.push(['placeholder', 'bg', 4.5]);
  if (keys.includes('border-focus') && keys.includes('bg')) pairs.push(['border-focus', 'bg', 3]);
  // El anillo se dibuja sobre la página, no sobre el relleno del componente: solo se mide en grupos sin fg (p. ej. focus)
  if (keys.includes('ring') && keys.includes('bg') && !keys.includes('fg')) pairs.push(['ring', 'bg', 3]);
  if (keys.includes('active-fg') && !keys.includes('active-bg') && keys.includes('bg')) pairs.push(['active-fg', 'bg', 4.5]);
  return pairs;
}

/** Grupos hoja: objetos cuyos valores son textos. */
function leafGroups(obj, prefix = '') {
  const out = [];
  const direct = Object.entries(obj || {}).filter(([, v]) => typeof v !== 'object');
  if (direct.length) out.push({ name: prefix, group: Object.fromEntries(direct) });
  for (const [k, v] of Object.entries(obj || {})) if (v && typeof v === 'object') out.push(...leafGroups(v, prefix ? `${prefix}.${k}` : k));
  return out;
}

function loadContext(root) {
  const paths = resolvePaths(root);
  const t = readJsonSafe(paths.tokens);
  const ct = readJsonSafe(paths.componentTokens);
  const schemes = (t?.colorSchemes || ['light']).filter((s) => s === 'light' || s === 'dark');
  const built = {};
  for (const s of schemes) built[s] = t ? buildScheme(t, s).tokens : {};
  return { paths, t, ct, schemes, built };
}

/* -------------------- map -------------------- */

function cmdMap(root, flags) {
  const { paths, t } = loadContext(root);
  if (!t) { console.error(`❌ No existe ${path.relative(root, paths.tokens)}: ejecuta \`seed tokens extraer --merge\` o \`seed tokens iniciar\`.`); process.exit(2); }
  const current = readJsonSafe(paths.componentTokens) || { schemaVersion: 1, components: {} };
  let added = 0;
  const merge = (target, source) => {
    for (const [k, v] of Object.entries(source)) {
      if (v && typeof v === 'object') { target[k] = target[k] && typeof target[k] === 'object' ? target[k] : {}; merge(target[k], v); }
      else if (target[k] === undefined) { target[k] = v; added += 1; }
    }
  };
  merge(current.components, DEFAULT_COMPONENTS);
  current.updatedAt = new Date().toISOString();
  writeFile(paths.componentTokens, `${JSON.stringify(current, null, 2)}\n`);
  const v = validate(root);
  writeFile(paths.md, markdown(root, v));
  if (flags.json) console.log(JSON.stringify({ file: path.relative(root, paths.componentTokens), added, validation: { passed: v.passed, errors: v.errors.length } }, null, 2));
  else {
    console.log(`✅ ${path.relative(root, paths.componentTokens)}: ${added} propiedades nuevas (lo existente no se modificó).`);
    console.log(`   Validación: ${v.errors.length} errores, ${v.warnings.length} avisos · ${path.relative(root, paths.md)}`);
    console.log('   Siguiente: `seed parametrizar adaptar --lib <primeng|tailwind|shadcn|material|mui|all>` y revisión del usuario (puerta D4).');
  }
}

/* -------------------- validate -------------------- */

function validate(root) {
  const { paths, t, ct, schemes, built } = loadContext(root);
  const errors = [];
  const warnings = [];
  const checks = [];
  const resolved = {};
  if (!t) errors.push(`Falta ${path.relative(root, paths.tokens)}.`);
  if (!ct) errors.push(`Falta ${path.relative(root, paths.componentTokens)} (ejecuta \`seed parametrizar mapear\`).`);
  if (t && ct) {
    for (const s of schemes) {
      resolved[s] = {};
      for (const { key, ref } of flatten(ct.components)) {
        const r = resolveRef(ref, t, built[s]);
        if (r.error) errors.push(`[${s}] ${key}: ${r.error}`);
        else resolved[s][key] = r.value;
        if (r.literal) warnings.push(`[${s}] ${key}: valor literal "${ref}" (preferible una referencia {…}).`);
      }
      for (const { name, group } of leafGroups(ct.components)) {
        for (const [fg, bg, min] of contrastPairs(group)) {
          const a = resolved[s][`${name}.${fg}`];
          const b = resolved[s][`${name}.${bg}`];
          if (typeof a !== 'string' || typeof b !== 'string' || !a.startsWith('#') || !b.startsWith('#')) continue;
          const ratio = contrastRatio(a, b);
          const ok = ratio >= min;
          checks.push({ scheme: s, component: name, fg, bg, ratio, min, ok });
          if (!ok) errors.push(`[${s}] Contraste ${ratio}:1 < ${min}:1 en ${name} (${fg} ${a} sobre ${bg} ${b}).`);
        }
      }
    }
  }
  const unused = t ? CANONICAL_TOKENS.filter((n) => built[schemes[0]]?.[n] && !flatten(ct?.components).some((x) => x.ref === S(n))) : [];
  if (unused.length) warnings.push(`Tokens semánticos que ningún componente usa: ${unused.join(', ')}.`);
  return { passed: errors.length === 0, schemes, errors, warnings, checks, resolved };
}

function cmdValidate(root, flags) {
  const v = validate(root);
  const { paths } = loadContext(root);
  if (fs.existsSync(paths.componentTokens)) writeFile(paths.md, markdown(root, v));
  const { resolved, ...out } = v;
  if (flags.json) console.log(JSON.stringify(out, null, 2));
  else {
    console.log(`=== Validación de parametrización (${v.schemes.join(' + ')}): ${root} ===`);
    console.log(`Pares de contraste por componente: ${v.checks.filter((c) => c.ok).length}/${v.checks.length} cumplen`);
    for (const e of v.errors) console.error(`  ERROR: ${e}`);
    for (const w of v.warnings) console.warn(`  WARN:  ${w}`);
    console.log(v.passed ? '✅ Parametrización válida.' : `⛔ ${v.errors.length} errores.`);
  }
  if (flags.strict && !v.passed) process.exit(1);
}

/* -------------------- adapt -------------------- */

function cssVarFor(ref, t) {
  const m = String(ref).match(/^\{([\w.-]+)\}$/);
  if (!m) return ref;
  const parts = m[1].split('.');
  if (parts[0] === 'semantic') return `hsl(var(--${parts.slice(1).join('.')}))`;
  if (m[1] === 'geometry.radius') return 'var(--radius)';
  if (m[1] === 'focus.outlineWidth') return 'var(--focus-outline-width)';
  const v = getPath(t, parts);
  return v === undefined ? ref : String(v);
}

function darkSelector(t) {
  const ts = t?.themeStrategy || {};
  if (ts.mechanism === 'media') return null;
  return ts.darkSelector || '.dark';
}

function adapterComponentCss(t, ct) {
  const lines = ['/* Generado por component-token-mapper desde component-tokens.json — NO editar a mano.', ' * Las variables referencian tokens semánticos: cambian solas con el tema (claro/oscuro). */', ':root {'];
  for (const { key, ref } of flatten(ct.components)) lines.push(`  --${key.replace(/\./g, '-')}: ${cssVarFor(ref, t)};`);
  lines.push('}', '');
  return lines.join('\n');
}

function adapterTailwind(t) {
  const sel = darkSelector(t);
  const darkMode = sel === null ? "'media'" : sel === '.dark' ? "'class'" : `['selector', '${sel.replace(/'/g, "\\'")}']`;
  const colors = CANONICAL_TOKENS.filter((n) => n !== 'shadow-color').map((n) => `        '${n}': 'hsl(var(--${n}) / <alpha-value>)',`);
  return `/* Generado por component-token-mapper — fusionar en tailwind.config (theme.extend / darkMode). */
module.exports = {
  darkMode: ${darkMode},
  theme: {
    extend: {
      colors: {
${colors.join('\n')}
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
};
`;
}

function adapterShadcnV4(t) {
  const sel = darkSelector(t);
  const lines = ['/* Generado por component-token-mapper — Tailwind v4 / shadcn: importar después de design-tokens.generated.css. */'];
  if (sel) lines.push(`@custom-variant dark (&:where(${sel}, ${sel} *));`);
  lines.push('', '@theme inline {');
  for (const n of CANONICAL_TOKENS) if (n !== 'shadow-color') lines.push(`  --color-${n}: hsl(var(--${n}));`);
  lines.push('  --radius-lg: var(--radius);', '  --radius-md: calc(var(--radius) - 2px);', '  --radius-sm: calc(var(--radius) - 4px);', '}', '');
  return lines.join('\n');
}

function primaryScale(hex) {
  const h = hexToHsl(hex || '#2563EB');
  const L = { 50: 97, 100: 94, 200: 86, 300: 76, 400: 64, 500: h.l, 600: Math.max(h.l - 8, 10), 700: Math.max(h.l - 16, 8), 800: Math.max(h.l - 24, 6), 900: Math.max(h.l - 30, 5), 950: Math.max(h.l - 36, 4) };
  return Object.fromEntries(Object.entries(L).map(([k, l]) => [k, hslToHex(h.h, h.s, l).toLowerCase()]));
}

function primeScheme(tk) {
  const v = (n, fb) => (tk[n] || tk[fb] || '#808080').toLowerCase();
  return {
    primary: { color: v('primary'), contrastColor: v('primary-foreground'), hoverColor: v('primary-hover', 'primary'), activeColor: v('primary-hover', 'primary') },
    highlight: { background: v('sidebar-active-bg', 'muted'), focusBackground: v('sidebar-active-bg', 'muted'), color: v('sidebar-active-foreground', 'foreground'), focusColor: v('sidebar-active-foreground', 'foreground') },
    formField: { background: v('background'), borderColor: v('input', 'border'), hoverBorderColor: v('border-strong', 'input'), focusBorderColor: v('ring', 'primary'), color: v('foreground'), placeholderColor: v('muted-foreground') },
    content: { background: v('card', 'background'), hoverBackground: v('muted'), borderColor: v('border'), color: v('card-foreground', 'foreground'), hoverColor: v('foreground') },
    text: { color: v('foreground'), hoverColor: v('foreground'), mutedColor: v('muted-foreground'), hoverMutedColor: v('foreground') },
    overlay: { modal: { background: v('popover'), borderColor: v('border'), color: v('popover-foreground', 'foreground') }, popover: { background: v('popover'), borderColor: v('border'), color: v('popover-foreground', 'foreground') } },
  };
}

function adapterPrime(t, built) {
  const sel = darkSelector(t);
  const scheme = { light: primeScheme(built.light || {}) };
  if (built.dark && Object.keys(built.dark).length) scheme.dark = primeScheme(built.dark);
  return `/* Generado por component-token-mapper — preset PrimeNG (v18+, @primeng/themes) a partir de design-tokens.json.
 * Uso: providePrimeNG({ theme: { preset: AppPreset, options: { darkModeSelector: ${JSON.stringify(sel || 'system')} } } })
 * El darkModeSelector DEBE coincidir con themeStrategy.darkSelector de design-tokens.json. */
import { definePreset } from '@primeng/themes';
import Aura from '@primeng/themes/aura';

export const AppPreset = definePreset(Aura, {
  semantic: {
    primary: ${JSON.stringify(primaryScale(built.light?.primary), null, 6).replace(/\n}/, '\n    }')},
    colorScheme: ${JSON.stringify(scheme, null, 2).split('\n').join('\n    ')},
  },
});

export const darkModeSelector = ${JSON.stringify(sel || 'system')};
`;
}

function adapterMaterial() {
  const map = {
    primary: 'primary', 'on-primary': 'primary-foreground', secondary: 'secondary', 'on-secondary': 'secondary-foreground',
    surface: 'background', 'on-surface': 'foreground', 'surface-container-lowest': 'surface-0', 'surface-container-low': 'surface-1',
    'surface-container': 'card', 'surface-container-high': 'popover', 'surface-container-highest': 'surface-3',
    'on-surface-variant': 'muted-foreground', outline: 'border-strong', 'outline-variant': 'border',
    error: 'destructive', 'on-error': 'destructive-foreground', 'inverse-surface': 'foreground', 'inverse-on-surface': 'background',
  };
  const lines = ['/* Generado por component-token-mapper — Angular Material (M3, variables --mat-sys-*).', ' * Incluir después del tema de Material; referencia los tokens semánticos, así que sigue al tema claro/oscuro. */', 'html {'];
  for (const [mat, tok] of Object.entries(map)) lines.push(`  --mat-sys-${mat}: var(--${tok}-hex);`);
  lines.push('  --mat-sys-corner-medium: var(--radius);', '}', '');
  return lines.join('\n');
}

function adapterMui(t, built) {
  const pal = (tk, mode) => ({
    mode,
    primary: { main: tk.primary, contrastText: tk['primary-foreground'] },
    secondary: { main: tk.secondary, contrastText: tk['secondary-foreground'] },
    error: { main: tk.destructive, contrastText: tk['destructive-foreground'] },
    warning: { main: tk.warning, contrastText: tk['warning-foreground'] },
    info: { main: tk.info, contrastText: tk['info-foreground'] },
    success: { main: tk.success, contrastText: tk['success-foreground'] },
    background: { default: tk.background, paper: tk.card || tk.background },
    text: { primary: tk.foreground, secondary: tk['muted-foreground'] },
    divider: tk.border,
  });
  const strip = (o) => JSON.parse(JSON.stringify(o));
  const palettes = { light: strip(pal(built.light || {}, 'light')) };
  if (built.dark && Object.keys(built.dark).length) palettes.dark = strip(pal(built.dark, 'dark'));
  const radiusPx = /rem$/.test(t?.geometry?.radius || '') ? parseFloat(t.geometry.radius) * 16 : parseFloat(t?.geometry?.radius) || 12;
  return `/* Generado por component-token-mapper — tema MUI desde design-tokens.json (valores por esquema).
 * Uso: const theme = createTheme(getDesignTokens(mode)); */
export const palettes = ${JSON.stringify(palettes, null, 2)} as const;

export function getDesignTokens(mode: 'light' | 'dark') {
  return {
    palette: palettes[mode] ?? palettes.light,
    shape: { borderRadius: ${radiusPx} },
  };
}
`;
}

function cmdAdapt(root, flags) {
  const { paths, t, ct, built } = loadContext(root);
  if (!t || !ct) { console.error('❌ Faltan design-tokens.json o component-tokens.json (ejecuta `seed parametrizar mapear`).'); process.exit(2); }
  const libsDetected = readJsonSafe(paths.discovery)?.stack?.uiLibraries || [];
  let libs = String(flags.lib || 'all').toLowerCase().split(',');
  if (libs.includes('all')) {
    const map = { primeng: 'primeng', 'angular-material': 'material', mui: 'mui', shadcn: 'shadcn' };
    libs = libsDetected.map((l) => map[l]).filter(Boolean);
    if (!libs.length) libs = ['tailwind', 'shadcn', 'primeng', 'material', 'mui'];
  }
  const files = { 'component-tokens.css': adapterComponentCss(t, ct) };
  for (const lib of libs) {
    if (lib === 'tailwind') files['tailwind.tokens.cjs'] = adapterTailwind(t);
    else if (lib === 'shadcn') { files['shadcn-theme.css'] = adapterShadcnV4(t); files['tailwind.tokens.cjs'] = adapterTailwind(t); }
    else if (lib === 'primeng') files['primeng-preset.ts'] = adapterPrime(t, built);
    else if (lib === 'material') files['material-theme.scss'] = adapterMaterial();
    else if (lib === 'mui') files['mui-theme.ts'] = adapterMui(t, built);
    else { console.error(`❌ Librería desconocida: ${lib} (usa primeng, tailwind, shadcn, material, mui o all).`); process.exit(2); }
  }
  for (const [name, content] of Object.entries(files)) writeFile(path.join(paths.adapters, name), content);

  const copied = [];
  const skipped = [];
  if (flags.write) {
    if (typeof flags.out !== 'string') { console.error('❌ --write exige --out <carpeta del proyecto>.'); process.exit(2); }
    const outDir = path.resolve(root, flags.out);
    if (!outDir.startsWith(path.resolve(root))) { console.error('❌ --out debe estar dentro del proyecto.'); process.exit(2); }
    for (const [name, content] of Object.entries(files)) {
      const dest = path.join(outDir, name);
      if (fs.existsSync(dest) && !flags.force) { skipped.push(path.relative(root, dest)); continue; }
      writeFile(dest, content);
      copied.push(path.relative(root, dest));
    }
  }
  const res = { adaptersDir: path.relative(root, paths.adapters), libs, files: Object.keys(files), copied, skipped };
  if (flags.json) console.log(JSON.stringify(res, null, 2));
  else {
    console.log(`✅ Adaptadores (${libs.join(', ')}) en ${res.adaptersDir}: ${res.files.join(', ')}`);
    for (const c of copied) console.log(`   📥 copiado a ${c}`);
    for (const s of skipped) console.log(`   ⏭️  ya existe ${s} (usa --force para sobrescribir)`);
    if (!flags.write) console.log('   (No se tocó el proyecto: usa --write --out <carpeta> para copiarlos.)');
  }
}

/* -------------------- Informe -------------------- */

function markdown(root, v) {
  const { ct, schemes } = loadContext(root);
  const lines = [
    '# Parametrización por componente (D4)',
    '',
    `Fecha: ${new Date().toISOString().slice(0, 10)} · Esquemas: ${schemes.join(', ')} · Estado: ${v.passed ? '✅ válida' : `⛔ ${v.errors.length} errores`}`,
    '',
    'Tres niveles: **primitivo** (`primitives.color`) → **semántico** (`schemes.<esquema>.semantic`) → **componente** (este archivo). Un componente nunca contiene un color literal.',
    '',
    `| Propiedad | Referencia | ${schemes.map((s) => (s === 'light' ? 'Claro' : 'Oscuro')).join(' | ')} |`,
    `| :-- | :-- | ${schemes.map(() => ':-:').join(' | ')} |`,
  ];
  for (const { key, ref } of flatten(ct?.components)) lines.push(`| \`${key}\` | \`${ref}\` | ${schemes.map((s) => (v.resolved[s]?.[key] !== undefined ? `\`${v.resolved[s][key]}\`` : '—')).join(' | ')} |`);
  lines.push('', '## Contraste por componente', '', '| Esquema | Componente | Par | Ratio | |', '| :-- | :-- | :-- | :-: | :-: |');
  for (const c of v.checks) lines.push(`| ${c.scheme} | ${c.component} | ${c.fg} / ${c.bg} | ${c.ratio}:1 (≥ ${c.min}) | ${c.ok ? '✅' : '❌'} |`);
  if (v.errors.length) lines.push('', '## Errores', '', ...v.errors.map((e) => `- ${e}`));
  if (v.warnings.length) lines.push('', '## Avisos', '', ...v.warnings.map((w) => `- ${w}`));
  lines.push('', 'Puerta D4: revisar con el usuario antes de aplicar (`seed rediseno aprobar --phase D4`).', '');
  return lines.join('\n');
}

function main() {
  const [rawCmd, ...rest] = process.argv.slice(2);
  const cmd = (rawCmd || '').toLowerCase();
  const flags = parseFlags(rest);
  const root = path.resolve(flags.dir || process.cwd());
  if (!cmd || ['-h', '--help', 'help', 'ayuda'].includes(cmd)) {
    console.log('Uso: node scripts/mapper-cli.mjs <map|adapt|validate | mapear|adaptar|validar> [--dir] [--json] [--strict]');
    console.log('  adapt --lib primeng|tailwind|shadcn|material|mui|all [--write --out <carpeta>] [--force]');
    return;
  }
  if (cmd === 'map' || cmd === 'mapear') cmdMap(root, flags);
  else if (cmd === 'adapt' || cmd === 'adaptar') cmdAdapt(root, flags);
  else if (cmd === 'validate' || cmd === 'validar') cmdValidate(root, flags);
  else { console.error(`❌ Subcomando desconocido: ${rawCmd}`); process.exit(2); }
}

main();
