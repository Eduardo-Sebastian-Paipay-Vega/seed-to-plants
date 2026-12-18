#!/usr/bin/env node
/**
 * Design Orchestrator — CLI sin dependencias (sub-capa D0 de la Capa de Diseño).
 *
 * Conduce el rediseño visual (con foco en el tema oscuro) de punta a punta, con estado persistente y
 * puertas de aprobación humana. El estado de cada fase se deduce de los artefactos en docs/diseno/ y las
 * aprobaciones se guardan en docs/diseno/redesign-state.json.
 *
 *   init    | iniciar     Crea redesign-state.json y REDISENO.md.            [--scope dark|full]
 *   status  | estado      Estado de D1…D7 (qué está hecho, qué falta, qué espera aprobación).
 *   next    | siguiente   La siguiente acción concreta (comando o skill) respetando las puertas.
 *   approve | aprobar     Registra una aprobación humana: --phase D3|D4|D6 [--by "Nombre"].
 *                         D3 además aplica el tema oscuro y regenera el CSS.
 *   verify  | verificar   Puerta final D7: auditoría claro+oscuro, diagnóstico oscuro y fugas en código.
 *   report  | reporte     Regenera REDISENO.md.
 *
 * Flags comunes: --dir <proyecto> --json --strict
 * Contrato: references/design-layer-contract.md
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SKILLS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PHASES = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'];
const GATES = new Set(['D3', 'D4', 'D6']);

const SKILL_OF = {
  D1: { skill: 'design-discovery', script: 'scripts/discovery-cli.mjs', seed: 'seed descubrir-diseno', optional: true },
  D2: { skill: 'design-tokens-source', script: 'scripts/tokens-cli.mjs', seed: 'seed tokens' },
  D3: { skill: 'dark-theme-architect', script: 'scripts/dark-theme-cli.mjs', seed: 'seed tema-oscuro' },
  D4: { skill: 'component-token-mapper', script: 'scripts/mapper-cli.mjs', seed: 'seed parametrizar', optional: true },
  D5: { skill: 'design-system-docs', script: 'scripts/docs-cli.mjs', seed: 'seed docs-diseno', optional: true },
  D6: { skill: 'token-codemod', script: 'scripts/codemod-cli.mjs', seed: 'seed migrar-tokens', optional: true },
  D7: { skill: 'design-orchestrator', script: 'scripts/orchestrator-cli.mjs', seed: 'seed rediseno verificar' },
};
const PHASE_NAME = {
  D1: 'Pre-extracción (descubrimiento)',
  D2: 'Extracción y fuente única (claro + oscuro)',
  D3: 'Diseño del tema oscuro',
  D4: 'Parametrización por componente',
  D5: 'Documentación del sistema de diseño',
  D6: 'Migración / aplicación pantalla por pantalla',
  D7: 'Verificación final',
};

const nowIso = () => new Date().toISOString();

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

function readJsonSafe(p) {
  try { return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; } catch { return null; }
}
function writeJson(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}
function writeText(p, text) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text, 'utf8');
}
const mtime = (p) => (fs.existsSync(p) ? fs.statSync(p).mtimeMs : 0);

function resolvePaths(root) {
  const tk = readJsonSafe(path.join(root, 'toolkit.config.json'));
  const d = tk?.design || {};
  const layer = path.join(root, d.layer_dir || path.join('docs', 'diseno'));
  const candidates = [
    d.tokens_file ? path.join(root, d.tokens_file) : null,
    path.join(root, 'docs', 'diseno', 'design-tokens.json'),
    path.join(root, 'design-tokens.json'),
  ].filter(Boolean);
  return {
    layer,
    tokens: candidates.find((p) => fs.existsSync(p)) || candidates[0],
    state: path.join(layer, 'redesign-state.json'),
    reportMd: path.join(layer, 'REDISENO.md'),
    discovery: path.join(layer, '00-descubrimiento', 'discovery.json'),
    extracted: path.join(layer, '01-extraccion', 'extracted-tokens.json'),
    diagnosis: path.join(layer, '02-diagnostico', 'dark-diagnosis.json'),
    proposal: path.join(layer, '03-propuesta', 'dark-proposal.json'),
    proposalMd: path.join(layer, '03-propuesta', 'PROPUESTA_TEMA_OSCURO.md'),
    preview: path.join(layer, '03-propuesta', 'dark-preview.html'),
    componentTokens: path.join(layer, '04-parametrizacion', 'component-tokens.json'),
    docsSystem: path.join(layer, '05-documentacion', 'DESIGN_SYSTEM.md'),
    migrationPlan: path.join(layer, '06-migracion', 'migration-plan.json'),
    worklist: path.join(layer, '06-migracion', 'worklist.json'),
    worklistMd: path.join(layer, '06-migracion', 'MIGRACION.md'),
    verification: path.join(layer, '07-verificacion', 'verification-report.json'),
    screensSpec: path.join(root, tk?.frontend_screens?.spec_file || path.join('docs', 'frontend', 'screens-spec.json')),
  };
}

/** DESIGN_ORCH_SKIP=D1,D4 trata esas skills como no instaladas (pruebas del modo degradado). */
const SKIPPED = new Set(String(process.env.DESIGN_ORCH_SKIP || '').toUpperCase().split(',').filter(Boolean));
function skillScript(phase) {
  if (SKIPPED.has(phase)) return null;
  const s = SKILL_OF[phase];
  const p = path.join(SKILLS_DIR, s.skill, s.script);
  return fs.existsSync(p) ? p : null;
}

