#!/usr/bin/env node
/** Smoke test de design-system-docs: generate → verify → cambio de tokens → verify falla → regenerar. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'docs-cli.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-smoke-'));
const fails = [];
const check = (label, ok) => { if (!ok) fails.push(label); };
const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--dir', dir], { encoding: 'utf8' });
const out = path.join(dir, 'docs', 'diseno', '05-documentacion');
const tokensFile = path.join(dir, 'docs', 'diseno', 'design-tokens.json');

try {
  fs.mkdirSync(path.dirname(tokensFile), { recursive: true });
  const tokens = {
    schemaVersion: 2, project: 'Demo', colorSchemes: ['light', 'dark'],
    themeStrategy: { mechanism: 'data-attribute', lightSelector: ':root', darkSelector: '[data-theme="dark"]', storageKey: 'demo-theme' },
    brand: { primary: '#1D4ED8', primaryDark: '#1E3A8A', secondary: '#F8FAFC', accent: '#0EA5E9', surface: '#FFFFFF', bodyBg: '#FFFFFF', foreground: '#0F172A', muted: '#F1F5F9', mutedForeground: '#475569', border: '#E2E8F0' },
    utilities: { success: '#16A34A', error: '#DC2626', warning: '#D97706', info: '#2563EB' },
    geometry: { radius: '0.5rem' }, typography: { sans: 'Inter, sans-serif' },
    schemes: { light: { origin: 'designed', semantic: {} }, dark: { origin: 'approved', semantic: { background: '#14161A', foreground: '#EBECEF', card: '#1B1D22', 'card-foreground': '#EBECEF', primary: '#5983E0', 'primary-foreground': '#14161A' } } },
  };
  fs.writeFileSync(tokensFile, JSON.stringify(tokens, null, 2));

  check('verify falla antes de generar', run('verify', '--strict').status === 1);
  check('generate termina bien', run('generate').status === 0);
  for (const f of ['DESIGN_SYSTEM.md', 'DESIGN_RULES_AI.md', 'theme-preview.html']) check(`existe ${f}`, fs.existsSync(path.join(out, f)));
  const sys = fs.readFileSync(path.join(out, 'DESIGN_SYSTEM.md'), 'utf8');
  check('DESIGN_SYSTEM documenta el selector oscuro y la clave', sys.includes('[data-theme="dark"]') && sys.includes('demo-theme'));
  check('DESIGN_SYSTEM muestra valores claro y oscuro', sys.includes('`#14161A`') && sys.includes('`#1D4ED8`'));
  const rules = fs.readFileSync(path.join(out, 'DESIGN_RULES_AI.md'), 'utf8');
  check('DESIGN_RULES_AI prohíbe colores literales', rules.includes('NUNCA') && rules.includes('bg-white'));
  check('DESIGN_RULES_AI lista parejas permitidas', rules.includes('`primary-foreground` sobre `primary`'));
  const html = fs.readFileSync(path.join(out, 'theme-preview.html'), 'utf8');
  check('preview con ambos temas', html.includes('Tema claro') && html.includes('Tema oscuro'));
  const v = JSON.parse(run('verify', '--json').stdout);
  check('verify pasa tras generar', v.passed);

  tokens.schemes.dark.semantic.primary = '#6A90E3';
  fs.writeFileSync(tokensFile, JSON.stringify(tokens, null, 2));
  const stale = JSON.parse(run('verify', '--json').stdout);
  check('verify detecta documentación desactualizada', !stale.passed && stale.checks.some((c) => !c.ok && c.label.includes('al día')));
  check('verify --strict sale con 1 si está desactualizada', run('verify', '--strict').status === 1);
  check('regenerar vuelve a pasar', run('generate').status === 0 && run('verify', '--strict').status === 0);
} catch (err) {
  fails.push(`excepción: ${err.message}`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
if (fails.length) {
  console.error(`❌ design-system-docs smoke: ${fails.length} fallos\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('✅ design-system-docs smoke: ok');
