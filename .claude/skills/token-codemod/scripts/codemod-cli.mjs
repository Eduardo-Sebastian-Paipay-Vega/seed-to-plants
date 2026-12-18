#!/usr/bin/env node
/**
 * Token Codemod — CLI sin dependencias (sub-capa D6 de la Capa de Diseño).
 *
 * Sustituye valores visuales sueltos por tokens, con plan previo, parches revisables y aprobación humana.
 *   scan  | escanear     Detecta colores literales en CSS/SCSS, hex arbitrarios de Tailwind (`bg-[#fff]`), neutros
 *                        de Tailwind sin variante `dark:`, colores en estilos en línea, radios y sombras fijos.
 *                        --strict sale con 1 si hay hallazgos.
 *   plan  | planificar   → docs/diseno/06-migracion/migration-plan.json + MIGRACION.md + patches/<archivo>.diff
 *                        Cada hallazgo es `auto` (equivalencia casi exacta con un token) o `manual` (con sugerencia).
 *   apply | aplicar      --approved obligatorio (sin él sale con 2). Aplica SOLO los elementos `auto` cuya línea
 *                        aún contiene el valor original; --dry-run muestra qué haría sin escribir.
 *
 * Flags: --dir <proyecto> --json --strict --by "Nombre"
 * Contrato: references/design-layer-contract.md
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildScheme, hexToRgb, parseColor } from './color-core.mjs';

const IGNORED = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.angular', '.nuxt', 'coverage', 'docs', '.claude', 'out', '.svelte-kit']);
const STYLE_EXT = ['.css', '.scss', '.sass', '.less'];
const MARKUP_EXT = ['.tsx', '.jsx', '.vue', '.svelte', '.html', '.component.ts'];
const AUTO_DISTANCE = 20; // distancia RGB máxima para sustituir sin revisión
const SUGGEST_DISTANCE = 60; // por encima: sin equivalente razonable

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
const toPosix = (p) => p.split(path.sep).join('/');

function resolvePaths(root) {
  const tk = readJsonSafe(path.join(root, 'toolkit.config.json'));
  const d = tk?.design || {};
  const layer = path.join(root, d.layer_dir || path.join('docs', 'diseno'));
  const candidates = [d.tokens_file ? path.join(root, d.tokens_file) : null, path.join(root, 'docs', 'diseno', 'design-tokens.json'), path.join(root, 'design-tokens.json')].filter(Boolean);
  const dir = path.join(layer, '06-migracion');
  return {
    tokens: candidates.find((p) => fs.existsSync(p)) || candidates[0],
    plan: path.join(dir, 'migration-plan.json'),
    md: path.join(dir, 'MIGRACION.md'),
    patches: path.join(dir, 'patches'),
    extraDark: Array.isArray(d.dark_selectors) ? d.dark_selectors : [],
  };
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if ([...STYLE_EXT, ...MARKUP_EXT].some((x) => e.name.endsWith(x))
      && !/design-tokens\.generated\.css$|component-tokens\.css$|shadcn-theme\.css$|tailwind\.config\.|\.(spec|test|stories)\./.test(e.name)) out.push(full);
  }
  return out;
}

/* -------------------- Tokens de referencia -------------------- */

function loadTokens(root) {
  const paths = resolvePaths(root);
  const t = readJsonSafe(paths.tokens);
  const light = t ? buildScheme(t, 'light').tokens : {};
  const dark = t && (t.colorSchemes || []).includes('dark') ? buildScheme(t, 'dark').tokens : {};
  return { t, light, dark };
}

const FG_TOKENS = (n) => /foreground$/.test(n) || ['foreground', 'link', 'link-hover'].includes(n);
const BORDER_TOKENS = (n) => ['border', 'border-strong', 'input', 'ring', 'sidebar-border'].includes(n);

/** Rol de la propiedad: fg (texto), border, bg (fondos y el resto). */
function roleOf(prop) {
  if (/^(color|fill|stroke|caret-color|text-decoration-color|text|placeholder|decoration)$/.test(prop) || prop.startsWith('text')) return 'fg';
  if (/^(border|outline|ring|divide)/.test(prop)) return 'border';
  return 'bg';
}

const STATUS_TOKENS = ['primary', 'destructive', 'success', 'warning', 'info', 'muted'];
const PREFERRED = { fg: ['foreground'], bg: ['background'], border: ['border'], any: ['foreground', 'background', 'border', 'primary'] };

