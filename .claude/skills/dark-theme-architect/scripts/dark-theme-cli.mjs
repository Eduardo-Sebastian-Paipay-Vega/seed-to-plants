#!/usr/bin/env node
/**
 * Dark Theme Architect — CLI sin dependencias (sub-capa D3 de la Capa de Diseño).
 *
 *   diagnose | diagnosticar   Evalúa el tema oscuro actual con las reglas DT-001…DT-012.
 *                             → docs/diseno/02-diagnostico/dark-diagnosis.json + DIAGNOSTICO_TEMA_OSCURO.md
 *   propose  | proponer       Propone tokens oscuros (genera desde el claro o refina el oscuro actual).
 *                             → docs/diseno/03-propuesta/dark-proposal.json + PROPUESTA_TEMA_OSCURO.md + dark-preview.html
 *   apply    | aplicar        Escribe la propuesta en design-tokens.json → schemes.dark (origin "approved").
 *                             Exige --approved: solo tras la aprobación explícita del usuario.
 *
 * Flags comunes: --dir <proyecto> --json --strict
 * propose: --mode generate|refine  --bg-lightness 9  --elevation-step 3  --neutral-saturation <0-30>  --hue <0-360>
 * apply:   --approved  [--by "Nombre"]
 *
 * Contrato: references/design-layer-contract.md · Reglas: references/dark-theme-rules.md
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  CANONICAL_TOKENS, CONTRAST_PAIRS, canonicalName, contrastRatio, ensureContrast, hexToHsl, hexToRgb,
  hslToHex, normalizeToHex, pickForeground, relativeLuminance, resolveSemanticMap, rgbToHex,
} from './color-core.mjs';

const today = () => new Date().toISOString().slice(0, 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round1 = (n) => Math.round(n * 10) / 10;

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

function resolvePaths(root) {
  const tk = readJsonSafe(path.join(root, 'toolkit.config.json'));
  const d = tk?.design || {};
  const layerDir = path.join(root, d.layer_dir || path.join('docs', 'diseno'));
  const candidates = [
    d.tokens_file ? path.join(root, d.tokens_file) : null,
    path.join(root, 'docs', 'diseno', 'design-tokens.json'),
    path.join(root, 'design-tokens.json'),
  ].filter(Boolean);
  const tokensPath = candidates.find((p) => fs.existsSync(p)) || candidates[0];
  return {
    tokensPath,
    layerDir,
    extracted: path.join(layerDir, '01-extraccion', 'extracted-tokens.json'),
    diagnosisJson: path.join(layerDir, '02-diagnostico', 'dark-diagnosis.json'),
    diagnosisMd: path.join(layerDir, '02-diagnostico', 'DIAGNOSTICO_TEMA_OSCURO.md'),
    proposalJson: path.join(layerDir, '03-propuesta', 'dark-proposal.json'),
    proposalMd: path.join(layerDir, '03-propuesta', 'PROPUESTA_TEMA_OSCURO.md'),
    previewHtml: path.join(layerDir, '03-propuesta', 'dark-preview.html'),
    previousDark: path.join(layerDir, '03-propuesta', 'dark-previous.json'),
    stateJson: path.join(layerDir, 'redesign-state.json'),
  };
}

/* -------------------- Carga de esquemas claro / oscuro -------------------- */

function deriveLightFromBrand(t) {
  const b = t?.brand || {};
  const u = t?.utilities || {};
  const out = {};
  const set = (k, v) => { const hex = normalizeToHex(v); if (hex) out[k] = hex; };
  set('background', b.bodyBg || b.surface);
  set('foreground', b.foreground);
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
  set('sidebar-bg', b.surface);
  set('sidebar-foreground', b.foreground);
  set('sidebar-border', b.border);
  return out;
}

function fromExtracted(extracted, scheme) {
  const out = {};
  for (const e of Object.values(extracted?.schemes?.[scheme] || {})) {
    const canon = e.canonical || canonicalName(e.name || '');
    if (canon && e.hex && !out[canon]) out[canon] = e.hex;
  }
  return out;
}

function loadSchemes(root) {
  const paths = resolvePaths(root);
  const t = readJsonSafe(paths.tokensPath);
  const extracted = readJsonSafe(paths.extracted);
  const notes = [];

  let light = {};
  let lightSource = 'none';
  if (t?.schemes?.light?.semantic && Object.keys(t.schemes.light.semantic).length) {
    light = { ...deriveLightFromBrand(t), ...resolveSemanticMap(t.schemes.light.semantic, t).tokens };
    lightSource = `design-tokens.json (schemes.light, ${t.schemes.light.origin || 'sin origen'})`;
  } else if (Object.keys(fromExtracted(extracted, 'light')).length) {
    light = fromExtracted(extracted, 'light');
    lightSource = '01-extraccion/extracted-tokens.json (claro)';
  } else if (t?.brand) {
    light = deriveLightFromBrand(t);
    lightSource = 'design-tokens.json (brand v1)';
  }

  let dark = {};
  let darkSource = 'none';
  let darkOrigin = null;
  if (t?.schemes?.dark?.semantic && Object.keys(t.schemes.dark.semantic).length) {
    const r = resolveSemanticMap(t.schemes.dark.semantic, t);
    dark = r.tokens;
    darkOrigin = t.schemes.dark.origin || null;
    darkSource = `design-tokens.json (schemes.dark, ${darkOrigin || 'sin origen'})`;
    for (const e of r.errors) notes.push(`schemes.dark → ${e}`);
  } else if (Object.keys(fromExtracted(extracted, 'dark')).length) {
    dark = fromExtracted(extracted, 'dark');
    darkSource = '01-extraccion/extracted-tokens.json (oscuro)';
  }
  if (!t) notes.push(`No existe ${path.relative(root, paths.tokensPath)}: ejecuta antes \`seed tokens extraer --merge\` o \`seed tokens iniciar\`.`);
  if (!extracted) notes.push('No hay evidencia de extracción (01-extraccion/extracted-tokens.json): ejecuta `seed tokens extraer` para incluir los colores fijos del código.');
  return { paths, t, extracted, light, dark, lightSource, darkSource, darkOrigin, notes };
}

