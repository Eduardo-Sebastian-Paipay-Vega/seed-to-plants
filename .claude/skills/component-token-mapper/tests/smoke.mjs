#!/usr/bin/env node
/** Smoke test de component-token-mapper: map → validate (claro + oscuro) → detecta literales → adapt → --write. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'mapper-cli.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mapper-smoke-'));
const fails = [];
const check = (label, ok) => { if (!ok) fails.push(label); };
const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--dir', dir], { encoding: 'utf8' });
const ctFile = path.join(dir, 'docs', 'diseno', '04-parametrizacion', 'component-tokens.json');

const dark = {
  background: '#14161A', foreground: '#EBECEF', 'surface-0': '#14161A', 'surface-1': '#1B1D22', 'surface-2': '#22252B', 'surface-3': '#282C33', 'surface-4': '#2F333C', overlay: '#363A45',
  card: '#1B1D22', 'card-foreground': '#EBECEF', popover: '#22252B', 'popover-foreground': '#EBECEF', primary: '#5983E0', 'primary-foreground': '#14161A', 'primary-hover': '#7396E5',
  secondary: '#262B36', 'secondary-foreground': '#EBECEF', accent: '#282C33', 'accent-foreground': '#EBECEF', muted: '#22252B', 'muted-foreground': '#A3A9B8',
  border: '#363A45', 'border-strong': '#6B7385', input: '#6B7385', ring: '#5983E0', destructive: '#D95252', 'destructive-foreground': '#14161A', success: '#24C15E', 'success-foreground': '#14161A',
  warning: '#E68B22', 'warning-foreground': '#14161A', info: '#5983E0', 'info-foreground': '#14161A', link: '#6A90E3', 'link-hover': '#8CAAE9',
  'sidebar-bg': '#1B1D22', 'sidebar-foreground': '#CDCFD6', 'sidebar-active-bg': '#29334C', 'sidebar-active-foreground': '#EBECEF', 'sidebar-border': '#363A45', 'shadow-color': '#000000',
};

try {
  fs.mkdirSync(path.join(dir, 'docs', 'diseno'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'diseno', 'design-tokens.json'), JSON.stringify({
    schemaVersion: 2, colorSchemes: ['light', 'dark'],
    themeStrategy: { mechanism: 'class', lightSelector: ':root', darkSelector: '.app-dark' },
    brand: { primary: '#1D4ED8', primaryDark: '#1E3A8A', secondary: '#F8FAFC', accent: '#0EA5E9', surface: '#FFFFFF', bodyBg: '#FFFFFF', foreground: '#0F172A', muted: '#F1F5F9', mutedForeground: '#475569', border: '#E2E8F0' },
    utilities: { success: '#16A34A', error: '#DC2626', warning: '#D97706', info: '#2563EB' },
    geometry: { radius: '0.75rem' }, focus: { outlineWidth: '3px' },
    schemes: { light: { origin: 'designed', semantic: {} }, dark: { origin: 'approved', semantic: dark } },
  }, null, 2));

  check('map crea component-tokens.json', run('map').status === 0 && fs.existsSync(ctFile));
  const v = JSON.parse(run('validate', '--json').stdout);
  check('validate pasa en claro y oscuro', v.passed && v.schemes.length === 2);
  check('validate mide contraste por componente', v.checks.length > 20 && v.checks.every((c) => c.ok));

  const ct = JSON.parse(fs.readFileSync(ctFile, 'utf8'));
  ct.components.button.primary.bg = '#FF0000';
  ct.components.card.fg = '{semantic.no-existe}';
  fs.writeFileSync(ctFile, JSON.stringify(ct, null, 2));
  const bad = JSON.parse(run('validate', '--json').stdout);
  check('validate rechaza colores literales', bad.errors.some((e) => e.includes('button.primary.bg') && e.includes('literal')));
  check('validate rechaza tokens inexistentes', bad.errors.some((e) => e.includes('card.fg')));
  check('validate --strict sale con 1', run('validate', '--strict').status === 1);
  check('map no pisa lo editado a mano', run('map').status === 0 && JSON.parse(fs.readFileSync(ctFile, 'utf8')).components.button.primary.bg === '#FF0000');

  ct.components.button.primary.bg = '{semantic.primary}';
  ct.components.card.fg = '{semantic.card-foreground}';
  fs.writeFileSync(ctFile, JSON.stringify(ct, null, 2));

  const a = JSON.parse(run('adapt', '--lib', 'all', '--json').stdout);
  const ad = path.join(dir, 'docs', 'diseno', '04-parametrizacion', 'adapters');
  check('adapt genera los 6 adaptadores', ['component-tokens.css', 'tailwind.tokens.cjs', 'shadcn-theme.css', 'primeng-preset.ts', 'material-theme.scss', 'mui-theme.ts'].every((f) => a.files.includes(f) && fs.existsSync(path.join(ad, f))));
  const prime = fs.readFileSync(path.join(ad, 'primeng-preset.ts'), 'utf8');
  check('preset PrimeNG con claro, oscuro y darkModeSelector', prime.includes('"dark"') && prime.includes('".app-dark"') && prime.includes('definePreset'));
  check('component-tokens.css referencia tokens semánticos', fs.readFileSync(path.join(ad, 'component-tokens.css'), 'utf8').includes('--button-primary-bg: hsl(var(--primary));'));
  check('tailwind usa el selector oscuro', fs.readFileSync(path.join(ad, 'tailwind.tokens.cjs'), 'utf8').includes("['selector', '.app-dark']"));
  check('adapt sin --write no toca el proyecto', !fs.existsSync(path.join(dir, 'src')));
  check('--write exige --out', run('adapt', '--lib', 'mui', '--write').status === 2);
  check('--write --out copia al proyecto', run('adapt', '--lib', 'mui', '--write', '--out', 'src/theme').status === 0 && fs.existsSync(path.join(dir, 'src', 'theme', 'mui-theme.ts')));
  const again = JSON.parse(run('adapt', '--lib', 'mui', '--write', '--out', 'src/theme', '--json').stdout);
  check('--write no sobrescribe sin --force', again.skipped.length > 0);
} catch (err) {
  fails.push(`excepción: ${err.message}`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
if (fails.length) {
  console.error(`❌ component-token-mapper smoke: ${fails.length} fallos\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('✅ component-token-mapper smoke: ok');