/**
 * Token más cercano para el rol. `ties` lista los demás tokens (con otro nombre) que también caen dentro del umbral
 * automático: si hay empate entre significados distintos, la sustitución no puede ser automática.
 */
function nearest(hex, tokens, role, hint = null) {
  const a = hexToRgb(hex);
  if (!a) return null;
  const cands = [];
  for (const [name, val] of Object.entries(tokens)) {
    if (typeof val !== 'string' || !val.startsWith('#') || name === 'shadow-color') continue;
    const fits = role === 'any' ? true : role === 'fg' ? FG_TOKENS(name) : role === 'border' ? (BORDER_TOKENS(name) || STATUS_TOKENS.includes(name)) : !FG_TOKENS(name) && !BORDER_TOKENS(name);
    if (!fits) continue;
    const b = hexToRgb(val);
    cands.push({ token: name, distance: Math.round(Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b) * 10) / 10 });
  }
  if (!cands.length) return null;
  cands.sort((x, y) => x.distance - y.distance);
  const close = cands.filter((c) => c.distance <= AUTO_DISTANCE);
  // 1) el token que sugiere el contexto (p. ej. el fondo de la misma regla); 2) el más cercano;
  // 3) entre casi equidistantes (±3), el genérico del rol. Si sigue habiendo varios significados, es ambiguo.
  const byHint = close.find((c) => c.token === hint);
  if (byHint) return { ...byHint, ties: [] };
  const near = cands.filter((c) => c.distance <= cands[0].distance + 3);
  const pick = near.find((c) => PREFERRED[role].includes(c.token)) || cands[0];
  const ambiguous = pick.distance <= AUTO_DISTANCE && near.length > 1 && !PREFERRED[role].includes(pick.token);
  return { ...pick, ties: ambiguous ? near.filter((c) => c.token !== pick.token).map((c) => c.token) : [] };
}

/* -------------------- Escaneo -------------------- */