/* -------------------- Reglas de diagnóstico -------------------- */

const SURFACE_LADDER = ['background', 'surface-0', 'surface-1', 'surface-2', 'surface-3', 'surface-4'];
const CONTAINER_LADDER = ['background', 'card', 'popover'];
const CHROMATIC = ['primary', 'accent', 'destructive', 'success', 'warning', 'info'];
const NEUTRAL_SURFACES = ['background', 'surface-0', 'surface-1', 'surface-2', 'surface-3', 'surface-4', 'card', 'popover', 'muted'];
const MUST_CHANGE = ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'muted', 'muted-foreground', 'border', 'input', 'sidebar-bg', 'sidebar-foreground'];

function diagnoseScheme(dark, light) {
  const findings = [];
  const add = (id, severity, token, message, recommendation, value) => findings.push({ id, severity, token, message, recommendation, value: value ?? (token ? dark[token] : undefined) });
  const L = (hex) => hexToHsl(hex)?.l ?? null;

  if (!Object.keys(dark).length) {
    add('DT-000', 'error', null, 'El proyecto no tiene tema oscuro (ni en design-tokens.json ni en el CSS extraído).', 'Ejecuta `propose --mode generate` para construirlo a partir del tema claro.');
    return findings;
  }

  const bg = dark.background || dark['surface-0'];
  if (bg && relativeLuminance(bg) > 0.2) {
    add('DT-008', 'error', 'background', `El fondo del tema oscuro no es oscuro (luminancia ${round1(relativeLuminance(bg) * 100)}%).`, 'Usa un fondo con luminosidad HSL entre 6% y 12%.', bg);
  }
  for (const k of ['background', 'surface-0', 'card']) {
    if (dark[k] && L(dark[k]) < 3) {
      add('DT-001', 'warning', k, `Negro puro o casi puro (${dark[k]}): provoca halo en el texto y deja sin margen para expresar elevación.`, 'Sube la luminosidad a 6–12% y tiñe el neutro con el tono de marca (saturación 4–14%).');
    }
  }
  for (const k of ['foreground', 'card-foreground', 'popover-foreground']) {
    if (dark[k] && L(dark[k]) > 98) {
      add('DT-002', 'warning', k, `Blanco puro (${dark[k]}) sobre fondo oscuro: deslumbra en lectura prolongada.`, 'Usa un blanco atenuado (luminosidad 87–95%).');
    }
  }

  const ladder = SURFACE_LADDER.filter((k) => dark[k]);
  const definedSteps = ['surface-1', 'surface-2', 'surface-3'].filter((k) => dark[k]).length;
  if (definedSteps < 3) {
    add('DT-003', 'warning', 'surface-1', `Escala de elevación incompleta (${definedSteps}/3 de surface-1…surface-3 definidos).`, 'Define surface-0…surface-4 subiendo 2–5 puntos de luminosidad por nivel: cuanto más alto el elemento, más claro.');
  }
  for (let i = 1; i < ladder.length; i++) {
    const prev = ladder[i - 1];
    const cur = ladder[i];
    if (prev === 'background' && cur === 'surface-0') continue;
    if (L(dark[cur]) < L(dark[prev]) + 1) {
      add('DT-003', 'error', cur, `La elevación no sube: ${cur} (${round1(L(dark[cur]))}%) no es más claro que ${prev} (${round1(L(dark[prev]))}%).`, 'En oscuro la elevación se expresa aclarando la superficie, no con sombra.');
    }
  }
  const containers = CONTAINER_LADDER.filter((k) => dark[k]);
  for (let i = 1; i < containers.length; i++) {
    if (L(dark[containers[i]]) + 0.5 < L(dark[containers[i - 1]])) {
      add('DT-003', 'warning', containers[i], `${containers[i]} es más oscuro que ${containers[i - 1]}: el contenedor parece hundido.`, 'Card y popover deben quedar uno o dos niveles por encima del fondo.');
    }
  }

  for (const k of CHROMATIC) {
    const h = dark[k] && hexToHsl(dark[k]);
    if (h && h.s > 85 && h.l > 30 && h.l < 65) {
      add('DT-004', 'warning', k, `Color de marca/estado muy saturado (S ${Math.round(h.s)}%): vibra sobre fondo oscuro.`, 'Baja la saturación 10–20 puntos y sube la luminosidad hasta cumplir contraste.');
    }
  }
  for (const k of ['primary', 'accent']) {
    if (dark[k] && light[k] && L(dark[k]) + 5 < L(light[k])) {
      add('DT-012', 'warning', k, `${k} es más oscuro en el tema oscuro (${round1(L(dark[k]))}%) que en el claro (${round1(L(light[k]))}%).`, 'Sobre fondo oscuro los colores de marca deben aclararse, no oscurecerse.');
    }
  }

  for (const pair of CONTRAST_PAIRS) {
    const fg = dark[pair.fg];
    const b = dark[pair.bg];
    if (!fg || !b) continue;
    const ratio = contrastRatio(fg, b);
    if (ratio < pair.min) {
      add('DT-005', 'error', pair.fg, `Contraste ${ratio}:1 < ${pair.min}:1 en ${pair.fg} sobre ${pair.bg} (${fg} / ${b}).`, 'Ajusta la luminosidad del primer plano (o del fondo) hasta cumplir WCAG 2.2 AA.', fg);
    }
  }

  for (const k of CANONICAL_TOKENS) {
    if (light[k] && !dark[k]) add('DT-006', 'error', k, `"${k}" existe en el tema claro pero no en el oscuro: heredará el valor claro.`, 'Define su valor oscuro.');
  }
  for (const k of MUST_CHANGE) {
    if (light[k] && dark[k] && light[k] === dark[k]) add('DT-007', 'error', k, `"${k}" vale lo mismo en claro y oscuro (${dark[k]}).`, 'Los tokens de fondo, texto y borde deben cambiar con el tema.');
  }

  if (dark.border && bg) {
    const r = contrastRatio(dark.border, bg);
    if (r < 1.15) add('DT-009', 'warning', 'border', `Borde casi invisible sobre el fondo (${r}:1).`, 'Sube el borde a ~1.3–1.8:1 respecto del fondo; para controles usa border-strong (≥ 3:1).');
    if (r > 4) add('DT-009', 'info', 'border', `Borde muy marcado sobre el fondo (${r}:1): en oscuro se percibe áspero.`, 'Reserva el contraste alto para border-strong/input y el foco.');
  }
  if (dark['shadow-color'] && relativeLuminance(dark['shadow-color']) > 0.1) {
    add('DT-010', 'warning', 'shadow-color', `Sombra clara (${dark['shadow-color']}): en oscuro parece un resplandor.`, 'Usa #000000 con más opacidad y apóyate en la escala de superficies para la elevación.');
  }
  for (const k of NEUTRAL_SURFACES) {
    const h = dark[k] && hexToHsl(dark[k]);
    if (h && h.s > 35 && h.l < 30) {
      add('DT-011', 'warning', k, `Superficie neutra demasiado saturada (S ${Math.round(h.s)}%).`, 'Las superficies oscuras llevan un tinte sutil de marca (S 4–20%), no color pleno.');
    }
  }
  return findings;
}

