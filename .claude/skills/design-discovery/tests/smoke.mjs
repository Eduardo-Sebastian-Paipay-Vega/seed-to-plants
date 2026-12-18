#!/usr/bin/env node
/** Smoke test de design-discovery: fixture Next + Tailwind con tema claro/oscuro y colores fijos. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'discovery-cli.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'discovery-smoke-'));
const fails = [];
const check = (label, ok) => { if (!ok) fails.push(label); };
const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--dir', dir], { encoding: 'utf8' });

try {
  fs.mkdirSync(path.join(dir, 'src', 'app'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ dependencies: { next: '15.0.0', react: '19.0.0', primeng: '19.0.0' }, devDependencies: { tailwindcss: '4.0.0' } }));
  fs.writeFileSync(path.join(dir, 'src', 'app', 'globals.css'), `:root { --background: 0 0% 100%; --primary: #2563eb; }
.dark { --background: 0 0% 8%; }
.btn { color: #ffffff; background: var(--primary); border-radius: 8px; box-shadow: 0 1px 2px rgba(0,0,0,.2); font-size: 14px; padding: 8px 12px; }
.alert { border-color: rgb(220, 38, 38); border-radius: 6px; }
`);
  fs.writeFileSync(path.join(dir, 'src', 'app', 'page.tsx'), 'export default () => <div className="bg-white text-gray-900"><b className="text-[#ff0000] bg-primary">x</b></div>;\n');
  fs.writeFileSync(path.join(dir, 'src', 'theme.ts'), "export const t = () => { document.documentElement.classList.toggle('dark'); localStorage.setItem('app-theme', 'dark'); };\n");

  const r = run('--json');
  const d = JSON.parse(r.stdout);
  check('stack next + tailwind', d.stack.framework === 'next' && d.stack.cssFramework === 'tailwind');
  check('librería UI primeng', d.stack.uiLibraries.includes('primeng'));
  check('mecanismo de tema class', d.theme.mechanism === 'class');
  check('clave de localStorage', d.theme.storageKey === 'app-theme');
  check('interruptor detectado', d.theme.toggleFiles.some((t) => t.file.endsWith('theme.ts')));
  check('radios únicos = 2', d.metrics.uniqueRadii === 2);
  check('colores fijos contados (CSS + Tailwind)', d.metrics.hardcodedColorRefs >= 6);
  check('cobertura de tokens entre 0 y 1', d.metrics.tokenCoverage > 0 && d.metrics.tokenCoverage < 1);
  check('hotspot globals.css', d.hotspots.some((h) => h.file.endsWith('globals.css')));
  check('bloque oscuro detectado en globals.css', d.styleFiles.some((s) => s.file.endsWith('globals.css') && s.hasDarkBlock));
  check('escribe discovery.json y DESCUBRIMIENTO.md', fs.existsSync(path.join(dir, 'docs', 'diseno', '00-descubrimiento', 'discovery.json'))
    && fs.existsSync(path.join(dir, 'docs', 'diseno', '00-descubrimiento', 'DESCUBRIMIENTO.md')));
  check('--strict falla con cobertura baja', run('--strict', '--min-coverage', '0.9').status === 1);
  check('report regenera el informe', run('report').status === 0);
} catch (err) {
  fails.push(`excepción: ${err.message}`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
if (fails.length) {
  console.error(`❌ design-discovery smoke: ${fails.length} fallos\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('✅ design-discovery smoke: ok');
