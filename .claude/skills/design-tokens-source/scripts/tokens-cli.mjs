#!/usr/bin/env node
/**
 * Design Tokens Source v2 — CLI sin dependencias
 * (`init`, `extract`, `sync-landing`, `generate`, `audit`)
 *
 * Fuente única de verdad conectada con `toolkit.config.json` y `landing-design-guardian`.
 * Contrato: docs/arquitectura/CAPA_DE_DISENO.md (sub-capa D2) — copia en references/design-layer-contract.md.
 *
 * Novedades v2 (claro + oscuro):
 * - extract: separa los tokens por esquema (claro / oscuro / sin esquema) leyendo `:root`, `.dark`,
 *   `[data-theme="dark"]`, `@media (prefers-color-scheme: dark)`, `:host-context(.dark)`, el `darkModeSelector`
 *   de PrimeNG y el `darkMode` de Tailwind. Escribe `docs/diseno/01-extraccion/extracted-tokens.json`.
 *   Con `--merge` vuelca los tokens canónicos a `schemes.<esquema>.semantic` de design-tokens.json.
 * - generate: `:root` (claro) + bloque oscuro (`themeStrategy.darkSelector` o `@media`) con HSL y `-hex`.
 * - audit `--scheme light|dark|all`: contraste WCAG 2.2 AA por esquema, paridad de tokens entre esquemas,
 *   tokens que no cambian con el tema y colores fijos en componentes.
 *
 * Uso:
 *   node scripts/tokens-cli.mjs init         [--dir <ruta>] [--name "Mi Proyecto"] [--schemes light,dark]
 *   node scripts/tokens-cli.mjs extract      [--dir <ruta>] [--json] [--merge] [--force] [--no-write]
 *   node scripts/tokens-cli.mjs sync-landing [--dir <ruta>] [--json]
 *   node scripts/tokens-cli.mjs generate     [--dir <ruta>]
 *   node scripts/tokens-cli.mjs audit        [--dir <ruta>] [--scheme light|dark|all] [--strict] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  CANONICAL_TOKENS, CONTRAST_PAIRS, canonicalName, contrastRatio, hexToHslString,
  normalizeToHex, resolveSemanticMap, buildScheme,
} from './color-core.mjs';

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.angular', '.nuxt', 'coverage']);
const today = () => new Date().toISOString().slice(0, 10);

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

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

/* -------------------- Resolución automática vía toolkit.config.json -------------------- */

function resolveDesignPaths(root) {
  const tkConfig = readJsonSafe(path.join(root, 'toolkit.config.json'));
  const d = tkConfig?.design || {};

  const configuredTokens = d.tokens_file ? path.join(root, d.tokens_file) : null;
  const docsTokens = path.join(root, 'docs', 'diseno', 'design-tokens.json');
  const rootTokens = path.join(root, 'design-tokens.json');

  let tokensPath = configuredTokens || docsTokens;
  if (configuredTokens && fs.existsSync(configuredTokens)) tokensPath = configuredTokens;
  else if (fs.existsSync(docsTokens)) tokensPath = docsTokens;
  else if (fs.existsSync(rootTokens)) tokensPath = rootTokens;
  else if (!configuredTokens) tokensPath = docsTokens;

  const layerDir = path.join(root, d.layer_dir || path.join('docs', 'diseno'));
  const generatedCss = path.join(root, d.generated_css || path.join('docs', 'diseno', 'design-tokens.generated.css'));
  const docsMd = path.join(root, d.docs_md || path.join('docs', 'diseno', 'DESIGN_TOKENS.md'));
  const landingDir = path.join(root, d.landing_dir || path.join('.claude', 'landing-design'));

  return {
    tkConfig,
    tokensPath,
    layerDir,
    extractedJson: path.join(layerDir, '01-extraccion', 'extracted-tokens.json'),
    generatedCss,
    docsMd,
    landingDir,
    landingScope: path.join(landingDir, 'scope.json'),
    landingTokens: path.join(landingDir, 'TOKENS.json'),
    landingEvidenceDir: path.join(landingDir, 'evidence'),
    landingBridge: path.join(landingDir, 'tokens-bridge.json'),
    extraDarkSelectors: Array.isArray(d.dark_selectors) ? d.dark_selectors : [],
  };
}

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFiles(full, exts));
    else if (exts.some((ext) => e.name.endsWith(ext))) out.push(full);
  }
  return out;
}

/* -------------------- Puente con landing-design-guardian (Nivel A) -------------------- */