function scoreOf(findings) {
  const e = findings.filter((f) => f.severity === 'error').length;
  const w = findings.filter((f) => f.severity === 'warning').length;
  return clamp(100 - e * 8 - w * 3, 0, 100);
}

/* -------------------- Generación de la propuesta -------------------- */

function mix(a, b, weightA) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex({ r: x.r * weightA + y.r * (1 - weightA), g: x.g * weightA + y.g * (1 - weightA), b: x.b * weightA + y.b * (1 - weightA) });
}

function generateDark(light, params) {
  const P = hexToHsl(light.primary || '#2563EB');
  const hue = params.hue ?? P.h;
  const ns = params.neutralSaturation ?? clamp(Math.round(P.s * 0.15), 4, 14);
  const bgL = params.bgLightness;
  const step = params.elevationStep;
  const N = (l, s = ns) => hslToHex(hue, s, clamp(l, 0, 100));
  const out = {};
  const why = {};
  const set = (k, v, reason) => { out[k] = v; why[k] = reason; };

  set('background', N(bgL), `Neutro tintado con el tono de marca (H ${Math.round(hue)}, S ${ns}%, L ${bgL}%): sin negro puro.`);
  set('surface-0', out.background, 'Nivel 0 = lienzo.');
  for (let i = 1; i <= 4; i++) set(`surface-${i}`, N(bgL + step * i), `Elevación nivel ${i}: +${step * i} puntos de luminosidad.`);
  set('overlay', N(bgL + step * 5), 'Capa superior (menús flotantes, diálogos).');
  set('card', out['surface-1'], 'Tarjeta = elevación 1.');
  set('popover', out['surface-2'], 'Popover = elevación 2.');
  const fg = N(93, Math.min(ns, 10));
  set('foreground', fg, 'Blanco atenuado (L 93%) para lectura prolongada.');
  set('card-foreground', fg, 'Igual que foreground.');
  set('popover-foreground', fg, 'Igual que foreground.');
  set('muted', out['surface-2'], 'Fondo atenuado = elevación 2.');
  set('muted-foreground', ensureContrast(N(66, Math.min(ns, 12)), out.muted, 4.5).hex, 'Texto secundario ajustado a ≥ 4.5:1 sobre muted.');
  set('border', N(bgL + step * 4 + 3), 'Borde sutil (~1.5:1) para separar sin endurecer.');
  set('border-strong', ensureContrast(N(42), out.background, 3).hex, 'Borde de control ≥ 3:1 (WCAG 1.4.11).');
  set('input', out['border-strong'], 'Borde de campos = border-strong.');

  const brand = (hex, label) => {
    const h = hexToHsl(hex);
    const s2 = h.s > 80 ? h.s - 15 : h.s > 60 ? h.s - 8 : h.s;
    let c = hslToHex(h.h, s2, clamp(h.l + 8, 45, 72));
    c = ensureContrast(c, out.background, 3).hex;
    let f = pickForeground(c, [fg, out.background], 4.5);
    if (contrastRatio(f, c) < 4.5) {
      c = ensureContrast(c, out.background, 4.5).hex;
      f = out.background;
    }
    return { bg: c, fg: f, reason: `${label}: saturación ${Math.round(h.s)}→${Math.round(s2)}%, aclarado para fondo oscuro.` };
  };
  const defaults = { primary: '#2563EB', destructive: '#DC2626', success: '#16A34A', warning: '#D97706', info: '#2563EB' };
  for (const k of ['primary', 'destructive', 'success', 'warning', 'info']) {
    const r = brand(light[k] || defaults[k], k);
    set(k, r.bg, r.reason);
    set(`${k}-foreground`, r.fg, `Primer plano que cumple ≥ 4.5:1 sobre ${k}.`);
  }
  const ph = hexToHsl(out.primary);
  set('primary-hover', hslToHex(ph.h, ph.s, clamp(ph.l + 6, 0, 92)), 'Hover más claro (en oscuro el hover ilumina).');
  const acc = light.accent && hexToHsl(light.accent);
  if (acc && acc.s > 25) {
    const r = brand(light.accent, 'accent');
    set('accent', r.bg, r.reason);
    set('accent-foreground', r.fg, 'Primer plano ≥ 4.5:1 sobre accent.');
  } else {
    set('accent', out['surface-3'], 'Acento neutro (hover de listas) = elevación 3.');
    set('accent-foreground', fg, 'Igual que foreground.');
  }
  set('secondary', N(bgL + step * 3, Math.min(ns + 6, 25)), 'Secundario: superficie con algo más de tinte.');
  set('secondary-foreground', fg, 'Igual que foreground.');
  const lk = ensureContrast(hslToHex(ph.h, ph.s, clamp(ph.l + 4, 0, 90)), out.background, 4.5).hex;
  set('link', lk, 'Enlace ≥ 4.5:1 sobre el fondo.');
  const lkh = hexToHsl(lk);
  set('link-hover', hslToHex(lkh.h, lkh.s, clamp(lkh.l + 8, 0, 95)), 'Hover de enlace más claro.');
  set('ring', ensureContrast(out.primary, out.background, 3).hex, 'Anillo de foco ≥ 3:1.');
  set('sidebar-bg', out['surface-1'], 'Sidebar en elevación 1.');
  set('sidebar-foreground', ensureContrast(N(82, Math.min(ns, 10)), out['surface-1'], 4.5).hex, 'Texto de navegación algo más tenue que foreground.');
  const active = mix(out.primary, out['surface-1'], 0.22);
  set('sidebar-active-bg', active, 'Ítem activo: primario al 22% sobre la sidebar.');
  set('sidebar-active-foreground', pickForeground(active, [fg, '#FFFFFF'], 4.5), 'Primer plano ≥ 4.5:1 sobre el ítem activo.');
  set('sidebar-border', out.border, 'Igual que border.');
  set('shadow-color', '#000000', 'Sombra negra (con más opacidad que en claro); la elevación la dan las superficies.');
  return { tokens: out, why, params: { hue: Math.round(hue), neutralSaturation: ns, bgLightness: bgL, elevationStep: step } };
}

