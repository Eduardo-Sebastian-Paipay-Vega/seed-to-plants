#!/usr/bin/env node
/**
 * Seed to Plants — CLI Global Contextual (`seed`)
 *
 * Detecta automáticamente dónde vive la fuente única del toolkit (incluso vía `npm link`)
 * y en qué proyecto estás parado (`process.cwd()`), eliminando rutas largas.
 *
 * Subcomandos desde CUALQUIER carpeta:
 *   seed where                                        Muestra la ruta del toolkit y el proyecto actual (cwd).
 *   seed sync-global [--no-external] [--dry-run]      Actualiza Claude + Antigravity + Codex globalmente.
 *   seed sync [--target all-project|...] [--dest .]   Actualiza el proyecto actual (o --dest).
 *   seed init [--include-email]                       Ejecuta iniciar-toolkit/setup.py en el proyecto actual.
 *   seed scan [--strict] [--json]                     Ejecuta mock-free-audit/scripts/scan-mocks.mjs en el proyecto actual.
 *   seed chg <init|add|metrics|validate> [flags]      Ejecuta change-governance/scripts/change-registry.mjs en el proyecto actual.
 *   seed external [--check] [--reset]                 Consulta o actualiza skills externas read-only (Cloudflare).
 *   seed new-skill <nombre-kebab> "<descripción>"     Crea una skill nueva validada en la fuente única.
 *   seed verify                                       Ejecuta la suite automatizada completa del toolkit.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// realpathSync garantiza que `npm link` resuelva la carpeta real del repositorio
const REAL_SCRIPT_PATH = fs.realpathSync(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(path.dirname(REAL_SCRIPT_PATH), '..');
const CALLER_CWD = process.cwd();
const PY_CMD = process.platform === 'win32' ? 'python' : 'python3';

function runNode(scriptRel, extraArgs = [], cwd = REPO_ROOT) {
  execFileSync(process.execPath, [path.join(REPO_ROOT, scriptRel), ...extraArgs], {
    cwd,
    stdio: 'inherit',
  });
}

function cmdWhere() {
  console.log(`📦 Fuente única del toolkit: ${REPO_ROOT}`);
  console.log(`📂 Proyecto actual (cwd):    ${CALLER_CWD}`);
  const hasCfg = fs.existsSync(path.join(CALLER_CWD, 'toolkit.config.json'));
  const hasSkills = fs.existsSync(path.join(CALLER_CWD, '.claude', 'skills'));
  console.log(`🔎 Estado en cwd: toolkit.config.json=${hasCfg ? 'sí' : 'no'} · .claude/skills=${hasSkills ? 'sí' : 'no'}`);
}

function cmdSync(argv, defaultTarget) {
  let target = defaultTarget;
  let dest = defaultTarget === 'all-global' ? null : CALLER_CWD;
  let includeExternal = true;
  let skipPull = false;
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === 'global' && target === 'all-project') {
      target = 'all-global';
      dest = null;
    } else if (a === '--target' && argv[i + 1]) target = argv[++i];
    else if (a === '--dest' && argv[i + 1]) dest = path.resolve(CALLER_CWD, argv[++i]);
    else if (a === '--no-external') includeExternal = false;
    else if (a === '--include-external') includeExternal = true;
    else if (a === '--skip-pull') skipPull = true;
    else if (a === '--dry-run') dryRun = true;
    else if (!a.startsWith('-')) {
      console.error(`❌ Argumento desconocido en sync: "${a}". Usa "seed sync-global" o "seed sync --target <target> --dest <ruta>".`);
      process.exit(2);
    }
  }

  console.log('=== 1/4 Actualizando repositorio fuente (seed-to-plants) ===');
  if (!skipPull && !dryRun) {
    try {
      const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
      if (dirty) {
        console.warn('⚠️  El repositorio fuente tiene cambios locales sin commitear; omitiendo git pull.');
      } else {
        execFileSync('git', ['pull', '--ff-only', 'origin', 'main'], { cwd: REPO_ROOT, stdio: 'inherit' });
      }
    } catch (err) {
      console.warn(`⚠️  No se pudo hacer git pull (continuando con copia local): ${err.message}`);
    }
  } else {
    console.log('  (omitido por --skip-pull o --dry-run)');
  }

  console.log('\n=== 2/4 Verificando/actualizando skills externas read-only (ej. cloudflare/skills) ===');
  runNode('scripts/sync-external.mjs', dryRun ? ['--check'] : []);

  console.log('\n=== 3/4 Validando integridad del toolkit antes de propagar ===');
  runNode('tests/verify-toolkit.mjs');

  console.log(`\n=== 4/4 Propagando a agentes (target: ${target}${dest && target !== 'all-global' ? ` → ${dest}` : ''}) ===`);
  const installArgs = ['--target', target];
  if (dest && target !== 'all-global' && target !== 'claude-global' && target !== 'antigravity' && target !== 'codex-global') {
    installArgs.push('--dest', dest);
  }
  if (includeExternal) installArgs.push('--include-external');
  if (dryRun) installArgs.push('--dry-run');
  runNode('scripts/install.mjs', installArgs);

  console.log('\n🎉 Sincronización completada sin tocar el código de negocio de tus proyectos.');
}

function cmdNewSkill(argv) {
  const name = argv[0];
  const description = argv.slice(1).join(' ').trim();

  if (!name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
    console.error('❌ Nombre inválido. Usa kebab-case (ej. "mi-nueva-skill").');
    process.exit(2);
  }
  if (description.length < 20) {
    console.error('❌ Proporciona una descripción clara (mínimo 20 caracteres).');
    process.exit(2);
  }

  const skillDir = path.join(REPO_ROOT, '.claude', 'skills', name);
  if (fs.existsSync(skillDir)) {
    console.error(`❌ La skill "${name}" ya existe en ${skillDir}.`);
    process.exit(1);
  }

  fs.mkdirSync(path.join(skillDir, 'references'), { recursive: true });
  const md = [
    '---',
    `name: ${name}`,
    `description: ${description}`,
    '---',
    '',
    `# ${name}`,
    '',
    '## Paso 0 — Contexto del proyecto',
    'Lee `toolkit.config.json` (si existe) para respetar stack, librería UI y reglas cerradas del proyecto.',
    '',
    '## Procedimiento',
    '1. Analiza el objetivo y confirma restricciones antes de editar.',
    '2. Aplica los cambios de forma verificable.',
    '3. Ejecuta las validaciones reales del proyecto antes de reportar éxito.',
    '',
    '## Estándar DDS Obligatorio (`/dds-skill-auditor`)',
    '- Prioriza **calidad sobre número de documentos**: si esta skill necesita emitir múltiples artefactos de distintos formatos (`YAML`, `JSON Schema`, `CSV`, `OpenAPI`, `SQL DDL`, `TS/Zod`, `Gherkin .feature`, `Mermaid`, `handoff.yaml`) para servir mejor al resto de skills/subagentes, hazlo.',
    '',
    '## Contrato Entrada → Salida',
    '- **Entrada:** *(definir rutas y formato exactos)*',
    '- **Salida:** *(definir artefactos exactos y formatos legibles por máquina)*',
    '- **Handoff / Continuidad:** *(skill/subagente consumidor y `handoff.yaml` o archivo de estado)*',
    '',
    '## Reglas Normativas (RFC 2119)',
    '- **R-01 DEBE:** *(regla verificable)*',
    '- **R-02 NO DEBE:** *(prohibición explícita)*',
    '',
    '## Tabla de Ambigüedad Cero',
    '| Dato faltante | Suposición prohibida | Fallback exacto |',
    '| :--- | :--- | :--- |',
    '| *(completar)* | *(no asumir)* | *(detenerse y preguntar)* |',
    '',
    '## Checklist Binario',
    '- [ ] `CHK-01`: Frontmatter válido y artefactos formales generados.',
    '- [ ] `CHK-02`: Auditoría `/dds-skill-auditor` en estado `✅ APTO DDS`.',
    '',
    '## Reglas',
    '- No inventes métricas ni declares pruebas no ejecutadas.',
    '- No hagas commits ni sobrescribas archivos sin autorización.',
    '',
  ].join('\n');

  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), md, 'utf8');
  console.log(`✅ Skill creada: ${path.join(skillDir, 'SKILL.md')}`);
  console.log(`📌 Siguientes pasos: \`node .claude/skills/dds-skill-auditor/scripts/audit-skills.mjs ${name}\` → actualiza README/docs → \`seed verify\` → \`seed sync-global --skip-pull\``);
}

/* Capa de Diseño (D0–D6) — ver docs/arquitectura/CAPA_DE_DISENO.md */
const DESIGN_LAYER_CMDS = {
  'rediseno': '.claude/skills/design-orchestrator/scripts/orchestrator-cli.mjs',
  'redesign': '.claude/skills/design-orchestrator/scripts/orchestrator-cli.mjs',
  'descubrir-diseno': '.claude/skills/design-discovery/scripts/discovery-cli.mjs',
  'design-discovery': '.claude/skills/design-discovery/scripts/discovery-cli.mjs',
  'tema-oscuro': '.claude/skills/dark-theme-architect/scripts/dark-theme-cli.mjs',
  'dark-theme': '.claude/skills/dark-theme-architect/scripts/dark-theme-cli.mjs',
  'parametrizar': '.claude/skills/component-token-mapper/scripts/mapper-cli.mjs',
  'component-tokens': '.claude/skills/component-token-mapper/scripts/mapper-cli.mjs',
  'docs-diseno': '.claude/skills/design-system-docs/scripts/docs-cli.mjs',
  'design-docs': '.claude/skills/design-system-docs/scripts/docs-cli.mjs',
  'migrar-tokens': '.claude/skills/token-codemod/scripts/codemod-cli.mjs',
  'token-codemod': '.claude/skills/token-codemod/scripts/codemod-cli.mjs',
};

