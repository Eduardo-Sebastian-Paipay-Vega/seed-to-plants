#!/usr/bin/env node
/**
 * Design System Docs — CLI sin dependencias (sub-capa D5 de la Capa de Diseño).
 *
 *   generate | generar    → docs/diseno/05-documentacion/DESIGN_SYSTEM.md (humanos),
 *                           DESIGN_RULES_AI.md (reglas para agentes de IA) y theme-preview.html (claro | oscuro).
 *   verify   | verificar  Comprueba que los tres existen y están al día con design-tokens.json y
 *                         component-tokens.json (huella sha256 incrustada) y que las reglas cubren todos los tokens.
 *
 * Flags: --dir <proyecto> --json --strict
 * Contrato: references/design-layer-contract.md
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { CANONICAL_TOKENS, CONTRAST_PAIRS, buildScheme, contrastRatio, hexToHslString } from './color-core.mjs';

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
  const out = path.join(layer, '05-documentacion');
  return {
    tokens: candidates.find((p) => fs.existsSync(p)) || candidates[0],
    componentTokens: path.join(layer, '04-parametrizacion', 'component-tokens.json'),
    discovery: path.join(layer, '00-descubrimiento', 'discovery.json'),
    system: path.join(out, 'DESIGN_SYSTEM.md'),
    rules: path.join(out, 'DESIGN_RULES_AI.md'),
    preview: path.join(out, 'theme-preview.html'),
  };
}

const TOKEN_USAGE = {
  background: 'Lienzo de la aplicación (fondo de página).',
  foreground: 'Texto principal sobre background.',
  'surface-0': 'Elevación 0: igual al lienzo; zonas de contenido a ras.',
  'surface-1': 'Elevación 1: tarjetas, paneles, sidebar.',
  'surface-2': 'Elevación 2: popovers, menús, cabeceras de tabla.',
  'surface-3': 'Elevación 3: elementos flotantes sobre popovers, hover de listas.',
  'surface-4': 'Elevación 4: el nivel más alto (toasts, dropdown anidado).',
  overlay: 'Capa superior / fondo de diálogos.',
  card: 'Fondo de tarjetas.',
  'card-foreground': 'Texto dentro de tarjetas.',
  popover: 'Fondo de menús, popovers y diálogos.',
  'popover-foreground': 'Texto dentro de popovers y diálogos.',
  primary: 'Acción principal (botón primario, selección activa).',
  'primary-foreground': 'Texto/icono sobre primary.',
  'primary-hover': 'Estado hover/activo de primary.',
  secondary: 'Acción secundaria.',
  'secondary-foreground': 'Texto sobre secondary.',
  accent: 'Acento o resaltado sutil.',
  'accent-foreground': 'Texto sobre accent.',
  muted: 'Fondos atenuados (chips, cabeceras, zonas deshabilitadas).',
  'muted-foreground': 'Texto secundario, ayudas, placeholders.',
  border: 'Bordes y separadores decorativos.',
  'border-strong': 'Bordes que deben verse (≥ 3:1).',
  input: 'Borde de campos de formulario (≥ 3:1).',
  ring: 'Anillo de foco visible (≥ 3:1).',
  destructive: 'Acciones peligrosas y errores.',
  'destructive-foreground': 'Texto sobre destructive.',
  success: 'Confirmación / estado correcto.',
  'success-foreground': 'Texto sobre success.',
  warning: 'Advertencias.',
  'warning-foreground': 'Texto sobre warning.',
  info: 'Información neutra.',
  'info-foreground': 'Texto sobre info.',
  link: 'Enlaces de texto.',
  'link-hover': 'Hover de enlaces.',
  'sidebar-bg': 'Fondo de la navegación lateral.',
  'sidebar-foreground': 'Texto de la navegación lateral.',
  'sidebar-active-bg': 'Ítem activo de la navegación.',
  'sidebar-active-foreground': 'Texto del ítem activo.',
  'sidebar-border': 'Borde de la navegación lateral.',
  'shadow-color': 'Color base de las sombras.',
};

function loadContext(root) {
  const paths = resolvePaths(root);
  const tRaw = fs.existsSync(paths.tokens) ? fs.readFileSync(paths.tokens, 'utf8') : null;
  const ctRaw = fs.existsSync(paths.componentTokens) ? fs.readFileSync(paths.componentTokens, 'utf8') : '';
  const t = tRaw ? JSON.parse(tRaw) : null;
  const ct = ctRaw ? JSON.parse(ctRaw) : null;
  const schemes = (t?.colorSchemes || ['light']).filter((s) => s === 'light' || s === 'dark');
  const built = {};
  for (const s of schemes) built[s] = t ? buildScheme(t, s).tokens : {};
  const hash = crypto.createHash('sha256').update(`${tRaw || ''}\n${ctRaw}`).digest('hex').slice(0, 16);
  return { paths, t, ct, schemes, built, hash, stack: readJsonSafe(paths.discovery)?.stack || null };
}

const flatten = (obj, prefix = '') => Object.entries(obj || {}).flatMap(([k, v]) => {
  const key = prefix ? `${prefix}.${k}` : k;
  return v && typeof v === 'object' ? flatten(v, key) : [{ key, ref: v }];
});

function darkSelectorText(t) {
  const ts = t?.themeStrategy || {};
  return ts.mechanism === 'media' ? '@media (prefers-color-scheme: dark)' : (ts.darkSelector || '.dark');
}

/* -------------------- DESIGN_SYSTEM.md -------------------- */