/** Corrige cualquier par que no cumpla, moviendo el primer plano. */
function enforceContrast(tokens, why) {
  for (let pass = 0; pass < 2; pass++) {
    for (const pair of CONTRAST_PAIRS) {
      const fg = tokens[pair.fg];
      const bg = tokens[pair.bg];
      if (!fg || !bg || contrastRatio(fg, bg) >= pair.min) continue;
      const fixed = ensureContrast(fg, bg, pair.min);
      if (fixed.ratio >= pair.min) {
        tokens[pair.fg] = fixed.hex;
        why[pair.fg] = `${why[pair.fg] ? `${why[pair.fg]} ` : ''}Ajustado a ${fixed.ratio}:1 sobre ${pair.bg}.`;
      }
    }
  }
}

function buildProposal(state, flags) {
  const { light, dark } = state;
  const params = {
    bgLightness: clamp(Number(flags['bg-lightness'] ?? 9), 4, 20),
    elevationStep: clamp(Number(flags['elevation-step'] ?? 3), 1.5, 6),
    neutralSaturation: flags['neutral-saturation'] !== undefined ? clamp(Number(flags['neutral-saturation']), 0, 30) : undefined,
    hue: flags.hue !== undefined ? Number(flags.hue) : undefined,
  };
  const darkCount = Object.keys(dark).length;
  const mode = flags.mode === 'generate' || flags.mode === 'refine' ? flags.mode : (darkCount >= 8 ? 'refine' : 'generate');
  const gen = generateDark(light, params);
  const before = diagnoseScheme(dark, light);
  const flagged = new Set(before.filter((f) => f.severity !== 'info' && f.token).map((f) => f.token));
  const ladderBroken = before.some((f) => f.id === 'DT-003' || f.id === 'DT-001' || f.id === 'DT-008');

  const tokens = {};
  const why = {};
  for (const k of CANONICAL_TOKENS) {
    const current = dark[k];
    const isSurface = SURFACE_LADDER.includes(k) || ['overlay', 'card', 'popover', 'muted', 'sidebar-bg'].includes(k);
    const keep = mode === 'refine' && current && !flagged.has(k) && !(ladderBroken && isSurface);
    if (keep) {
      tokens[k] = current;
      why[k] = 'Se conserva: ya cumple las reglas.';
    } else if (gen.tokens[k]) {
      tokens[k] = gen.tokens[k];
      why[k] = gen.why[k];
    }
  }
  if (mode === 'refine') {
    const changed = (k) => dark[k] && tokens[k] !== dark[k];
    const kept = (k) => dark[k] && tokens[k] === dark[k];
    // Si cambia un fondo, su primer plano conservado se recalcula con el generador (no se "parchea" el viejo)
    for (const pair of CONTRAST_PAIRS) {
      if (changed(pair.bg) && kept(pair.fg) && gen.tokens[pair.fg] && contrastRatio(tokens[pair.fg], tokens[pair.bg]) < pair.min) {
        tokens[pair.fg] = gen.tokens[pair.fg];
        why[pair.fg] = `Recalculado porque cambió ${pair.bg}. ${gen.why[pair.fg] || ''}`.trim();
      }
    }
    // Alias: un token conservado que valía lo mismo que otro que cambió (p. ej. ring = primary) sigue el cambio
    for (const k of Object.keys(tokens)) {
      if (!kept(k) || !gen.tokens[k]) continue;
      const twin = Object.keys(dark).find((j) => j !== k && dark[j] === dark[k] && changed(j));
      if (twin) {
        tokens[k] = gen.tokens[k];
        why[k] = `Seguía a ${twin}, que cambió. ${gen.why[k] || ''}`.trim();
      }
    }
  }
  enforceContrast(tokens, why);
  const after = diagnoseScheme(tokens, light).filter((f) => f.id !== 'DT-006');

  const detail = {};
  for (const k of CANONICAL_TOKENS) {
    if (!tokens[k]) continue;
    const prev = dark[k] || null;
    detail[k] = {
      value: tokens[k],
      previous: prev,
      light: light[k] || null,
      action: !prev ? 'added' : prev === tokens[k] ? 'kept' : 'changed',
      reason: why[k] || '',
    };
  }
  const contrast = CONTRAST_PAIRS.filter((p) => tokens[p.fg] && tokens[p.bg]).map((p) => {
    const ratio = contrastRatio(tokens[p.fg], tokens[p.bg]);
    return { fg: p.fg, bg: p.bg, ratio, min: p.min, ok: ratio >= p.min };
  });
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    status: 'awaiting_approval',
    mode,
    params: gen.params,
    basedOn: { light: state.lightSource, dark: state.darkSource },
    scoreBefore: darkCount ? scoreOf(before) : 0,
    scoreAfter: scoreOf(after),
    remainingFindings: after,
    tokens: detail,
    semantic: tokens,
    contrast,
  };
}