function printHelp() {
  console.log('Seed to Plants — CLI Global Contextual (`seed`)');
  console.log('');
  console.log('Uso desde CUALQUIER carpeta (español o inglés — auto-detecta tu proyecto actual):');
  console.log('  seed donde             (where)       Muestra rutas del toolkit y proyecto actual');
  console.log('  seed actualizar        (sync)        Actualiza el proyecto actual (Claude + Codex + Cursor)');
  console.log('  seed actualizar-global (sync-global) Actualiza todos tus agentes globales (Claude + AGY + Codex)');
  console.log('  seed iniciar           (init)        Detecta stack/UI/BD y crea toolkit.config.json en cwd');
  console.log('  seed escanear          (scan)        Ejecuta escaneo anti-mock en cwd [--strict] [--json]');
  console.log('  seed cambio            (chg)         Gestiona fichas CHG-XXXX y métricas SIGCS (iniciar|agregar|metricas|validar)');
  console.log('  seed rediseno          (redesign)    D0 Orquestador de rediseño: init|status|next|approve|verify|report (puertas D3/D4/D6)');
  console.log('  seed descubrir-diseno  (design-discovery) D1 Pre-extracción: scan|report (stack, mecanismo de tema, deuda visual)');
  console.log('  seed tokens            (diseno)      D2 Tokens de identidad claro/oscuro: iniciar|extraer|sincronizar-landing|generar|auditar [--scheme]');
  console.log('  seed tema-oscuro       (dark-theme)  D3 Tema oscuro: diagnose|propose|apply --approved');
  console.log('  seed parametrizar      (component-tokens) D4 Parametrización 3 niveles: map|adapt|validate (PrimeNG/Tailwind/shadcn/Material/MUI)');
  console.log('  seed docs-diseno       (design-docs) D5 Documentación humanos + IA: generate|verify (DESIGN_RULES_AI, theme-preview)');
  console.log('  seed migrar-tokens     (token-codemod) D6 Migración a tokens: scan|plan|apply --approved');
  console.log('  seed rutas             (routes)      Arquitectura de rutas: iniciar|extraer|generar|auditar (FE, API, WS, errores)');
  console.log('  seed busqueda          (seo)         Estándar SEO & GEO: iniciar|extraer|generar|auditar (sitemap, JSON-LD, 0-100)');
  console.log('  seed optimizar         (lpo)         Optimización Landing: iniciar|auditar-activos|linea-base|comparar|generar-lhci');
  console.log('  seed bd                (db)          Guardián activo BD: extraer|registrar|generar|auditar (ER, diccionario, diff)');
  console.log('  seed cf                (cl-flare)    Orquestador Cloudflare: estado|iniciar|verificar (guardrails #crear/#subida)');
  console.log('  seed pantallas         (screens)     Gestor Frontend SDD: iniciar|sincronizar|generar|auditar (SCR-XXX por módulo)');
  console.log('  seed disenar           (sdd-ui)      Diseñador UI por pantalla: generar|verificar (00_relacional + 01_frontend UI-STD-001)');
  console.log('  seed construir         (build-ui)    Constructor Frontend-First: estado|verificar|marcar (cero hex, librería UI, UI_READY)');
  console.log('  seed playbook          (reconocer)   Playbook de repo ajeno: escanear|iniciar|verificar (PROJECT_PLAYBOOK + AGENTS + baseline)');
  console.log('  seed pt                (prompt)      Orquestador autónomo /pt: contexto|plantillas|verificar|gate|loop (Auto-Revisión + Spec Kit/OpenSpec)');
  console.log('  seed backend           (be)          Arquitectura interna Backend: escanear|iniciar|auditar (capas, SQLi, timeouts, fronteras BE-001..008)');
  console.log('  seed seguridad         (appsec)      AppSec & OWASP Top 10: escanear|iniciar|auditar (secretos, JWT, XSS, CORS, TLS SEC-001..010)');
  console.log('  seed qa                (pruebas)     Engineering QA: escanear|iniciar|auditar (Unit/Integration/E2E, .only/.skip/tautologías QA-001..006)');
  console.log('  seed infra             (as-is-to-be) Infraestructura AS-IS / TO-BE: escanear|iniciar|verificar (6 capas, caché 4 niveles, roadmap)');
  console.log('  seed clonar            (cloner)      Landing Cloner (DevTools + Playwright): iniciar|estado|autorizar|verificar (docs/landing-clone/)');
  console.log('  seed requerimientos    (req-csv)     Catálogo institucional 3 hojas CSV: escanear|iniciar|verificar|consolidar|dividir (RFC 4180)');
  console.log('  seed ciclo             (iso)         Ciclo ISO 29148/15288/25010: mapa|iniciar|crear|transicionar-rf|tokens|validar-doc|auditar|congelar|actualizar|impacto|exportar-docx');
  console.log('  seed externas          (external)    Comprueba/actualiza externas read-only (Cloudflare + Spec Kit + OpenSpec) [--check]');
  console.log('  seed nueva-skill       (new-skill)   Crea nueva skill validada en la fuente única');
  console.log('  seed verificar         (verify)      Ejecuta la suite completa de verificación');
}

