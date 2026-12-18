#!/usr/bin/env node
/** Smoke test de token-codemod: scan → plan → apply sin aprobación (rechazo) → dry-run → apply → líneas cambiadas. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'codemod-cli.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codemod-smoke-'));
const fails = [];
const check = (label, ok) => { if (!ok) fails.push(label); };
const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--dir', dir], { encoding: 'utf8' });
const j = (...args) => JSON.parse(run(...args, '--json').stdout);

try {
  fs.mkdirSync(path.join(dir, 'docs', 'diseno'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'diseno', 'design-tokens.json'), JSON.stringify({
    schemaVersion: 2, colorSchemes: ['light'],
    brand: { primary: '#1D4ED8', primaryDark: '#1E3A8A', secondary: '#F8FAFC', accent: '#0EA5E9', surface: '#FFFFFF', bodyBg: '#FFFFFF', foreground: '#0F172A', muted: '#F1F5F9', mutedForeground: '#475569', border: '#E2E8F0' },
    utilities: { success: '#16A34A', error: '#DC2626', warning: '#D97706', info: '#2563EB' },
    geometry: { radius: '0.5rem' },
    schemes: { light: { origin: 'designed', semantic: {} } },
  }));
  const css = `:root { --brand: #1D4ED8; }
.btn { color: #ffffff; background: var(--primary); border-radius: 8px; }
.title { color: #0F172A; }
.chip { background-color: rgba(15, 23, 42, 0.5); }
.odd { color: #7a3fd1; border-radius: 5px; box-shadow: 0 1px 2px rgba(0,0,0,.3); }
.safe { color: var(--x, #123456); }
.dark .card { background: #111111; }
`;
  fs.writeFileSync(path.join(dir, 'src', 'app.css'), css);
  fs.writeFileSync(path.join(dir, 'src', 'Page.tsx'), 'export const P = () => <div className="bg-white text-gray-900 border-gray-200 rounded-[8px]"><p className="text-[#475569] hover:bg-[#F1F5F9]">x</p><i className="text-white" /></div>;\n');

  const s = j('scan');
  check('scan no cuenta definiciones de variables ni fallbacks de var()', !s.findings.some((f) => /1D4ED8|123456/i.test(f.match)));
  check('scan detecta CSS, Tailwind, radios y sombras', ['css-color', 'tw-neutral', 'tw-arbitrary', 'radius', 'tw-radius', 'shadow'].every((k) => s.byKind[k] > 0));
  check('scan --strict sale con 1 con hallazgos', run('scan', '--strict').status === 1);

  const p = j('plan');
  const plan = JSON.parse(fs.readFileSync(path.join(dir, 'docs', 'diseno', '06-migracion', 'migration-plan.json'), 'utf8'));
  const item = (before) => plan.items.find((x) => x.before === before);
  check('plan con planId y totales', p.planId && p.totals.auto > 0 && p.totals.manual > 0);
  check('blanco sobre --primary → primary-foreground (contexto de la regla)', item('#ffffff')?.after === 'hsl(var(--primary-foreground))' && item('#ffffff')?.mode === 'auto');
  check('foreground exacto es auto', item('#0F172A')?.after === 'hsl(var(--foreground))' && item('#0F172A')?.mode === 'auto');
  check('conserva el alfa', item('rgba(15, 23, 42, 0.5)')?.after === 'hsl(var(--foreground) / 0.5)');
  check('color sin equivalente es manual', item('#7a3fd1')?.mode === 'manual');
  check('radio de la escala es auto', item('8px')?.after === 'var(--radius)' && item('rounded-[8px]')?.after === 'rounded-lg');
  check('radio fuera de escala es manual', item('5px')?.mode === 'manual');
  check('override en bloque oscuro es manual', item('#111111')?.mode === 'manual');
  check('reglas Tailwind de neutros', item('bg-white')?.after === 'bg-background' && item('text-gray-900')?.after === 'text-foreground' && item('border-gray-200')?.after === 'border-border');
  check('hex arbitrario Tailwind → clase de token con variante', item('hover:bg-[#F1F5F9]')?.after === 'hover:bg-muted' && item('text-[#475569]')?.after === 'text-muted-foreground');
  check('text-white es manual (depende del fondo)', item('text-white')?.mode === 'manual');
  check('genera parches .diff', p.patches.length === 2 && fs.readFileSync(path.join(dir, p.patches[0]), 'utf8').includes('+++ b/'));
  check('plan no modifica el código', fs.readFileSync(path.join(dir, 'src', 'app.css'), 'utf8') === css);

  check('apply sin --approved sale con 2', run('apply').status === 2);
  const dry = j('apply', '--approved', '--dry-run');
  check('dry-run no escribe', dry.applied === p.totals.auto && fs.readFileSync(path.join(dir, 'src', 'app.css'), 'utf8') === css);

  // una línea cambia después del plan: su elemento debe omitirse
  fs.writeFileSync(path.join(dir, 'src', 'app.css'), css.replace('.title { color: #0F172A; }', '.title { color: #0F172B; }'));
  const ap = j('apply', '--approved', '--by', 'QA');
  check('apply omite líneas cambiadas', ap.stale.length === 1 && ap.applied === p.totals.auto - 1);
  const after = fs.readFileSync(path.join(dir, 'src', 'app.css'), 'utf8');
  check('apply sustituye en el CSS', after.includes('color: hsl(var(--primary-foreground)); background: var(--primary); border-radius: var(--radius);') && after.includes('hsl(var(--foreground) / 0.5)'));
  check('apply respeta lo manual', after.includes('#7a3fd1') && after.includes('#111111'));
  check('apply sustituye en Tailwind', fs.readFileSync(path.join(dir, 'src', 'Page.tsx'), 'utf8').includes('className="bg-background text-foreground border-border rounded-lg"'));
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'docs', 'diseno', '06-migracion', 'migration-plan.json'), 'utf8'));
  check('registra appliedAt y appliedBy', saved.appliedAt && saved.appliedBy === 'QA' && saved.applyResult.stale === 1);
  check('re-escaneo con menos hallazgos', j('scan').totals.findings < s.totals.findings);
} catch (err) {
  fails.push(`excepción: ${err.message}`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
if (fails.length) {
  console.error(`❌ token-codemod smoke: ${fails.length} fallos\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('✅ token-codemod smoke: ok');
