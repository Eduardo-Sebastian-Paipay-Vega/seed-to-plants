#!/usr/bin/env node
/**
 * Design Discovery — CLI sin dependencias (sub-capa D1 de la Capa de Diseño).
 *
 * Pre-extracción: inventaría el frontend sin interpretar ni modificar nada.
 *   scan   | escanear   (por defecto)  → docs/diseno/00-descubrimiento/discovery.json + DESCUBRIMIENTO.md
 *   report | reporte                   → regenera DESCUBRIMIENTO.md desde discovery.json
 *
 * Mide: stack (framework, librerías UI, Tailwind/SCSS/CSS), mecanismo de cambio de tema, archivos de estilo y
 * tema, y la dispersión visual (colores, radios, sombras, tamaños de fuente y espaciados únicos, referencias de
 * color fijas frente a variables CSS, cobertura de tokens y archivos más problemáticos).
 *
 * Flags: --dir <proyecto> --json --strict (sale con 1 si la cobertura de tokens < --min-coverage, por defecto 0.8)
 * Contrato: references/design-layer-contract.md §3
 */

import fs from 'node:fs';
import path from 'node:path';
import { normalizeToHex } from './color-core.mjs';

const IGNORED = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.angular', '.nuxt', 'coverage', 'docs', '.claude', 'out', '.svelte-kit']);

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
  const layer = path.join(root, tk?.design?.layer_dir || path.join('docs', 'diseno'));
  return {
    tk,
    json: path.join(layer, '00-descubrimiento', 'discovery.json'),
    md: path.join(layer, '00-descubrimiento', 'DESCUBRIMIENTO.md'),
    extraDark: Array.isArray(tk?.design?.dark_selectors) ? tk.design.dark_selectors : [],
  };
}

function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, exts, out);
    else if (exts.some((x) => e.name.endsWith(x))) out.push(full);
  }
  return out;
}

/* -------------------- Stack -------------------- */