/* -------------------- Informes -------------------- */

const SEV = { error: '❌', warning: '⚠️', info: 'ℹ️' };

function diagnosisMarkdown(diag) {
  const lines = [
    '# Diagnóstico del tema oscuro',
    '',
    `Fecha: ${diag.generatedAt.slice(0, 10)} · Puntuación: **${diag.score}/100** · Estado: \`${diag.status}\``,
    '',
    `- Tema claro leído de: ${diag.sources.light}`,
    `- Tema oscuro leído de: ${diag.sources.dark}`,
    `- Tokens oscuros: ${diag.counts.dark} · Errores: ${diag.counts.errors} · Avisos: ${diag.counts.warnings}`,
    '',
  ];
  if (diag.code) {
    lines.push('## Código', '', `- Mecanismo de tema: \`${diag.code.mechanism}\` · Selectores oscuros: ${diag.code.darkSelectors.map((s) => `\`${s}\``).join(', ') || '—'}`,
      `- Colores fijos en CSS (no cambian con el tema): **${diag.code.themeFixedColors}** · Clases neutras sin \`dark:\`: **${diag.code.tailwindFixedNeutrals}** · Hex sueltos: **${diag.code.hardcodedHex}**`, '');
  }
  lines.push('## Hallazgos', '', '| | Regla | Token | Hallazgo | Recomendación |', '| :-: | :-- | :-- | :-- | :-- |');
  for (const f of diag.findings) {
    lines.push(`| ${SEV[f.severity]} | ${f.id} | ${f.token ? `\`${f.token}\`` : '—'} | ${f.message.replace(/\|/g, '\\|')} | ${f.recommendation.replace(/\|/g, '\\|')} |`);
  }
  if (!diag.findings.length) lines.push('| ✅ | — | — | Sin hallazgos. | — |');
  lines.push('', 'Siguiente paso: `seed tema-oscuro proponer` para obtener una propuesta revisable.', '');
  return lines.join('\n');
}

function proposalMarkdown(p) {
  const lines = [
    '# Propuesta de tema oscuro',
    '',
    `Fecha: ${p.generatedAt.slice(0, 10)} · Modo: \`${p.mode}\` · Estado: **${p.status}**`,
    `Puntuación del tema oscuro: ${p.scoreBefore}/100 → **${p.scoreAfter}/100**`,
    '',
    `Parámetros: tono ${p.params.hue}°, saturación de neutros ${p.params.neutralSaturation}%, fondo L ${p.params.bgLightness}%, paso de elevación ${p.params.elevationStep}.`,
    '',
    '> [!IMPORTANT]',
    '> Esta propuesta **no se ha aplicado**. Revisa la tabla y `dark-preview.html`. Solo cuando el usuario la apruebe explícitamente se ejecuta:',
    '> `seed tema-oscuro aplicar --approved` y después `seed tokens generar` + `seed tokens auditar --scheme dark --strict`.',
    '',
    '## Tokens',
    '',
    '| Token | Claro | Oscuro actual | Propuesto | Acción | Motivo |',
    '| :-- | :-: | :-: | :-: | :-: | :-- |',
  ];
  for (const [k, d] of Object.entries(p.tokens)) {
    lines.push(`| \`${k}\` | ${d.light ? `\`${d.light}\`` : '—'} | ${d.previous ? `\`${d.previous}\`` : '—'} | \`${d.value}\` | ${d.action} | ${d.reason.replace(/\|/g, '\\|')} |`);
  }
  lines.push('', '## Contraste (WCAG 2.2 AA)', '', '| Par | Ratio | Mínimo | |', '| :-- | :-: | :-: | :-: |');
  for (const c of p.contrast) lines.push(`| \`${c.fg}\` / \`${c.bg}\` | ${c.ratio}:1 | ${c.min}:1 | ${c.ok ? '✅' : '❌'} |`);
  if (p.remainingFindings.length) {
    lines.push('', '## Pendientes tras la propuesta', '');
    for (const f of p.remainingFindings) lines.push(`- ${SEV[f.severity]} ${f.id} ${f.token ? `\`${f.token}\`` : ''}: ${f.message}`);
  }
  lines.push('');
  return lines.join('\n');
}

function previewHtml(p, current) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pane = (title, tk) => {
    if (!tk || !Object.keys(tk).length) return `<section class="pane empty"><h2>${esc(title)}</h2><p>Sin tema oscuro actual.</p></section>`;
    const v = (k, fb) => tk[k] || tk[fb] || '#808080';
    return `<section class="pane" style="background:${v('background')};color:${v('foreground')}">
  <h2>${esc(title)}</h2>
  <div class="row">
    <aside style="background:${v('sidebar-bg', 'card')};border-color:${v('sidebar-border', 'border')}">
      <div class="nav" style="color:${v('sidebar-foreground', 'foreground')}">Inicio</div>
      <div class="nav" style="background:${v('sidebar-active-bg', 'muted')};color:${v('sidebar-active-foreground', 'foreground')}">Reportes</div>
      <div class="nav" style="color:${v('sidebar-foreground', 'foreground')}">Ajustes</div>
    </aside>
    <div class="col">
      <div class="card" style="background:${v('card')};color:${v('card-foreground', 'foreground')};border-color:${v('border')}">
        <strong>Tarjeta (surface-1)</strong>
        <p style="color:${v('muted-foreground')}">Texto secundario sobre la tarjeta.</p>
        <input placeholder="Campo de texto" style="background:${v('surface-0', 'background')};color:${v('foreground')};border-color:${v('input', 'border')}">
        <div class="btns">
          <button style="background:${v('primary')};color:${v('primary-foreground')}">Guardar</button>
          <button style="background:${v('secondary')};color:${v('secondary-foreground')}">Cancelar</button>
          <button style="background:${v('destructive')};color:${v('destructive-foreground')}">Eliminar</button>
        </div>
        <a style="color:${v('link', 'primary')}">Enlace de ejemplo</a>
      </div>
      <div class="ladder">${['surface-0', 'surface-1', 'surface-2', 'surface-3', 'surface-4'].map((k) => `<span style="background:${v(k, 'card')}">${k}</span>`).join('')}</div>
      <div class="badges">${['success', 'warning', 'info', 'destructive'].map((k) => `<span style="background:${v(k)};color:${v(`${k}-foreground`)}">${k}</span>`).join('')}</div>
    </div>
  </div>
</section>`;
  };
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vista previa — tema oscuro</title>
<style>
body{margin:0;font:14px/1.5 system-ui,sans-serif;background:#1a1a1a;color:#eee}
header{padding:16px 24px}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:16px;padding:0 24px 24px}
.pane{border-radius:12px;padding:20px;min-height:360px}.pane.empty{background:#2a2a2a}
h2{margin:0 0 12px;font-size:15px}.row{display:flex;gap:12px}
aside{width:130px;border-right:1px solid;padding:8px;border-radius:8px}.nav{padding:6px 10px;border-radius:6px;margin-bottom:4px}
.col{flex:1;display:flex;flex-direction:column;gap:12px}.card{border:1px solid;border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:8px}
.card p{margin:0}input{border:1px solid;border-radius:6px;padding:6px 8px;font:inherit}
.btns{display:flex;gap:8px;flex-wrap:wrap}button{border:0;border-radius:6px;padding:6px 12px;font:inherit}
.ladder,.badges{display:flex;gap:6px;flex-wrap:wrap}.ladder span,.badges span{padding:6px 10px;border-radius:6px;font-size:12px}
</style></head><body>
<header><strong>Vista previa del tema oscuro</strong> · modo ${esc(p.mode)} · puntuación ${p.scoreBefore} → ${p.scoreAfter} · generado ${esc(p.generatedAt.slice(0, 10))}</header>
<main>
${pane('Oscuro actual', current)}
${pane('Oscuro propuesto', p.semantic)}
</main></body></html>
`;
}