const COLOR_LIT = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\)|\b(?:white|black)\b/g;
const DARK_SEL = /(?:\.(?:dark|dark-theme|theme-dark|app-dark|dark-mode|p-dark)(?![\w-])|\[data-(?:theme|mode|color-scheme|bs-theme)\s*=\s*["']?dark["']?\]|prefers-color-scheme\s*:\s*dark)/i;
const TW_ARB = /(?<![\w:-])((?:[\w-]+:)*)(text|bg|border|ring|fill|stroke|from|via|to|outline|decoration|divide)-\[(#[0-9a-fA-F]{3,8}|rgba?\([^\]]*\))\](?![\w-])/g;
const TW_NEUTRAL = /(?<![\w:-])(bg|text|border)-(white|black|(?:slate|gray|zinc|neutral|stone)-(\d{2,3}))(?![\w-])/g;
const TW_RADIUS = /(?<![\w:-])rounded(-[trblse]{1,2})?-\[(\d+(?:\.\d+)?)(px|rem)\](?![\w-])/g;
const INLINE = /(color|background(?:-color)?|backgroundColor|border-color|borderColor)\s*:\s*['"]?(#[0-9a-fA-F]{3,8}|rgba?\([^)'"]*\))/g;

/** Enmascara var(...) (con su fallback) para no tratar los fallbacks como literales. */
const maskVar = (s) => s.replace(/var\((?:[^()]|\([^()]*\))*\)/g, (m) => ' '.repeat(m.length));

function scanStyleFile(rel, text, extraDark) {
  const findings = [];
  const stack = [];
  let buf = '';
  let inComment = false;
  const extraRe = extraDark.length ? new RegExp(extraDark.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')) : null;
  text.split(/\r?\n/).forEach((rawLine, idx) => {
    let line = rawLine;
    // comentarios de bloque y de línea (SCSS)
    let clean = '';
    for (let i = 0; i < line.length; i++) {
      if (inComment) { if (line.startsWith('*/', i)) { inComment = false; i++; } clean += ' '; continue; }
      if (line.startsWith('/*', i)) { inComment = true; clean += ' '; i++; clean += ' '; continue; }
      if (line.startsWith('//', i) && !/:\s*$/.test(line.slice(0, i)) && line[i - 1] !== ':') { clean += ' '.repeat(line.length - i); break; }
      clean += line[i];
    }
    const inDark = stack.some((s) => DARK_SEL.test(s) || (extraRe && extraRe.test(s)));
    for (const decl of clean.matchAll(/(?:^|[;{\s])([a-z-]+)\s*:\s*([^;{}]+)/g)) {
      const prop = decl[1];
      if (prop.startsWith('--') || /^[$@]/.test(prop)) continue;
      const valueStart = decl.index + decl[0].length - decl[2].length;
      const masked = maskVar(decl[2]);
      if (/^(border(-[\w-]+)?-radius)$/.test(prop)) {
        const m = masked.trim().match(/^(\d+(?:\.\d+)?)(px|rem)$/);
        if (m) findings.push({ file: rel, line: idx + 1, kind: 'radius', prop, match: m[0], column: valueStart + masked.indexOf(m[0]), lineText: rawLine.trim(), inDark });
        continue;
      }
      if (prop === 'box-shadow' || prop === 'text-shadow') {
        if (COLOR_LIT.test(masked)) findings.push({ file: rel, line: idx + 1, kind: 'shadow', prop, match: decl[2].trim(), lineText: rawLine.trim(), inDark });
        COLOR_LIT.lastIndex = 0;
        continue;
      }
      if (!/color|background|border|outline|fill|stroke|caret|decoration|column-rule/.test(prop)) continue;
      for (const c of masked.matchAll(COLOR_LIT)) {
        if (/^(transparent|currentcolor|inherit)$/i.test(c[0])) continue;
        findings.push({ file: rel, line: idx + 1, kind: 'css-color', prop, match: c[0], lineText: rawLine.trim(), inDark });
      }
    }
    // pila de selectores
    for (const ch of clean) {
      if (ch === '{') { stack.push(buf.trim()); buf = ''; }
      else if (ch === '}') { stack.pop(); buf = ''; }
      else if (ch === ';') buf = '';
      else buf += ch;
    }
    buf += ' ';
  });
  return findings;
}

function scanMarkupFile(rel, text) {
  const findings = [];
  text.split(/\r?\n/).forEach((line, idx) => {
    const lineText = line.trim();
    for (const m of line.matchAll(TW_ARB)) findings.push({ file: rel, line: idx + 1, kind: 'tw-arbitrary', prop: m[2], match: m[0], variants: m[1], color: m[3], lineText });
    if (!/\bdark:/.test(line)) for (const m of line.matchAll(TW_NEUTRAL)) findings.push({ file: rel, line: idx + 1, kind: 'tw-neutral', prop: m[1], match: m[0], lineText });
    for (const m of line.matchAll(TW_RADIUS)) findings.push({ file: rel, line: idx + 1, kind: 'tw-radius', prop: 'rounded', match: m[0], lineText });
    for (const m of line.matchAll(INLINE)) findings.push({ file: rel, line: idx + 1, kind: 'inline-style', prop: m[1], match: m[2], lineText });
  });
  return findings;
}

function scan(root) {
  const { extraDark } = resolvePaths(root);
  const findings = [];
  for (const f of walk(root)) {
    const rel = toPosix(path.relative(root, f));
    const text = fs.readFileSync(f, 'utf8');
    if (STYLE_EXT.some((x) => f.endsWith(x))) findings.push(...scanStyleFile(rel, text, extraDark));
    else findings.push(...scanMarkupFile(rel, text));
    // estilos embebidos en .vue/.svelte/.html
    if (/\.(vue|svelte|html)$/.test(f)) {
      for (const block of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
        const offset = text.slice(0, block.index).split(/\r?\n/).length - 1 + (block[0].slice(0, block[0].indexOf('>') + 1).split(/\r?\n/).length - 1);
        for (const x of scanStyleFile(rel, block[1], extraDark)) findings.push({ ...x, line: x.line + offset });
      }
    }
  }
  return findings;
}

/* -------------------- Plan -------------------- */

const TW_NEUTRAL_MAP = {
  'bg-white': 'bg-background',
  'text-black': 'text-foreground',
  'border-white': 'border-border',
};

function neutralRule(cls) {
  if (TW_NEUTRAL_MAP[cls]) return { after: TW_NEUTRAL_MAP[cls], auto: true };
  const m = cls.match(/^(bg|text|border)-(?:slate|gray|zinc|neutral|stone)-(\d+)$/);
  if (m) {
    const [, p, n] = m;
    const step = Number(n);
    if (p === 'text' && step >= 800) return { after: 'text-foreground', auto: true };
    if (p === 'text' && (step === 500 || step === 600)) return { after: 'text-muted-foreground', auto: true };
    if (p === 'text' && step === 700) return { after: 'text-foreground', auto: false, note: 'gris intermedio: confirmar si es texto principal o secundario' };
    if (p === 'text' && step <= 400) return { after: 'text-muted-foreground', auto: false, note: `gris claro (${step}): revisar contraste` };
    if (p === 'bg' && step <= 100) return { after: 'bg-muted', auto: true };
    if (p === 'bg' && step <= 300) return { after: 'bg-muted', auto: false, note: 'o bg-accent / bg-secondary según el uso' };
    if (p === 'bg' && step >= 800) return { after: 'bg-foreground', auto: false, note: 'fondo oscuro fijo: ¿es una zona invertida (bg-foreground text-background) o un panel (bg-card)?' };
    if (p === 'border' && step <= 300) return { after: 'border-border', auto: true };
    if (p === 'border') return { after: 'border-input', auto: false, note: 'borde marcado: border-input o border-border-strong' };
  }
  if (cls === 'text-white') return { after: 'text-primary-foreground', auto: false, note: 'depende del fondo: text-primary-foreground, text-destructive-foreground o text-background' };
  if (cls === 'bg-black') return { after: 'bg-foreground', auto: false, note: 'o bg-overlay para capas modales' };
  if (cls === 'border-black') return { after: 'border-foreground', auto: false };
  return { after: null, auto: false, note: 'sin equivalente directo' };
}

function radiusPx(t) {
  const r = String(t?.geometry?.radius || '0.75rem');
  return r.endsWith('rem') ? parseFloat(r) * 16 : parseFloat(r);
}

function planItem(f, tok) {
  const base = { file: f.file, line: f.line, kind: f.kind, prop: f.prop, before: f.match, lineText: f.lineText };
  if (f.kind === 'css-color' || f.kind === 'inline-style') {
    const pc = parseColor(f.match);
    if (!pc) return { ...base, mode: 'manual', after: null, reason: 'color no reconocido' };
    const tokens = f.inDark && Object.keys(tok.dark).length ? tok.dark : tok.light;
    const bgOnLine = String(f.lineText).match(/background(?:-color)?\s*:\s*(?:hsl\()?var\(--([\w-]+)/);
    const hint = roleOf(f.prop) === 'fg' && bgOnLine ? `${bgOnLine[1].replace(/-hex$/, '')}-foreground` : null;
    // un color translúcido es una veladura: vale cualquier token (p. ej. foreground al 50 % como scrim)
    const n = nearest(pc.hex, tokens, pc.alpha !== undefined && pc.alpha < 1 ? 'any' : roleOf(f.prop), hint);
    if (!n || n.distance > SUGGEST_DISTANCE) return { ...base, mode: 'manual', after: null, reason: `sin token cercano (${pc.hex}): ¿falta un token semántico o es un color decorativo?` };
    const alpha = pc.alpha !== undefined && pc.alpha < 1 ? ` / ${Math.round(pc.alpha * 100) / 100}` : '';
    const after = `hsl(var(--${n.token})${alpha})`;
    if (f.kind === 'inline-style') return { ...base, mode: 'manual', after, token: n.token, distance: n.distance, reason: 'estilo en línea: mover a una clase o usar la variable' };
    if (f.inDark) return { ...base, mode: 'manual', after, token: n.token, distance: n.distance, reason: 'override dentro del bloque oscuro: con tokens suele sobrar; valorar eliminar la regla' };
    if (n.distance <= AUTO_DISTANCE && n.ties.length) return { ...base, mode: 'manual', after, token: n.token, distance: n.distance, reason: `ambiguo: también ${n.ties.slice(0, 4).join(', ')} — depende del fondo` };
    return n.distance <= AUTO_DISTANCE
      ? { ...base, mode: 'auto', after, token: n.token, distance: n.distance, reason: `equivale a ${n.token} (Δ ${n.distance})` }
      : { ...base, mode: 'manual', after, token: n.token, distance: n.distance, reason: `parecido a ${n.token} (Δ ${n.distance}): confirmar` };
  }
  if (f.kind === 'tw-arbitrary') {
    const pc = parseColor(f.color);
    const n = pc ? nearest(pc.hex, tok.light, roleOf(f.prop)) : null;
    if (!n || n.distance > SUGGEST_DISTANCE) return { ...base, mode: 'manual', after: null, reason: 'sin token cercano' };
    const alpha = pc.alpha !== undefined && pc.alpha < 1 ? `/${Math.round(pc.alpha * 100)}` : '';
    const after = `${f.variants}${f.prop}-${n.token}${alpha}`;
    if (n.distance <= AUTO_DISTANCE && n.ties.length) return { ...base, mode: 'manual', after, token: n.token, distance: n.distance, reason: `ambiguo: también ${n.ties.slice(0, 4).join(', ')}` };
    return { ...base, mode: n.distance <= AUTO_DISTANCE ? 'auto' : 'manual', after, token: n.token, distance: n.distance, reason: n.distance <= AUTO_DISTANCE ? `equivale a ${n.token}` : `parecido a ${n.token} (Δ ${n.distance}): confirmar` };
  }
  if (f.kind === 'tw-neutral') {
    const r = neutralRule(f.match);
    return { ...base, mode: r.auto && r.after ? 'auto' : 'manual', after: r.after, reason: r.note || 'neutro fijo: no cambia con el tema' };
  }
  if (f.kind === 'radius' || f.kind === 'tw-radius') {
    const m = f.match.match(/(\d+(?:\.\d+)?)(px|rem)/);
    const px = m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
    const base0 = radiusPx(tok.t);
    const css = { [base0]: 'var(--radius)', [base0 - 2]: 'calc(var(--radius) - 2px)', [base0 - 4]: 'calc(var(--radius) - 4px)' };
    const tw = { [base0]: 'rounded-lg', [base0 - 2]: 'rounded-md', [base0 - 4]: 'rounded-sm' };
    if (f.kind === 'radius') return css[px] ? { ...base, mode: 'auto', after: css[px], reason: 'coincide con la escala de radios' } : { ...base, mode: 'manual', after: null, reason: `radio ${px}px fuera de la escala (${base0 - 4}/${base0 - 2}/${base0}px)` };
    const side = f.match.match(/^rounded(-[trblse]{1,2})?/)[1] || '';
    return tw[px] ? { ...base, mode: 'auto', after: tw[px].replace('rounded', `rounded${side}`), reason: 'coincide con la escala de radios' } : { ...base, mode: 'manual', after: null, reason: `radio ${px}px fuera de la escala` };
  }
  if (f.kind === 'shadow') return { ...base, mode: 'manual', after: null, reason: 'sombra con color fijo: usar hsl(var(--shadow-color) / α) o una sombra del sistema' };
  return { ...base, mode: 'manual', after: null, reason: '—' };
}

function unifiedDiff(file, lines, edits) {
  const out = [`--- a/${file}`, `+++ b/${file}`];
  for (const e of edits.sort((a, b) => a.line - b.line)) {
    out.push(`@@ -${e.line},1 +${e.line},1 @@`, `-${lines[e.line - 1]}`, `+${e.newLine}`);
  }
  return `${out.join('\n')}\n`;
}

function replaceInLine(line, item) {
  if (item.kind.startsWith('tw-')) {
    const esc = item.before.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<![\\w:-])${esc}(?![\\w-])`);
    return re.test(line) ? line.replace(re, item.after) : null;
  }
  const masked = maskVar(line);
  const i = masked.indexOf(item.before);
  return i === -1 ? null : line.slice(0, i) + item.after + line.slice(i + item.before.length);
}

/** Aplica en memoria los elementos auto de un archivo; devuelve líneas nuevas y resultados por elemento. */
function applyToLines(lines, items) {
  const next = [...lines];
  const results = [];
  for (const it of items) {
    const cur = next[it.line - 1];
    const res = cur === undefined ? null : replaceInLine(cur, it);
    if (res === null) results.push({ id: it.id, status: 'stale' });
    else { next[it.line - 1] = res; results.push({ id: it.id, status: 'applied' }); }
  }
  return { next, results };
}

function cmdScan(root, flags) {
  const findings = scan(root);
  const byKind = findings.reduce((a, f) => ({ ...a, [f.kind]: (a[f.kind] || 0) + 1 }), {});
  const files = new Set(findings.map((f) => f.file)).size;
  if (flags.json) console.log(JSON.stringify({ totals: { findings: findings.length, files }, byKind, findings }, null, 2));
  else {
    console.log(`=== Valores visuales sueltos (D6): ${root} ===`);
    console.log(`${findings.length} hallazgos en ${files} archivos ${JSON.stringify(byKind)}`);
    for (const f of findings.slice(0, 25)) console.log(`  ${f.file}:${f.line}  [${f.kind}] ${f.match}`);
    if (findings.length > 25) console.log(`  … y ${findings.length - 25} más (seed migrar-tokens planificar)`);
    if (!findings.length) console.log('✅ Sin valores sueltos.');
  }
  if (flags.strict && findings.length) process.exit(1);
}

function cmdPlan(root, flags) {
  const paths = resolvePaths(root);
  const tok = loadTokens(root);
  if (!tok.t) { console.error(`❌ No existe ${path.relative(root, paths.tokens)}: ejecuta \`seed tokens extraer --merge\` primero.`); process.exit(2); }
  const findings = scan(root);
  const items = findings.map((f, i) => ({ id: `MIG-${String(i + 1).padStart(4, '0')}`, ...planItem(f, tok) }));
  const planId = crypto.createHash('sha256').update(JSON.stringify(items.map((x) => [x.file, x.line, x.before, x.after, x.mode]))).digest('hex').slice(0, 12);
  const totals = {
    findings: items.length,
    auto: items.filter((x) => x.mode === 'auto').length,
    manual: items.filter((x) => x.mode === 'manual').length,
    files: new Set(items.map((x) => x.file)).size,
  };
  // parches por archivo (solo elementos auto)
  fs.rmSync(paths.patches, { recursive: true, force: true });
  const byFile = new Map();
  for (const it of items) if (it.mode === 'auto') { if (!byFile.has(it.file)) byFile.set(it.file, []); byFile.get(it.file).push(it); }
  const patchFiles = [];
  for (const [file, its] of byFile) {
    const lines = fs.readFileSync(path.join(root, file), 'utf8').split(/\r?\n/);
    const { next } = applyToLines(lines, its);
    const edits = [...new Set(its.map((x) => x.line))].map((line) => ({ line, newLine: next[line - 1] })).filter((e) => e.newLine !== lines[e.line - 1]);
    const name = `${file.replace(/[\\/]/g, '__')}.diff`;
    writeFile(path.join(paths.patches, name), unifiedDiff(file, lines, edits));
    patchFiles.push(toPosix(path.relative(root, path.join(paths.patches, name))));
  }
  const plan = { schemaVersion: 1, planId, generatedAt: new Date().toISOString(), totals, patches: patchFiles, items };
  writeFile(paths.plan, `${JSON.stringify(plan, null, 2)}\n`);
  writeFile(paths.md, markdown(plan));
  if (flags.json) console.log(JSON.stringify({ planId, totals, patches: patchFiles, file: toPosix(path.relative(root, paths.plan)) }, null, 2));
  else {
    console.log(`✅ Plan de migración ${planId}: ${totals.findings} hallazgos · ${totals.auto} automáticos · ${totals.manual} manuales · ${totals.files} archivos`);
    console.log(`   ${toPosix(path.relative(root, paths.md))} · parches en ${toPosix(path.relative(root, paths.patches))}/`);
    console.log('   Puerta D6: revisa el plan con el usuario. Solo tras su aprobación: `seed migrar-tokens aplicar --approved`.');
  }
}

function markdown(plan) {
  const lines = [
    '# Plan de migración a tokens (D6)',
    '',
    `Plan \`${plan.planId}\` · ${plan.generatedAt.slice(0, 10)} · ${plan.totals.findings} hallazgos · **${plan.totals.auto} automáticos** · **${plan.totals.manual} manuales** · ${plan.totals.files} archivos`,
    '',
    '> Puerta D6: no se modifica ningún archivo hasta que el usuario apruebe este plan. Los automáticos se aplican con `seed migrar-tokens aplicar --approved`; los manuales los resuelve una persona (o el agente, archivo por archivo, con revisión).',
    '',
  ];
  const byFile = new Map();
  for (const it of plan.items) { if (!byFile.has(it.file)) byFile.set(it.file, []); byFile.get(it.file).push(it); }
  for (const [file, its] of byFile) {
    lines.push(`## \`${file}\``, '', '| ID | Línea | Tipo | Antes | Después | Modo | Motivo |', '| :-- | --: | :-- | :-- | :-- | :-: | :-- |');
    for (const it of its) lines.push(`| ${it.id} | ${it.line} | ${it.kind} | \`${String(it.before).replace(/\|/g, '\\|')}\` | ${it.after ? `\`${it.after.replace(/\|/g, '\\|')}\`` : '—'} | ${it.mode === 'auto' ? '🤖 auto' : '✋ manual'} | ${it.reason} |`);
    lines.push('');
  }
  if (!plan.items.length) lines.push('✅ No hay valores sueltos: no hay nada que migrar.', '');
  return lines.join('\n');
}

function cmdApply(root, flags) {
  const paths = resolvePaths(root);
  if (!flags.approved) {
    console.error('⛔ `aplicar` modifica el código del proyecto y exige la aprobación explícita del usuario: --approved.');
    console.error('   Revisa antes docs/diseno/06-migracion/MIGRACION.md y los parches.');
    process.exit(2);
  }
  const plan = readJsonSafe(paths.plan);
  if (!plan) { console.error('❌ No existe migration-plan.json: ejecuta `seed migrar-tokens planificar`.'); process.exit(2); }
  const dry = Boolean(flags['dry-run']);
  const byFile = new Map();
  for (const it of plan.items) if (it.mode === 'auto' && !it.appliedAt) { if (!byFile.has(it.file)) byFile.set(it.file, []); byFile.get(it.file).push(it); }
  const results = [];
  for (const [file, its] of byFile) {
    const full = path.join(root, file);
    if (!fs.existsSync(full)) { for (const it of its) results.push({ id: it.id, file, status: 'missing' }); continue; }
    const raw = fs.readFileSync(full, 'utf8');
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    const { next, results: r } = applyToLines(raw.split(/\r?\n/), its);
    results.push(...r.map((x) => ({ ...x, file })));
    if (!dry && r.some((x) => x.status === 'applied')) fs.writeFileSync(full, next.join(eol), 'utf8');
  }
  const applied = results.filter((x) => x.status === 'applied');
  if (!dry) {
    const now = new Date().toISOString();
    const ok = new Set(applied.map((x) => x.id));
    for (const it of plan.items) if (ok.has(it.id)) it.appliedAt = now;
    plan.appliedAt = now;
    plan.appliedBy = typeof flags.by === 'string' ? flags.by : null;
    plan.applyResult = { applied: applied.length, stale: results.filter((x) => x.status === 'stale').length, missing: results.filter((x) => x.status === 'missing').length };
    writeFile(paths.plan, `${JSON.stringify(plan, null, 2)}\n`);
  }
  const res = { dryRun: dry, planId: plan.planId, applied: applied.length, stale: results.filter((x) => x.status === 'stale').map((x) => x.id), missing: results.filter((x) => x.status === 'missing').map((x) => x.id), manualPending: plan.totals.manual, results };
  if (flags.json) console.log(JSON.stringify(res, null, 2));
  else {
    console.log(`${dry ? '🔎 (simulación) ' : '✅ '}${applied.length} sustituciones automáticas ${dry ? 'se aplicarían' : 'aplicadas'} (plan ${plan.planId}).`);
    if (res.stale.length) console.log(`   ⚠️ ${res.stale.length} omitidas: la línea cambió desde el plan (${res.stale.slice(0, 8).join(', ')}). Vuelve a planificar.`);
    if (plan.totals.manual) console.log(`   ✋ Quedan ${plan.totals.manual} elementos manuales en MIGRACION.md.`);
    if (!dry) console.log('   Siguiente: `seed tokens auditar --scheme all --strict` y `seed migrar-tokens escanear`.');
  }
}

function main() {
  const [rawCmd, ...rest] = process.argv.slice(2);
  const cmd = (rawCmd || '').toLowerCase();
  const flags = parseFlags(rest);
  const root = path.resolve(flags.dir || process.cwd());
  if (!cmd || ['-h', '--help', 'help', 'ayuda'].includes(cmd)) {
    console.log('Uso: node scripts/codemod-cli.mjs <scan|plan|apply | escanear|planificar|aplicar> [--dir] [--json] [--strict]');
    console.log('  apply --approved [--dry-run] [--by "Nombre"]');
    return;
  }
  if (cmd === 'scan' || cmd === 'escanear') cmdScan(root, flags);
  else if (cmd === 'plan' || cmd === 'planificar') cmdPlan(root, flags);
  else if (cmd === 'apply' || cmd === 'aplicar') cmdApply(root, flags);
  else { console.error(`❌ Subcomando desconocido: ${rawCmd}`); process.exit(2); }
}

main();