function detectStack(root, files) {
  const pkg = readJsonSafe(path.join(root, 'package.json')) || {};
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const has = (n) => Object.prototype.hasOwnProperty.call(deps, n);
  let framework = 'unknown';
  if (has('next')) framework = 'next';
  else if (has('@angular/core')) framework = 'angular';
  else if (has('nuxt') || has('vue')) framework = 'vue';
  else if (has('@sveltejs/kit') || has('svelte')) framework = 'svelte';
  else if (has('react')) framework = 'react';
  else if (files.some((f) => f.endsWith('.component.ts'))) framework = 'angular';
  else if (files.some((f) => /\.(tsx|jsx)$/.test(f))) framework = 'react';
  else if (files.some((f) => f.endsWith('.vue'))) framework = 'vue';

  const uiLibraries = [];
  if (has('primeng')) uiLibraries.push('primeng');
  if (has('@angular/material')) uiLibraries.push('angular-material');
  if (has('@mui/material')) uiLibraries.push('mui');
  if (fs.existsSync(path.join(root, 'components.json')) || has('@radix-ui/react-slot')) uiLibraries.push('shadcn');
  if (has('vuetify')) uiLibraries.push('vuetify');
  if (has('antd')) uiLibraries.push('antd');
  if (has('bootstrap')) uiLibraries.push('bootstrap');
  if (has('@chakra-ui/react')) uiLibraries.push('chakra');

  const twConfig = ['tailwind.config.js', 'tailwind.config.cjs', 'tailwind.config.mjs', 'tailwind.config.ts']
    .map((f) => path.join(root, f)).find((f) => fs.existsSync(f));
  const twV4 = files.some((f) => /\.css$/.test(f) && /@import\s+["']tailwindcss["']|@theme\b/.test(fs.readFileSync(f, 'utf8')));
  const cssFramework = twConfig || twV4 || has('tailwindcss') ? 'tailwind' : files.some((f) => f.endsWith('.scss')) ? 'scss' : 'css';
  return {
    framework,
    frameworkVersion: deps.next || deps['@angular/core'] || deps.vue || deps.react || null,
    uiLibraries,
    cssFramework,
    tailwindConfig: twConfig ? path.relative(root, twConfig) : (twV4 ? '(Tailwind v4 en CSS)' : null),
  };
}

/* -------------------- Mecanismo de tema -------------------- */

const DARK_RE = /(?:\.(?:dark|dark-theme|theme-dark|app-dark|dark-mode|p-dark)(?![\w-])|\[data-(?:theme|mode|color-scheme|bs-theme)\s*=\s*["']?dark["']?\]|prefers-color-scheme\s*:\s*dark)/i;

function detectTheme(root, styleFiles, codeFiles, extraDark) {
  const darkSelectors = new Set();
  const lightSelectors = new Set();
  const toggleFiles = [];
  const kinds = new Set();
  let storageKey = null;
  const extraRe = extraDark.length ? new RegExp(extraDark.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')) : null;

  for (const f of styleFiles) {
    const txt = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of txt.matchAll(/([^{};]+)\{/g)) {
      const sel = m[1].trim();
      if (DARK_RE.test(sel) || (extraRe && extraRe.test(sel))) {
        darkSelectors.add(sel.replace(/\s+/g, ' ').slice(0, 80));
        if (/prefers-color-scheme/.test(sel)) kinds.add('media');
        else if (/\[data-/.test(sel)) kinds.add('data-attribute');
        else kinds.add('class');
      } else if (/^(:root|html|:host)$/.test(sel)) {
        lightSelectors.add(sel);
      }
    }
  }
  for (const f of codeFiles) {
    const rel = path.relative(root, f);
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    lines.forEach((ln, i) => {
      const ev = ln.match(/classList\.(?:toggle|add|remove)\(\s*['"`][\w-]*dark[\w-]*['"`]/i)
        || ln.match(/setAttribute\(\s*['"`]data-(?:theme|mode|color-scheme|bs-theme)['"`]/)
        || ln.match(/<ThemeProvider[^>]*attribute\s*=/)
        || ln.match(/darkModeSelector\s*:\s*['"`][^'"`]+['"`]/)
        || ln.match(/darkMode\s*:\s*(\[[^\]]*\]|['"`][\w-]+['"`])/)
        || ln.match(/palette\s*:\s*\{\s*mode\s*:/);
      if (ev) {
        toggleFiles.push({ file: rel, line: i + 1, evidence: ev[0].trim().slice(0, 100) });
        if (/darkModeSelector|definePreset/.test(ev[0])) kinds.add('prime-preset');
      }
      const key = ln.match(/localStorage\.(?:getItem|setItem)\(\s*['"`]([\w-]*(?:theme|mode|scheme)[\w-]*)['"`]/i);
      if (key && !storageKey) storageKey = key[1];
    });
  }
  const mechanism = kinds.size === 0 ? 'none' : kinds.size === 1 ? [...kinds][0] : 'mixed';
  return {
    mechanism,
    darkSelectors: [...darkSelectors].slice(0, 20),
    lightSelectors: [...lightSelectors],
    toggleFiles: toggleFiles.slice(0, 30),
    storageKey,
  };
}

/* -------------------- Métricas de dispersión visual -------------------- */

const COLOR_LIT = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\)/g;

function measure(root, styleFiles, markupFiles) {
  const colors = new Set();
  const radii = new Set();
  const shadows = new Set();
  const fontSizes = new Set();
  const spacings = new Set();
  let hardcodedColorRefs = 0;
  let cssVarRefs = 0;
  const perFile = new Map();
  const styleFileInfo = [];
  const bump = (rel, n = 1) => perFile.set(rel, (perFile.get(rel) || 0) + n);

  for (const f of styleFiles) {
    const rel = path.relative(root, f);
    const txt = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    let varCount = 0;
    let hasDark = false;
    for (const m of txt.matchAll(/([^{};]+)\{/g)) if (DARK_RE.test(m[1])) hasDark = true;
    for (const d of txt.matchAll(/(^|[;{\s])(--[\w-]+|[a-z][\w-]*)\s*:\s*([^;{}]+)/g)) {
      const prop = d[2];
      const value = d[3].trim();
      if (prop.startsWith('--')) { varCount += 1; continue; }
      cssVarRefs += (value.match(/var\(--/g) || []).length;
      const lits = value.match(COLOR_LIT) || [];
      for (const l of lits) {
        const hex = normalizeToHex(l);
        if (hex) colors.add(hex);
      }
      if (lits.length && !/var\(--/.test(value)) { hardcodedColorRefs += lits.length; bump(rel, lits.length); }
      if (/^border(-[\w-]+)?-radius$/.test(prop)) radii.add(value);
      if (prop === 'box-shadow' && value !== 'none') shadows.add(value);
      if (prop === 'font-size') fontSizes.add(value);
      if (/^(margin|padding|gap|row-gap|column-gap)(-[\w]+)?$/.test(prop)) for (const v of value.split(/\s+/)) if (/^\d/.test(v)) spacings.add(v);
    }
    const kind = /tailwind\.config/.test(rel) ? 'tailwind-config'
      : /(theme|tokens|variables|_vars)/i.test(rel) ? 'theme'
        : /(globals|styles|main|index|app)\.(s?css)$/i.test(path.basename(rel)) ? 'global' : 'component';
    styleFileInfo.push({ file: rel, kind, cssVarCount: varCount, hasDarkBlock: hasDark });
  }

  const TW_ARB = /\b(?:text|bg|border|from|via|to|ring|fill|stroke|shadow|outline|decoration)-\[(#[0-9a-fA-F]{3,8}|rgba?\([^\]]*\))\]/g;
  const TW_RADIUS = /\brounded(?:-[trblse]{1,2})?-\[[^\]]+\]/g;
  const TW_VAR = /\b(?:text|bg|border|ring|fill|stroke)-(?:background|foreground|card|popover|primary|secondary|accent|muted|destructive|border|input|ring|success|warning|info|surface-\d)\b/g;
  const TW_NEUTRAL = /(?<![\w:-])(?:bg|text|border)-(?:white|black|(?:slate|gray|zinc|neutral|stone)-\d{2,3})(?![\w-])/g;
  const INLINE = /(?:color|background(?:-color)?|border-color)\s*:\s*['"]?(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))/g;
  for (const f of markupFiles) {
    const rel = path.relative(root, f);
    const txt = fs.readFileSync(f, 'utf8');
    const arb = [...txt.matchAll(TW_ARB)];
    const inl = [...txt.matchAll(INLINE)];
    for (const m of [...arb, ...inl]) { const hex = normalizeToHex(m[1]); if (hex) colors.add(hex); }
    const neutrals = txt.split(/\r?\n/).filter((ln) => !/\bdark:/.test(ln)).reduce((acc, ln) => acc + (ln.match(TW_NEUTRAL) || []).length, 0);
    const n = arb.length + inl.length + neutrals;
    hardcodedColorRefs += n;
    if (n) bump(rel, n);
    for (const m of txt.matchAll(TW_RADIUS)) radii.add(m[0]);
    cssVarRefs += (txt.match(TW_VAR) || []).length + (txt.match(/var\(--/g) || []).length;
  }

  const total = hardcodedColorRefs + cssVarRefs;
  return {
    metrics: {
      uniqueColors: colors.size,
      uniqueRadii: radii.size,
      uniqueShadows: shadows.size,
      uniqueFontSizes: fontSizes.size,
      uniqueSpacings: spacings.size,
      hardcodedColorRefs,
      cssVarRefs,
      tokenCoverage: total ? Math.round((cssVarRefs / total) * 100) / 100 : 1,
    },
    hotspots: [...perFile.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([file, n]) => ({ file, hardcodedColors: n })),
    styleFiles: styleFileInfo,
    palette: [...colors].slice(0, 60),
  };
}

/* -------------------- Informe -------------------- */

function markdown(d) {
  const m = d.metrics;
  const lines = [
    '# Descubrimiento del frontend (D1)',
    '',
    `Fecha: ${d.generatedAt.slice(0, 10)} · Solo medición: este informe no interpreta ni propone cambios.`,
    '',
    '## Stack',
    `- Framework: **${d.stack.framework}**${d.stack.frameworkVersion ? ` (${d.stack.frameworkVersion})` : ''}`,
    `- Librerías UI: ${d.stack.uiLibraries.map((l) => `\`${l}\``).join(', ') || 'ninguna detectada'}`,
    `- Estilos: \`${d.stack.cssFramework}\`${d.stack.tailwindConfig ? ` · ${d.stack.tailwindConfig}` : ''}`,
    '',
    '## Cambio de tema',
    `- Mecanismo: **${d.theme.mechanism}**${d.theme.storageKey ? ` · clave en localStorage: \`${d.theme.storageKey}\`` : ''}`,
    `- Selectores oscuros: ${d.theme.darkSelectors.map((s) => `\`${s}\``).join(', ') || 'ninguno'}`,
    ...d.theme.toggleFiles.slice(0, 8).map((t) => `- \`${t.file}:${t.line}\` → \`${t.evidence.replace(/`/g, "'")}\``),
    '',
    '## Deuda visual',
    '| Métrica | Valor |',
    '| :-- | --: |',
    `| Colores únicos | ${m.uniqueColors} |`,
    `| Radios únicos | ${m.uniqueRadii} |`,
    `| Sombras únicas | ${m.uniqueShadows} |`,
    `| Tamaños de fuente únicos | ${m.uniqueFontSizes} |`,
    `| Espaciados únicos | ${m.uniqueSpacings} |`,
    `| Referencias de color fijas | ${m.hardcodedColorRefs} |`,
    `| Referencias a variables/tokens | ${m.cssVarRefs} |`,
    `| **Cobertura de tokens** | **${Math.round(m.tokenCoverage * 100)} %** |`,
    '',
    '## Archivos con más colores fijos',
    ...(d.hotspots.length ? d.hotspots.map((h) => `- \`${h.file}\` — ${h.hardcodedColors}`) : ['- Ninguno.']),
    '',
    '## Archivos de estilo',
    '| Archivo | Tipo | Variables CSS | Bloque oscuro |',
    '| :-- | :-- | --: | :-: |',
    ...d.styleFiles.map((s) => `| \`${s.file}\` | ${s.kind} | ${s.cssVarCount} | ${s.hasDarkBlock ? 'sí' : '—'} |`),
    '',
    'Siguiente paso: `seed tokens extraer --merge` (D2).',
    '',
  ];
  return lines.join('\n');
}

function scan(root, flags) {
  const paths = resolvePaths(root);
  const styleFiles = walk(root, ['.css', '.scss', '.sass', '.less']).filter((f) => !f.endsWith('design-tokens.generated.css'));
  const codeFiles = walk(root, ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.svelte', '.html']);
  const markupFiles = codeFiles.filter((f) => /\.(tsx|jsx|vue|svelte|html)$/.test(f) && !/\.(spec|test)\./.test(f));
  const measured = measure(root, styleFiles, markupFiles);
  const data = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    stack: detectStack(root, [...styleFiles, ...codeFiles]),
    theme: detectTheme(root, styleFiles, codeFiles.filter((f) => !/\.(spec|test)\./.test(f)), paths.extraDark),
    styleFiles: measured.styleFiles,
    metrics: measured.metrics,
    hotspots: measured.hotspots,
    palette: measured.palette,
  };
  writeFile(paths.json, `${JSON.stringify(data, null, 2)}\n`);
  writeFile(paths.md, markdown(data));
  const min = Number(flags['min-coverage'] ?? 0.8);
  if (flags.json) console.log(JSON.stringify(data, null, 2));
  else {
    console.log(`=== Descubrimiento del frontend (D1): ${root} ===`);
    console.log(`Stack: ${data.stack.framework} · UI: ${data.stack.uiLibraries.join(', ') || '—'} · estilos: ${data.stack.cssFramework}`);
    console.log(`Tema: ${data.theme.mechanism} · selectores oscuros: ${data.theme.darkSelectors.length} · interruptores: ${data.theme.toggleFiles.length}`);
    const m = data.metrics;
    console.log(`Deuda visual: ${m.uniqueColors} colores · ${m.uniqueRadii} radios · ${m.uniqueShadows} sombras · ${m.uniqueFontSizes} tamaños de fuente`);
    console.log(`Cobertura de tokens: ${Math.round(m.tokenCoverage * 100)} % (${m.cssVarRefs} con token / ${m.hardcodedColorRefs} fijos)`);
    for (const h of data.hotspots.slice(0, 5)) console.log(`  🔥 ${h.file} — ${h.hardcodedColors} colores fijos`);
    console.log(`📄 ${path.relative(root, paths.md)}`);
  }
  if (flags.strict && data.metrics.tokenCoverage < min) process.exit(1);
}

function report(root, flags) {
  const paths = resolvePaths(root);
  const data = readJsonSafe(paths.json);
  if (!data) { console.error('❌ No existe discovery.json: ejecuta `seed descubrir-diseno` primero.'); process.exit(2); }
  writeFile(paths.md, markdown(data));
  if (flags.json) console.log(JSON.stringify({ report: path.relative(root, paths.md) }));
  else console.log(`📄 ${path.relative(root, paths.md)}`);
}

function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0] && !argv[0].startsWith('--') ? argv[0].toLowerCase() : 'scan';
  const flags = parseFlags(argv[0] && !argv[0].startsWith('--') ? argv.slice(1) : argv);
  const root = path.resolve(flags.dir || process.cwd());
  if (['-h', 'help', 'ayuda'].includes(cmd) || flags.help) {
    console.log('Uso: node scripts/discovery-cli.mjs [scan|report | escanear|reporte] [--dir] [--json] [--strict] [--min-coverage 0.8]');
    return;
  }
  if (cmd === 'scan' || cmd === 'escanear') scan(root, flags);
  else if (cmd === 'report' || cmd === 'reporte') report(root, flags);
  else { console.error(`❌ Subcomando desconocido: ${cmd}`); process.exit(2); }
}

main();