/* -------------------- Subcomandos -------------------- */

function codeSummary(extracted) {
  if (!extracted) return null;
  return {
    mechanism: extracted.theme?.mechanism || 'desconocido',
    darkSelectors: extracted.theme?.darkSelectors || [],
    themeFixedColors: (extracted.themeFixedColors || []).length,
    tailwindFixedNeutrals: (extracted.tailwindFixedNeutrals || []).length,
    hardcodedHex: (extracted.hardcodedHexInComponents || []).length,
  };
}

function cmdDiagnose(root, flags) {
  const state = loadSchemes(root);
  const findings = diagnoseScheme(state.dark, state.light);
  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.filter((f) => f.severity === 'warning').length;
  const diag = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    status: !Object.keys(state.dark).length ? 'absent' : errors ? 'needs_redesign' : warnings ? 'improvable' : 'ok',
    score: Object.keys(state.dark).length ? scoreOf(findings) : 0,
    sources: { light: state.lightSource, dark: state.darkSource },
    counts: { light: Object.keys(state.light).length, dark: Object.keys(state.dark).length, errors, warnings },
    code: codeSummary(state.extracted),
    findings,
    notes: state.notes,
  };
  writeJson(state.paths.diagnosisJson, diag);
  writeText(state.paths.diagnosisMd, diagnosisMarkdown(diag));
  if (flags.json) {
    console.log(JSON.stringify(diag, null, 2));
  } else {
    console.log(`=== Diagnóstico del tema oscuro: ${root} ===`);
    console.log(`Claro: ${diag.sources.light}`);
    console.log(`Oscuro: ${diag.sources.dark}`);
    console.log(`Estado: ${diag.status} · Puntuación: ${diag.score}/100 · ${errors} errores, ${warnings} avisos`);
    if (diag.code) console.log(`Código: mecanismo ${diag.code.mechanism} · ${diag.code.themeFixedColors} colores fijos en CSS · ${diag.code.tailwindFixedNeutrals} clases sin dark:`);
    for (const f of findings.slice(0, 25)) console.log(`  ${SEV[f.severity]} ${f.id} ${f.token || ''} — ${f.message}`);
    if (findings.length > 25) console.log(`  … ${findings.length - 25} hallazgos más en el informe.`);
    for (const n of state.notes) console.log(`  ℹ️  ${n}`);
    console.log(`📄 ${path.relative(root, state.paths.diagnosisMd)}`);
  }
  if (flags.strict && errors > 0) process.exit(1);
}

