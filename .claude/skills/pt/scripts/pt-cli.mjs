#!/usr/bin/env node
/**
 * pt — Orquestador Autónomo, Traductor Táctico de Prompts y Loop de Auto-Revisión (0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   context   | contexto    [--dir <ruta>] [--json]                              Escanea proyecto, catálogo real de skills y plantillas SDD
 *   templates | plantillas  [--json]                                             Lista plantillas oficiales read-only de spec-kit y openspec
 *   verify    | verificar   <archivo.md> [--strict] [--json]                     Audita prompt (12 parámetros) y bloquea skills inventadas
 *   gate      | compuerta   [--dir <ruta>] [--strict] [--json]                   Ejecuta auto-revisión unificada (Backend + AppSec + QA + Anti-Mock)
 *   loop      | bucle       <init|status|step|finish> [--dir <ruta>] [opciones]  Gestiona estado persistente y circuit breaker del loop autónomo
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOOLKIT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const OWN_SKILLS_DIR = path.join(TOOLKIT_ROOT, '.claude', 'skills');
const EXTERNAL_SOURCES_FILE = path.join(TOOLKIT_ROOT, 'external', 'sources.json');

const REQUIRED_12_PARAMS = [
  'ROLE',
  'OBJECTIVE',
  'CONTEXT',
  'SCOPE',
  'CONSTRAINTS',
  'ARCHITECTURE',
  'WORKFLOW',
  'TOOLS',
  'EVIDENCE',
  'VALIDATION',
  'ACCEPTANCE',
  'DELIVERABLES',
];

function parseArgs(argv) {
  const opts = {
    cmd: '',
    positional: [],
    dir: process.cwd(),
    json: false,
    strict: false,
    goal: '',
    max: 5,
    status: '',
    note: '',
    rf: '',
  };
  const raw = argv.slice(2);
  if (raw.length > 0 && !raw[0].startsWith('-')) {
    opts.cmd = raw.shift().toLowerCase();
  }
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    if (a === '--dir' && raw[i + 1]) opts.dir = path.resolve(raw[++i]);
    else if (a === '--goal' && raw[i + 1]) opts.goal = raw[++i];
    else if (a === '--max' && raw[i + 1]) opts.max = Math.max(1, parseInt(raw[++i], 10) || 5);
    else if (a === '--status' && raw[i + 1]) opts.status = raw[++i].toUpperCase();
    else if (a === '--note' && raw[i + 1]) opts.note = raw[++i];
    else if (a === '--rf' && raw[i + 1]) opts.rf = raw[++i];
    else if (a === '--json') opts.json = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '-h' || a === '--help') opts.cmd = 'help';
    else if (!a.startsWith('-')) opts.positional.push(a);
  }
  return opts;
}

function listSkillsIn(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'SKILL.md')))
    .map((e) => e.name)
    .sort();
}

function listFilesRecursive(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFilesRecursive(full, baseDir));
    else if (/\.(md|mdc|json|ya?ml)$/i.test(e.name)) {
      out.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return out.sort();
}

function loadToolkitCatalog() {
  const ownSkills = listSkillsIn(OWN_SKILLS_DIR);
  const externalSkills = [];
  const templateSources = [];

  if (fs.existsSync(EXTERNAL_SOURCES_FILE)) {
    const manifest = JSON.parse(fs.readFileSync(EXTERNAL_SOURCES_FILE, 'utf8'));
    for (const src of manifest.sources || []) {
      const kind = src.kind || 'skills';
      if (kind === 'skills') {
        const extDir = path.join(TOOLKIT_ROOT, src.path, src.skillsSubdir || 'skills');
        for (const s of listSkillsIn(extDir)) {
          externalSkills.push({ name: s, source: src.id });
        }
      } else if (kind === 'templates') {
        const tplDir = path.join(TOOLKIT_ROOT, src.path, src.templatesSubdir || '');
        templateSources.push({
          id: src.id,
          name: src.name,
          path: path.join(src.path, src.templatesSubdir || '').replace(/\\/g, '/'),
          available: fs.existsSync(tplDir),
          files: listFilesRecursive(tplDir),
        });
      }
    }
  }

  return { ownSkills, externalSkills, templateSources };
}

function inspectProject(targetDir) {
  const check = (rel) => fs.existsSync(path.join(targetDir, rel));
  const artifacts = {
    toolkitConfig: check('toolkit.config.json'),
    projectPlaybook: check('PROJECT_PLAYBOOK.md'),
    agentsMd: check('AGENTS.md'),
    planMaestro: check('docs/planeacion/plan-maestro.md') || check('docs/planeacion/plan.md'),
    routesMap: check('docs/rutas/routes-map.json') || check('docs/arquitectura/routes-map.json'),
    designTokens: check('docs/diseno/design-tokens.json'),
    dbDictionary: check('docs/bd/DICCIONARIO_BD.md'),
    changeRegistry: check('docs/cambios/change-registry.json'),
    isoBrs: check('docs/requisitos/01-BRS.md'),
    isoConOps: check('docs/requisitos/01-ConOps.md'),
    isoOpsCon: check('docs/requisitos/02-OpsCon.md'),
    isoStRs: check('docs/requisitos/02-StRS.md'),
    isoSyRs: check('docs/requisitos/03-SyRS.md'),
    isoSrs: check('docs/requisitos/04-SRS.md'),
    isoBrsConOps: check('docs/requisitos/01-BRS.md') && check('docs/requisitos/01-ConOps.md'),
    isoRtm: check('docs/requisitos/05-RTM.json'),
    isoBaseline: check('docs/requisitos/baselines/current-baseline.json'),
    aiReadyRequirements: check('docs/requirements/00-governance/glossary.json') && check('docs/requirements/03-system-software/rf-catalog.json'),
    loopState: check('docs/pt/loop-state.json'),
    gitRepo: check('.git'),
  };

  const hasCodeDirs = ['src', 'app', 'apps', 'packages', 'backend', 'frontend', 'services'].some(check);
  const hasManifest = ['package.json', 'pyproject.toml', 'requirements.txt', 'go.mod', 'Cargo.toml', 'pom.xml'].some(check);
  const repoMode = hasCodeDirs || hasManifest ? 'brownfield' : 'greenfield';

  const recommendedTemplateSource = repoMode === 'brownfield' ? 'openspec' : 'spec-kit';
  const recommendedEntrySkills = [];
  if (repoMode === 'brownfield' && !artifacts.projectPlaybook) recommendedEntrySkills.push('repo-playbook');
  if (!artifacts.toolkitConfig) recommendedEntrySkills.push('iniciar-toolkit');
  if (!artifacts.planMaestro && repoMode === 'greenfield') recommendedEntrySkills.push('crear-plan-maestro');

  return {
    targetDir,
    repoMode,
    recommendedTemplateSource,
    recommendedEntrySkills,
    artifacts,
  };
}

function cmdContext(opts) {
  const project = inspectProject(opts.dir);
  const catalog = loadToolkitCatalog();
  const payload = {
    project,
    toolkit: {
      ownSkillsCount: catalog.ownSkills.length,
      externalSkillsCount: catalog.externalSkills.length,
      totalSkillsCount: catalog.ownSkills.length + catalog.externalSkills.length,
      ownSkills: catalog.ownSkills,
      externalSkills: catalog.externalSkills.map((s) => s.name),
      templateSources: catalog.templateSources,
    },
  };

  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  console.log(`⚡ /pt Context Pack — ${project.targetDir}`);
  console.log(`  Modo detectado:     ${project.repoMode.toUpperCase()} (plantillas recomendadas: ${project.recommendedTemplateSource})`);
  console.log(`  Skills disponibles: ${payload.toolkit.ownSkillsCount} propias + ${payload.toolkit.externalSkillsCount} externas = ${payload.toolkit.totalSkillsCount}`);
  console.log(`  Artefactos clave:`);
  for (const [k, v] of Object.entries(project.artifacts)) {
    console.log(`    - ${k}: ${v ? 'CONFIRMADO' : 'NO EXISTE'}`);
  }
  if (project.recommendedEntrySkills.length > 0) {
    console.log(`  Sugerencia previa:  ${project.recommendedEntrySkills.map((s) => '/' + s).join(' -> ')}`);
  }
}

function cmdTemplates(opts) {
  const catalog = loadToolkitCatalog();
  if (opts.json) {
    console.log(JSON.stringify(catalog.templateSources, null, 2));
    return;
  }
  console.log('📚 Plantillas SDD Externas Oficiales (Read-Only):');
  for (const src of catalog.templateSources) {
    console.log(`\n  [${src.id}] ${src.name} (${src.path}) — ${src.available ? src.files.length + ' archivos' : 'NO INICIALIZADO'}`);
    for (const f of src.files) console.log(`    - ${f}`);
  }
}

function cmdVerify(opts) {
  const targetFile = opts.positional[0];
  if (!targetFile) {
    console.error('❌ Debes indicar un archivo Markdown a verificar: autopilot pt verificar <archivo.md> [--strict]');
    process.exit(2);
  }
  const absFile = path.resolve(opts.dir, targetFile);
  if (!fs.existsSync(absFile)) {
    console.error(`❌ No existe el archivo: ${absFile}`);
    process.exit(2);
  }

  const content = fs.readFileSync(absFile, 'utf8');
  const catalog = loadToolkitCatalog();
  const validSkills = new Set([...catalog.ownSkills, ...catalog.externalSkills.map((s) => s.name)]);

  const missingParams = [];
  for (const param of REQUIRED_12_PARAMS) {
    const re = new RegExp(`(^|\\n)\\s*(#{1,4}\\s*|\\*\\*|\\-\\s*\\*\\*)?${param}(\\*\\*)?\\s*[:\\-\\n]`, 'i');
    if (!re.test(content)) missingParams.push(param);
  }

  const unknownSkills = [];
  const explicitSkillRegex = /(?:^|[\s,(])`\/([a-z][a-z0-9-]{1,45})`/g;
  const routeLike = new Set(['api', 'login', 'logout', 'home', 'inicio', 'admin', 'dashboard', 'health', 'metrics', 'docs', 'assets', 'static', 'public', 'app', 'src', 'v1', 'v2']);
  let m;
  while ((m = explicitSkillRegex.exec(content)) !== null) {
    const candidate = m[1];
    if (routeLike.has(candidate)) continue;
    if (!validSkills.has(candidate) && candidate.includes('-')) {
      unknownSkills.push(candidate);
    }
  }

  const secretPatterns = [
    /AKIA[0-9A-Z]{16}/,
    /sk-[a-zA-Z0-9]{20,}/,
    /ghp_[a-zA-Z0-9]{20,}/,
    /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
  ];
  const hasSecretLeak = secretPatterns.some((re) => re.test(content));

  const passed = missingParams.length === 0 && unknownSkills.length === 0 && !hasSecretLeak;
  const result = {
    file: absFile,
    passed,
    paramsFound: REQUIRED_12_PARAMS.length - missingParams.length,
    paramsTotal: REQUIRED_12_PARAMS.length,
    missingParams,
    unknownSkills: [...new Set(unknownSkills)],
    hasSecretLeak,
  };

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`🔎 Verificación /pt — ${path.basename(absFile)}`);
    console.log(`  Parámetros 12/12: ${result.paramsFound}/${result.paramsTotal}`);
    if (missingParams.length) console.log(`  ❌ Faltantes: ${missingParams.join(', ')}`);
    if (result.unknownSkills.length) console.log(`  ❌ Skills inexistentes detectadas: ${result.unknownSkills.join(', ')}`);
    if (hasSecretLeak) console.log(`  ❌ Posible secreto real detectado en el documento.`);
    if (passed) console.log('  ✅ Prompt verificado: cumple los 12 parámetros y cero alucinaciones de skills.');
  }

  if (opts.strict && !passed) process.exit(1);
}

function runSubAuditor(id, scriptRelPath, args) {
  const absScript = path.join(TOOLKIT_ROOT, scriptRelPath);
  if (!fs.existsSync(absScript)) {
    return { id, available: false, passed: true, criticalOrHighCount: 0, findings: [] };
  }
  try {
    const out = execFileSync(process.execPath, [absScript, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const parsed = JSON.parse(out);
    const findings = parsed.findings || parsed.issues || [];
    const criticalOrHighCount = typeof parsed.criticalOrHighCount === 'number'
      ? parsed.criticalOrHighCount
      : findings.filter((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH').length;
    const passed = typeof parsed.passed === 'boolean' ? parsed.passed : criticalOrHighCount === 0;
    return { id, available: true, passed, criticalOrHighCount, findings };
  } catch (err) {
    const raw = (err.stdout || '').toString().trim();
    try {
      const parsed = JSON.parse(raw);
      const findings = parsed.findings || parsed.issues || [];
      const criticalOrHighCount = typeof parsed.criticalOrHighCount === 'number'
        ? parsed.criticalOrHighCount
        : findings.filter((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH').length;
      return { id, available: true, passed: false, criticalOrHighCount, findings };
    } catch {
      return {
        id,
        available: true,
        passed: false,
        criticalOrHighCount: 1,
        findings: [{ rule: `${id.toUpperCase()}-ERR`, severity: 'HIGH', file: '.', line: 1, message: err.message }],
      };
    }
  }
}

function runIsoLifecycleAuditor(targetDir) {
  const hasSsot = fs.existsSync(path.join(targetDir, 'docs', 'requirements'));
  const hasLegacy = fs.existsSync(path.join(targetDir, 'docs', 'requisitos', '05-RTM.json'));
  if (!hasSsot && !hasLegacy) return null;
  const scriptPath = path.join(TOOLKIT_ROOT, 'scripts', 'iso-lifecycle-cli.mjs');
  if (!fs.existsSync(scriptPath)) return null;

  const findings = [];
  const passes = [
    ['auditar', '--dir', targetDir, '--json'],
    ['validar-doc', 'todos', '--dir', targetDir, '--json'],
  ];
  if (hasSsot) passes.push(['tokens', '--dir', targetDir, '--json']);

  for (const args of passes) {
    try {
      const raw = execFileSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      const parsed = JSON.parse(raw);
      for (const errMsg of parsed.errors || []) {
        const codeMatch = errMsg.match(/^\[([A-Z0-9-]+)\]/);
        findings.push({
          rule: codeMatch ? codeMatch[1] : 'ISO-GATE',
          severity: 'HIGH',
          file: args[0] === 'auditar' ? (hasSsot ? 'docs/requirements/' : 'docs/requisitos/05-RTM.json') : (args[0] === 'tokens' ? 'docs/requirements/' : 'docs/requisitos/'),
          line: 1,
          message: errMsg,
        });
      }
    } catch (err) {
      findings.push({
        rule: 'ISO-ERR',
        severity: 'HIGH',
        file: hasSsot ? 'docs/requirements/' : 'docs/requisitos/',
        line: 1,
        message: err.message,
      });
    }
  }
  return {
    id: 'iso-lifecycle',
    available: true,
    passed: findings.length === 0,
    criticalOrHighCount: findings.length,
    findings,
  };
}

function cmdGate(opts) {
  const checks = [
    runSubAuditor('backend-architect', '.claude/skills/backend-architect/scripts/backend-cli.mjs', ['audit', '--dir', opts.dir, '--json']),
    runSubAuditor('appsec-engineering', '.claude/skills/appsec-engineering/scripts/appsec-cli.mjs', ['audit', '--dir', opts.dir, '--json']),
    runSubAuditor('engineering-qa', '.claude/skills/engineering-qa/scripts/qa-cli.mjs', ['audit', '--dir', opts.dir, '--json']),
    runSubAuditor('mock-free-audit', '.claude/skills/mock-free-audit/scripts/scan-mocks.mjs', [opts.dir, '--json']),
  ];
  const isoCheck = runIsoLifecycleAuditor(opts.dir);
  if (isoCheck) checks.push(isoCheck);

  const totalCriticalOrHigh = checks.reduce((acc, c) => acc + c.criticalOrHighCount, 0);
  const passed = checks.every((c) => c.passed);
  const blockers = checks.flatMap((c) =>
    (c.findings || [])
      .filter((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH')
      .map((f) => ({ auditor: c.id, rule: f.rule || f.code || 'RULE', severity: f.severity, file: f.file || '.', line: f.line || 1, message: f.message })),
  );

  const report = {
    dir: opts.dir,
    passed,
    nextAction: passed ? 'ADVANCE_OR_COMPLETE' : 'SELF_FIX_AND_RETRY',
    totalCriticalOrHigh,
    checks: checks.map((c) => ({
      id: c.id,
      passed: c.passed,
      criticalOrHighCount: c.criticalOrHighCount,
      totalFindings: (c.findings || []).length,
    })),
    blockers,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`🔁 /pt Self-Review Gate — ${opts.dir}`);
    for (const c of report.checks) {
      console.log(`  ${c.passed ? '✅' : '❌'} ${c.id}: CRITICAL/HIGH=${c.criticalOrHighCount} (total=${c.totalFindings})`);
    }
    if (blockers.length) {
      console.log('  Bloqueadores a auto-corregir:');
      for (const b of blockers.slice(0, 15)) {
        console.log(`    - [${b.auditor} · ${b.severity}] ${b.rule} ${b.file}:${b.line} — ${b.message}`);
      }
    }
    console.log(`  Veredicto: ${passed ? 'PASS (listo para avanzar/cerrar)' : 'FAIL (ejecutar auto-corrección y re-auditar)'}`);
  }

  if (opts.strict && !passed) process.exit(1);
}

async function resolveLoopContextForRfs(targetDir, rfList) {
  if (!rfList || rfList.length === 0) return { ok: true, rfIds: [], allowed_context_files: [], context_token_budget: null };
  const isoMod = await import(pathToFileURL(path.join(TOOLKIT_ROOT, 'scripts', 'iso-lifecycle-cli.mjs')).href);
  const valMod = await import(pathToFileURL(path.join(TOOLKIT_ROOT, 'scripts', 'iso-referential-validator.mjs')).href);

  const allowedStatuses = new Set(['approved', 'implemented', 'verified']);
  for (const rfId of rfList) {
    const rfPath = path.join(targetDir, 'docs', 'requirements', '03-system-software', 'rf', `${rfId}.md`);
    if (!fs.existsSync(rfPath)) {
      return { ok: false, error: `[PT-LOOP-RF-MISSING] No existe ${rfPath}.` };
    }
    const fm = valMod.parseYamlFrontmatter(fs.readFileSync(rfPath, 'utf8')).data || {};
    if (!allowedStatuses.has(fm.status)) {
      return {
        ok: false,
        error: `[PT-LOOP-RF-UNAPPROVED] ${rfId} está en status="${fm.status}". Debe estar como mínimo en "approved" (usa \`autopilot ciclo transicionar-rf ${rfId} --to ...\`).`,
      };
    }
  }

  const pack = isoMod.buildTaskContextPack(targetDir, rfList);
  if (!pack.passed) {
    return {
      ok: false,
      error: `[PT-LOOP-TOKEN-BUDGET] ${pack.errors.join(' ')}`,
    };
  }
  return {
    ok: true,
    rfIds: pack.rfIds,
    allowed_context_files: pack.files.map((f) => f.path),
    context_token_budget: {
      totalTokens: pack.totalTokens,
      ceiling: pack.budget.ceiling,
      files: pack.files,
    },
  };
}

async function cmdLoop(opts) {
  const action = (opts.positional[0] || 'status').toLowerCase();
  const stateDir = path.join(opts.dir, 'docs', 'pt');
  const statePath = path.join(stateDir, 'loop-state.json');

  const readState = () => (fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : null);
  const writeState = (st) => {
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(statePath, JSON.stringify(st, null, 2) + '\n', 'utf8');
  };

  if (action === 'init' || action === 'iniciar') {
    const rfList = opts.rf ? opts.rf.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean) : [];
    const ctx = await resolveLoopContextForRfs(opts.dir, rfList);
    if (!ctx.ok) {
      console.error(`❌ ${ctx.error}`);
      process.exit(1);
    }

    const state = {
      version: '1.0',
      goal: opts.goal || 'Tarea autónoma /pt #auto',
      status: 'RUNNING',
      iteration: 0,
      maxIterations: opts.max,
      consecutiveFailures: 0,
      circuitBreakerThreshold: 3,
      circuitBreakerTripped: false,
      rfIds: ctx.rfIds,
      allowed_context_files: ctx.allowed_context_files,
      context_token_budget: ctx.context_token_budget,
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [],
    };
    writeState(state);
    if (opts.json) console.log(JSON.stringify(state, null, 2));
    else console.log(`🔁 Loop autónomo inicializado en ${statePath} (máx. ${state.maxIterations} iteraciones).`);
    return;
  }

  const state = readState();
  if (!state) {
    console.error(`❌ No existe estado de loop en ${statePath}. Ejecuta: autopilot pt loop init --goal "..."`);
    process.exit(2);
  }

  if (action === 'status' || action === 'estado') {
    if (opts.json) console.log(JSON.stringify(state, null, 2));
    else console.log(`🔁 Loop [${state.status}] — iteración ${state.iteration}/${state.maxIterations} · fallos consecutivos: ${state.consecutiveFailures}/${state.circuitBreakerThreshold}`);
    return;
  }

  if (action === 'step' || action === 'paso') {
    if (state.circuitBreakerTripped || state.status === 'HALTED') {
      if (opts.json) console.log(JSON.stringify(state, null, 2));
      else console.error('🛑 Circuit Breaker activado: el loop está detenido y requiere intervención humana.');
      process.exit(1);
    }
    const stepRfs = opts.rf
      ? opts.rf.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
      : (state.rfIds || []);
    if (stepRfs.length > 0) {
      const ctx = await resolveLoopContextForRfs(opts.dir, stepRfs);
      if (!ctx.ok) {
        console.error(`❌ ${ctx.error}`);
        process.exit(1);
      }
      state.rfIds = ctx.rfIds;
      state.allowed_context_files = ctx.allowed_context_files;
      state.context_token_budget = ctx.context_token_budget;
    }
    const stepStatus = opts.status || 'PASS';
    state.iteration += 1;
    state.updatedAt = new Date().toISOString();
    if (stepStatus === 'FAIL') state.consecutiveFailures += 1;
    else state.consecutiveFailures = 0;

    state.history.push({
      iteration: state.iteration,
      status: stepStatus,
      note: opts.note || '',
      timestamp: state.updatedAt,
    });

    if (state.consecutiveFailures >= state.circuitBreakerThreshold || state.iteration >= state.maxIterations && stepStatus === 'FAIL') {
      state.circuitBreakerTripped = true;
      state.status = 'HALTED';
    }
    writeState(state);

    if (opts.json) console.log(JSON.stringify(state, null, 2));
    else console.log(`🔁 Iteración ${state.iteration}/${state.maxIterations} registrada [${stepStatus}] -> estado: ${state.status}`);
    if (state.circuitBreakerTripped) process.exit(1);
    return;
  }

  if (action === 'finish' || action === 'cerrar') {
    state.status = 'COMPLETED';
    state.updatedAt = new Date().toISOString();
    state.completedAt = state.updatedAt;
    writeState(state);
    if (opts.json) console.log(JSON.stringify(state, null, 2));
    else console.log(`✅ Loop autónomo completado en ${state.iteration} iteraciones.`);
    return;
  }

  console.error(`❌ Acción desconocida para loop: ${action}. Usa init|status|step|finish.`);
  process.exit(2);
}

function printHelp() {
  console.log('Uso: node pt-cli.mjs <contexto|plantillas|verificar|gate|loop> [opciones]');
  console.log('  contexto   [--dir <ruta>] [--json]                                  Inspecciona proyecto, skills reales y plantillas SDD');
  console.log('  plantillas [--json]                                                 Lista plantillas oficiales de spec-kit y openspec');
  console.log('  verificar  <archivo.md> [--strict] [--json]                         Audita 12 parámetros y bloquea skills inventadas');
  console.log('  gate       [--dir <ruta>] [--strict] [--json]                       Ejecuta auto-revisión unificada (Backend + AppSec + QA + Anti-Mock)');
  console.log('  loop       <init|status|step|finish> [--dir <ruta>] [--max 5]       Controla el bucle autónomo y su Circuit Breaker');
}

const opts = parseArgs(process.argv);
if (opts.cmd === 'context' || opts.cmd === 'contexto') cmdContext(opts);
else if (opts.cmd === 'templates' || opts.cmd === 'plantillas') cmdTemplates(opts);
else if (opts.cmd === 'verify' || opts.cmd === 'verificar') cmdVerify(opts);
else if (opts.cmd === 'gate' || opts.cmd === 'compuerta') cmdGate(opts);
else if (opts.cmd === 'loop' || opts.cmd === 'bucle') await cmdLoop(opts);
else printHelp();