/** Ejecuta otra CLI de la capa y devuelve { code, json, stdout, stderr }. */
function runCli(script, args, root) {
  const r = spawnSync(process.execPath, [script, ...args, '--dir', root], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { /* salida no JSON */ }
  return { code: r.status, json, stdout: r.stdout, stderr: r.stderr };
}

/* -------------------- Estado -------------------- */

function emptyState(scope) {
  const phases = {};
  for (const p of PHASES) phases[p] = { status: 'pending', artifacts: [], approvedBy: null, approvedAt: null };
  return { schemaVersion: 1, startedAt: nowIso(), scope: scope || 'dark', currentPhase: 'D1', phases };
}

function loadState(paths) {
  return readJsonSafe(paths.state);
}

/** Deduce el estado real de cada fase a partir de los artefactos (y de las aprobaciones guardadas). */
function computePhases(root, paths, state) {
  const t = readJsonSafe(paths.tokens);
  const proposal = readJsonSafe(paths.proposal);
  const worklist = readJsonSafe(paths.worklist);
  const verification = readJsonSafe(paths.verification);
  const rel = (p) => path.relative(root, p);
  const out = {};
  const approved = (ph) => Boolean(state?.phases?.[ph]?.approvedAt);

  // D1 — descubrimiento
  if (skillScript('D1')) {
    out.D1 = fs.existsSync(paths.discovery)
      ? { status: 'done', artifacts: [rel(paths.discovery)] }
      : { status: 'pending', action: { cmd: 'seed descubrir-diseno', why: 'Inventario del stack, mecanismo de tema y deuda visual.' } };
  } else {
    out.D1 = { status: 'skipped', note: 'design-discovery no instalada: `seed tokens extraer` (D2) ya detecta el mecanismo de tema y los colores fijos.' };
  }

  // D2 — extracción + fuente única
  const lightDeclared = Boolean(t && (Object.keys(t.schemes?.light?.semantic || {}).length || t.brand));
  if (fs.existsSync(paths.extracted) && lightDeclared) {
    out.D2 = { status: 'done', artifacts: [rel(paths.extracted), rel(paths.tokens)] };
  } else {
    out.D2 = {
      status: 'pending',
      action: { cmd: 'seed tokens extraer --merge', why: 'Extrae el tema claro y el oscuro del código, cada uno en su bloque, y los vuelca a design-tokens.json.' },
    };
  }

  // D3 — tema oscuro (puerta)
  if (proposal?.status === 'applied' && t?.schemes?.dark?.origin === 'approved') {
    out.D3 = { status: 'done', artifacts: [rel(paths.proposal)], approvedAt: t.schemes.dark.approvedAt, approvedBy: t.schemes.dark.approvedBy };
  } else if (proposal?.status === 'awaiting_approval') {
    out.D3 = {
      status: 'awaiting_approval',
      artifacts: [rel(paths.proposalMd), rel(paths.preview)],
      action: { cmd: 'seed rediseno aprobar --phase D3 --by "<nombre>"', why: `Propuesta lista (puntuación ${proposal.scoreBefore} → ${proposal.scoreAfter}). Mostrar al usuario y esperar su "sí" explícito.`, gate: true },
    };
  } else if (fs.existsSync(paths.diagnosis)) {
    out.D3 = { status: 'in_progress', artifacts: [rel(paths.diagnosis)], action: { cmd: 'seed tema-oscuro proponer', why: 'Generar la propuesta de tokens oscuros y la vista previa.' } };
  } else {
    out.D3 = { status: 'pending', action: { cmd: 'seed tema-oscuro diagnosticar', why: 'Medir el tema oscuro actual (reglas DT-001…DT-012).' } };
  }
  if (!skillScript('D3')) out.D3 = { status: 'blocked', note: 'dark-theme-architect no está instalada (`seed sync-global`).' };

  // D4 — parametrización (opcional, puerta)
  if (skillScript('D4')) {
    if (fs.existsSync(paths.componentTokens)) {
      out.D4 = approved('D4')
        ? { status: 'done', artifacts: [rel(paths.componentTokens)] }
        : { status: 'awaiting_approval', artifacts: [rel(paths.componentTokens)], action: { cmd: 'seed rediseno aprobar --phase D4', why: 'Revisar con el usuario PARAMETRIZACION.md (y los adaptadores de `seed parametrizar adaptar --lib <librería>`). `seed parametrizar validar --strict` debe pasar.', gate: true } };
    } else {
      out.D4 = { status: 'pending', action: { cmd: 'seed parametrizar mapear', why: 'Tokens primitivo → semántico → componente y adaptadores de la librería UI.' } };
    }
  } else {
    out.D4 = { status: 'skipped', note: 'component-token-mapper no instalada: los componentes consumen directamente los tokens semánticos (--primary, --card…).' };
  }

  // D5 — documentación (opcional)
  if (skillScript('D5')) {
    out.D5 = fs.existsSync(paths.docsSystem)
      ? { status: 'done', artifacts: [rel(paths.docsSystem)] }
      : { status: 'pending', action: { cmd: 'seed docs-diseno generar', why: 'Catálogo, guía de temas y reglas de diseño para IA.' } };
  } else {
    out.D5 = { status: 'skipped', note: 'design-system-docs no instalada: DESIGN_TOKENS.md (D2) documenta ambos esquemas.' };
  }

  // D6 — migración (puerta antes de aplicar)
  if (skillScript('D6')) {
    const plan = readJsonSafe(paths.migrationPlan);
    const planMd = rel(path.join(path.dirname(paths.migrationPlan), 'MIGRACION.md'));
    const pendingAuto = plan ? plan.items.filter((x) => x.mode === 'auto' && !x.appliedAt).length : 0;
    // La aprobación vale para un plan concreto: si se replanifica con nuevas sustituciones automáticas, se vuelve a pedir
    const approvedPlan = approved('D6') && (!pendingAuto || state.phases.D6.planId === plan.planId);
    if (!plan) out.D6 = { status: 'pending', action: { cmd: 'seed migrar-tokens planificar', why: 'Plan de sustitución de valores sueltos por tokens (no toca el código).' } };
    else if (plan.totals.findings === 0) out.D6 = { status: 'done', artifacts: [rel(paths.migrationPlan)], note: 'Sin valores sueltos en el código.' };
    else if (!approvedPlan) out.D6 = { status: 'awaiting_approval', artifacts: [planMd], action: { cmd: 'seed rediseno aprobar --phase D6', why: `Plan ${plan.planId}: ${plan.totals.auto} sustituciones automáticas y ${plan.totals.manual} manuales en ${plan.totals.files} archivos. Revisar con el usuario antes de tocar el código.`, gate: true } };
    else if (pendingAuto && !plan.appliedAt) out.D6 = { status: 'in_progress', artifacts: [planMd], action: { cmd: 'seed migrar-tokens aplicar --approved', why: `Aplicar las ${pendingAuto} sustituciones automáticas del plan aprobado (prueba antes con --dry-run).` } };
    else out.D6 = { status: 'in_progress', artifacts: [planMd], action: { cmd: 'seed migrar-tokens planificar', why: `Resolver los ${plan.totals.manual} elementos manuales de MIGRACION.md (pantalla por pantalla con /screen-builder-sdd) y volver a planificar hasta 0 hallazgos.` } };
  } else if (worklist && worklist.totals.findings === 0) {
    out.D6 = { status: 'done', artifacts: [rel(paths.worklistMd)], note: 'Sin colores fijos en el código: no hay nada que migrar.' };
  } else if (!worklist) {
    out.D6 = { status: 'pending', action: { cmd: 'seed rediseno siguiente', why: 'Generar la lista de trabajo por pantalla (06-migracion/worklist.json).', internal: 'worklist' } };
  } else if (!approved('D6')) {
    out.D6 = {
      status: 'awaiting_approval',
      artifacts: [rel(paths.worklistMd)],
      action: { cmd: 'seed rediseno aprobar --phase D6', why: `${worklist.totals.findings} hallazgos en ${worklist.totals.files} archivos. Revisar el plan con el usuario antes de tocar componentes.`, gate: true },
    };
  } else {
    const pending = worklist.screens.filter((s) => s.status !== 'done');
    out.D6 = pending.length
      ? { status: 'in_progress', artifacts: [rel(paths.worklistMd)], action: pending[0].screen === 'compartido'
        ? { cmd: 'Editar los estilos compartidos según MIGRACION.md', why: `${pending[0].findings} hallazgos en estilos globales/configuración (arreglan varias pantallas a la vez). Al terminar: \`seed rediseno cerrar --screen compartido\`.`, skill: true }
        : { cmd: `/screen-builder-sdd ${pending[0].screen}`, why: `Aplicar tokens en "${pending[0].label}" (${pending[0].findings} hallazgos) y revisar con /frontend-review. Al terminar: \`seed rediseno cerrar --screen ${pending[0].screen}\`.`, skill: true } }
      : { status: 'done', artifacts: [rel(paths.worklistMd)] };
  }

  // D7 — verificación
  const verifiedFresh = verification?.passed && verification.generatedAtMs >= Math.max(mtime(paths.tokens), mtime(paths.proposal));
  // D7 solo cuenta como hecha si todo lo anterior lo está (una verificación vieja no cierra un rediseño a medias)
  const earlierOpen = PHASES.slice(0, -1).some((ph) => !['done', 'skipped'].includes(out[ph].status));
  out.D7 = verifiedFresh && !earlierOpen
    ? { status: 'done', artifacts: [rel(paths.verification)] }
    : { status: 'pending', action: { cmd: 'seed rediseno verificar', why: 'Auditoría claro + oscuro (--strict), diagnóstico oscuro sin errores y 0 colores fijos en código.' } };

  // Orden: una fase solo está disponible cuando las anteriores (no omitidas) están hechas
  let blockedBy = null;
  for (const ph of PHASES) {
    const s = out[ph];
    if (blockedBy && s.status !== 'done' && s.status !== 'skipped') {
      s.waitingFor = blockedBy;
    }
    if (!blockedBy && !['done', 'skipped'].includes(s.status)) blockedBy = ph;
  }
  return out;
}

function syncState(root, paths, flags) {
  let state = loadState(paths);
  if (!state) state = emptyState(flags?.scope);
  const phases = computePhases(root, paths, state);
  for (const ph of PHASES) {
    const prev = state.phases[ph] || {};
    state.phases[ph] = {
      ...prev,
      status: phases[ph].status,
      artifacts: phases[ph].artifacts || prev.artifacts || [],
      approvedBy: phases[ph].approvedBy ?? prev.approvedBy ?? null,
      approvedAt: phases[ph].approvedAt ?? prev.approvedAt ?? null,
    };
  }
  state.currentPhase = PHASES.find((ph) => !['done', 'skipped'].includes(phases[ph].status)) || 'FIN';
  state.updatedAt = nowIso();
  return { state, phases };
}

/* -------------------- Lista de trabajo por pantalla (D6 sin token-codemod) -------------------- */

const TW_HINTS = [
  [/^bg-white$/, 'bg-background / bg-card'],
  [/^bg-black$/, 'bg-foreground'],
  [/^text-white$/, 'text-primary-foreground (sobre primario) o text-background'],
  [/^text-black$/, 'text-foreground'],
  [/^bg-\w+-(50|100)$/, 'bg-muted'],
  [/^bg-\w+-(200|300)$/, 'bg-accent / bg-muted'],
  [/^bg-\w+-(800|900|950)$/, 'bg-card / bg-background (fijo oscuro)'],
  [/^border-\w+-(100|200|300)$/, 'border-border'],
  [/^border-\w+-\d+$/, 'border-input / border-border'],
  [/^text-\w+-(400|500|600)$/, 'text-muted-foreground'],
  [/^text-\w+-(700|800|900|950)$/, 'text-foreground'],
];

function nearestToken(value, lightTokens, prop = '') {
  const rgb = (h) => {
    const c = String(h).replace('#', '');
    return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  };
  let a = null;
  const hm = String(value).match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i);
  const rm = String(value).match(/rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i);
  if (hm) a = rgb(hm[1].length === 3 ? hm[1].split('').map((x) => x + x).join('') : hm[1]);
  else if (rm) a = [Number(rm[1]), Number(rm[2]), Number(rm[3])];
  if (!a) return null;
  // color/fill/stroke → tokens de primer plano; fondos y bordes → el resto
  const wantsFg = /^(color|fill|stroke|caret-color|text-)/i.test(prop);
  const isFg = (n) => /foreground$/.test(n) || ['foreground', 'link', 'link-hover', 'ring'].includes(n);
  let best = null;
  let bestD = Infinity;
  for (const [name, val] of Object.entries(lightTokens || {})) {
    if (typeof val !== 'string' || !/^#[0-9a-f]{6}/i.test(val)) continue;
    if (prop && wantsFg !== isFg(name)) continue;
    const b = rgb(val.slice(1, 7));
    const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d < bestD) { bestD = d; best = name; }
  }
  return best && bestD < 60 ? best : null;
}