function cmdPropose(root, flags) {
  const state = loadSchemes(root);
  if (!Object.keys(state.light).length) {
    console.error('❌ No hay tema claro del que partir. Ejecuta `seed tokens extraer --merge` o `seed tokens iniciar`.');
    process.exit(2);
  }
  const p = buildProposal(state, flags);
  writeJson(state.paths.proposalJson, p);
  writeText(state.paths.proposalMd, proposalMarkdown(p));
  writeText(state.paths.previewHtml, previewHtml(p, state.dark));
  const failing = p.contrast.filter((c) => !c.ok);
  if (flags.json) {
    console.log(JSON.stringify(p, null, 2));
  } else {
    const counts = Object.values(p.tokens).reduce((acc, d) => ({ ...acc, [d.action]: (acc[d.action] || 0) + 1 }), {});
    console.log(`=== Propuesta de tema oscuro (${p.mode}): ${root} ===`);
    console.log(`Puntuación: ${p.scoreBefore}/100 → ${p.scoreAfter}/100 · Tokens: ${Object.keys(p.tokens).length} (nuevos ${counts.added || 0}, cambiados ${counts.changed || 0}, conservados ${counts.kept || 0})`);
    console.log(`Contraste: ${p.contrast.length - failing.length}/${p.contrast.length} pares cumplen WCAG 2.2 AA`);
    for (const c of failing) console.log(`  ❌ ${c.fg}/${c.bg} ${c.ratio}:1 < ${c.min}:1`);
    console.log(`📄 ${path.relative(root, state.paths.proposalMd)}`);
    console.log(`🖼️  ${path.relative(root, state.paths.previewHtml)}`);
    console.log('⏸️  Pendiente de aprobación del usuario. Tras su "sí": `seed tema-oscuro aplicar --approved`.');
  }
  if (flags.strict && failing.length) process.exit(1);
}

