#!/usr/bin/env node
/**
 * Smoke test de design-orchestrator sobre un fixture con tema oscuro defectuoso.
 *   A) Capa completa (D1…D7) con las seis skills hermanas: puertas D3, D4 y D6 (ligada al planId), codemod y verify.
 *   B) Modo degradado (DESIGN_ORCH_SKIP=D1,D4,D5,D6): lista de trabajo por pantalla y cierre manual de grupos.
 * Sale con 0 (ok) o 1 (fallo).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const skills = path.resolve(here, '..', '..');
const orch = path.join(here, '..', 'scripts', 'orchestrator-cli.mjs');
const cli = (skill, script) => path.join(skills, skill, 'scripts', script);
const tokens = cli('design-tokens-source', 'tokens-cli.mjs');
const dark = cli('dark-theme-architect', 'dark-theme-cli.mjs');
const discovery = cli('design-discovery', 'discovery-cli.mjs');
const mapper = cli('component-token-mapper', 'mapper-cli.mjs');
const docs = cli('design-system-docs', 'docs-cli.mjs');
const codemod = cli('token-codemod', 'codemod-cli.mjs');
const fails = [];
const check = (label, ok) => { if (!ok) fails.push(label); };

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'design-orch-smoke-'));
  fs.mkdirSync(path.join(dir, 'src', 'app', 'reportes'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'frontend'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'app', 'globals.css'), `:root { --background: 0 0% 100%; --foreground: 222 47% 11%; --primary: 221 83% 53%; --primary-foreground: 0 0% 100%; --card: 0 0% 100%; }
.dark { --background: 0 0% 0%; --foreground: 0 0% 100%; --primary: 221 100% 50%; --primary-foreground: 0 0% 100%; --card: 0 0% 0%; }
`);
  fs.writeFileSync(path.join(dir, 'src', 'app', 'reportes', 'page.tsx'), 'export default () => <div className="bg-white text-gray-900">R</div>;\n');
  fs.writeFileSync(path.join(dir, 'docs', 'frontend', 'screens-spec.json'), JSON.stringify({ screens: [{ id: 'SCR-001', name: 'Reportes', path: '/reportes' }] }));
  return dir;
}

function runner(dir, env = {}) {
  const run = (script, ...args) => spawnSync(process.execPath, [script, ...args, '--dir', dir], { encoding: 'utf8', env: { ...process.env, ...env } });
  const status = () => JSON.parse(run(orch, 'status', '--json').stdout).phases;
  return { run, status };
}

/** El "trabajo humano" que ningún codemod hace: importar el CSS generado. */
function importGeneratedCss(dir) {
  fs.writeFileSync(path.join(dir, 'src', 'app', 'globals.css'), '@import "../../docs/diseno/design-tokens.generated.css";\n');
}