function readLandingGuardianData(paths) {
  const scope = readJsonSafe(paths.landingScope);
  const tokensJson = readJsonSafe(paths.landingTokens);
  const evidenceFiles = [];
  const rootVariables = {};
  const colorCounts = new Map();
  const loadedFonts = new Set();
  const capturedRoutes = new Set();

  if (fs.existsSync(paths.landingEvidenceDir)) {
    for (const f of fs.readdirSync(paths.landingEvidenceDir)) {
      if (!f.endsWith('.json') || f === 'manifest.json') continue;
      const full = path.join(paths.landingEvidenceDir, f);
      const data = readJsonSafe(full);
      if (!data) continue;
      evidenceFiles.push(f);
      if (data.requestedRoute) capturedRoutes.add(data.requestedRoute);

      if (data.rootVariables && typeof data.rootVariables === 'object') {
        for (const [k, v] of Object.entries(data.rootVariables)) {
          if (!rootVariables[k]) rootVariables[k] = String(v);
        }
      }
      if (Array.isArray(data.colorsObserved)) {
        for (const item of data.colorsObserved) {
          const hex = normalizeToHex(item?.value);
          if (!hex || hex.length !== 7) continue;
          colorCounts.set(hex, (colorCounts.get(hex) || 0) + (Number(item?.count) || 1));
        }
      }
      if (Array.isArray(data.loadedFonts)) {
        for (const font of data.loadedFonts) {
          if (font?.family && (!font.status || font.status === 'loaded')) {
            loadedFonts.add(String(font.family).replace(/^["']|["']$/g, ''));
          }
        }
      }
    }
  }

  const topObservedColors = [...colorCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([hex, count]) => ({ hex, count }));

  return {
    available: Boolean(scope || tokensJson || evidenceFiles.length > 0),
    hasScope: Boolean(scope),
    hasTokensJson: Boolean(tokensJson),
    evidenceFileCount: evidenceFiles.length,
    publicRoutes: scope?.publicRoutes || [...capturedRoutes],
    referenceRoute: scope?.referenceRoute || null,
    rootVariables,
    topObservedColors,
    loadedFonts: [...loadedFonts],
    tokensJson,
  };
}

/* -------------------- Subcomando: init -------------------- */

function cmdInit(root, projectName, schemesFlag, quiet = false) {
  const log = quiet ? () => {} : (...a) => console.log(...a);
  const paths = resolveDesignPaths(root);
  if (fs.existsSync(paths.tokensPath)) {
    log(`ℹ️  Ya existe ${path.relative(root, paths.tokensPath)}. No se sobrescribió.`);
    return;
  }
  const schemes = String(schemesFlag || 'light').split(',').map((s) => s.trim().toLowerCase())
    .filter((s) => s === 'light' || s === 'dark');
  if (!schemes.includes('light')) schemes.unshift('light');
  const landing = readLandingGuardianData(paths);
  const template = {
    schemaVersion: 2,
    project: projectName || paths.tkConfig?.project?.name || path.basename(root),
    updatedAt: today(),
    colorSchemes: schemes,
    themeStrategy: { mechanism: 'class', lightSelector: ':root', darkSelector: '.dark', storageKey: 'theme' },
    brand: {
      primary: '#1D4ED8',
      primaryDark: '#1E3A8A',
      primaryDeep: '#172554',
      primaryLight: '#3B82F6',
      secondary: '#F8FAFC',
      accent: '#0EA5E9',
      surface: '#FFFFFF',
      bodyBg: '#FFFFFF',
      foreground: '#0F172A',
      muted: '#F1F5F9',
      mutedForeground: '#475569',
      border: '#E2E8F0',
    },
    utilities: {
      success: '#16A34A',
      error: '#DC2626',
      warning: '#D97706',
      info: '#2563EB',
    },
    landingOverrides: {
      containerSelector: '.landing-page',
      primary: '#1D4ED8',
      accent: '#0EA5E9',
      publicRoutes: landing.publicRoutes || [],
      observedColors: landing.topObservedColors.slice(0, 8),
      loadedFonts: landing.loadedFonts,
    },
    typography: {
      sans: landing.loadedFonts[0] ? `${landing.loadedFonts[0]}, system-ui, sans-serif` : 'Inter, system-ui, sans-serif',
      heading: landing.loadedFonts[1] || landing.loadedFonts[0]
        ? `${landing.loadedFonts[1] || landing.loadedFonts[0]}, system-ui, sans-serif`
        : 'Plus Jakarta Sans, Inter, sans-serif',
      display: landing.loadedFonts[1] || landing.loadedFonts[0]
        ? `${landing.loadedFonts[1] || landing.loadedFonts[0]}, system-ui, sans-serif`
        : 'Plus Jakarta Sans, Inter, sans-serif',
    },
    geometry: {
      radius: '0.75rem',
      sidebarExpanded: '260px',
      sidebarCollapsed: '68px',
    },
    focus: {
      outlineWidth: '3px',
      outlineOffset: '3px',
      outlineColor: '#3B82F6',
    },
    schemes: {
      light: { origin: 'designed', semantic: {} },
      ...(schemes.includes('dark') ? { dark: { origin: 'pending', semantic: {} } } : {}),
    },
    observations: [],
  };
  writeJson(paths.tokensPath, template);
  log(`✅ Plantilla creada: ${path.relative(root, paths.tokensPath)} (esquemas: ${schemes.join(', ')})`);
  if (schemes.includes('dark')) {
    log('   🌙 El esquema oscuro queda vacío a propósito (no se inventan valores).');
    log('      Siguiente paso: `seed tema-oscuro proponer` (dark-theme-architect) o `extract --merge` si ya existe en el código.');
  }
  if (landing.evidenceFileCount > 0) {
    log(`   🔗 Se precargaron ${landing.topObservedColors.length} colores y ${landing.loadedFonts.length} fuentes desde .claude/landing-design/evidence/.`);
  }
}

/* -------------------- Parser CSS con contexto de selector -------------------- */

const DARK_SELECTOR_RE = /(?:\.(?:dark|dark-theme|theme-dark|app-dark|dark-mode|p-dark)(?![\w-])|\[data-(?:theme|mode|color-scheme|bs-theme)\s*=\s*["']?dark["']?\])/i;
const LIGHT_PART_RE = /^(?:html|:root|:host|body)?(?:\.(?:light|light-theme)(?![\w-])|\[data-(?:theme|mode|color-scheme|bs-theme)\s*=\s*["']?light["']?\])?$/i;
const isLightSelector = (sel) => sel.split(',').every((p) => p.trim() && LIGHT_PART_RE.test(p.trim()));
const COLOR_PROPS = /^(color|background|background-color|border|border-(?:top|right|bottom|left)(?:-color)?|border-color|outline|outline-color|fill|stroke|box-shadow|text-shadow|caret-color|accent-color)$/i;
const COLOR_LITERAL = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\)/i;

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Recorre CSS/SCSS y devuelve declaraciones con su pila de selectores y línea. */
function parseCssDeclarations(text) {
  const out = [];
  const stack = [];
  let buf = '';
  let line = 1;
  let bufStartLine = 1;
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n') line += 1;
    if (quote) {
      buf += ch;
      if (ch === quote && text[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; buf += ch; continue; }
    if (ch === '{') {
      // Interpolación SCSS #{...}: se conserva como texto
      if (text[i - 1] === '#') { buf += ch; continue; }
      stack.push(buf.trim());
      buf = '';
      bufStartLine = line;
      continue;
    }
    if (ch === '}') {
      if (buf.includes('#{') && !buf.includes('}')) { buf += ch; continue; }
      const decl = buf.trim();
      if (decl) out.push(...splitDecl(decl, stack, bufStartLine));
      stack.pop();
      buf = '';
      bufStartLine = line;
      continue;
    }
    if (ch === ';') {
      const decl = buf.trim();
      if (decl) out.push(...splitDecl(decl, stack, bufStartLine));
      buf = '';
      bufStartLine = line;
      continue;
    }
    if (!buf.trim() && ch.trim()) bufStartLine = line;
    buf += ch;
  }
  return out;
}

function splitDecl(decl, stack, line) {
  const m = decl.match(/^([\w-]+)\s*:\s*([\s\S]+)$/);
  if (!m || stack.length === 0) return [];
  return [{ prop: m[1].trim(), value: m[2].trim().replace(/\s+/g, ' '), stack: [...stack], line }];
}

function classifyContext(stack, darkRe) {
  const joined = stack.join(' ');
  if (/prefers-color-scheme\s*:\s*dark/i.test(joined)) return { scheme: 'dark', via: 'media' };
  for (const sel of stack) {
    if (darkRe.test(sel)) {
      const isAttr = /\[data-/i.test(sel);
      return { scheme: 'dark', via: isAttr ? 'data-attribute' : 'class' };
    }
  }
  if (/prefers-color-scheme\s*:\s*light/i.test(joined)) return { scheme: 'light', via: 'media' };
  if (stack.every((sel) => sel.startsWith('@') || isLightSelector(sel))) return { scheme: 'light', via: 'root' };
  return { scheme: 'unscoped', via: 'component' };
}

/* -------------------- Detección del mecanismo de tema (JS/TS/config) -------------------- */

function detectThemeMechanism(root, codeFiles) {
  const toggleFiles = [];
  const primePresetFiles = [];
  const extraSelectors = new Set();
  let primeDarkModeSelector = null;
  let tailwindDarkMode = null;
  let storageKey = null;

  for (const f of codeFiles) {
    const rel = path.relative(root, f);
    if (/\.(spec|test)\./i.test(rel)) continue;
    const txt = fs.readFileSync(f, 'utf8');
    if (!/dark|theme|colorScheme/i.test(txt)) continue;
    const lines = txt.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const prime = ln.match(/darkModeSelector\s*:\s*['"`]([^'"`]+)['"`]/);
      if (prime) {
        primeDarkModeSelector = prime[1];
        if (prime[1] !== 'system' && prime[1] !== 'none') extraSelectors.add(prime[1]);
        toggleFiles.push({ file: rel, line: i + 1, evidence: prime[0].trim() });
      }
      if (/definePreset\s*\(|updatePreset\s*\(|colorScheme\s*:\s*\{/.test(ln)) {
        if (!primePresetFiles.includes(rel)) primePresetFiles.push(rel);
      }
      const cls = ln.match(/classList\.(?:toggle|add|remove)\(\s*['"`]([\w-]*dark[\w-]*)['"`]/i);
      if (cls) {
        extraSelectors.add(`.${cls[1]}`);
        toggleFiles.push({ file: rel, line: i + 1, evidence: cls[0].trim() });
      }
      const attr = ln.match(/setAttribute\(\s*['"`](data-[\w-]+)['"`]\s*,/);
      if (attr && /theme|mode|scheme/i.test(attr[1])) {
        extraSelectors.add(`[${attr[1]}="dark"]`);
        toggleFiles.push({ file: rel, line: i + 1, evidence: attr[0].trim() });
      }
      const nextThemes = ln.match(/<ThemeProvider[^>]*attribute\s*=\s*["'{]+([\w-]+)/);
      if (nextThemes) {
        if (nextThemes[1] !== 'class') extraSelectors.add(`[${nextThemes[1]}="dark"]`);
        toggleFiles.push({ file: rel, line: i + 1, evidence: nextThemes[0].trim() });
      }
      const tw = ln.match(/darkMode\s*:\s*(\[[^\]]*\]|['"`][\w-]+['"`])/);
      if (tw && /tailwind\.config/.test(rel)) {
        tailwindDarkMode = tw[1].replace(/['"`]/g, '');
        const custom = tw[1].match(/['"`]((?:\.|\[)[^'"`]+)['"`]/);
        if (custom) extraSelectors.add(custom[1]);
      }
      const key = ln.match(/localStorage\.(?:getItem|setItem)\(\s*['"`]([\w-]*(?:theme|mode|scheme)[\w-]*)['"`]/i);
      if (key && !storageKey) storageKey = key[1];
    }
  }
  return { toggleFiles: toggleFiles.slice(0, 30), primePresetFiles, primeDarkModeSelector, tailwindDarkMode, storageKey, extraSelectors: [...extraSelectors] };
}

/* -------------------- Subcomando: extract -------------------- */

function resolveVar(value, schemeVars, lightVars, unscopedVars, depth = 0) {
  if (depth > 5) return null;
  const m = String(value).match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
  if (!m) return normalizeToHex(value);
  const target = schemeVars[m[1]] || lightVars[m[1]] || unscopedVars[m[1]];
  if (target) return resolveVar(target.value, schemeVars, lightVars, unscopedVars, depth + 1);
  return m[2] ? resolveVar(m[2].trim(), schemeVars, lightVars, unscopedVars, depth + 1) : null;
}

function extractFromProject(root) {
  const paths = resolveDesignPaths(root);
  const cssFiles = walkFiles(root, ['.css', '.scss']);
  const codeFiles = walkFiles(root, ['.tsx', '.jsx', '.ts', '.js', '.mjs', '.cjs', '.html', '.vue', '.svelte']);
  const theme = detectThemeMechanism(root, codeFiles);

  const darkSelectorsUser = [...paths.extraDarkSelectors, ...theme.extraSelectors];
  const darkRe = darkSelectorsUser.length
    ? new RegExp(`${DARK_SELECTOR_RE.source}|${darkSelectorsUser.map(escapeRe).join('|')}`, 'i')
    : DARK_SELECTOR_RE;

  const cssVars = {};
  const duplicates = [];
  const schemesRaw = { light: {}, dark: {}, unscoped: {} };
  const darkVia = new Set();
  const darkSelectorsFound = new Set();
  const lightSelectorsFound = new Set();
  const themeFixedColors = [];
  const styleFiles = [];

  for (const f of cssFiles) {
    const rel = path.relative(root, f);
    if (rel.endsWith('design-tokens.generated.css')) continue;
    const txt = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
      .replace(/(^|[^:])\/\/[^\n]*/g, (m, p) => p + ' '.repeat(m.length - p.length));
    const decls = parseCssDeclarations(txt);
    const seenInContext = new Map();
    let fileVarCount = 0;
    let hasDarkBlock = false;
    for (const d of decls) {
      const ctx = classifyContext(d.stack, darkRe);
      if (d.prop.startsWith('--')) {
        fileVarCount += 1;
        const ctxKey = `${d.stack.join(' » ')}|${d.prop}`;
        if (seenInContext.has(ctxKey)) {
          duplicates.push({ file: rel, line: d.line, token: d.prop, firstLine: seenInContext.get(ctxKey), value: d.value });
        } else {
          seenInContext.set(ctxKey, d.line);
        }
        const entry = { value: d.value, file: rel, line: d.line, selector: d.stack.join(' » ') };
        schemesRaw[ctx.scheme][d.prop] = entry;
        if (ctx.scheme !== 'dark') cssVars[d.prop] = entry;
        if (ctx.scheme === 'dark') {
          hasDarkBlock = true;
          darkVia.add(ctx.via);
          darkSelectorsFound.add(d.stack.filter((s) => !s.startsWith('@') || /prefers-color-scheme/.test(s)).join(' '));
        } else if (ctx.scheme === 'light') {
          lightSelectorsFound.add(d.stack.join(' '));
        }
      } else if (COLOR_PROPS.test(d.prop) && COLOR_LITERAL.test(d.value) && ctx.scheme !== 'dark' && !/var\(--/.test(d.value)) {
        themeFixedColors.push({ file: rel, line: d.line, prop: d.prop, value: d.value, selector: d.stack[d.stack.length - 1] });
      }
    }
    styleFiles.push({ file: rel, cssVarCount: fileVarCount, hasDarkBlock });
  }

  // Resolución por esquema (var() → hex) y mapeo a nombres canónicos
  const resolved = { light: {}, dark: {} };
  for (const scheme of ['light', 'dark']) {
    for (const [name, entry] of Object.entries(schemesRaw[scheme])) {
      const hex = resolveVar(entry.value, schemesRaw[scheme], schemesRaw.light, schemesRaw.unscoped);
      entry.hex = hex;
      entry.canonical = canonicalName(name);
      if (hex) resolved[scheme][name] = hex;
    }
  }
  // Un token claro definido como var(--x) cambia solo en oscuro si --x tiene valor oscuro
  for (const [name, entry] of Object.entries(schemesRaw.light)) {
    if (schemesRaw.dark[name] || !Object.keys(schemesRaw.dark).length) continue;
    const m = String(entry.value).match(/^var\(\s*(--[\w-]+)/);
    if (!m || !schemesRaw.dark[m[1]]) continue;
    const hex = resolveVar(entry.value, schemesRaw.dark, schemesRaw.light, schemesRaw.unscoped);
    schemesRaw.dark[name] = { ...entry, hex, canonical: canonicalName(name), inheritedViaVar: m[1] };
    if (hex) resolved.dark[name] = hex;
  }
  const lightNames = Object.keys(schemesRaw.light);
  const darkNames = Object.keys(schemesRaw.dark);
  const parity = {
    missingInDark: darkNames.length ? lightNames.filter((n) => resolved.light[n] && !schemesRaw.dark[n]) : [],
    missingInLight: darkNames.filter((n) => !schemesRaw.light[n]),
    unchanged: darkNames.filter((n) => resolved.light[n] && resolved.dark[n] && resolved.light[n] === resolved.dark[n]),
  };

  const viaList = [...darkVia];
  if (theme.primeDarkModeSelector && !viaList.length) viaList.push('prime-preset');
  const mechanism = viaList.length === 0 ? (theme.primePresetFiles.length ? 'prime-preset' : 'none')
    : viaList.length === 1 ? viaList[0] : 'mixed';

  const hardcodedHexInComponents = [];
  const tailwindFixedNeutrals = [];
  const HARDCODED_TW = /\b(?:text|bg|border|from|via|to|ring|fill|stroke)-\[#[0-9a-f]{3,8}\]/gi;
  const FIXED_TW = /(?<![\w:-])(?:bg|text|border)-(?:white|black|(?:slate|gray|zinc|neutral|stone)-\d{2,3})(?![\w-])/g;
  for (const f of codeFiles) {
    const rel = path.relative(root, f);
    if (/\.(spec|test)\./i.test(rel) || !/\.(tsx|jsx|html|vue|svelte)$/.test(rel)) continue;
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const matches = lines[i].match(HARDCODED_TW);
      if (matches) hardcodedHexInComponents.push({ file: rel, line: i + 1, matches: [...new Set(matches)] });
      const fixed = lines[i].match(FIXED_TW);
      if (fixed && !/\bdark:/.test(lines[i])) tailwindFixedNeutrals.push({ file: rel, line: i + 1, matches: [...new Set(fixed)] });
    }
  }

  const landing = readLandingGuardianData(paths);
  const computedDivergences = [];
  for (const [varName, computedVal] of Object.entries(landing.rootVariables)) {
    if (cssVars[varName] && cssVars[varName].value.toLowerCase() !== computedVal.toLowerCase()) {
      computedDivergences.push({ token: varName, declared: cssVars[varName].value, computed: computedVal, file: cssVars[varName].file });
    }
  }

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    tokensFile: path.relative(root, paths.tokensPath),
    scannedCssFiles: cssFiles.length,
    scannedCodeFiles: codeFiles.length,
    totalCssVariables: Object.keys(cssVars).length,
    theme: {
      mechanism,
      darkSelectors: [...darkSelectorsFound].filter(Boolean),
      lightSelectors: [...lightSelectorsFound].filter(Boolean).slice(0, 10),
      toggleFiles: theme.toggleFiles,
      storageKey: theme.storageKey,
      tailwindDarkMode: theme.tailwindDarkMode,
      primeDarkModeSelector: theme.primeDarkModeSelector,
      primePresetFiles: theme.primePresetFiles,
    },
    schemes: { light: schemesRaw.light, dark: schemesRaw.dark },
    unscoped: schemesRaw.unscoped,
    counts: { light: lightNames.length, dark: darkNames.length, unscoped: Object.keys(schemesRaw.unscoped).length },
    parity,
    styleFiles,
    duplicateDeclarations: duplicates,
    hardcodedHexInComponents,
    themeFixedColors,
    tailwindFixedNeutrals,
    variables: cssVars,
    landingGuardian: {
      available: landing.available,
      evidenceFileCount: landing.evidenceFileCount,
      publicRoutes: landing.publicRoutes,
      topObservedColors: landing.topObservedColors,
      loadedFonts: landing.loadedFonts,
      rootVariablesCount: Object.keys(landing.rootVariables).length,
      computedDivergences,
    },
  };
}

function suggestThemeStrategy(data) {
  const sel = data.theme.darkSelectors.find((s) => s && !s.startsWith('@media'));
  const m = data.theme.mechanism;
  if (m === 'media') return { mechanism: 'media', lightSelector: ':root', darkSelector: '@media (prefers-color-scheme: dark)', storageKey: data.theme.storageKey };
  const darkSelector = data.theme.primeDarkModeSelector && data.theme.primeDarkModeSelector !== 'system'
    ? data.theme.primeDarkModeSelector
    : (sel ? sel.replace(/^(:root|html)\s*/, '').trim() || sel : '.dark');
  return {
    mechanism: m === 'none' ? 'class' : m,
    lightSelector: ':root',
    darkSelector: darkSelector.split(' » ').pop(),
    storageKey: data.theme.storageKey,
  };
}

function mergeIntoTokens(root, data, force, quiet = false) {
  const paths = resolveDesignPaths(root);
  const createdNow = !fs.existsSync(paths.tokensPath);
  if (createdNow) cmdInit(root, null, data.counts.dark ? 'light,dark' : 'light', quiet);
  const t = JSON.parse(fs.readFileSync(paths.tokensPath, 'utf8'));
  if (createdNow) {
    // La plantilla trae valores de ejemplo: se sustituyen por los reales del tema claro extraído
    const lightHex = {};
    for (const e of Object.values(data.schemes.light)) if (e.canonical && e.hex && !lightHex[e.canonical]) lightHex[e.canonical] = e.hex;
    const map = { primary: 'primary', primaryDark: 'primary-hover', secondary: 'secondary', accent: 'accent', surface: 'card',
      bodyBg: 'background', foreground: 'foreground', muted: 'muted', mutedForeground: 'muted-foreground', border: 'border' };
    for (const [k, canon] of Object.entries(map)) if (lightHex[canon]) t.brand[k] = lightHex[canon];
    if (!lightHex.card && lightHex.background) t.brand.surface = lightHex.background;
    const umap = { success: 'success', error: 'destructive', warning: 'warning', info: 'info' };
    for (const [k, canon] of Object.entries(umap)) if (lightHex[canon]) t.utilities[k] = lightHex[canon];
    if (lightHex.primary) { t.landingOverrides.primary = lightHex.primary; t.focus.outlineColor = lightHex.ring || lightHex.primary; }
  }
  t.schemaVersion = 2;
  t.schemes = t.schemes || {};
  const report = {};
  for (const scheme of ['light', 'dark']) {
    const entries = Object.entries(data.schemes[scheme]).filter(([, e]) => e.canonical && e.hex);
    if (!entries.length) continue;
    const current = t.schemes[scheme] || { origin: 'extracted', semantic: {} };
    if (current.origin === 'approved' && !force) {
      report[scheme] = { skipped: true, reason: 'origin=approved (usa --force para sobrescribir)' };
      continue;
    }
    // Re-extraer reemplaza lo extraído antes; sobre valores diseñados a mano solo rellena huecos.
    const replace = force || !current.origin || ['extracted', 'pending'].includes(current.origin)
      || !Object.keys(current.semantic || {}).length;
    const semantic = replace ? {} : { ...(current.semantic || {}) };
    const fresh = {};
    for (const [, e] of entries) {
      // Si hay `--primary` y `--color-primary`, gana el primero declarado
      if (!fresh[e.canonical]) fresh[e.canonical] = e.hex;
    }
    let added = 0;
    for (const [k, v] of Object.entries(fresh)) {
      if (!replace && semantic[k]) continue;
      semantic[k] = v;
      added += 1;
    }
    t.schemes[scheme] = { origin: replace ? 'extracted' : current.origin, extractedAt: today(), semantic };
    report[scheme] = { tokens: added };
  }
  const schemes = new Set(t.colorSchemes || ['light']);
  if (t.schemes.dark && Object.keys(t.schemes.dark.semantic || {}).length) schemes.add('dark');
  t.colorSchemes = ['light', 'dark'].filter((s) => schemes.has(s));
  if (!t.themeStrategy || force) t.themeStrategy = suggestThemeStrategy(data);
  t.updatedAt = today();
  writeJson(paths.tokensPath, t);
  return { tokensFile: path.relative(root, paths.tokensPath), report, themeStrategy: t.themeStrategy };
}

function cmdExtract(root, flags) {
  const data = extractFromProject(root);
  const paths = resolveDesignPaths(root);
  const write = !flags['no-write'];
  if (write) {
    const { variables, ...persisted } = data;
    writeJson(paths.extractedJson, persisted);
  }
  const merged = flags.merge ? mergeIntoTokens(root, data, Boolean(flags.force), Boolean(flags.json)) : null;

  if (flags.json) {
    console.log(JSON.stringify({ ...data, merged }, null, 2));
    return;
  }
  console.log(`=== Extracción de Tokens Visuales (claro + oscuro): ${root} ===`);
  console.log(`Fuente configurada: ${data.tokensFile}`);
  console.log(`Archivos CSS/SCSS: ${data.scannedCssFiles} · Variables CSS (claro/sin esquema): ${data.totalCssVariables}`);
  console.log(`\n🎛️  Mecanismo de tema: ${data.theme.mechanism}`);
  if (data.theme.darkSelectors.length) console.log(`   Selectores oscuros: ${data.theme.darkSelectors.slice(0, 5).join(' | ')}`);
  if (data.theme.tailwindDarkMode) console.log(`   Tailwind darkMode: ${data.theme.tailwindDarkMode}`);
  if (data.theme.primeDarkModeSelector) console.log(`   PrimeNG darkModeSelector: ${data.theme.primeDarkModeSelector}`);
  if (data.theme.primePresetFiles.length) {
    console.log(`   ⚠️  Preset Prime en TS (${data.theme.primePresetFiles.join(', ')}): sus colores no se leen de CSS; revísalos con dark-theme-architect.`);
  }
  for (const tf of data.theme.toggleFiles.slice(0, 5)) console.log(`   Interruptor: ${tf.file}:${tf.line} → ${tf.evidence}`);
  console.log(`\n☀️  Tokens tema claro: ${data.counts.light} · 🌙 Tokens tema oscuro: ${data.counts.dark} · Sin esquema (componentes): ${data.counts.unscoped}`);
  if (data.counts.dark === 0) {
    console.log('   ℹ️  No se encontró ningún bloque de tema oscuro en CSS/SCSS.');
  } else {
    console.log(`   Faltan en oscuro: ${data.parity.missingInDark.length} · Solo en oscuro: ${data.parity.missingInLight.length} · Iguales en ambos: ${data.parity.unchanged.length}`);
    for (const n of data.parity.missingInDark.slice(0, 8)) console.log(`     – ${n} (sin valor oscuro)`);
  }
  console.log(`\nVariables duplicadas en el mismo bloque: ${data.duplicateDeclarations.length}`);
  for (const d of data.duplicateDeclarations.slice(0, 10)) console.log(`  ⚠️  ${d.file}:${d.line} ${d.token} (primera vez en línea ${d.firstLine})`);
  console.log(`Hex sueltos en clases Tailwind de componentes: ${data.hardcodedHexInComponents.length}`);
  for (const h of data.hardcodedHexInComponents.slice(0, 10)) console.log(`  ⚠️  ${h.file}:${h.line} → ${h.matches.join(', ')}`);
  console.log(`Colores fijos en CSS (no cambian con el tema): ${data.themeFixedColors.length}`);
  for (const c of data.themeFixedColors.slice(0, 10)) console.log(`  ⚠️  ${c.file}:${c.line} ${c.prop}: ${c.value}`);
  if (data.landingGuardian.available) {
    console.log(`\n🔗 Evidencia Landing Design Guardian (Nivel A):`);
    console.log(`   Archivos de evidencia: ${data.landingGuardian.evidenceFileCount} · Rutas públicas: ${data.landingGuardian.publicRoutes.join(', ') || '(ninguna)'}`);
    console.log(`   Fuentes cargadas: ${data.landingGuardian.loadedFonts.join(', ') || '(ninguna)'}`);
    if (data.landingGuardian.topObservedColors.length) {
      const preview = data.landingGuardian.topObservedColors.slice(0, 6).map((c) => `${c.hex}(${c.count})`).join(', ');
      console.log(`   Colores computados más frecuentes: ${preview}`);
    }
    if (data.landingGuardian.computedDivergences.length) {
      console.log(`   ⚠️  Divergencias CSS declarado vs computed: ${data.landingGuardian.computedDivergences.length}`);
    }
  }
  if (write) console.log(`\n📄 Evidencia por esquema: ${path.relative(root, paths.extractedJson)}`);
  if (merged) {
    console.log(`🧩 Volcado a ${merged.tokensFile}: ${JSON.stringify(merged.report)}`);
    console.log(`   themeStrategy: ${merged.themeStrategy.mechanism} · oscuro = ${merged.themeStrategy.darkSelector}`);
  } else {
    console.log('   (Usa --merge para llevar los tokens canónicos a design-tokens.json → schemes.light / schemes.dark)');
  }
}

/* -------------------- Subcomando: sync-landing -------------------- */

function cmdSyncLanding(root, asJson) {
  const paths = resolveDesignPaths(root);
  const landing = readLandingGuardianData(paths);
  if (!landing.available) {
    console.error('❌ No se encontró .claude/landing-design/ (scope.json, TOKENS.json o evidence/*.json).');
    console.error('   Ejecuta primero /landing-recopilar o capture-landing.mjs.');
    process.exit(2);
  }
  if (!fs.existsSync(paths.tokensPath)) {
    cmdInit(root, null, 'light', asJson);
  }

  const t = JSON.parse(fs.readFileSync(paths.tokensPath, 'utf8'));
  const prevLanding = t.landingOverrides || {};

  const chromatic = landing.topObservedColors.filter((c) => !['#FFFFFF', '#000000', '#FAFAFA', '#F5F5F5', '#111111', '#202020'].includes(c.hex));
  const tokensFromJsonPrimary = normalizeToHex(landing.tokensJson?.colors?.primary || landing.tokensJson?.brand?.primary);
  const tokensFromJsonAccent = normalizeToHex(landing.tokensJson?.colors?.accent || landing.tokensJson?.brand?.accent);

  t.landingOverrides = {
    ...prevLanding,
    containerSelector: prevLanding.containerSelector || '.landing-page',
    primary: tokensFromJsonPrimary || prevLanding.primary || chromatic[0]?.hex || t.brand?.primary,
    accent: tokensFromJsonAccent || prevLanding.accent || chromatic[1]?.hex || t.brand?.accent,
    publicRoutes: landing.publicRoutes,
    referenceRoute: landing.referenceRoute,
    observedColors: landing.topObservedColors.slice(0, 10),
    loadedFonts: landing.loadedFonts,
    computedRootVariables: landing.rootVariables,
    syncedFromLandingAt: today(),
  };
  t.updatedAt = today();

  writeJson(paths.tokensPath, t);

  const summary = {
    tokensFile: path.relative(root, paths.tokensPath),
    evidenceFileCount: landing.evidenceFileCount,
    publicRoutes: landing.publicRoutes,
    observedColorsImported: t.landingOverrides.observedColors.length,
    loadedFontsImported: t.landingOverrides.loadedFonts.length,
    computedRootVariablesImported: Object.keys(landing.rootVariables).length,
    internalBrandUntouched: true,
  };

  if (asJson) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(`✅ Sincronizado landing → ${summary.tokensFile} (sin contaminar paleta interna):`);
    console.log(`   • Colores computados importados: ${summary.observedColorsImported}`);
    console.log(`   • Fuentes cargadas: ${summary.loadedFontsImported}`);
    console.log(`   • Variables :root computadas: ${summary.computedRootVariablesImported}`);
  }
}

function darkWrapper(t) {
  const ts = t.themeStrategy || {};
  if (ts.mechanism === 'media' || /prefers-color-scheme/.test(ts.darkSelector || '')) {
    return { open: '@media (prefers-color-scheme: dark) {\n  :root {', close: '  }\n}', indent: '    ', scope: ':root' };
  }
  const sel = ts.darkSelector || '.dark';
  return { open: `${sel} {`, close: '}', indent: '  ', scope: sel };
}

function semanticCssLines(tokens, indent) {
  const lines = [];
  for (const name of CANONICAL_TOKENS) {
    const hex = tokens[name];
    if (!hex) continue;
    lines.push(`${indent}--${name}: ${hexToHslString(hex)};`);
    lines.push(`${indent}--${name}-hex: ${hex};`);
  }
  return lines;
}

/* -------------------- Subcomando: generate -------------------- */

function cmdGenerate(root) {
  const paths = resolveDesignPaths(root);
  if (!fs.existsSync(paths.tokensPath)) {
    console.error(`❌ No existe ${path.relative(root, paths.tokensPath)}. Ejecuta "init" primero.`);
    process.exit(2);
  }
  const t = JSON.parse(fs.readFileSync(paths.tokensPath, 'utf8'));
  const b = t.brand || {};
  const u = t.utilities || {};
  const g = t.geometry || {};
  const f = t.focus || {};
  const l = t.landingOverrides || {};
  const schemesWanted = t.colorSchemes || ['light'];
  const light = buildScheme(t, 'light');
  const dark = buildScheme(t, 'dark');
  const emitDark = schemesWanted.includes('dark') && Object.keys(dark.tokens).length > 0;
  const warnings = [...light.errors.map((e) => `claro → ${e}`), ...dark.errors.map((e) => `oscuro → ${e}`)];
  if (schemesWanted.includes('dark') && !emitDark) {
    warnings.push('colorSchemes incluye "dark" pero schemes.dark no tiene tokens: no se generó bloque oscuro (ejecuta `seed tema-oscuro proponer`).');
  }
  const L = light.tokens;
  const D = dark.tokens;
  const wrap = darkWrapper(t);

  const cssOut = [
    `/* Generado automáticamente desde ${path.relative(root, paths.tokensPath)} (${t.project || 'proyecto'}) — NO editar a mano */`,
    `/* Esquemas: ${schemesWanted.join(', ')}${emitDark ? ` · oscuro en ${wrap.scope === ':root' ? '@media (prefers-color-scheme: dark)' : wrap.scope}` : ''} */`,
    ':root {',
    `  color-scheme: ${emitDark && wrap.scope === ':root' ? 'light dark' : 'light'};`,
    `  /* Identidad de marca */`,
    `  --brand-primary: ${b.primary};`,
    `  --brand-primary-dark: ${b.primaryDark || b.primary};`,
    `  --brand-primary-deep: ${b.primaryDeep || b.primaryDark || b.primary};`,
    `  --brand-primary-light: ${b.primaryLight || b.primary};`,
    `  --brand-secondary: ${b.secondary};`,
    `  --brand-accent: ${b.accent};`,
    `  --brand-surface: ${b.surface};`,
    `  --brand-body-bg: ${b.bodyBg || b.surface};`,
    '',
    `  /* Utilidades de estado */`,
    `  --utility-success: ${u.success};`,
    `  --utility-error: ${u.error};`,
    `  --utility-warning: ${u.warning};`,
    `  --utility-info: ${u.info};`,
    '',
    `  /* Tokens semánticos — tema claro (HSL para shadcn/ui + Tailwind, y -hex) */`,
    ...semanticCssLines(L, '  '),
    `  --radius: ${g.radius || '0.75rem'};`,
    '',
    `  /* Enterprise Sidebar */`,
    `  --sidebar-width-expanded: ${g.sidebarExpanded || '260px'};`,
    `  --sidebar-width-collapsed: ${g.sidebarCollapsed || '68px'};`,
    `  --sidebar-active-text: var(--brand-primary);`,
    `  --sidebar-active-bar: var(--brand-primary);`,
    '',
    `  /* Foco global */`,
    `  --focus-outline-width: ${f.outlineWidth || '3px'};`,
    `  --focus-outline-offset: ${f.outlineOffset || '3px'};`,
    `  --focus-outline-color: ${f.outlineColor || b.primaryLight || b.primary};`,
    '}',
    '',
  ];

  if (emitDark) {
    const ind = wrap.indent;
    cssOut.push(
      `/* Tema oscuro (${dark.origin}) — themeStrategy: ${(t.themeStrategy || {}).mechanism || 'class'} */`,
      wrap.open,
      `${ind}color-scheme: dark;`,
      ...(D.primary ? [`${ind}--brand-primary: ${D.primary};`] : []),
      ...(D['primary-hover'] ? [`${ind}--brand-primary-dark: ${D['primary-hover']};`] : []),
      ...(D.accent ? [`${ind}--brand-accent: ${D.accent};`] : []),
      ...(D['surface-0'] || D.card ? [`${ind}--brand-surface: ${D['surface-0'] || D.card};`] : []),
      ...(D.background ? [`${ind}--brand-body-bg: ${D.background};`] : []),
      ...(D.success ? [`${ind}--utility-success: ${D.success};`] : []),
      ...(D.destructive ? [`${ind}--utility-error: ${D.destructive};`] : []),
      ...(D.warning ? [`${ind}--utility-warning: ${D.warning};`] : []),
      ...(D.info ? [`${ind}--utility-info: ${D.info};`] : []),
      ...semanticCssLines(D, ind),
      ...(D.ring ? [`${ind}--focus-outline-color: ${D.ring};`] : []),
      wrap.close,
      '',
    );
  }

  cssOut.push(
    `/* Puente automático para motion-design-engineer (MDES) */`,
    `.mdes[data-motion-theme="brand"] {`,
    `  --motion-primary: ${b.primary};`,
    `  --motion-secondary: ${b.secondary};`,
    `  --motion-accent: ${b.accent};`,
    `  --motion-danger: ${u.error};`,
    `  --motion-surface: ${b.surface};`,
    `  --motion-stroke: ${b.primaryDeep || b.primaryDark || b.primary};`,
    '}',
    '',
  );
  if (emitDark) {
    const mdesSel = wrap.scope === ':root' ? '.mdes[data-motion-theme="brand"]' : `${wrap.scope} .mdes[data-motion-theme="brand"]`;
    const mdesBody = [
      ...(D.primary ? [`--motion-primary: ${D.primary};`] : []),
      ...(D.secondary ? [`--motion-secondary: ${D.secondary};`] : []),
      ...(D.accent ? [`--motion-accent: ${D.accent};`] : []),
      ...(D.destructive ? [`--motion-danger: ${D.destructive};`] : []),
      ...(D['surface-1'] || D.card ? [`--motion-surface: ${D['surface-1'] || D.card};`] : []),
      ...(D['border-strong'] || D.foreground ? [`--motion-stroke: ${D['border-strong'] || D.foreground};`] : []),
    ];
    if (mdesBody.length) {
      if (wrap.scope === ':root') cssOut.push('@media (prefers-color-scheme: dark) {', `  ${mdesSel} {`, ...mdesBody.map((x) => `    ${x}`), '  }', '}', '');
      else cssOut.push(`${mdesSel} {`, ...mdesBody.map((x) => `  ${x}`), '}', '');
    }
  }
  if (l.containerSelector) {
    cssOut.push(
      `/* Overrides aislados del portal público / landing */`,
      `${l.containerSelector} {`,
      `  --brand-primary: ${l.primary || b.primary};`,
      `  --brand-accent: ${l.accent || b.accent};`,
      '}',
      '',
    );
  }

  fs.mkdirSync(path.dirname(paths.generatedCss), { recursive: true });
  fs.writeFileSync(paths.generatedCss, cssOut.join('\n'), 'utf8');

  const hslPrimary = hexToHslString(b.primary);
  const schemeRows = CANONICAL_TOKENS.filter((n) => L[n] || D[n]).map((n) => {
    const cell = (hex) => (hex ? `\`${hex}\` · \`${hexToHslString(hex)}\`` : '—');
    return `| \`${n}\` | ${cell(L[n])} | ${emitDark ? cell(D[n]) : '—'} |`;
  });
  const mdLines = [
    `# Datos de diseño — ${t.project || 'Proyecto'}`,
    '',
    `Fuente única de verdad generada desde \`${path.relative(root, paths.tokensPath)}\`. Fecha: ${t.updatedAt || today()}. Esquemas: ${schemesWanted.join(', ')}.`,
    '',
    '## 1. Identidad de marca (sistema interno)',
    '| Rol | Hex | HSL (shadcn/ui) |',
    '| :--- | :---: | :---: |',
    `| Primario | \`${b.primary}\` | \`${hslPrimary}\` |`,
    `| Primario oscuro | \`${b.primaryDark || b.primary}\` | \`${hexToHslString(b.primaryDark || b.primary)}\` |`,
    `| Acento | \`${b.accent}\` | \`${hexToHslString(b.accent)}\` |`,
    `| Superficie | \`${b.surface}\` | \`${hexToHslString(b.surface)}\` |`,
    `| Texto base | \`${b.foreground}\` | \`${hexToHslString(b.foreground)}\` |`,
    '',
    '## 2. Estados y utilidades',
    `| Estado | Hex |`,
    `| :--- | :---: |`,
    `| Éxito | \`${u.success}\` |`,
    `| Error | \`${u.error}\` |`,
    `| Advertencia | \`${u.warning}\` |`,
    `| Información | \`${u.info}\` |`,
    '',
    '## 3. Tokens semánticos por esquema (claro / oscuro)',
    `Origen claro: \`${light.origin}\` · Origen oscuro: \`${emitDark ? dark.origin : 'sin definir'}\` · Selector oscuro: \`${emitDark ? wrap.scope : '—'}\``,
    '',
    '| Token | Claro (hex · HSL) | Oscuro (hex · HSL) |',
    '| :--- | :--- | :--- |',
    ...schemeRows,
    '',
    '## 4. Portal público / Landing (scope aislado)',
    `- **Selector aislado:** \`${l.containerSelector || '.landing-page'}\``,
    `- **Primario landing:** \`${l.primary || b.primary}\` · **Acento landing:** \`${l.accent || b.accent}\``,
    ...(Array.isArray(l.publicRoutes) && l.publicRoutes.length ? [`- **Rutas públicas:** ${l.publicRoutes.map((r) => `\`${r}\``).join(', ')}`] : []),
    ...(Array.isArray(l.loadedFonts) && l.loadedFonts.length ? [`- **Fuentes reales detectadas (Nivel A):** ${l.loadedFonts.map((fn) => `\`${fn}\``).join(', ')}`] : []),
    '',
    '## 5. Tipografía, geometría y accesibilidad',
    `- **Sans:** \`${t.typography?.sans || 'system-ui'}\``,
    `- **Heading:** \`${t.typography?.heading || 'system-ui'}\``,
    `- **Radio base:** \`${g.radius || '0.75rem'}\` · **Sidebar:** \`${g.sidebarExpanded || '260px'}\` / \`${g.sidebarCollapsed || '68px'}\``,
    `- **Foco global:** \`${f.outlineWidth || '3px'} solid ${f.outlineColor || b.primary}\` (offset \`${f.outlineOffset || '3px'}\`)`,
    '',
  ];
  fs.mkdirSync(path.dirname(paths.docsMd), { recursive: true });
  fs.writeFileSync(paths.docsMd, mdLines.join('\n'), 'utf8');

  if (fs.existsSync(paths.landingDir)) {
    const bridge = {
      sourceOfTruth: path.relative(root, paths.tokensPath),
      generatedCss: path.relative(root, paths.generatedCss),
      updatedAt: t.updatedAt || today(),
      landingOverrides: l,
      typography: t.typography || {},
      focus: f,
    };
    writeJson(paths.landingBridge, bridge);
  }

  console.log(`✅ Generados desde ${path.relative(root, paths.tokensPath)}:`);
  console.log(`   • ${path.relative(root, paths.generatedCss)} (claro${emitDark ? ` + oscuro en ${wrap.scope === ':root' ? '@media' : wrap.scope}` : ''})`);
  console.log(`   • ${path.relative(root, paths.docsMd)}`);
  if (fs.existsSync(paths.landingDir)) {
    console.log(`   • ${path.relative(root, paths.landingBridge)} (puente landing-design-guardian)`);
  }
  for (const w of warnings) console.warn(`   ⚠️  ${w}`);
}

/* -------------------- Subcomando: audit -------------------- */

const UNCHANGED_SENSITIVE = ['background', 'foreground', 'surface-0', 'surface-1', 'surface-2', 'card', 'card-foreground',
  'popover', 'popover-foreground', 'muted', 'muted-foreground', 'border', 'input', 'sidebar-bg', 'sidebar-foreground'];

function cmdAudit(root, flags) {
  const strict = Boolean(flags.strict);
  const asJson = Boolean(flags.json);
  const paths = resolveDesignPaths(root);
  const errors = [];
  const warnings = [];
  const contrastChecks = [];
  const skippedPairs = [];
  const parity = { missingInDark: [], unchanged: [] };
  let schemesAudited = [];
  let darkInScope = false;

  if (!fs.existsSync(paths.tokensPath)) {
    errors.push(`Falta ${path.relative(root, paths.tokensPath)} (ejecuta "seed tokens iniciar").`);
  } else {
    const t = JSON.parse(fs.readFileSync(paths.tokensPath, 'utf8'));
    const declaredSchemes = t.colorSchemes || ['light'];
    const wanted = String(flags.scheme || 'all').toLowerCase();
    if (!['light', 'dark', 'all'].includes(wanted)) {
      errors.push(`--scheme "${flags.scheme}" no válido (usa light, dark o all).`);
    }
    schemesAudited = wanted === 'all' ? declaredSchemes.filter((s) => s === 'light' || s === 'dark') : [wanted];
    darkInScope = schemesAudited.includes('dark');

    const built = {};
    for (const scheme of schemesAudited) {
      const s = buildScheme(t, scheme);
      built[scheme] = s;
      for (const e of s.errors) errors.push(`[${scheme}] Token no resoluble: ${e}`);
      if (scheme === 'dark' && Object.keys(s.tokens).length === 0) {
        errors.push('[dark] El esquema oscuro está declarado/pedido pero schemes.dark no tiene tokens (ejecuta `seed tema-oscuro proponer` o `seed tokens extraer --merge`).');
        continue;
      }
      for (const pair of CONTRAST_PAIRS) {
        const fg = s.tokens[pair.fg];
        const bg = s.tokens[pair.bg];
        const label = `[${scheme}] ${pair.fg} sobre ${pair.bg} (WCAG AA ≥ ${pair.min})`;
        if (!fg || !bg) {
          skippedPairs.push({ scheme, fg: pair.fg, bg: pair.bg, missing: [!fg && pair.fg, !bg && pair.bg].filter(Boolean) });
          continue;
        }
        const ratio = contrastRatio(fg, bg);
        const ok = ratio !== null && ratio >= pair.min;
        contrastChecks.push({ scheme, label, fg, bg, fgToken: pair.fg, bgToken: pair.bg, ratio, min: pair.min, ok });
        if (!ok) errors.push(`Contraste insuficiente (${ratio}:1 < ${pair.min}:1): ${label} (${fg} sobre ${bg}).`);
      }
      const missingCanonical = CANONICAL_TOKENS.filter((n) => !s.tokens[n]);
      if (missingCanonical.length) {
        warnings.push(`[${scheme}] Tokens canónicos sin definir (${missingCanonical.length}): ${missingCanonical.slice(0, 12).join(', ')}${missingCanonical.length > 12 ? '…' : ''}.`);
      }
    }

    if (schemesAudited.includes('light')) {
      const l = t.landingOverrides || {};
      const b = t.brand || {};
      if (l.primary && l.primary !== b.primary) {
        const ratio = contrastRatio('#FFFFFF', l.primary);
        const ok = ratio !== null && ratio >= 4.5;
        const label = '[light] Blanco sobre primario landing (CTA, WCAG AA ≥ 4.5)';
        contrastChecks.push({ scheme: 'light', label, fg: '#FFFFFF', bg: l.primary, ratio, min: 4.5, ok });
        if (!ok) errors.push(`Contraste insuficiente (${ratio}:1 < 4.5:1): ${label} (#FFFFFF sobre ${l.primary}).`);
      }
    }

    // La paridad del oscuro siempre se mide contra el claro, aunque solo se audite --scheme dark
    if (built.dark && !built.light) built.light = buildScheme(t, 'light');
    if (built.light && built.dark && Object.keys(built.dark.tokens).length) {
      // Si el claro está declarado (extraído/diseñado), la paridad se mide contra él; si no, contra lo derivado de brand.
      const lightKeys = new Set(built.light.declared
        ? Object.keys(resolveSemanticMap(t.schemes.light.semantic, t).tokens)
        : Object.keys(built.light.tokens));
      parity.missingInDark = [...lightKeys].filter((k) => CANONICAL_TOKENS.includes(k) && !built.dark.tokens[k]);
      for (const k of parity.missingInDark) errors.push(`[paridad] "${k}" existe en claro pero no en oscuro (heredaría el valor claro).`);
      parity.unchanged = UNCHANGED_SENSITIVE.filter((k) => built.light.tokens[k] && built.light.tokens[k] === built.dark.tokens[k]);
      for (const k of parity.unchanged) warnings.push(`[paridad] "${k}" vale lo mismo en claro y oscuro (${built.light.tokens[k]}): no cambia con el tema.`);
    }
    for (const sp of skippedPairs) {
      warnings.push(`[${sp.scheme}] Par no evaluable ${sp.fg}/${sp.bg}: falta ${sp.missing.join(', ')}.`);
    }
  }

  const extracted = extractFromProject(root);
  for (const d of extracted.duplicateDeclarations) {
    warnings.push(`Token duplicado en ${d.file}:${d.line} (${d.token}, ya declarado en línea ${d.firstLine}).`);
  }
  for (const h of extracted.hardcodedHexInComponents) {
    warnings.push(`Hex suelto en ${h.file}:${h.line} (${h.matches.join(', ')}) — preferir tokens semánticos.`);
  }
  if (darkInScope) {
    for (const c of extracted.themeFixedColors) {
      warnings.push(`Color fijo (no cambia con el tema) en ${c.file}:${c.line} → ${c.prop}: ${c.value}.`);
    }
    for (const c of extracted.tailwindFixedNeutrals) {
      warnings.push(`Clase neutra sin variante dark: en ${c.file}:${c.line} (${c.matches.join(', ')}).`);
    }
    for (const n of extracted.parity.missingInDark) {
      warnings.push(`[código] ${n} se declara en el bloque claro pero no en el oscuro del CSS fuente.`);
    }
  }
  for (const div of extracted.landingGuardian.computedDivergences) {
    warnings.push(`Divergencia CSS vs navegador en ${div.token}: declarado "${div.declared}" (${div.file}) vs computed "${div.computed}".`);
  }

  const result = {
    schemesAudited,
    passed: errors.length === 0,
    errors,
    warnings,
    contrastChecks,
    skippedPairs,
    parity,
    codeFindings: {
      duplicates: extracted.duplicateDeclarations.length,
      hardcodedHex: extracted.hardcodedHexInComponents.length,
      themeFixedColors: extracted.themeFixedColors.length,
      tailwindFixedNeutrals: extracted.tailwindFixedNeutrals.length,
    },
    landingGuardian: extracted.landingGuardian,
  };

  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`=== Auditoría de Tokens & WCAG 2.2 AA (${schemesAudited.join(' + ') || 'sin esquemas'}): ${root} ===`);
    for (const c of contrastChecks) console.log(`  ${c.ok ? '✅' : '❌'} ${c.label}: ${c.ratio}:1`);
    console.log(`Resumen: ${errors.length} errores, ${warnings.length} avisos.`);
    for (const e of errors) console.error(`  ERROR: ${e}`);
    for (const w of warnings.slice(0, 20)) console.warn(`  WARN:  ${w}`);
    if (warnings.length > 20) console.warn(`  … ${warnings.length - 20} avisos más (usa --json para verlos todos).`);
  }

  if (strict && errors.length > 0) process.exit(1);
}

function main() {
  const [rawCmd, ...rest] = process.argv.slice(2);
  const cmd = (rawCmd || '').toLowerCase();
  const flags = parseFlags(rest);
  const root = path.resolve(flags.dir || process.cwd());

  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'ayuda') {
    console.log('Uso: node scripts/tokens-cli.mjs <init|extract|sync-landing|generate|audit | iniciar|extraer|sincronizar-landing|generar|auditar> [opciones]');
    console.log('  init     [--name "Proyecto"] [--schemes light,dark]');
    console.log('  extract  [--merge] [--force] [--no-write] [--json]   → docs/diseno/01-extraccion/extracted-tokens.json');
    console.log('  generate                                             → :root (claro) + bloque oscuro');
    console.log('  audit    [--scheme light|dark|all] [--strict] [--json]');
    process.exit(0);
  }
  if (cmd === 'init' || cmd === 'iniciar') cmdInit(root, flags.name, flags.schemes);
  else if (cmd === 'extract' || cmd === 'extraer') cmdExtract(root, flags);
  else if (cmd === 'sync-landing' || cmd === 'sincronizar-landing') cmdSyncLanding(root, Boolean(flags.json));
  else if (cmd === 'generate' || cmd === 'generar') cmdGenerate(root);
  else if (cmd === 'audit' || cmd === 'auditar') cmdAudit(root, flags);
  else {
    console.error(`❌ Subcomando desconocido: ${rawCmd}`);
    process.exit(2);
  }
}

main();
