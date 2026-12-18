#!/usr/bin/env node
/**
 * Smoke test de design-tokens-source v2 (claro + oscuro): fixture shadcn con `:root` y `html.dark`,
 * `@media (prefers-color-scheme: dark)`, oklch y colores fijos → extract --merge separa los esquemas →
 * generate escribe :root + .dark → audit --scheme dark detecta la paridad incompleta. Sale con 0 o 1.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseColor, contrastRatio } from '../scripts/color-core.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cli = path.join(here, '..', 'scripts', 'tokens-cli.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tokens-smoke-'));
const fails = [];
const check = (label, ok) => { if (!ok) fails.push(label); };
const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--dir', dir], { encoding: 'utf8' });

try {
  check('color-core: triple HSL shadcn', parseColor('222.2 84% 4.9%')?.hex === '#020817');
  check('color-core: oklch blanco', parseColor('oklch(1 0 0)')?.hex === '#FFFFFF');
  check('color-core: rgb con alfa', parseColor('rgba(0, 0, 0, 0.5)')?.alpha === 0.5);
  check('color-core: contraste negro/blanco 21:1', contrastRatio('#000000', '#FFFFFF') === 21);

  fs.mkdirSync(path.join(dir, 'src', 'app'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'app', 'globals.css'), `
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --primary: 221.2 83.2% 53.3%;
    --primary-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --ring: var(--primary);
  }
  html.dark {
    --background: oklch(0.2 0.02 260);
    --foreground: 210 40% 98%;
    --primary: 217.2 91.2% 59.8%;
    --primary-foreground: 222.2 47.4% 11.2%;
  }
}
.btn { color: #ffffff; }
`);
  fs.writeFileSync(path.join(dir, 'src', 'theme.ts'), "export const t = () => document.documentElement.classList.toggle('dark');\n");

  const ex = JSON.parse(run('extract', '--merge', '--json').stdout);
  check('extract separa claro (6) y oscuro', ex.counts.light === 6 && ex.counts.dark >= 4);
  check('extract detecta mecanismo class', ex.theme.mechanism === 'class');
  check('extract: ring = var(--primary) cuenta como presente en oscuro', Boolean(ex.schemes.dark['--ring']?.inheritedViaVar));
  check('extract: border falta en oscuro', ex.parity.missingInDark.includes('--border'));
  check('extract: color fijo detectado', ex.themeFixedColors.some((c) => c.value === '#ffffff'));
  check('extract escribe extracted-tokens.json', fs.existsSync(path.join(dir, 'docs', 'diseno', '01-extraccion', 'extracted-tokens.json')));

  const t = JSON.parse(fs.readFileSync(path.join(dir, 'docs', 'diseno', 'design-tokens.json'), 'utf8'));
  check('merge: schemes.light y schemes.dark poblados', t.schemes.light.semantic.background === '#FFFFFF' && Boolean(t.schemes.dark.semantic.background));
  check('merge: colorSchemes incluye dark', t.colorSchemes.includes('dark'));
  check('merge: brand v1 sale del código real', t.brand.primary === t.schemes.light.semantic.primary);

  run('generate');
  const css = fs.readFileSync(path.join(dir, 'docs', 'diseno', 'design-tokens.generated.css'), 'utf8');
  check('generate escribe :root y bloque .dark', css.includes(':root {') && css.includes('.dark {') && css.includes('color-scheme: dark'));
  check('generate emite HSL y -hex', /--background: \d+ \d+% \d+%;/.test(css) && css.includes('--background-hex:'));

  const audit = JSON.parse(run('audit', '--scheme', 'dark', '--json').stdout);
  check('audit --scheme dark solo audita oscuro', audit.schemesAudited.length === 1 && audit.schemesAudited[0] === 'dark');
  check('audit detecta border faltante en oscuro', audit.errors.some((e) => e.includes('"border"')));
  check('audit --strict falla con errores', run('audit', '--scheme', 'dark', '--strict').status === 1);
} catch (err) {
  fails.push(`excepción: ${err.message}`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

if (fails.length) {
  console.error(`❌ design-tokens-source smoke: ${fails.length} fallos\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('✅ design-tokens-source smoke: ok');