function systemMd(ctx) {
  const { t, ct, schemes, built, hash, stack } = ctx;
  const hasDark = schemes.includes('dark') && Object.keys(built.dark || {}).length > 0;
  const ts = t.themeStrategy || {};
  const pairOf = Object.fromEntries(CONTRAST_PAIRS.map((p) => [p.fg, p]));
  const cell = (s, n) => (built[s]?.[n] ? `\`${built[s][n]}\`` : '—');
  const ratio = (s, n) => {
    const p = pairOf[n];
    if (!p || !built[s]?.[p.fg] || !built[s]?.[p.bg]) return '';
    const r = contrastRatio(built[s][p.fg], built[s][p.bg]);
    return `${r}:1 ${r >= p.min ? '✅' : '❌'}`;
  };
  const lines = [
    `<!-- tokens-hash: ${hash} — generado por design-system-docs; no editar a mano -->`,
    `# Sistema de diseño — ${t.project || 'Proyecto'}`,
    '',
    `Fuente única: \`design-tokens.json\` (actualizado ${t.updatedAt || '—'}). Esquemas: ${schemes.join(', ')}.${stack ? ` Stack: ${stack.framework} · ${stack.uiLibraries.join(', ') || 'sin librería UI'} · ${stack.cssFramework}.` : ''}`,
    '',
    '## 1. Cambio de tema',
    `- Mecanismo: **${ts.mechanism || 'class'}** · claro en \`${ts.lightSelector || ':root'}\` · oscuro en \`${darkSelectorText(t)}\`${ts.storageKey ? ` · preferencia guardada en \`localStorage['${ts.storageKey}']\`` : ''}.`,
    `- El CSS de ambos temas lo genera \`seed tokens generar\` en \`design-tokens.generated.css\`; la aplicación solo debe activar/desactivar el selector oscuro.`,
    '',
    '## 2. Tokens semánticos',
    '',
    `| Token | Uso | Claro | ${hasDark ? 'Oscuro | ' : ''}Contraste claro${hasDark ? ' | Contraste oscuro' : ''} |`,
    `| :-- | :-- | :-: | ${hasDark ? ':-: | ' : ''}:-:${hasDark ? ' | :-:' : ''} |`,
  ];
  for (const n of CANONICAL_TOKENS) {
    if (!built.light?.[n] && !built.dark?.[n]) continue;
    lines.push(`| \`${n}\` | ${TOKEN_USAGE[n]} | ${cell('light', n)} | ${hasDark ? `${cell('dark', n)} | ` : ''}${ratio('light', n)}${hasDark ? ` | ${ratio('dark', n)}` : ''} |`);
  }
  lines.push('', '## 3. Elevación', '', 'Cuanto más alto está un elemento, más clara es su superficie en oscuro (en claro la elevación la marcan sobre todo las sombras).', '');
  lines.push('| Nivel | Token | Claro | Oscuro | Ejemplos |', '| :-: | :-- | :-: | :-: | :-- |');
  ['surface-0', 'surface-1', 'surface-2', 'surface-3', 'surface-4', 'overlay'].forEach((n, i) => lines.push(`| ${i} | \`${n}\` | ${cell('light', n)} | ${cell('dark', n)} | ${TOKEN_USAGE[n]} |`));
  const g = t.geometry || {};
  const f = t.focus || {};
  lines.push('', '## 4. Tipografía, geometría y foco', '',
    `- Texto: \`${t.typography?.sans || 'system-ui'}\` · Títulos: \`${t.typography?.heading || t.typography?.sans || 'system-ui'}\``,
    `- Radio base: \`${g.radius || '0.75rem'}\` (\`var(--radius)\`) · Sidebar: \`${g.sidebarExpanded || '260px'}\` / \`${g.sidebarCollapsed || '68px'}\``,
    `- Foco: \`${f.outlineWidth || '3px'}\` sólido en \`ring\`, desplazado \`${f.outlineOffset || '3px'}\`.`, '');
  if (ct?.components) {
    lines.push('## 5. Componentes', '', '| Propiedad | Referencia |', '| :-- | :-- |');
    for (const { key, ref } of flatten(ct.components)) lines.push(`| \`${key}\` | \`${ref}\` |`);
    lines.push('');
  }
  lines.push('## 6. Cómo consumir los tokens', '',
    '| Stack | Correcto |', '| :-- | :-- |',
    '| CSS / SCSS | `background: hsl(var(--card)); color: hsl(var(--card-foreground));` o `var(--card-hex)` |',
    '| Tailwind / shadcn | `bg-card text-card-foreground border-border` |',
    '| Componentes (D4) | `var(--button-primary-bg)` desde `component-tokens.css` |',
    '| PrimeNG | preset `primeng-preset.ts` (`04-parametrizacion/adapters/`) |',
    '| Angular Material | `material-theme.scss` (`--mat-sys-*`) |',
    '| MUI | `createTheme(getDesignTokens(mode))` de `mui-theme.ts` |',
    '', 'Para cambiar un color: edita `design-tokens.json` → `seed tokens generar` → `seed tokens auditar --scheme all --strict`.', '');
  return lines.join('\n');
}