function screenForFile(file, screens) {
  const f = file.replace(/\\/g, '/').toLowerCase();
  let best = null;
  let bestLen = 0;
  for (const s of screens) {
    const segs = String(s.path || '').split('/').filter((x) => x && !x.startsWith(':') && !x.startsWith('['));
    if (!segs.length) continue;
    const key = segs.join('/').toLowerCase();
    const last = segs[segs.length - 1].toLowerCase();
    if (f.includes(`/${key}/`) || f.includes(`/${key}.`)) {
      if (key.length > bestLen) { best = s; bestLen = key.length; }
    } else if (f.includes(`/${last}/`) || f.includes(`/${last}.`) || f.includes(`${last}.component`)) {
      if (last.length > bestLen) { best = s; bestLen = last.length; }
    }
  }
  return best;
}

const GENERATED_CSS = 'design-tokens.generated.css';

/** Archivos del proyecto (fuera de docs/) que importan o referencian el CSS generado. */
function findGeneratedCssConsumers(root) {
  const consumers = [];
  const walk = (dir) => {
    for (const e of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) {
      if (['node_modules', '.git', 'dist', 'build', '.next', '.angular', '.nuxt', 'coverage', 'docs', '.claude'].includes(e.name)) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.(css|scss|ts|tsx|js|jsx|mjs|json|html|vue)$/.test(e.name) && !e.name.endsWith(GENERATED_CSS)
        && fs.readFileSync(full, 'utf8').includes(GENERATED_CSS)) consumers.push(path.relative(root, full));
    }
  };
  walk(root);
  return consumers;
}