function scenarioFull() {
  const dir = fixture();
  const { run, status } = runner(dir);
  const A = (l) => `[A] ${l}`;
  try {
    run(orch, 'init');
    check(A('init crea redesign-state.json'), fs.existsSync(path.join(dir, 'docs', 'diseno', 'redesign-state.json')));
    let st = status();
    check(A('D1 pendiente y bloquea a D2'), st.D1.status === 'pending' && st.D2.waitingFor === 'D1');

    run(discovery);
    check(A('D1 hecha tras descubrir-diseno'), status().D1.status === 'done');
    run(tokens, 'extract', '--merge');
    check(A('D2 hecha tras extract --merge'), status().D2.status === 'done');

    run(dark, 'diagnose');
    run(dark, 'propose');
    st = status();
    check(A('D3 espera aprobación'), st.D3.status === 'awaiting_approval');
    check(A('D6 bloqueada por la puerta D3'), st.D6.waitingFor === 'D3');
    check(A('aprobar una puerta fuera de turno se rechaza'), run(orch, 'approve', '--phase', 'D6').status === 2);
    check(A('aprobar D3 aplica el oscuro y regenera CSS'), run(orch, 'approve', '--phase', 'D3', '--by', 'Smoke').status === 0
      && fs.readFileSync(path.join(dir, 'docs', 'diseno', 'design-tokens.generated.css'), 'utf8').includes('.dark {'));

    st = status();
    check(A('D4 pendiente con acción mapear'), st.D3.status === 'done' && st.D4.status === 'pending' && st.D4.action.cmd.includes('parametrizar mapear'));
    run(mapper, 'map');
    check(A('D4 espera aprobación tras mapear'), status().D4.status === 'awaiting_approval');
    check(A('validate de D4 pasa en claro y oscuro'), run(mapper, 'validate', '--strict').status === 0);
    run(orch, 'approve', '--phase', 'D4', '--by', 'Smoke');
    check(A('D4 hecha'), status().D4.status === 'done');

    run(docs, 'generate');
    check(A('D5 hecha tras docs-diseno generar'), status().D5.status === 'done');

    check(A('D6 pendiente con acción planificar'), status().D6.action?.cmd === 'seed migrar-tokens planificar');
    const p1 = JSON.parse(run(codemod, 'plan', '--json').stdout);
    check(A('D6 espera aprobación del plan'), p1.totals.auto > 0 && status().D6.status === 'awaiting_approval');
    check(A('verify --strict falla con colores fijos (exit 1)'), run(orch, 'verify', '--strict').status === 1);

    run(orch, 'approve', '--phase', 'D6', '--by', 'Smoke');
    check(A('D6 aprobada → aplicar'), status().D6.action?.cmd === 'seed migrar-tokens aplicar --approved');
    const p2 = JSON.parse(run(codemod, 'plan', '--json').stdout);
    check(A('replanificar sin cambios conserva planId y aprobación'), p2.planId === p1.planId && status().D6.status === 'in_progress');
    fs.writeFileSync(path.join(dir, 'src', 'app', 'reportes', 'extra.tsx'), 'export const X = () => <b className="bg-white">x</b>;\n');
    run(codemod, 'plan');
    check(A('un plan nuevo con más sustituciones vuelve a pedir aprobación'), status().D6.status === 'awaiting_approval');
    run(orch, 'approve', '--phase', 'D6', '--by', 'Smoke');

    check(A('codemod aplica con --approved'), run(codemod, 'apply', '--approved').status === 0
      && fs.readFileSync(path.join(dir, 'src', 'app', 'reportes', 'page.tsx'), 'utf8').includes('bg-background text-foreground'));
    importGeneratedCss(dir);
    run(codemod, 'plan');
    check(A('D6 hecha con 0 hallazgos'), status().D6.status === 'done');

    const v = JSON.parse(run(orch, 'verify', '--json').stdout);
    check(A(`verify supera V1–V5 y D4/D5/D6 (${v.checks.filter((c) => !c.ok).map((c) => c.id).join(',')})`), v.passed === true && v.checks.some((c) => c.id === 'V-D6'));
    check(A('D7 hecha'), status().D7.status === 'done');
    check(A('REDISENO.md generado'), fs.existsSync(path.join(dir, 'docs', 'diseno', 'REDISENO.md')));
  } catch (err) {
    fails.push(A(`excepción: ${err.message}`));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function scenarioDegraded() {
  const dir = fixture();
  const { run, status } = runner(dir, { DESIGN_ORCH_SKIP: 'D1,D4,D5,D6' });
  const B = (l) => `[B] ${l}`;
  try {
    run(orch, 'init');
    const st0 = status();
    check(B('D1/D4/D5 omitidas sin las skills'), ['D1', 'D4', 'D5'].every((p) => st0[p].status === 'skipped'));
    run(tokens, 'extract', '--merge');
    run(dark, 'diagnose');
    run(dark, 'propose');
    check(B('D6 bloqueada por la puerta D3'), status().D6.waitingFor === 'D3');
    run(orch, 'approve', '--phase', 'D3', '--by', 'Smoke');
    check(B('D3 hecha'), status().D3.status === 'done');

    run(orch, 'next');
    const wl = JSON.parse(fs.readFileSync(path.join(dir, 'docs', 'diseno', '06-migracion', 'worklist.json'), 'utf8'));
    check(B('worklist agrupa la pantalla SCR-001'), wl.screens.some((s) => s.screen === 'SCR-001'));
    check(B('worklist avisa que el CSS generado no se importa'), wl.screens.some((s) => s.files.some((f) => f.items.some((i) => i.kind === 'setup'))));
    check(B('D6 espera aprobación'), status().D6.status === 'awaiting_approval');
    check(B('verify --strict falla mientras haya colores fijos'), run(orch, 'verify', '--strict').status === 1);

    run(orch, 'approve', '--phase', 'D6');
    importGeneratedCss(dir);
    fs.writeFileSync(path.join(dir, 'src', 'app', 'reportes', 'page.tsx'), 'export default () => <div className="bg-background text-foreground">R</div>;\n');
    for (const s of wl.screens) run(orch, 'close', '--screen', s.screen);
    check(B('D6 hecha al cerrar todos los grupos'), status().D6.status === 'done');
    check(B('verify supera V1–V5'), JSON.parse(run(orch, 'verify', '--json').stdout).passed === true);
  } catch (err) {
    fails.push(B(`excepción: ${err.message}`));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const missing = [tokens, dark, discovery, mapper, docs, codemod].filter((p) => !fs.existsSync(p));
if (missing.length) fails.push(`faltan skills hermanas: ${missing.map((p) => path.basename(path.dirname(path.dirname(p)))).join(', ')}`);
else {
  scenarioFull();
  scenarioDegraded();
}

if (fails.length) {
  console.error(`❌ design-orchestrator smoke: ${fails.length} fallos\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('✅ design-orchestrator smoke: ok');