/* -------------------- DESIGN_RULES_AI.md -------------------- */

function rulesMd(ctx) {
  const { t, ct, schemes, built, hash } = ctx;
  const present = CANONICAL_TOKENS.filter((n) => schemes.some((s) => built[s]?.[n]));
  const lines = [
    `<!-- tokens-hash: ${hash} — generado por design-system-docs; no editar a mano -->`,
    '# Reglas de diseño para agentes de IA',
    '',
    'Instrucciones obligatorias para cualquier agente que escriba o modifique interfaz en este proyecto.',
    '',
    '## Reglas',
    '',
    '1. **NUNCA** escribas colores literales en componentes, plantillas o estilos: ni hex (`#fff`), ni `rgb()`, `hsl()`, `oklch()`, ni clases como `bg-[#123456]`, `bg-white`, `text-gray-900` o `border-slate-200`.',
    '2. **SIEMPRE** usa un token semántico de la tabla de abajo (`hsl(var(--token))`, `var(--token-hex)` o la clase Tailwind `bg-token` / `text-token` / `border-token`).',
    '3. **Parejas de contraste:** pon texto solo sobre su fondo emparejado (lista "Parejas permitidas"). Si necesitas otra combinación, pídela; no la inventes.',
    `4. **Tema oscuro:** no escribas estilos específicos para el oscuro (\`dark:bg-…\`, \`${darkSelectorText(t)} .x {}\`). Los tokens ya cambian solos; si algo se ve mal en oscuro, el arreglo va en \`design-tokens.json → schemes.dark\` (skill \`dark-theme-architect\`).`,
    '5. **Elevación:** fondo = `background`; tarjetas/paneles = `card` o `surface-1`; menús/popovers = `popover` o `surface-2`; diálogos = `popover` con `overlay` detrás. No uses sombras fuertes para diferenciar niveles en oscuro.',
    '6. **Bordes:** `border` para separadores decorativos; `input` / `border-strong` para controles que deben verse; foco siempre visible con `ring`.',
    '7. **Estados:** usa `destructive`, `success`, `warning` e `info` con su `-foreground`; no reutilices `primary` para errores ni colores de marca para estados.',
    '8. **Radios:** `var(--radius)` (o `rounded-lg` / `rounded-md` / `rounded-sm`); nada de `rounded-[7px]` ni `border-radius: 7px`.',
    '9. **No edites** `design-tokens.generated.css` ni los adaptadores de `docs/diseno/04-parametrizacion/adapters/`: se regeneran.',
    '10. **Antes de terminar** ejecuta: `seed tokens auditar --scheme all --strict` y `seed migrar-tokens escanear --strict` (0 hallazgos).',
    '',
    '## Tokens disponibles',
    '',
    '| Token | Usar para | Tailwind |',
    '| :-- | :-- | :-- |',
  ];
  for (const n of present) lines.push(`| \`${n}\` | ${TOKEN_USAGE[n]} | \`${n.endsWith('foreground') || n.startsWith('link') ? 'text' : n === 'border' || n === 'border-strong' || n === 'input' || n === 'sidebar-border' ? 'border' : n === 'ring' ? 'ring' : 'bg'}-${n}\` |`);
  lines.push('', '## Parejas permitidas (texto / fondo)', '');
  for (const p of CONTRAST_PAIRS) if (present.includes(p.fg) && present.includes(p.bg)) lines.push(`- \`${p.fg}\` sobre \`${p.bg}\` (≥ ${p.min}:1 en ${schemes.join(' y ')})`);
  if (ct?.components) {
    lines.push('', '## Componentes parametrizados', '', 'Usa las variables de `component-tokens.css` (`--<componente>-<variante>-<propiedad>`):', '');
    for (const comp of Object.keys(ct.components)) lines.push(`- \`${comp}\`: ${flatten(ct.components[comp]).map((x) => `\`--${comp}-${x.key.replace(/\./g, '-')}\``).slice(0, 8).join(', ')}`);
  }
  lines.push('', '## Ejemplos', '',
    '```tsx', '// ❌ Incorrecto', '<div className="bg-white text-gray-900 border-[#e5e7eb]">…</div>', '', '// ✅ Correcto', '<div className="bg-card text-card-foreground border-border">…</div>', '```', '',
    '```scss', '/* ❌ Incorrecto */', '.panel { background: #ffffff; color: #111827; border-radius: 8px; }', '', '/* ✅ Correcto */', '.panel { background: hsl(var(--card)); color: hsl(var(--card-foreground)); border-radius: var(--radius); }', '```', '');
  return lines.join('\n');
}