function cmdApply(root, flags) {
  const paths = resolvePaths(root);
  const p = readJsonSafe(paths.proposalJson);
  if (!p) {
    console.error('❌ No hay propuesta (03-propuesta/dark-proposal.json). Ejecuta `seed tema-oscuro proponer` primero.');
    process.exit(2);
  }
  if (!flags.approved) {
    console.error('⛔ Aplicar el tema oscuro exige aprobación explícita del usuario.');
    console.error('   Muestra PROPUESTA_TEMA_OSCURO.md y dark-preview.html, y vuelve a ejecutar con --approved solo después de su "sí".');
    process.exit(2);
  }
  const t = readJsonSafe(paths.tokensPath);
  if (!t) {
    console.error(`❌ No existe ${path.relative(root, paths.tokensPath)}. Ejecuta \`seed tokens extraer --merge\` o \`seed tokens iniciar\`.`);
    process.exit(2);
  }
  if (t.schemes?.dark) writeJson(paths.previousDark, { savedAt: new Date().toISOString(), dark: t.schemes.dark });
  const approvedAt = new Date().toISOString();
  t.schemaVersion = 2;
  t.schemes = t.schemes || {};
  t.schemes.dark = {
    origin: 'approved',
    approvedAt,
    approvedBy: typeof flags.by === 'string' ? flags.by : null,
    proposalGeneratedAt: p.generatedAt,
    semantic: p.semantic,
  };
  const schemes = new Set([...(t.colorSchemes || ['light']), 'dark']);
  t.colorSchemes = ['light', 'dark'].filter((s) => schemes.has(s));
  if (!t.themeStrategy) {
    const ex = readJsonSafe(paths.extracted);
    const sel = (ex?.theme?.darkSelectors || []).find((s) => s && !s.startsWith('@'));
    t.themeStrategy = ex?.theme?.mechanism === 'media'
      ? { mechanism: 'media', lightSelector: ':root', darkSelector: '@media (prefers-color-scheme: dark)', storageKey: null }
      : { mechanism: 'class', lightSelector: ':root', darkSelector: sel ? sel.replace(/^(html|:root)/, '') || '.dark' : '.dark', storageKey: ex?.theme?.storageKey || 'theme' };
  }
  t.updatedAt = today();
  writeJson(paths.tokensPath, t);
  p.status = 'applied';
  p.appliedAt = approvedAt;
  writeJson(paths.proposalJson, p);

  const st = readJsonSafe(paths.stateJson);
  if (st?.phases) {
    st.phases.D3 = { ...(st.phases.D3 || {}), status: 'done', approvedBy: t.schemes.dark.approvedBy, approvedAt, artifacts: [path.relative(root, paths.proposalJson)] };
    writeJson(paths.stateJson, st);
  }
  const res = { tokensFile: path.relative(root, paths.tokensPath), tokens: Object.keys(p.semantic).length, themeStrategy: t.themeStrategy, approvedAt };
  if (flags.json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.log(`✅ Tema oscuro aprobado y escrito en ${res.tokensFile} → schemes.dark (${res.tokens} tokens, origin "approved").`);
    console.log(`   Selector oscuro: ${t.themeStrategy.darkSelector}`);
    console.log('   Siguiente: `seed tokens generar` y `seed tokens auditar --scheme dark --strict`.');
  }
}

function main() {
  const [rawCmd, ...rest] = process.argv.slice(2);
  const cmd = (rawCmd || '').toLowerCase();
  const flags = parseFlags(rest);
  const root = path.resolve(flags.dir || process.cwd());
  if (!cmd || ['-h', '--help', 'ayuda', 'help'].includes(cmd)) {
    console.log('Uso: node scripts/dark-theme-cli.mjs <diagnose|propose|apply | diagnosticar|proponer|aplicar> [--dir] [--json] [--strict]');
    console.log('  propose [--mode generate|refine] [--bg-lightness 9] [--elevation-step 3] [--neutral-saturation N] [--hue N]');
    console.log('  apply   --approved [--by "Nombre"]   (solo tras la aprobación explícita del usuario)');
    process.exit(0);
  }
  if (cmd === 'diagnose' || cmd === 'diagnosticar') cmdDiagnose(root, flags);
  else if (cmd === 'propose' || cmd === 'proponer') cmdPropose(root, flags);
  else if (cmd === 'apply' || cmd === 'aplicar') cmdApply(root, flags);
  else {
    console.error(`❌ Subcomando desconocido: ${rawCmd}`);
    process.exit(2);
  }
}

main();
