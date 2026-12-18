#!/usr/bin/env node
/**
 * Smoke test de dark-theme-architect: fixture con tema claro (:root) y un oscuro defectuoso (.dark con negro
 * puro, blanco puro y tokens faltantes) → diagnose detecta DT-001/DT-002/DT-006 → propose cumple los 18 pares
 * WCAG → apply sin --approved se niega → apply --approved escribe schemes.dark. Sale con 0 (ok) o 1 (fallo).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { relativeLuminance } from '../scripts/color-core.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cli = path.join(here, '..', 'scripts', 'dark-theme-cli.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dark-theme-smoke-'));
const fails = [];
const check = (label, ok) => { if (!ok) fails.push(label); };
const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--dir', dir], { encoding: 'utf8' });

try {
  fs.mkdirSync(path.join(dir, 'docs', 'diseno'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'diseno', 'design-tokens.json'), JSON.stringify({
    schemaVersion: 2,
    colorSchemes: ['light', 'dark'],
    brand: { primary: '#1D4ED8', primaryDark: '#1E3A8A', secondary: '#F8FAFC', accent: '#0EA5E9', surface: '#FFFFFF', bodyBg: '#FFFFFF', foreground: '#0F172A', muted: '#F1F5F9', mutedForeground: '#475569', border: '#E2E8F0' },
    utilities: { success: '#16A34A', error: '#DC2626', warning: '#D97706', info: '#2563EB' },
    schemes: {
      light: { origin: 'extracted', semantic: { background: '#FFFFFF', foreground: '#0F172A', primary: '#1D4ED8', 'primary-foreground': '#FFFFFF', card: '#FFFFFF', border: '#E2E8F0' } },
      dark: { origin: 'extracted', semantic: { background: '#000000', foreground: '#FFFFFF', card: '#000000', primary: '#0051FF', 'primary-foreground': '#FFFFFF', border: '#E2E8F0', muted: '#1E293B', 'muted-foreground': '#94A3B8' } },
    },
  }, null, 2));

  const diag = JSON.parse(run('diagnose', '--json').stdout);
  const ids = new Set(diag.findings.map((f) => f.id));
  check('diagnose detecta negro puro (DT-001)', ids.has('DT-001'));
  check('diagnose detecta blanco puro (DT-002)', ids.has('DT-002'));
  check('diagnose detecta tokens faltantes (DT-006)', ids.has('DT-006'));
  check('diagnose detecta borde igual al claro (DT-007)', ids.has('DT-007'));
  check('diagnose escribe el informe', fs.existsSync(path.join(dir, 'docs', 'diseno', '02-diagnostico', 'DIAGNOSTICO_TEMA_OSCURO.md')));

  const prop = JSON.parse(run('propose', '--json').stdout);
  check('propose usa modo refine con oscuro existente', prop.mode === 'refine');
  check('propose cumple los 18 pares de contraste', prop.contrast.length === 18 && prop.contrast.every((c) => c.ok));
  check('propose sin negro puro', (prop.semantic.background || '') !== '#000000');
  const ladder = ['background', 'surface-1', 'surface-2', 'surface-3', 'surface-4'].map((k) => relativeLuminance(prop.semantic[k]));
  check('propose escala de superficies ascendente', ladder.every((v, i) => i === 0 || v > ladder[i - 1]));
  check('propose sin errores pendientes', prop.remainingFindings.filter((f) => f.severity === 'error').length === 0);
  check('propose genera vista previa', fs.existsSync(path.join(dir, 'docs', 'diseno', '03-propuesta', 'dark-preview.html')));

  const denied = run('apply');
  check('apply sin --approved se niega (exit 2)', denied.status === 2);
  const t0 = JSON.parse(fs.readFileSync(path.join(dir, 'docs', 'diseno', 'design-tokens.json'), 'utf8'));
  check('apply sin --approved no toca design-tokens.json', t0.schemes.dark.origin === 'extracted');

  const ok = run('apply', '--approved', '--by', 'Smoke');
  const t1 = JSON.parse(fs.readFileSync(path.join(dir, 'docs', 'diseno', 'design-tokens.json'), 'utf8'));
  check('apply --approved escribe schemes.dark aprobado', ok.status === 0 && t1.schemes.dark.origin === 'approved' && t1.schemes.dark.approvedBy === 'Smoke');
  check('apply guarda el oscuro anterior', fs.existsSync(path.join(dir, 'docs', 'diseno', '03-propuesta', 'dark-previous.json')));

  const after = JSON.parse(run('diagnose', '--json').stdout);
  check('diagnose tras aplicar: 0 errores', after.counts.errors === 0);
} catch (err) {
  fails.push(`excepción: ${err.message}`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

if (fails.length) {
  console.error(`❌ dark-theme-architect smoke: ${fails.length} fallos\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('✅ dark-theme-architect smoke: ok');