/* -------------------- theme-preview.html -------------------- */

function previewHtml(ctx) {
  const { t, schemes, built, hash } = ctx;
  const vars = (tk) => Object.entries(tk).map(([k, v]) => `--${k}:${v};`).join('');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pane = (s) => `<section class="pane" style="${vars(built[s])}">
  <h2>${s === 'light' ? 'Tema claro' : 'Tema oscuro'}</h2>
  <div class="row">
    <nav><a>Inicio</a><a class="active">Reportes</a><a>Ajustes</a></nav>
    <div class="col">
      <div class="card"><strong>Tarjeta</strong><p class="muted">Texto secundario de la tarjeta.</p>
        <input placeholder="Campo de texto"><div class="btns"><button class="primary">Guardar</button><button class="secondary">Cancelar</button><button class="danger">Eliminar</button></div>
        <a class="link">Enlace</a></div>
      <div class="badges"><span class="success">Éxito</span><span class="warning">Aviso</span><span class="info">Info</span><span class="danger">Error</span></div>
      <div class="ladder">${['surface-0', 'surface-1', 'surface-2', 'surface-3', 'surface-4'].map((k) => `<span style="background:var(--${k},var(--card))">${k}</span>`).join('')}</div>
      <table class="sw">${CANONICAL_TOKENS.filter((n) => built[s][n]).map((n) => `<tr><td><i style="background:var(--${n})"></i></td><td>${n}</td><td>${built[s][n]}</td></tr>`).join('')}</table>
    </div>
  </div>
</section>`;
  return `<!DOCTYPE html>
<!-- tokens-hash: ${hash} -->
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vista previa de temas — ${esc(t.project || 'Proyecto')}</title>
<style>
body{margin:0;font:14px/1.5 ${esc(t.typography?.sans || 'system-ui, sans-serif')};background:#808080}
header{padding:12px 20px;background:#222;color:#eee}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(460px,1fr))}
.pane{background:var(--background);color:var(--foreground);padding:20px}
h2{margin:0 0 12px;font-size:15px}.row{display:flex;gap:12px}
nav{width:130px;background:var(--sidebar-bg,var(--card));border:1px solid var(--sidebar-border,var(--border));border-radius:${esc(t.geometry?.radius || '0.75rem')};padding:8px;display:flex;flex-direction:column;gap:4px;align-self:flex-start}
nav a{color:var(--sidebar-foreground,var(--foreground));padding:6px 10px;border-radius:6px}nav a.active{background:var(--sidebar-active-bg,var(--muted));color:var(--sidebar-active-foreground,var(--foreground))}
.col{flex:1;display:flex;flex-direction:column;gap:12px}
.card{background:var(--card);color:var(--card-foreground);border:1px solid var(--border);border-radius:${esc(t.geometry?.radius || '0.75rem')};padding:14px;display:flex;flex-direction:column;gap:8px}
.card p{margin:0}.muted{color:var(--muted-foreground)}
input{background:var(--background);color:var(--foreground);border:1px solid var(--input,var(--border));border-radius:6px;padding:6px 8px;font:inherit}
input:focus{outline:3px solid var(--ring);outline-offset:2px}
.btns{display:flex;gap:8px}button{border:0;border-radius:6px;padding:6px 12px;font:inherit}
.primary{background:var(--primary);color:var(--primary-foreground)}.secondary{background:var(--secondary);color:var(--secondary-foreground)}
.danger{background:var(--destructive);color:var(--destructive-foreground)}.success{background:var(--success);color:var(--success-foreground)}
.warning{background:var(--warning);color:var(--warning-foreground)}.info{background:var(--info);color:var(--info-foreground)}
.link{color:var(--link,var(--primary))}.badges,.ladder{display:flex;gap:6px;flex-wrap:wrap}.badges span,.ladder span{padding:4px 10px;border-radius:999px;font-size:12px}
.sw{border-collapse:collapse;font-size:12px}.sw td{padding:2px 8px}.sw i{display:inline-block;width:28px;height:16px;border-radius:4px;border:1px solid var(--border)}
</style></head><body>
<header><strong>Vista previa de temas</strong> · ${esc(t.project || '')} · generado ${new Date().toISOString().slice(0, 10)}</header>
<main>
${schemes.filter((s) => Object.keys(built[s]).length).map(pane).join('\n')}
</main></body></html>
`;
}