function main() {
  const [rawCmd, ...rest] = process.argv.slice(2);
  const cmd = (rawCmd || '').toLowerCase();
  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'ayuda') {
    printHelp();
    process.exit(0);
  }

  if (cmd === 'where' || cmd === 'donde') cmdWhere();
  else if (cmd === 'sync' || cmd === 'actualizar') cmdSync(rest, 'all-project');
  else if (cmd === 'sync-global' || cmd === 'actualizar-global') cmdSync(rest, 'all-global');
  else if (cmd === 'init' || cmd === 'iniciar') {
    execFileSync(PY_CMD, [path.join(REPO_ROOT, '.claude', 'skills', 'iniciar-toolkit', 'setup.py'), '--dir', CALLER_CWD, ...rest], {
      cwd: CALLER_CWD,
      stdio: 'inherit',
    });
  } else if (cmd === 'scan' || cmd === 'escanear') {
    const hasPath = rest.some((a) => !a.startsWith('-'));
    const scanArgs = hasPath ? rest : [CALLER_CWD, ...rest];
    runNode('.claude/skills/mock-free-audit/scripts/scan-mocks.mjs', scanArgs, CALLER_CWD);
  } else if (cmd === 'chg' || cmd === 'cambio' || cmd === 'cambios') {
    const hasDir = rest.includes('--dir');
    const chgArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/change-governance/scripts/change-registry.mjs', chgArgs, CALLER_CWD);
  } else if (cmd === 'tokens' || cmd === 'diseno') {
    const hasDir = rest.includes('--dir');
    const tokArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/design-tokens-source/scripts/tokens-cli.mjs', tokArgs, CALLER_CWD);
  } else if (DESIGN_LAYER_CMDS[cmd]) {
    const hasDir = rest.includes('--dir');
    const dlArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode(DESIGN_LAYER_CMDS[cmd], dlArgs, CALLER_CWD);
  } else if (cmd === 'rutas' || cmd === 'routes' || cmd === 'mapa') {
    const hasDir = rest.includes('--dir');
    const rtArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/routes-architect/scripts/routes-cli.mjs', rtArgs, CALLER_CWD);
  } else if (cmd === 'busqueda' || cmd === 'seo') {
    const hasDir = rest.includes('--dir');
    const seoArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/busqueda/scripts/seo-cli.mjs', seoArgs, CALLER_CWD);
  } else if (cmd === 'optimizar' || cmd === 'optimize' || cmd === 'lpo') {
    const hasDir = rest.includes('--dir');
    const lpoArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/landing-page-optimization-engineering/scripts/landing-opt-cli.mjs', lpoArgs, CALLER_CWD);
  } else if (cmd === 'bd' || cmd === 'db' || cmd === 'database') {
    const hasDir = rest.includes('--dir');
    const dbArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/db-guardian/scripts/db-guardian-cli.mjs', dbArgs, CALLER_CWD);
  } else if (cmd === 'cf' || cmd === 'cl-flare' || cmd === 'cloudflare') {
    const hasDir = rest.includes('--dir');
    const cfArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/cl-flare/scripts/cl-flare-cli.mjs', cfArgs, CALLER_CWD);
  } else if (cmd === 'pantallas' || cmd === 'screens' || cmd === 'ui-spec') {
    const hasDir = rest.includes('--dir');
    const scrArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/screen-spec-architect/scripts/screens-cli.mjs', scrArgs, CALLER_CWD);
  } else if (cmd === 'disenar' || cmd === 'design-screen' || cmd === 'sdd-ui') {
    const hasDir = rest.includes('--dir');
    const desArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/screen-designer-sdd/scripts/screen-designer-cli.mjs', desArgs, CALLER_CWD);
  } else if (cmd === 'construir' || cmd === 'build-ui' || cmd === 'builder') {
    const hasDir = rest.includes('--dir');
    const bldArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/screen-builder-sdd/scripts/screen-builder-cli.mjs', bldArgs, CALLER_CWD);
  } else if (cmd === 'playbook' || cmd === 'onboarding' || cmd === 'reconocer') {
    const hasDir = rest.includes('--dir');
    const pbArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/repo-playbook/scripts/playbook-cli.mjs', pbArgs, CALLER_CWD);
  } else if (cmd === 'pt' || cmd === 'prompt' || cmd === 'tactico') {
    const hasDir = rest.includes('--dir');
    const ptArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/pt/scripts/pt-cli.mjs', ptArgs, CALLER_CWD);
  } else if (cmd === 'backend' || cmd === 'be' || cmd === 'arquitectura-backend') {
    const hasDir = rest.includes('--dir');
    const beArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/backend-architect/scripts/backend-cli.mjs', beArgs, CALLER_CWD);
  } else if (cmd === 'seguridad' || cmd === 'appsec' || cmd === 'security') {
    const hasDir = rest.includes('--dir');
    const secArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/appsec-engineering/scripts/appsec-cli.mjs', secArgs, CALLER_CWD);
  } else if (cmd === 'qa' || cmd === 'pruebas' || cmd === 'testing') {
    const hasDir = rest.includes('--dir');
    const qaArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/engineering-qa/scripts/qa-cli.mjs', qaArgs, CALLER_CWD);
  } else if (cmd === 'infra' || cmd === 'infraestructura' || cmd === 'as-is-to-be') {
    const hasDir = rest.includes('--dir');
    const infArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/infra-as-is-to-be/scripts/infra-cli.mjs', infArgs, CALLER_CWD);
  } else if (cmd === 'clonar' || cmd === 'cloner' || cmd === 'clone-landing') {
    const hasDir = rest.includes('--dir');
    const clArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/website-landing-cloner/scripts/cloner-cli.mjs', clArgs, CALLER_CWD);
  } else if (cmd === 'requerimientos' || cmd === 'req-csv' || cmd === 'stakeholders') {
    const hasDir = rest.includes('--dir');
    const reqArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('.claude/skills/generador-requerimientos-csv/scripts/req-csv-cli.mjs', reqArgs, CALLER_CWD);
  } else if (cmd === 'ciclo' || cmd === 'iso' || cmd === 'rtm' || cmd === 'jerarquia') {
    const hasDir = rest.includes('--dir');
    const isoArgs = hasDir ? rest : [...rest, '--dir', CALLER_CWD];
    runNode('scripts/iso-lifecycle-cli.mjs', isoArgs, CALLER_CWD);
  } else if (cmd === 'external' || cmd === 'externas') {
    runNode('scripts/sync-external.mjs', rest);
  } else if (cmd === 'new-skill' || cmd === 'nueva-skill') {
    cmdNewSkill(rest);
  } else if (cmd === 'verify' || cmd === 'verificar') {
    runNode('tests/verify-toolkit.mjs');
  } else {
    console.error(`❌ Subcomando desconocido: ${rawCmd}`);
    printHelp();
    process.exit(2);
  }
}

main();