function buildWorklist(root, paths) {
  const tokensScript = skillScript('D2');
  if (!tokensScript) throw new Error('design-tokens-source no está instalada.');
  const ex = runCli(tokensScript, ['extract', '--json', '--no-write'], root).json;
  if (!ex) throw new Error('No se pudo leer la extracción de tokens.');
  const t = readJsonSafe(paths.tokens) || {};
  const b = t.brand || {};
  const u = t.utilities || {};
  const fromV1 = { background: b.bodyBg, foreground: b.foreground, card: b.surface, primary: b.primary, secondary: b.secondary,
    accent: b.accent, muted: b.muted, 'muted-foreground': b.mutedForeground, border: b.border,
    destructive: u.error, success: u.success, warning: u.warning, info: u.info };
  const lightTokens = { ...Object.fromEntries(Object.entries(fromV1).filter(([, v]) => v)), ...(t.schemes?.light?.semantic || {}) };
  const spec = readJsonSafe(paths.screensSpec);
  const screens = Array.isArray(spec?.screens) ? spec.screens : [];

  const byFile = new Map();
  const push = (file, item) => {
    if (!byFile.has(file)) byFile.set(file, []);
    byFile.get(file).push(item);
  };
  for (const c of ex.themeFixedColors || []) {
    const tok = nearestToken(c.value, lightTokens, c.prop);
    push(c.file, { line: c.line, kind: 'css-fixed-color', found: `${c.prop}: ${c.value}`, suggestion: tok ? `var(--${tok}-hex) o hsl(var(--${tok}))` : 'token semántico equivalente' });
  }
  for (const h of ex.hardcodedHexInComponents || []) {
    for (const m of h.matches) {
      const tok = nearestToken(m, lightTokens, m.split('-[')[0]);
      push(h.file, { line: h.line, kind: 'tailwind-hex', found: m, suggestion: tok ? m.replace(/\[#[0-9a-f]+\]/i, tok) : 'clase con token semántico' });
    }
  }
  for (const n of ex.tailwindFixedNeutrals || []) {
    for (const m of n.matches) {
      const hint = TW_HINTS.find(([re]) => re.test(m));
      push(n.file, { line: n.line, kind: 'tailwind-neutral', found: m, suggestion: hint ? hint[1] : `añadir variante dark: o usar token` });
    }
  }
  for (const v of ex.parity?.missingInDark || []) {
    const entry = ex.schemes?.light?.[v];
    push(entry?.file || '(css global)', { line: entry?.line || 0, kind: 'css-missing-dark', found: `${v} sin valor oscuro`, suggestion: 'importar design-tokens.generated.css y retirar este bloque manual (el generado ya trae claro + oscuro)' });
  }

  // ¿El proyecto consume el CSS generado? Si no, ningún cambio de tokens llega a la interfaz.
  if (!findGeneratedCssConsumers(root).length) {
    push('(configuración)', { line: 0, kind: 'setup', found: `${GENERATED_CSS} no se importa en ningún archivo del proyecto`, suggestion: 'añadir @import en el CSS global (globals.css / styles.scss) o en angular.json → styles, antes de los estilos propios' });
  }

  const groups = new Map();
  for (const [file, items] of byFile) {
    const s = screenForFile(file, screens);
    const key = s ? s.id || s.path : 'compartido';
    if (!groups.has(key)) {
      groups.set(key, { screen: s ? (s.id || s.path) : 'compartido', label: s ? `${s.id || ''} ${s.name || s.path}`.trim() : 'Componentes y estilos compartidos', route: s?.path || null, files: [], findings: 0, status: 'pending' });
    }
    const g = groups.get(key);
    g.files.push({ file, findings: items.length, items: items.sort((a, b) => a.line - b.line) });
    g.findings += items.length;
  }
  const list = [...groups.values()].sort((a, b) => (a.screen === 'compartido' ? -1 : b.screen === 'compartido' ? 1 : b.findings - a.findings));
  const worklist = {
    schemaVersion: 1,
    generatedAt: nowIso(),
    mappedBy: screens.length ? 'heuristica-ruta↔archivo (docs/frontend/screens-spec.json)' : 'sin screens-spec.json: agrupado como compartido',
    totals: { files: byFile.size, findings: [...byFile.values()].reduce((n, x) => n + x.length, 0), screens: list.length },
    screens: list,
  };
  writeJson(paths.worklist, worklist);
  const md = [
    '# Migración a tokens — lista de trabajo por pantalla',
    '',
    `Fecha: ${worklist.generatedAt.slice(0, 10)} · ${worklist.totals.findings} hallazgos · ${worklist.totals.files} archivos · agrupación: ${worklist.mappedBy}`,
    '',
    '> [!IMPORTANT]',
    '> Puerta D6: no se modifica ningún componente hasta que el usuario apruebe este plan (`seed rediseno aprobar --phase D6`).',
    '> Después se aplica pantalla por pantalla con `/screen-builder-sdd`, se revisa con `/frontend-review` y se cierra con `seed rediseno verificar`.',
    '> Primero los estilos compartidos: arreglan muchas pantallas a la vez.',
    '',
  ];
  for (const g of list) {
    md.push(`## ${g.label}${g.route ? ` — \`${g.route}\`` : ''} (${g.findings})`, '');
    for (const f of g.files) {
      md.push(`**\`${f.file}\`**`, '', '| Línea | Tipo | Encontrado | Sugerencia |', '| :-: | :-- | :-- | :-- |');
      for (const it of f.items.slice(0, 40)) md.push(`| ${it.line || '—'} | ${it.kind} | \`${String(it.found).replace(/\|/g, '\\|')}\` | ${it.suggestion} |`);
      if (f.items.length > 40) md.push(`| … | | ${f.items.length - 40} más | |`);
      md.push('');
    }
  }
  if (!list.length) md.push('✅ No hay colores fijos, hex sueltos ni clases neutras sin `dark:` en el código.', '');
  writeText(paths.worklistMd, md.join('\n'));
  return worklist;
}

/* -------------------- Subcomandos -------------------- */

const ICON = { done: '✅', pending: '⬜', in_progress: '🔄', awaiting_approval: '⏸️', skipped: '➖', blocked: '⛔' };

function printPhases(phases) {
  for (const ph of PHASES) {
    const s = phases[ph];
    const extra = s.waitingFor ? ` (espera a ${s.waitingFor})` : '';
    console.log(`  ${ICON[s.status] || '•'} ${ph} ${PHASE_NAME[ph]} — ${s.status}${extra}`);
    if (s.note) console.log(`       ${s.note}`);
  }
}

function cmdInit(root, flags) {
  const paths = resolvePaths(root);
  if (fs.existsSync(paths.state) && !flags.force) {
    console.log(`ℹ️  Ya existe ${path.relative(root, paths.state)} (usa --force para reiniciar).`);
    return cmdStatus(root, flags);
  }
  const scope = flags.scope === 'full' ? 'full' : 'dark';
  writeJson(paths.state, emptyState(scope));
  const { state, phases } = syncState(root, paths, flags);
  writeJson(paths.state, state);
  writeText(paths.reportMd, reportMarkdown(root, paths, state, phases));
  if (flags.json) return console.log(JSON.stringify({ state, phases }, null, 2));
  console.log(`✅ Rediseño iniciado (alcance: ${scope}) → ${path.relative(root, paths.state)}`);
  printPhases(phases);
  const n = nextAction(phases);
  if (n) console.log(`\n▶️  Siguiente: ${n.cmd}\n   ${n.why}`);
}

function nextAction(phases) {
  for (const ph of PHASES) {
    const s = phases[ph];
    if (['done', 'skipped'].includes(s.status)) continue;
    if (s.status === 'blocked') return { phase: ph, cmd: '(bloqueado)', why: s.note };
    return { phase: ph, ...(s.action || { cmd: '—', why: '' }) };
  }
  return null;
}

function cmdStatus(root, flags) {
  const paths = resolvePaths(root);
  const { state, phases } = syncState(root, paths, flags);
  if (fs.existsSync(paths.state)) writeJson(paths.state, state);
  const n = nextAction(phases);
  if (flags.json) return console.log(JSON.stringify({ currentPhase: state.currentPhase, phases, next: n }, null, 2));
  console.log(`=== Rediseño visual — estado (${root}) ===`);
  if (!fs.existsSync(paths.state)) console.log('  (sin redesign-state.json: ejecuta `seed rediseno iniciar`)');
  printPhases(phases);
  if (n) console.log(`\n▶️  Siguiente (${n.phase}): ${n.cmd}\n   ${n.why}`);
  else console.log('\n🎉 Rediseño completo y verificado.');
}

function cmdNext(root, flags) {
  const paths = resolvePaths(root);
  let { phases } = syncState(root, paths, flags);
  let n = nextAction(phases);
  if (n?.internal === 'worklist') {
    const wl = buildWorklist(root, paths);
    ({ phases } = syncState(root, paths, flags));
    n = nextAction(phases);
    if (!flags.json) console.log(`🗂️  Lista de trabajo creada: ${path.relative(root, paths.worklistMd)} (${wl.totals.findings} hallazgos, ${wl.totals.screens} grupos).`);
  }
  const { state } = syncState(root, paths, flags);
  if (fs.existsSync(paths.state)) writeJson(paths.state, state);
  if (flags.json) return console.log(JSON.stringify({ next: n }, null, 2));
  if (!n) return console.log('🎉 No queda nada pendiente: el rediseño está verificado.');
  console.log(`▶️  ${n.phase} · ${PHASE_NAME[n.phase]}`);
  console.log(`   Acción: ${n.cmd}`);
  console.log(`   Motivo: ${n.why}`);
  if (n.gate) console.log('   ⏸️  Puerta de aprobación: presenta los artefactos al usuario y ejecuta `aprobar` SOLO tras su "sí" explícito.');
  if (n.skill) console.log('   🧩 Paso de agente: invoca la skill indicada; esta CLI no edita componentes.');
}

function cmdApprove(root, flags) {
  const paths = resolvePaths(root);
  const phase = String(flags.phase || '').toUpperCase();
  if (!GATES.has(phase)) {
    console.error('❌ Indica la puerta: --phase D3 | D4 | D6.');
    process.exit(2);
  }
  let { state, phases } = syncState(root, paths, flags);
  if (phases[phase].status !== 'awaiting_approval') {
    console.error(`❌ ${phase} no está esperando aprobación (estado: ${phases[phase].status}).`);
    process.exit(2);
  }
  const by = typeof flags.by === 'string' ? flags.by : null;
  const approvedAt = nowIso();
  state.phases[phase] = { ...state.phases[phase], approvedBy: by, approvedAt };
  if (phase === 'D6' && skillScript('D6')) state.phases.D6.planId = readJsonSafe(paths.migrationPlan)?.planId || null;
  writeJson(paths.state, state);
  const log = [];
  if (phase === 'D3') {
    const apply = runCli(skillScript('D3'), ['apply', '--approved', '--json', ...(by ? ['--by', by] : [])], root);
    if (apply.code !== 0) {
      console.error(`❌ Falló la aplicación del tema oscuro:\n${apply.stderr || apply.stdout}`);
      process.exit(1);
    }
    log.push(`Tema oscuro escrito en design-tokens.json → schemes.dark (${apply.json?.tokens ?? '?'} tokens).`);
    const gen = runCli(skillScript('D2'), ['generate'], root);
    log.push(gen.code === 0 ? 'CSS regenerado (design-tokens.generated.css con bloque oscuro).' : `⚠️ generate devolvió ${gen.code}: ${gen.stderr}`);
  }
  ({ state, phases } = syncState(root, paths, flags));
  writeJson(paths.state, state);
  writeText(paths.reportMd, reportMarkdown(root, paths, state, phases));
  const n = nextAction(phases);
  if (flags.json) return console.log(JSON.stringify({ phase, approvedBy: by, approvedAt, log, next: n }, null, 2));
  console.log(`✅ ${phase} aprobada${by ? ` por ${by}` : ''} (${approvedAt}).`);
  for (const l of log) console.log(`   • ${l}`);
  if (n) console.log(`▶️  Siguiente (${n.phase}): ${n.cmd}`);
}

function cmdVerify(root, flags) {
  const paths = resolvePaths(root);
  const checks = [];
  const add = (id, label, ok, detail) => checks.push({ id, label, ok, detail });

  const tokensScript = skillScript('D2');
  const audit = tokensScript ? runCli(tokensScript, ['audit', '--scheme', 'all', '--strict', '--json'], root) : null;
  add('V1', 'Auditoría de tokens claro + oscuro (WCAG 2.2 AA, paridad) sin errores', Boolean(audit?.json?.passed),
    audit?.json ? `${audit.json.errors.length} errores · esquemas: ${audit.json.schemesAudited.join(', ')}` : 'design-tokens-source no disponible');
  const t = readJsonSafe(paths.tokens);
  add('V2', 'El tema oscuro está aprobado (schemes.dark.origin = approved)', t?.schemes?.dark?.origin === 'approved', t?.schemes?.dark?.origin || 'sin tema oscuro');

  const darkScript = skillScript('D3');
  const diag = darkScript ? runCli(darkScript, ['diagnose', '--json'], root).json : null;
  add('V3', 'Diagnóstico del tema oscuro sin errores (DT-001…DT-012)', Boolean(diag) && diag.counts.errors === 0,
    diag ? `puntuación ${diag.score}/100 · ${diag.counts.errors} errores · ${diag.counts.warnings} avisos` : 'dark-theme-architect no disponible');

  const fixed = audit?.json?.codeFindings;
  const leaks = fixed ? fixed.themeFixedColors + fixed.hardcodedHex + fixed.tailwindFixedNeutrals : null;
  add('V4', 'Sin colores fijos en el código (CSS, hex en Tailwind, neutros sin dark:)', leaks === 0,
    fixed ? `${fixed.themeFixedColors} CSS · ${fixed.hardcodedHex} hex Tailwind · ${fixed.tailwindFixedNeutrals} neutros sin dark:` : 'sin datos');

  const consumers = findGeneratedCssConsumers(root);
  add('V5', `El proyecto importa ${GENERATED_CSS}`, consumers.length > 0, consumers.slice(0, 3).join(', ') || 'ningún archivo lo importa');

  for (const [ph, args] of [['D4', ['validate', '--strict', '--json']], ['D5', ['verify', '--strict', '--json']], ['D6', ['scan', '--strict', '--json']]]) {
    const sc = skillScript(ph);
    if (!sc) continue;
    const r = runCli(sc, args, root);
    add(`V-${ph}`, `${SKILL_OF[ph].skill} ${args[0]}`, r.code === 0, r.code === 0 ? 'ok' : (r.stderr || r.stdout || '').slice(0, 200));
  }

  const passed = checks.every((c) => c.ok);
  const report = { schemaVersion: 1, generatedAt: nowIso(), generatedAtMs: Date.now(), passed, checks, manual: ['/frontend-review sobre las pantallas tocadas', 'Revisión visual del usuario en claro y en oscuro'] };
  writeJson(paths.verification, report);
  const { state, phases } = syncState(root, paths, flags);
  if (fs.existsSync(paths.state)) writeJson(paths.state, state);
  writeText(paths.reportMd, reportMarkdown(root, paths, state, phases));
  if (flags.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`=== Verificación final del rediseño (D7): ${root} ===`);
    for (const c of checks) console.log(`  ${c.ok ? '✅' : '❌'} ${c.id} ${c.label} — ${c.detail}`);
    console.log(passed ? '\n🎉 Verificación superada.' : '\n⛔ Verificación no superada: corrige los puntos ❌ y vuelve a ejecutar.');
    console.log('   Pendiente manual: /frontend-review sobre las pantallas tocadas y revisión visual del usuario.');
  }
  if (flags.strict && !passed) process.exit(1);
}

function reportMarkdown(root, paths, state, phases) {
  const diag = readJsonSafe(paths.diagnosis);
  const prop = readJsonSafe(paths.proposal);
  const wl = readJsonSafe(paths.worklist);
  const ver = readJsonSafe(paths.verification);
  const n = nextAction(phases);
  const lines = [
    '# Rediseño visual — estado',
    '',
    `Inicio: ${String(state.startedAt).slice(0, 10)} · Alcance: \`${state.scope}\` · Fase actual: **${state.currentPhase}**`,
    '',
    '| Fase | Nombre | Estado | Aprobación | Artefactos / nota |',
    '| :-: | :-- | :-: | :-- | :-- |',
  ];
  for (const ph of PHASES) {
    const s = phases[ph];
    const st = state.phases[ph] || {};
    const appr = GATES.has(ph) ? (st.approvedAt ? `${st.approvedBy || 'usuario'} · ${String(st.approvedAt).slice(0, 10)}` : 'pendiente') : '—';
    const art = (s.artifacts || []).map((a) => `\`${a.replace(/\\/g, '/')}\``).join(', ') || s.note || '';
    lines.push(`| ${ph} | ${PHASE_NAME[ph]} | ${ICON[s.status] || ''} ${s.status} | ${appr} | ${art} |`);
  }
  lines.push('', '## Indicadores', '');
  if (diag) lines.push(`- Diagnóstico oscuro: **${diag.score}/100** (${diag.status}, ${diag.counts.errors} errores, ${diag.counts.warnings} avisos).`);
  if (prop) lines.push(`- Propuesta: ${prop.scoreBefore} → **${prop.scoreAfter}/100** · ${prop.contrast.filter((c) => c.ok).length}/${prop.contrast.length} pares de contraste · estado \`${prop.status}\`.`);
  if (wl) lines.push(`- Migración: ${wl.totals.findings} hallazgos en ${wl.totals.files} archivos (${wl.screens.filter((s) => s.status === 'done').length}/${wl.screens.length} grupos cerrados).`);
  if (ver) lines.push(`- Verificación: ${ver.passed ? '✅ superada' : '❌ no superada'} (${String(ver.generatedAt).slice(0, 10)}).`);
  lines.push('', '## Siguiente acción', '', n ? `**${n.phase}** — \`${n.cmd}\`: ${n.why}` : 'Rediseño completo y verificado.', '');
  return lines.join('\n');
}

function cmdReport(root, flags) {
  const paths = resolvePaths(root);
  const { state, phases } = syncState(root, paths, flags);
  if (fs.existsSync(paths.state)) writeJson(paths.state, state);
  const md = reportMarkdown(root, paths, state, phases);
  writeText(paths.reportMd, md);
  if (flags.json) console.log(JSON.stringify({ report: path.relative(root, paths.reportMd) }, null, 2));
  else console.log(`📄 ${path.relative(root, paths.reportMd)}\n\n${md}`);
}

function cmdDone(root, flags) {
  const paths = resolvePaths(root);
  const wl = readJsonSafe(paths.worklist);
  const screen = flags.screen;
  if (!wl || !screen) {
    console.error('❌ Uso: seed rediseno cerrar --screen <id|compartido> (requiere 06-migracion/worklist.json).');
    process.exit(2);
  }
  const g = wl.screens.find((s) => s.screen === screen);
  if (!g) {
    console.error(`❌ No existe el grupo "${screen}" en la lista de trabajo.`);
    process.exit(2);
  }
  g.status = 'done';
  g.closedAt = nowIso();
  writeJson(paths.worklist, wl);
  console.log(`✅ Grupo "${g.label}" marcado como hecho. Ejecuta \`seed rediseno verificar\` para confirmarlo contra el código.`);
}

function main() {
  const [rawCmd, ...rest] = process.argv.slice(2);
  const cmd = (rawCmd || '').toLowerCase();
  const flags = parseFlags(rest);
  const root = path.resolve(flags.dir || process.cwd());
  if (!cmd || ['-h', '--help', 'ayuda', 'help'].includes(cmd)) {
    console.log('Uso: node scripts/orchestrator-cli.mjs <init|status|next|approve|verify|report|close> [--dir] [--json] [--strict]');
    console.log('  alias: iniciar | estado | siguiente | aprobar --phase D3|D4|D6 [--by] | verificar | reporte | cerrar --screen <id>');
    process.exit(0);
  }
  try {
    if (cmd === 'init' || cmd === 'iniciar') cmdInit(root, flags);
    else if (cmd === 'status' || cmd === 'estado') cmdStatus(root, flags);
    else if (cmd === 'next' || cmd === 'siguiente') cmdNext(root, flags);
    else if (cmd === 'approve' || cmd === 'aprobar') cmdApprove(root, flags);
    else if (cmd === 'verify' || cmd === 'verificar') cmdVerify(root, flags);
    else if (cmd === 'report' || cmd === 'reporte') cmdReport(root, flags);
    else if (cmd === 'close' || cmd === 'cerrar') cmdDone(root, flags);
    else {
      console.error(`❌ Subcomando desconocido: ${rawCmd}`);
      process.exit(2);
    }
  } catch (err) {
    console.error(`❌ ${err.message}`);
    process.exit(1);
  }
}

main();