/* -------------------- Subcomandos -------------------- */

function cmdGenerate(root, flags) {
  const ctx = loadContext(root);
  if (!ctx.t) { console.error(`❌ No existe ${path.relative(root, ctx.paths.tokens)}: ejecuta \`seed tokens extraer --merge\`.`); process.exit(2); }
  writeFile(ctx.paths.system, systemMd(ctx));
  writeFile(ctx.paths.rules, rulesMd(ctx));
  writeFile(ctx.paths.preview, previewHtml(ctx));
  const files = [ctx.paths.system, ctx.paths.rules, ctx.paths.preview].map((p) => path.relative(root, p));
  if (flags.json) console.log(JSON.stringify({ files, hash: ctx.hash, schemes: ctx.schemes }, null, 2));
  else {
    console.log(`✅ Documentación del sistema de diseño (${ctx.schemes.join(' + ')}):`);
    for (const f of files) console.log(`   • ${f}`);
    console.log('   Sugerencia: enlaza DESIGN_RULES_AI.md desde CLAUDE.md / AGENTS.md para que los agentes lo lean siempre.');
  }
}

function cmdVerify(root, flags) {
  const ctx = loadContext(root);
  const checks = [];
  const add = (label, ok, detail = '') => checks.push({ label, ok, detail });
  add('Existe design-tokens.json', Boolean(ctx.t), path.relative(root, ctx.paths.tokens));
  for (const [label, p] of [['DESIGN_SYSTEM.md', ctx.paths.system], ['DESIGN_RULES_AI.md', ctx.paths.rules], ['theme-preview.html', ctx.paths.preview]]) {
    const exists = fs.existsSync(p);
    const txt = exists ? fs.readFileSync(p, 'utf8') : '';
    const m = txt.match(/tokens-hash:\s*([0-9a-f]+)/);
    add(`${label} existe`, exists);
    add(`${label} al día con los tokens`, Boolean(m && m[1] === ctx.hash), m ? (m[1] === ctx.hash ? 'ok' : 'desactualizado: ejecuta `seed docs-diseno generar`') : 'sin huella');
  }
  if (fs.existsSync(ctx.paths.rules) && ctx.t) {
    const rules = fs.readFileSync(ctx.paths.rules, 'utf8');
    const missing = CANONICAL_TOKENS.filter((n) => ctx.schemes.some((s) => ctx.built[s]?.[n]) && !rules.includes(`| \`${n}\` |`));
    add('DESIGN_RULES_AI.md cubre todos los tokens con valor', missing.length === 0, missing.join(', '));
  }
  const passed = checks.every((c) => c.ok);
  if (flags.json) console.log(JSON.stringify({ passed, hash: ctx.hash, checks }, null, 2));
  else {
    console.log(`=== Verificación de la documentación de diseño: ${root} ===`);
    for (const c of checks) console.log(`  ${c.ok ? '✅' : '❌'} ${c.label}${c.detail && !c.ok ? ` — ${c.detail}` : ''}`);
    console.log(passed ? '✅ Documentación al día.' : '⛔ Documentación incompleta o desactualizada.');
  }
  if (flags.strict && !passed) process.exit(1);
}

function main() {
  const [rawCmd, ...rest] = process.argv.slice(2);
  const cmd = (rawCmd || '').toLowerCase();
  const flags = parseFlags(rest);
  const root = path.resolve(flags.dir || process.cwd());
  if (!cmd || ['-h', '--help', 'help', 'ayuda'].includes(cmd)) {
    console.log('Uso: node scripts/docs-cli.mjs <generate|verify | generar|verificar> [--dir] [--json] [--strict]');
    return;
  }
  if (cmd === 'generate' || cmd === 'generar') cmdGenerate(root, flags);
  else if (cmd === 'verify' || cmd === 'verificar') cmdVerify(root, flags);
  else { console.error(`❌ Subcomando desconocido: ${rawCmd}`); process.exit(2); }
}

main();
