#!/usr/bin/env node
/**
 * Seed to Plants — Suite de verificación automatizada (0 dependencias)
 *
 * Verifica:
 *  1. Frontmatter YAML válido en todas las skills (name == carpeta, description >= 20 chars).
 *  2. Integridad de referencias internas (`references/`, `scripts/`, `core/`, `schema/`).
 *  3. Coherencia del conteo de skills en README.md, MANUAL_DE_USO.md y CONFIGURACION_AGENTES.md.
 *  4. Validez de todos los archivos JSON del repositorio.
 *  5. Sintaxis JS/MJS (`node --check`) y Python (`py_compile`) en todos los scripts.
 *  6. Ejecución real de los validadores de `motion-design-engineer` y `--dry-run` de `scripts/install.mjs`.
 *  7. Regresión de comandos rotos conocidos (`manage.py ... --if-present`, submódulo anidado).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const SKILLS_DIR = path.join(REPO_ROOT, '.claude', 'skills');

let passed = 0;
let failed = 0;

function check(label, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  ✅ ${label}`);
  } else {
    failed++;
    console.error(`  ❌ ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

function walkFiles(dir, extList) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'external') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, extList));
    else if (extList.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
}

console.log('=== 1. Validación de skills y frontmatter ===');
const skillDirs = fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();

check(`Carpetas de skills encontradas: ${skillDirs.length}`, skillDirs.length > 0);

const REF_LINK = /`((?:references|scripts|core|schema|templates)(?:\/[\w.-]+)+)`/g;

for (const name of skillDirs) {
  const skillDir = path.join(SKILLS_DIR, name);
  const mdPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(mdPath)) {
    check(`${name}: existe SKILL.md`, false, 'Archivo faltante');
    continue;
  }
  const md = fs.readFileSync(mdPath, 'utf8');
  const fmMatch = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = fmMatch ? fmMatch[1] : '';
  const nameMatch = fm.match(/^name:\s*([^\r\n]+)/m);
  const descMatch = fm.match(/^description:\s*([^\r\n]+)/m);
  const fmName = nameMatch ? nameMatch[1].trim() : '';
  const fmDesc = descMatch ? descMatch[1].trim() : '';

  check(`${name}: frontmatter válido`, fmName === name && fmDesc.length >= 20,
    `name="${fmName}" (esperado "${name}"), descLen=${fmDesc.length}`);

  // Verificar que los archivos internos citados existan
  const missingRefs = [];
  for (const m of md.matchAll(REF_LINK)) {
    const rel = m[1];
    const rootSeg = rel.split('/')[0];
    // `core/` solo es referencia interna si la propia skill posee una carpeta `core/` (evita rutas de proyectos Angular `src/app/core/...`)
    if (rootSeg === 'core' && !fs.existsSync(path.join(skillDir, 'core'))) continue;
    if (!fs.existsSync(path.join(skillDir, rel))) missingRefs.push(rel);
  }
  if (missingRefs.length > 0) {
    check(`${name}: referencias internas existentes`, false, `Faltan: ${[...new Set(missingRefs)].join(', ')}`);
  }
}

console.log('\n=== 2. Coherencia documental ===');
const count = skillDirs.length;
const docChecks = [
  ['README.md', new RegExp(`\\b${count}\\s+skills\\b`, 'i')],
  ['docs/MANUAL_DE_USO.md', new RegExp(`\\b${count}\\s+skills\\b`, 'i')],
  ['docs/CONFIGURACION_AGENTES.md', new RegExp(`\\b${count}\\s+skills\\b`, 'i')],
];
for (const [rel, re] of docChecks) {
  const txt = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
  check(`${rel} anuncia exactamente ${count} skills`, re.test(txt));
}

const readmeTxt = fs.readFileSync(path.join(REPO_ROOT, 'README.md'), 'utf8');
check('Logo actualizado a assets/logo.png y marca Seed to Plants en README.md',
  fs.existsSync(path.join(REPO_ROOT, 'assets', 'logo.png'))
  && !fs.existsSync(path.join(REPO_ROOT, 'assets', 'logo.jpg'))
  && readmeTxt.includes('assets/logo.png')
  && readmeTxt.includes('Seed to Plants'));

// Verificar que no existan comandos rotos conocidos
const mdFiles = walkFiles(REPO_ROOT, ['.md']);
const BROKEN_PATTERNS = [
  { label: 'Django/pytest --if-present inválido', re: /(?:manage\.py\s+\w+|pytest)[^\r\n]*--if-present/ },
  { label: 'Submódulo anidado .claude/skills', re: /git\s+submodule\s+add\s+\S+(?:developer-autopilot-skills|seed-to-plants)\.git\s+\.claude\/skills\b/ },
];
for (const bp of BROKEN_PATTERNS) {
  const hits = [];
  for (const f of mdFiles) {
    if (bp.re.test(fs.readFileSync(f, 'utf8'))) hits.push(path.relative(REPO_ROOT, f));
  }
  check(`Sin regresión: ${bp.label}`, hits.length === 0, hits.join(', '));
}

console.log('\n=== 3. Validez de archivos JSON ===');
for (const jf of walkFiles(REPO_ROOT, ['.json'])) {
  try {
    JSON.parse(fs.readFileSync(jf, 'utf8'));
    check(`JSON válido: ${path.relative(REPO_ROOT, jf)}`, true);
  } catch (err) {
    check(`JSON válido: ${path.relative(REPO_ROOT, jf)}`, false, err.message);
  }
}

console.log('\n=== 4. Sintaxis de scripts JS/MJS y Python ===');
for (const jsf of walkFiles(REPO_ROOT, ['.js', '.mjs'])) {
  try {
    execFileSync(process.execPath, ['--check', jsf], { stdio: 'pipe' });
    check(`node --check: ${path.relative(REPO_ROOT, jsf)}`, true);
  } catch (err) {
    check(`node --check: ${path.relative(REPO_ROOT, jsf)}`, false, err.stderr?.toString() || err.message);
  }
}

const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
for (const pyf of walkFiles(REPO_ROOT, ['.py'])) {
  try {
    execFileSync(pyCmd, ['-m', 'py_compile', pyf], { stdio: 'pipe' });
    check(`py_compile: ${path.relative(REPO_ROOT, pyf)}`, true);
  } catch (err) {
    check(`py_compile: ${path.relative(REPO_ROOT, pyf)}`, false, err.stderr?.toString() || err.message);
  }
}

console.log('\n=== 5. Ejecución real de herramientas CLI ===');
const mdesDir = path.join(SKILLS_DIR, 'motion-design-engineer');
try {
  execFileSync(process.execPath, [
    path.join(mdesDir, 'scripts', 'validate-config.mjs'),
    path.join(mdesDir, 'templates'),
    path.join(mdesDir, 'examples'),
  ], { stdio: 'pipe' });
  check('motion-design-engineer validate-config.mjs (templates + examples)', true);
} catch (err) {
  check('motion-design-engineer validate-config.mjs', false, err.stderr?.toString() || err.message);
}

try {
  execFileSync(process.execPath, [
    path.join(mdesDir, 'scripts', 'audit-motion.mjs'),
    path.join(mdesDir, 'templates'),
    path.join(mdesDir, 'examples'),
  ], { stdio: 'pipe' });
  check('motion-design-engineer audit-motion.mjs (templates + examples)', true);
} catch (err) {
  check('motion-design-engineer audit-motion.mjs', false, err.stderr?.toString() || err.message);
}

for (const target of [
  'claude-project',
  'claude-global',
  'antigravity',
  'codex-project',
  'codex-global',
  'cursor',
  'windsurf',
  'cline',
  'all-global',
  'all-project',
]) {
  try {
    execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts', 'install.mjs'),
      '--target', target,
      '--dry-run',
    ], { stdio: 'pipe' });
    check(`scripts/install.mjs --target ${target} --dry-run`, true);
  } catch (err) {
    check(`scripts/install.mjs --target ${target} --dry-run`, false, err.stderr?.toString() || err.message);
  }
}

try {
  execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts', 'seed.mjs'), '--help'], { stdio: 'pipe' });
  check('scripts/seed.mjs --help', true);
} catch (err) {
  check('scripts/seed.mjs --help', false, err.stderr?.toString() || err.message);
}

console.log('\n=== 6. Integridad de skills externas oficiales (read-only) ===');
const extManifestPath = path.join(REPO_ROOT, 'external', 'sources.json');
if (fs.existsSync(extManifestPath)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(extManifestPath, 'utf8'));
    check('external/sources.json es JSON válido', Array.isArray(manifest.sources));
    for (const src of manifest.sources || []) {
      const absSub = path.join(REPO_ROOT, src.path);
      if (fs.existsSync(path.join(absSub, '.git'))) {
        const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: absSub, encoding: 'utf8' }).trim();
        check(`Submódulo read-only limpio (sin ediciones locales): ${src.path}`, dirty === '', dirty);
      } else {
        check(`Submódulo declarado en sources.json: ${src.id} (no inicializado en este entorno)`, true);
      }
    }
  } catch (err) {
    check('external/sources.json es JSON válido', false, err.message);
  }
}

console.log('\n=== 7. Pruebas de integración reales (directorio temporal) ===');
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-verify-'));
try {
  const projDir = path.join(tmpRoot, 'sample-project');
  fs.mkdirSync(projDir, { recursive: true });

  // 7.1 Instalación real all-project --include-external
  execFileSync(process.execPath, [
    path.join(REPO_ROOT, 'scripts', 'install.mjs'),
    '--target', 'all-project',
    '--dest', projDir,
    '--include-external',
  ], { stdio: 'pipe' });

  const claudeSkillsDir = path.join(projDir, '.claude', 'skills');
  const codexSkillsDir = path.join(projDir, '.agents', 'skills');
  const cursorRulesFile = path.join(projDir, '.cursor', 'rules', 'seed-to-plants.mdc');
  const manifestFile = path.join(claudeSkillsDir, '.seed-to-plants-manifest.json');

  const hasNestedBug = fs.existsSync(path.join(claudeSkillsDir, '.claude'));
  check('Integración: instalación sin anidación (.claude/skills/.claude no existe)', !hasNestedBug);
  check('Integración: manifiesto creado en .claude/skills/', fs.existsSync(manifestFile));
  check('Integración: reglas Cursor generadas (.cursor/rules/seed-to-plants.mdc)', fs.existsSync(cursorRulesFile));

  const manifestObj = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const extSkillsDir = path.join(REPO_ROOT, 'external', 'cloudflare-skills', 'skills');
  const extCount = fs.existsSync(extSkillsDir)
    ? fs.readdirSync(extSkillsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).length
    : 0;
  const expectedWithExt = count + extCount;
  check(`Integración: ${expectedWithExt} skills instaladas en Claude y Codex`,
    manifestObj.managedBy === 'seed-to-plants'
    && manifestObj.skillCount === expectedWithExt
    && fs.existsSync(path.join(claudeSkillsDir, 'motion-design-engineer', 'SKILL.md'))
    && fs.existsSync(path.join(codexSkillsDir, 'system-state-screens', 'SKILL.md')),
    `manifest=${manifestObj.skillCount}, esperado=${expectedWithExt}`);

  // 7.3b Migración limpia desde manifiesto legacy (.developer-autopilot-manifest.json)
  const legacyProjDir = path.join(tmpRoot, 'legacy-project');
  const legacySkillsDir = path.join(legacyProjDir, '.claude', 'skills');
  const legacyObsoleteDir = path.join(legacySkillsDir, 'legacy-obsolete-skill');
  fs.mkdirSync(legacyObsoleteDir, { recursive: true });
  fs.writeFileSync(path.join(legacyObsoleteDir, 'SKILL.md'), '---\nname: legacy-obsolete-skill\ndescription: Skill legacy obsoleta.\n---\n', 'utf8');
  fs.writeFileSync(path.join(legacySkillsDir, '.developer-autopilot-manifest.json'), JSON.stringify({
    managedBy: 'developer-autopilot-skills',
    skills: ['legacy-obsolete-skill'],
  }, null, 2), 'utf8');
  execFileSync(process.execPath, [
    path.join(REPO_ROOT, 'scripts', 'install.mjs'),
    '--target', 'claude-project',
    '--dest', legacyProjDir,
  ], { stdio: 'pipe' });
  check('Integración: migración desde manifiesto legacy elimina skill obsoleta y reemplaza manifiesto',
    !fs.existsSync(legacyObsoleteDir)
    && !fs.existsSync(path.join(legacySkillsDir, '.developer-autopilot-manifest.json'))
    && fs.existsSync(path.join(legacySkillsDir, '.seed-to-plants-manifest.json')));

  // 7.2 Idempotencia: segunda instalación sobre el mismo destino
  execFileSync(process.execPath, [
    path.join(REPO_ROOT, 'scripts', 'install.mjs'),
    '--target', 'claude-project',
    '--dest', projDir,
    '--include-external',
  ], { stdio: 'pipe' });
  const manifestObj2 = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  check('Integración: instalación idempotente (2.ª ejecución conserva conteo exacto)', manifestObj2.skillCount === expectedWithExt);

  // 7.3 Pruning seguro: eliminar skill obsoleta administrada SIN tocar skill ajena del usuario
  const customSkillDir = path.join(claudeSkillsDir, 'custom-user-skill');
  fs.mkdirSync(customSkillDir, { recursive: true });
  fs.writeFileSync(path.join(customSkillDir, 'SKILL.md'), '---\nname: custom-user-skill\ndescription: Skill privada del usuario.\n---\n', 'utf8');

  const obsoleteSkillDir = path.join(claudeSkillsDir, 'obsolete-managed-skill');
  fs.mkdirSync(obsoleteSkillDir, { recursive: true });
  fs.writeFileSync(path.join(obsoleteSkillDir, 'SKILL.md'), '---\nname: obsolete-managed-skill\ndescription: Skill obsoleta.\n---\n', 'utf8');
  manifestObj2.skills.push('obsolete-managed-skill');
  fs.writeFileSync(manifestFile, JSON.stringify(manifestObj2, null, 2), 'utf8');

  execFileSync(process.execPath, [
    path.join(REPO_ROOT, 'scripts', 'install.mjs'),
    '--target', 'claude-project',
    '--dest', projDir,
    '--include-external',
  ], { stdio: 'pipe' });

  check('Integración: skill obsoleta eliminada automáticamente (pruning por manifiesto)', !fs.existsSync(obsoleteSkillDir));
  check('Integración: skill ajena del usuario preservada intacta', fs.existsSync(path.join(customSkillDir, 'SKILL.md')));

  // 7.4 Prueba real de iniciar-toolkit/setup.py (detección BD/ORM/PM + protección PII)
  const mockApp = path.join(tmpRoot, 'mock-fullstack');
  fs.mkdirSync(mockApp, { recursive: true });
  fs.writeFileSync(path.join(mockApp, 'package.json'), JSON.stringify({
    name: 'mock-fullstack',
    dependencies: {
      next: '^15.0.0',
      react: '^19.0.0',
      '@radix-ui/react-dialog': '^1.0.0',
      tailwindcss: '^3.4.0',
      express: '^4.19.0',
      pg: '^8.12.0',
      '@prisma/client': '^5.18.0',
    },
  }, null, 2), 'utf8');
  fs.writeFileSync(path.join(mockApp, 'pnpm-lock.yaml'), 'lockfileVersion: 9.0\n', 'utf8');

  execFileSync(pyCmd, [
    path.join(SKILLS_DIR, 'iniciar-toolkit', 'setup.py'),
    '--dir', mockApp,
  ], { stdio: 'pipe' });

  const genCfg = JSON.parse(fs.readFileSync(path.join(mockApp, 'toolkit.config.json'), 'utf8'));
  check('Integración setup.py: detecta Next.js + shadcn + Express + PostgreSQL + Prisma + pnpm',
    genCfg.stack?.frontend === 'Next.js'
    && (genCfg.stack?.ui_libraries || []).includes('shadcn/ui + Radix UI')
    && genCfg.stack?.backend === 'Express'
    && (genCfg.stack?.databases || []).includes('PostgreSQL')
    && (genCfg.stack?.orms || []).includes('Prisma')
    && (genCfg.stack?.package_managers || []).includes('pnpm'),
    JSON.stringify(genCfg.stack));
  check('Integración setup.py: protección PII (no expone email en toolkit.config.json por defecto)', !genCfg.team);
  check('Integración setup.py: declara bloque design con tokens_file y landing_dir',
    genCfg.design?.tokens_file === 'docs/diseno/design-tokens.json'
    && genCfg.design?.landing_dir === '.claude/landing-design');

  // 7.5 Prueba real de mock-free-audit/scripts/scan-mocks.mjs
  const mockScanDir = path.join(tmpRoot, 'mock-scan-app');
  fs.mkdirSync(path.join(mockScanDir, 'src', 'services'), { recursive: true });
  fs.writeFileSync(path.join(mockScanDir, 'package.json'), JSON.stringify({
    name: 'mock-scan-app',
    dependencies: { msw: '^2.0.0' },
  }), 'utf8');
  fs.writeFileSync(path.join(mockScanDir, 'src', 'services', 'users.mock.ts'), 'export const ENABLE_MOCK_API = true;\nsetTimeout(() => {}, 500);\n', 'utf8');
  fs.writeFileSync(path.join(mockScanDir, 'src', 'services', 'users.spec.ts'), 'export const ENABLE_MOCK_API = true;\n', 'utf8');

  const scanJsonOut = execFileSync(process.execPath, [
    path.join(SKILLS_DIR, 'mock-free-audit', 'scripts', 'scan-mocks.mjs'),
    mockScanDir,
    '--json',
  ], { encoding: 'utf8' });
  const scanReport = JSON.parse(scanJsonOut);
  const specFlagged = scanReport.findings.some((f) => f.file.includes('users.spec.ts'));
  check('Integración scan-mocks.mjs: detecta msw, flag ENABLE_MOCK_API, archivo *.mock.ts y setTimeout',
    scanReport.counts.CRITICAL >= 2 && scanReport.counts.HIGH >= 2,
    JSON.stringify(scanReport.counts));
  check('Integración scan-mocks.mjs: ignora legítimamente pruebas unitarias (*.spec.ts)', !specFlagged);

  let strictExitedNonZero = false;
  try {
    execFileSync(process.execPath, [
      path.join(SKILLS_DIR, 'mock-free-audit', 'scripts', 'scan-mocks.mjs'),
      mockScanDir,
      '--strict',
    ], { stdio: 'pipe' });
  } catch {
    strictExitedNonZero = true;
  }
  check('Integración scan-mocks.mjs: --strict falla (exit != 0) ante hallazgos CRITICAL/HIGH', strictExitedNonZero);

  // 7.6 Prueba real de change-governance/scripts/change-registry.mjs (init -> add -> metrics -> validate)
  const cmDir = path.join(tmpRoot, 'cm-test-app');
  fs.mkdirSync(cmDir, { recursive: true });
  const cmScript = path.join(SKILLS_DIR, 'change-governance', 'scripts', 'change-registry.mjs');

  execFileSync(process.execPath, [cmScript, 'init', '--dir', cmDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [
    cmScript, 'add',
    '--dir', cmDir,
    '--title', 'Rediseño del sidebar con RBAC',
    '--type', 'UI/UX',
    '--criticality', 'C3',
    '--dimensions', 'ux-ui,frontend,seguridad',
    '--modules', 'navegacion',
    '--refs', 'RF-04',
  ], { stdio: 'pipe' });

  const metricsOut = execFileSync(process.execPath, [cmScript, 'metrics', '--dir', cmDir, '--json'], { encoding: 'utf8' });
  const metrics = JSON.parse(metricsOut);
  check('Integración change-registry.mjs: init + add crea CHG-0001 y calcula métricas',
    metrics.totalChanges === 1
    && metrics.byCriticality.C3 === 1
    && metrics.kpis.traceabilityPct === 100
    && fs.existsSync(path.join(cmDir, '.change-management', 'changes', 'CHG-0001.md'))
    && fs.existsSync(path.join(cmDir, 'docs', 'CHANGELOG_INTERNO.md'))
    && fs.existsSync(path.join(cmDir, '.github', 'pull_request_template.md')));

  execFileSync(process.execPath, [cmScript, 'validate', '--dir', cmDir, '--strict'], { stdio: 'pipe' });
  check('Integración change-registry.mjs: validate --strict aprueba registro válido', true);

  // 7.7 Prueba real de design-tokens-source/scripts/tokens-cli.mjs (init -> sync-landing -> generate -> audit)
  const tokDir = path.join(tmpRoot, 'tokens-test-app');
  fs.mkdirSync(path.join(tokDir, '.claude', 'landing-design', 'evidence'), { recursive: true });
  fs.writeFileSync(path.join(tokDir, '.claude', 'landing-design', 'scope.json'), JSON.stringify({
    schemaVersion: 1,
    baseUrl: 'http://localhost:3000',
    referenceRoute: '/',
    publicRoutes: ['/', '/nosotros'],
  }, null, 2), 'utf8');
  fs.writeFileSync(path.join(tokDir, '.claude', 'landing-design', 'evidence', 'home-desktop.json'), JSON.stringify({
    requestedRoute: '/',
    rootVariables: { '--landing-cta': '#7A1E30' },
    colorsObserved: [{ value: 'rgb(122, 30, 48)', count: 24 }, { value: 'rgb(255, 255, 255)', count: 40 }],
    loadedFonts: [{ family: 'Merriweather', weight: '700', status: 'loaded' }],
  }, null, 2), 'utf8');

  const tokScript = path.join(SKILLS_DIR, 'design-tokens-source', 'scripts', 'tokens-cli.mjs');

  execFileSync(process.execPath, [tokScript, 'init', '--dir', tokDir, '--name', 'Demo Brand'], { stdio: 'pipe' });
  const syncOut = JSON.parse(execFileSync(process.execPath, [tokScript, 'sync-landing', '--dir', tokDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [tokScript, 'generate', '--dir', tokDir], { stdio: 'pipe' });
  const auditJson = execFileSync(process.execPath, [tokScript, 'audit', '--dir', tokDir, '--strict', '--json'], { encoding: 'utf8' });
  const auditRes = JSON.parse(auditJson);
  const genCss = fs.readFileSync(path.join(tokDir, 'docs', 'diseno', 'design-tokens.generated.css'), 'utf8');
  const savedTokens = JSON.parse(fs.readFileSync(path.join(tokDir, 'docs', 'diseno', 'design-tokens.json'), 'utf8'));

  check('Integración tokens-cli.mjs: sync-landing importa colores/fuentes Nivel A sin contaminar brand interno',
    syncOut.internalBrandUntouched === true
    && savedTokens.landingOverrides.observedColors.some((c) => c.hex === '#7A1E30')
    && savedTokens.landingOverrides.loadedFonts.includes('Merriweather')
    && savedTokens.brand.primary === '#1D4ED8');
  check('Integración tokens-cli.mjs: genera CSS con HSL shadcn + puente MDES brand + DESIGN_TOKENS.md + tokens-bridge.json',
    genCss.includes('--primary:') && genCss.includes('[data-motion-theme="brand"]')
    && fs.existsSync(path.join(tokDir, 'docs', 'diseno', 'DESIGN_TOKENS.md'))
    && fs.existsSync(path.join(tokDir, '.claude', 'landing-design', 'tokens-bridge.json')));
  check('Integración tokens-cli.mjs: auditoría WCAG 2.2 AA calcula ratios reales y pasa --strict',
    auditRes.errors.length === 0 && auditRes.contrastChecks.length >= 3 && auditRes.contrastChecks.every((c) => c.ok));

  // 7.8 Prueba real de routes-architect/scripts/routes-cli.mjs (init -> extract --merge -> generate -> audit)
  const rtDir = path.join(tmpRoot, 'routes-test-app');
  fs.mkdirSync(path.join(rtDir, 'docs', 'planeacion'), { recursive: true });
  fs.writeFileSync(path.join(rtDir, 'docs', 'planeacion', 'plan-maestro.md'), '# Plan\n| RF-01 | Login |\n| RF-02 | Usuarios |\n', 'utf8');
  fs.mkdirSync(path.join(rtDir, 'frontend', 'app', '(landing)'), { recursive: true });
  fs.writeFileSync(path.join(rtDir, 'frontend', 'app', '(landing)', 'page.tsx'), 'export default function Home(){}\n', 'utf8');
  fs.mkdirSync(path.join(rtDir, 'frontend', 'app', '(intranet)', 'intranet', 'usuarios'), { recursive: true });
  fs.writeFileSync(path.join(rtDir, 'frontend', 'app', '(intranet)', 'intranet', 'usuarios', 'page.tsx'), 'export default function Users(){}\n', 'utf8');
  fs.writeFileSync(path.join(rtDir, 'frontend', 'app', 'error.tsx'), 'export default function Err(){}\n', 'utf8');
  fs.mkdirSync(path.join(rtDir, 'backend', 'src', 'routes'), { recursive: true });
  fs.writeFileSync(path.join(rtDir, 'backend', 'src', 'app.ts'), "app.use('/api/v1/users', usersRouter);\n", 'utf8');
  fs.writeFileSync(path.join(rtDir, 'backend', 'src', 'routes', 'users.routes.ts'),
    "router.get('/me', fn);\nrouter.get('/:id', fn);\nconst ws = '/api/v1/notifications/ws';\n", 'utf8');

  const rtScript = path.join(SKILLS_DIR, 'routes-architect', 'scripts', 'routes-cli.mjs');
  execFileSync(process.execPath, [rtScript, 'init', '--dir', rtDir, '--name', 'Demo Routes'], { stdio: 'pipe' });
  const extOut = JSON.parse(execFileSync(process.execPath, [rtScript, 'extract', '--dir', rtDir, '--merge', '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [rtScript, 'generate', '--dir', rtDir], { stdio: 'pipe' });
  const rtAudit = JSON.parse(execFileSync(process.execPath, [rtScript, 'audit', '--dir', rtDir, '--strict', '--json'], { encoding: 'utf8' }));
  const catalogMd = fs.readFileSync(path.join(rtDir, 'docs', 'arquitectura', 'CATALOGO_RUTAS.md'), 'utf8');

  check('Integración routes-cli.mjs: extrae rutas Next.js, Express, WS y detecta ambigüedad OpenAPI (/me vs /:id)',
    extOut.frontendRoutesCount >= 2
    && extOut.backendEndpointsCount >= 2
    && extOut.websocketsCount >= 1
    && extOut.ambiguousOpenApiPaths.length >= 1);
  check('Integración routes-cli.mjs: genera CATALOGO_RUTAS.md con Mermaid y pasa audit --strict',
    catalogMd.includes('```mermaid')
    && catalogMd.includes('/intranet/usuarios')
    && catalogMd.includes('/api/v1/users/me')
    && rtAudit.errors.length === 0);

  // 7.9 Prueba real de busqueda/scripts/seo-cli.mjs conectado con routes-map.json + design-tokens.json
  const seoDir = path.join(tmpRoot, 'seo-test-app');
  fs.mkdirSync(path.join(seoDir, 'docs', 'arquitectura'), { recursive: true });
  fs.mkdirSync(path.join(seoDir, 'docs', 'diseno'), { recursive: true });
  fs.mkdirSync(path.join(seoDir, 'frontend', 'app'), { recursive: true });
  fs.writeFileSync(path.join(seoDir, 'frontend', 'app', 'layout.tsx'), '<html lang="es-PE"><title>Demo</title></html>\n', 'utf8');
  fs.writeFileSync(path.join(seoDir, 'docs', 'diseno', 'design-tokens.json'), JSON.stringify({
    project: 'Demo SEO',
    brand: { primary: '#4F000B', surface: '#FFFFFF' },
  }, null, 2), 'utf8');
  fs.writeFileSync(path.join(seoDir, 'docs', 'arquitectura', 'routes-map.json'), JSON.stringify({
    project: 'Demo SEO',
    frontendRoutes: [
      { path: '/', group: 'public' },
      { path: '/servicios', group: 'public' },
      { path: '/intranet/usuarios', group: 'internal' },
    ],
  }, null, 2), 'utf8');

  const seoScript = path.join(SKILLS_DIR, 'busqueda', 'scripts', 'seo-cli.mjs');
  execFileSync(process.execPath, [seoScript, 'init', '--dir', seoDir, '--domain', 'https://demo-seo.pe'], { stdio: 'pipe' });
  execFileSync(process.execPath, [seoScript, 'generate', '--dir', seoDir], { stdio: 'pipe' });
  const seoAudit = JSON.parse(execFileSync(process.execPath, [seoScript, 'audit', '--dir', seoDir, '--strict', '--json'], { encoding: 'utf8' }));
  const genSitemap = fs.readFileSync(path.join(seoDir, 'docs', 'seo', 'sitemap.generated.xml'), 'utf8');
  const genManifest = JSON.parse(fs.readFileSync(path.join(seoDir, 'docs', 'seo', 'manifest.generated.webmanifest'), 'utf8'));
  const genSchema = JSON.parse(fs.readFileSync(path.join(seoDir, 'docs', 'seo', 'organization.schema.jsonld'), 'utf8'));

  check('Integración seo-cli.mjs: absorbe routes-map + design-tokens, excluye rutas privadas del sitemap y genera JSON-LD',
    genSitemap.includes('https://demo-seo.pe/servicios')
    && !genSitemap.includes('/intranet/usuarios')
    && genManifest.theme_color === '#4F000B'
    && genSchema['@type'] === 'Organization');
  check('Integración seo-cli.mjs: auditoría SEO 0-100 + madurez L0-L3 + hallazgos SEO-XX-001 pasa --strict',
    seoAudit.errors.length === 0
    && seoAudit.score >= 70
    && seoAudit.pillars.length === 10
    && Array.isArray(seoAudit.maturity)
    && seoAudit.maturity.length >= 6
    && Array.isArray(seoAudit.findings));

  // 7.10 Prueba real de landing-page-optimization-engineering/scripts/landing-opt-cli.mjs
  const lpoDir = path.join(tmpRoot, 'lpo-test-app');
  fs.mkdirSync(path.join(lpoDir, 'public', 'images'), { recursive: true });
  fs.mkdirSync(path.join(lpoDir, 'frontend', 'app'), { recursive: true });
  // Imagen PNG sobredimensionada de 180 KB (> 100 KB en preset strict)
  fs.writeFileSync(path.join(lpoDir, 'public', 'images', 'hero.png'), Buffer.alloc(180 * 1024, 1));
  fs.writeFileSync(path.join(lpoDir, 'frontend', 'app', 'page.tsx'),
    '<main><img src="/images/hero.png" loading="lazy" alt="Hero" /><script src="https://www.googletagmanager.com/gtag/js"></script></main>\n', 'utf8');

  const lpoScript = path.join(SKILLS_DIR, 'landing-page-optimization-engineering', 'scripts', 'landing-opt-cli.mjs');
  execFileSync(process.execPath, [lpoScript, 'init', '--dir', lpoDir, '--preset', 'strict'], { stdio: 'pipe' });
  const lpoBase = JSON.parse(execFileSync(process.execPath, [lpoScript, 'baseline', '--dir', lpoDir, '--json'], { encoding: 'utf8' }));
  const lpoAudit = JSON.parse(execFileSync(process.execPath, [lpoScript, 'audit-assets', '--dir', lpoDir, '--json'], { encoding: 'utf8' }));
  // Simular optimización: reemplazar PNG pesado por WebP ligero de 30 KB y quitar lazy/script bloqueante
  fs.unlinkSync(path.join(lpoDir, 'public', 'images', 'hero.png'));
  fs.writeFileSync(path.join(lpoDir, 'public', 'images', 'hero.webp'), Buffer.alloc(30 * 1024, 1));
  fs.writeFileSync(path.join(lpoDir, 'frontend', 'app', 'page.tsx'),
    '<main><img src="/images/hero.webp" width="1200" height="675" fetchPriority="high" alt="Hero" /></main>\n', 'utf8');
  const lpoCompare = JSON.parse(execFileSync(process.execPath, [lpoScript, 'compare', '--dir', lpoDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [lpoScript, 'generate-lhci', '--dir', lpoDir], { stdio: 'pipe' });
  const lhciJson = JSON.parse(fs.readFileSync(path.join(lpoDir, 'docs', 'optimizacion', 'lighthouserc.generated.json'), 'utf8'));

  check('Integración landing-opt-cli.mjs: detecta hero PNG sobredimensionado, lazy en Hero y script GTM bloqueante',
    lpoAudit.oversizedImages === 1
    && lpoAudit.counts.critical >= 1
    && lpoAudit.counts.high >= 2
    && lpoBase.totalAssetKb >= 179);
  check('Integración landing-opt-cli.mjs: compare mide mejora real antes/después y genera lighthouserc.generated.json',
    lpoCompare.delta.totalAssetKb < -100
    && lpoCompare.after.totalFindings === 0
    && lpoCompare.regressed === false
    && lhciJson.ci?.assert?.assertions?.['largest-contentful-paint']?.[1]?.maxNumericValue === 1800);

  // 7.11 Prueba real de db-guardian/scripts/db-guardian-cli.mjs (record DB-0001 -> drift -> record DB-0002 -> audit)
  const dbDir = path.join(tmpRoot, 'db-guardian-test');
  fs.mkdirSync(path.join(dbDir, 'database', 'migrations'), { recursive: true });
  fs.writeFileSync(path.join(dbDir, 'database', 'migrations', '001_init.sql'), [
    'CREATE TABLE usuarios (',
    '  id BIGSERIAL PRIMARY KEY,',
    '  tenant_id UUID NOT NULL,',
    '  email VARCHAR(255) UNIQUE NOT NULL',
    ');',
    'ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;',
    'CREATE POLICY p_tenant_usuarios ON usuarios USING (true);',
    "COMMENT ON TABLE usuarios IS 'Cuentas de usuarios del sistema';",
  ].join('\n'), 'utf8');

  const dbScript = path.join(SKILLS_DIR, 'db-guardian', 'scripts', 'db-guardian-cli.mjs');
  const rec1 = JSON.parse(execFileSync(process.execPath, [dbScript, 'record', '--dir', dbDir, '--motivo', 'Esquema inicial', '--json'], { encoding: 'utf8' }));
  // Simular nueva migración con tabla relacionada + columna nueva
  fs.writeFileSync(path.join(dbDir, 'database', 'migrations', '002_pedidos.sql'), [
    'ALTER TABLE usuarios ADD COLUMN activo BOOLEAN NOT NULL;',
    'CREATE TABLE pedidos (',
    '  id BIGSERIAL PRIMARY KEY,',
    '  usuario_id BIGINT NOT NULL REFERENCES usuarios(id)',
    ');',
    'CREATE INDEX idx_pedidos_usuario ON pedidos (usuario_id);',
  ].join('\n'), 'utf8');

  let driftDetected = false;
  try {
    execFileSync(process.execPath, [dbScript, 'audit', '--dir', dbDir, '--strict'], { stdio: 'pipe' });
  } catch {
    driftDetected = true;
  }

  const rec2 = JSON.parse(execFileSync(process.execPath, [dbScript, 'record', '--dir', dbDir, '--motivo', 'Agrega pedidos y columna activo', '--json'], { encoding: 'utf8' }));
  const dbAudit = JSON.parse(execFileSync(process.execPath, [dbScript, 'audit', '--dir', dbDir, '--strict', '--json'], { encoding: 'utf8' }));
  const dictMd = fs.readFileSync(path.join(dbDir, 'docs', 'bd', 'DICCIONARIO_BD.md'), 'utf8');
  const histMd = fs.readFileSync(path.join(dbDir, 'docs', 'bd', 'HISTORIAL_CAMBIOS_BD.md'), 'utf8');

  check('Integración db-guardian-cli.mjs: detecta drift, registra DB-0001 y DB-0002 con diff exacto de tablas/columnas/FK',
    rec1.entry?.id === 'DB-0001'
    && driftDetected === true
    && rec2.entry?.id === 'DB-0002'
    && rec2.entry.diff.tablesAdded.includes('pedidos')
    && rec2.entry.diff.columnsAdded.some((c) => c.startsWith('usuarios.activo'))
    && rec2.entry.diff.relationsAdded.some((r) => r.includes('pedidos.usuario_id -> usuarios.id')));
  check('Integración db-guardian-cli.mjs: genera DICCIONARIO_BD.md con erDiagram Mermaid, HISTORIAL y pasa audit --strict',
    dictMd.includes('erDiagram')
    && dictMd.includes('usuarios ||--o{ pedidos')
    && histMd.includes('DB-0002')
    && dbAudit.errors.length === 0);

  // 7.12 Prueba real de cl-flare/scripts/cl-flare-cli.mjs (guardrail #2 docs + guardrail #4 secretos en wrangler)
  const cfDir = path.join(tmpRoot, 'cf-test-app');
  fs.mkdirSync(cfDir, { recursive: true });
  const cfScript = path.join(SKILLS_DIR, 'cl-flare', 'scripts', 'cl-flare-cli.mjs');

  let blockedBeforePlan = false;
  try {
    execFileSync(process.execPath, [cfScript, 'verify', '--dir', cfDir, '--strict'], { stdio: 'pipe' });
  } catch {
    blockedBeforePlan = true;
  }

  execFileSync(process.execPath, [cfScript, 'init', '--dir', cfDir], { stdio: 'pipe' });
  fs.writeFileSync(path.join(cfDir, 'wrangler.jsonc'), '{"name":"demo","compatibility_date":"2026-01-01","vars":{"JWT_SECRET":"super-secret-leak"}}\n', 'utf8');
  let blockedSecretLeak = false;
  try {
    execFileSync(process.execPath, [cfScript, 'verify', '--dir', cfDir, '--strict'], { stdio: 'pipe' });
  } catch {
    blockedSecretLeak = true;
  }

  fs.writeFileSync(path.join(cfDir, 'wrangler.jsonc'), '{"name":"demo","compatibility_date":"2026-01-01","vars":{"APP_ENV":"production"}}\n', 'utf8');
  const cfVerifyOk = JSON.parse(execFileSync(process.execPath, [cfScript, 'verify', '--dir', cfDir, '--strict', '--json'], { encoding: 'utf8' }));

  check('Integración cl-flare-cli.mjs: bloquea #subida sin Plan Maestro (Guardrail #2) y bloquea secretos en wrangler vars (Guardrail #4)',
    blockedBeforePlan === true && blockedSecretLeak === true);
  check('Integración cl-flare-cli.mjs: init crea los 7 docs/cloudflare/*.md y verify --strict aprueba configuración limpia',
    cfVerifyOk.status.planReadyForDeploy === true && cfVerifyOk.errors.length === 0);

  // 7.13 Prueba real de screen-spec-architect/scripts/screens-cli.mjs (init -> generate -> sync -> audit)
  const scrDir = path.join(tmpRoot, 'screens-test-app');
  fs.mkdirSync(path.join(scrDir, 'docs', 'arquitectura'), { recursive: true });
  fs.mkdirSync(path.join(scrDir, 'docs', 'planeacion'), { recursive: true });
  fs.writeFileSync(path.join(scrDir, 'docs', 'planeacion', 'plan-maestro.md'), '# Plan\n| RF-01 | Login |\n| CU-SEG-01 | Iniciar sesión |\n', 'utf8');
  fs.writeFileSync(path.join(scrDir, 'docs', 'arquitectura', 'routes-map.json'), JSON.stringify({
    project: 'Demo SDD',
    frontendRoutes: [
      { path: '/login', group: 'auth', module: 'autenticacion', rf: ['RF-01'], roles: ['publico'], purpose: 'Inicio de sesión' },
      { path: '/intranet/usuarios', group: 'internal', module: 'usuarios', rf: ['RF-02'], roles: ['admin'], purpose: 'Gestión de usuarios' },
    ],
  }, null, 2), 'utf8');

  const scrScript = path.join(SKILLS_DIR, 'screen-spec-architect', 'scripts', 'screens-cli.mjs');
  execFileSync(process.execPath, [scrScript, 'init', '--dir', scrDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [scrScript, 'generate', '--dir', scrDir], { stdio: 'pipe' });

  // Agregar nueva ruta en routes-map.json y comprobar que sync la absorbe
  const updatedRoutes = JSON.parse(fs.readFileSync(path.join(scrDir, 'docs', 'arquitectura', 'routes-map.json'), 'utf8'));
  updatedRoutes.frontendRoutes.push({ path: '/intranet/reportes', group: 'internal', module: 'reportes', rf: ['RF-03'], roles: ['admin'], purpose: 'Reportes' });
  fs.writeFileSync(path.join(scrDir, 'docs', 'arquitectura', 'routes-map.json'), JSON.stringify(updatedRoutes, null, 2), 'utf8');

  const syncRes = JSON.parse(execFileSync(process.execPath, [scrScript, 'sync', '--dir', scrDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [scrScript, 'generate', '--dir', scrDir], { stdio: 'pipe' });
  const scrAudit = JSON.parse(execFileSync(process.execPath, [scrScript, 'audit', '--dir', scrDir, '--strict', '--json'], { encoding: 'utf8' }));

  check('Integración screens-cli.mjs: siembra pantallas desde routes-map.json, sincroniza nuevas rutas y genera docs por módulo',
    syncRes.addedCount === 1
    && syncRes.totalScreens === 3
    && fs.existsSync(path.join(scrDir, 'docs', 'frontend', '00_INDICE_PANTALLAS.md'))
    && fs.existsSync(path.join(scrDir, 'docs', 'frontend', 'modulos', 'autenticacion.md'))
    && fs.existsSync(path.join(scrDir, 'docs', 'frontend', 'modulos', 'reportes.md')));
  check('Integración screens-cli.mjs: auditoría logra 100% cobertura de rutas y pasa --strict',
    scrAudit.routeCoveragePct === 100 && scrAudit.errors.length === 0);

  // 7.14 Prueba real de screen-designer-sdd/scripts/screen-designer-cli.mjs (alineado a PrimeReact + verify --strict)
  fs.writeFileSync(path.join(scrDir, 'toolkit.config.json'), JSON.stringify({
    project: { name: 'Demo SDD' },
    stack: { frontend: 'React', ui_libraries: ['PrimeReact'], css_framework: 'Tailwind CSS' },
  }, null, 2), 'utf8');
  const desScript = path.join(SKILLS_DIR, 'screen-designer-sdd', 'scripts', 'screen-designer-cli.mjs');
  execFileSync(process.execPath, [desScript, 'generate', '--dir', scrDir, '--level', 'frontend'], { stdio: 'pipe' });
  const desVerify = JSON.parse(execFileSync(process.execPath, [desScript, 'verify', '--dir', scrDir, '--strict', '--json'], { encoding: 'utf8' }));
  const loginFeMd = fs.readFileSync(path.join(scrDir, 'docs', 'frontend', 'pantallas', 'login', '01_frontend.md'), 'utf8');
  const loginRelMd = fs.readFileSync(path.join(scrDir, 'docs', 'frontend', 'pantallas', 'login', '00_relacional.md'), 'utf8');

  check('Integración screen-designer-cli.mjs: genera 00_relacional.md y 01_frontend.md alineado a PrimeReact (InputText/Password)',
    loginRelMd.includes('RF-01')
    && loginFeMd.includes('PrimeReact')
    && loginFeMd.includes('InputText')
    && loginFeMd.includes('Password')
    && loginFeMd.includes('CMP-001'));
  check('Integración screen-designer-cli.mjs: verify --strict comprueba cumplimiento documental de todas las pantallas',
    desVerify.verifiedScreens === 3 && desVerify.errors.length === 0);

  // 7.15 Prueba real de screen-builder-sdd/scripts/screen-builder-cli.mjs (bloquea hex/librería ajena -> aprueba limpio -> marca UI_READY)
  fs.mkdirSync(path.join(scrDir, 'frontend', 'app', 'login'), { recursive: true });
  fs.writeFileSync(path.join(scrDir, 'frontend', 'app', 'login', 'page.tsx'),
    "import { Button } from 'primeng/button';\nexport default function Login(){ return <div className='bg-[#ff0000]'>Login</div>; }\n", 'utf8');
  const bldScript = path.join(SKILLS_DIR, 'screen-builder-sdd', 'scripts', 'screen-builder-cli.mjs');

  let blockedDirtyCode = false;
  try {
    execFileSync(process.execPath, [bldScript, 'verify', '--dir', scrDir, '--screen', 'login', '--strict'], { stdio: 'pipe' });
  } catch {
    blockedDirtyCode = true;
  }

  fs.writeFileSync(path.join(scrDir, 'frontend', 'app', 'login', 'page.tsx'),
    "import { Button } from 'primereact/button';\nexport default function Login(){ const isLoading=false; const error=null; return <div className='bg-surface'>{isLoading ? 'Loading' : error || <Button label='Ingresar' />}</div>; }\n", 'utf8');
  const bldOk = JSON.parse(execFileSync(process.execPath, [bldScript, 'verify', '--dir', scrDir, '--screen', 'login', '--strict', '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [bldScript, 'mark', '--dir', scrDir, '--screen', 'SCR-001', '--status', 'UI_READY', '--file', 'frontend/app/login/page.tsx'], { stdio: 'pipe' });
  const markedSpec = JSON.parse(fs.readFileSync(path.join(scrDir, 'docs', 'frontend', 'screens-spec.json'), 'utf8'));

  check('Integración screen-builder-cli.mjs: bloquea hex hardcoded y librería UI ajena (primeng en PrimeReact)',
    blockedDirtyCode === true);
  check('Integración screen-builder-cli.mjs: verify --strict aprueba código limpio y mark actualiza a UI_READY',
    bldOk.errors.length === 0 && markedSpec.screens[0].status === 'UI_READY');

  // 7.16 Prueba real de repo-playbook/scripts/playbook-cli.mjs (scan -> init -> verify --strict)
  const pbDir = path.join(tmpRoot, 'playbook-test-app');
  fs.mkdirSync(path.join(pbDir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(pbDir, 'package.json'), JSON.stringify({
    name: 'legacy-erp',
    scripts: { dev: 'next dev', build: 'next build', test: 'vitest' },
    dependencies: { next: '^15.0.0', primereact: '^10.9.9', express: '^4.19.0' },
  }, null, 2), 'utf8');

  const pbScript = path.join(SKILLS_DIR, 'repo-playbook', 'scripts', 'playbook-cli.mjs');
  const pbScan = JSON.parse(execFileSync(process.execPath, [pbScript, 'scan', '--dir', pbDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [pbScript, 'init', '--dir', pbDir], { stdio: 'pipe' });
  const pbVerify = JSON.parse(execFileSync(process.execPath, [pbScript, 'verify', '--dir', pbDir, '--strict', '--json'], { encoding: 'utf8' }));
  const pbMd = fs.readFileSync(path.join(pbDir, 'PROJECT_PLAYBOOK.md'), 'utf8');

  check('Integración playbook-cli.mjs: scan detecta stack y scripts reales y genera PROJECT_PLAYBOOK.md + AGENTS.md + baseline.json + ADR-001',
    pbScan.detectedStack.some((s) => s.startsWith('Next.js'))
    && pbScan.scripts.build === 'next build'
    && fs.existsSync(path.join(pbDir, 'PROJECT_PLAYBOOK.md'))
    && fs.existsSync(path.join(pbDir, 'AGENTS.md'))
    && fs.existsSync(path.join(pbDir, 'docs', 'engineering', 'baseline.json'))
    && fs.existsSync(path.join(pbDir, 'docs', 'engineering', 'adr', 'ADR-001.md'))
    && pbMd.includes('CONFIRMADO'));
  check('Integración playbook-cli.mjs: verify --strict aprueba documentación limpia sin secretos',
    pbVerify.errors.length === 0);

  // 7.17 Prueba real de pt/scripts/pt-cli.mjs (context + templates + verify --strict anti-alucinación)
  const ptDir = path.join(tmpRoot, 'pt-test-app');
  fs.mkdirSync(path.join(ptDir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(ptDir, 'package.json'), '{"name":"demo-brownfield"}\n', 'utf8');

  const ptScript = path.join(SKILLS_DIR, 'pt', 'scripts', 'pt-cli.mjs');
  const ptCtx = JSON.parse(execFileSync(process.execPath, [ptScript, 'context', '--dir', ptDir, '--json'], { encoding: 'utf8' }));
  const ptTpls = JSON.parse(execFileSync(process.execPath, [ptScript, 'templates', '--json'], { encoding: 'utf8' }));

  const validPromptFile = path.join(ptDir, 'prompt-ok.md');
  fs.writeFileSync(validPromptFile, [
    'ROLE: Senior Fullstack Architect',
    'OBJECTIVE: Implementar módulo de reportes reales',
    'CONTEXT: Brownfield CONFIRMADO',
    'SCOPE: Solo módulo reportes',
    'CONSTRAINTS: Cero mocks',
    'ARCHITECTURE: Usar `/repo-playbook` y `/db-guardian`',
    'WORKFLOW: Explore -> Plan -> Code -> Verify -> Commit',
    'TOOLS: seed playbook, seed bd',
    'EVIDENCE: Salida de tests',
    'VALIDATION: npm test',
    'ACCEPTANCE: 100% tests verdes',
    'DELIVERABLES: Código y pruebas',
  ].join('\n'), 'utf8');
  const ptVerifyOk = JSON.parse(execFileSync(process.execPath, [ptScript, 'verify', validPromptFile, '--strict', '--json'], { encoding: 'utf8' }));

  const badPromptFile = path.join(ptDir, 'prompt-bad.md');
  fs.writeFileSync(badPromptFile, 'ROLE: Dev\nARCHITECTURE: Usar `/skill-alucinada-fake`\n', 'utf8');
  let ptBlockedBad = false;
  try {
    execFileSync(process.execPath, [ptScript, 'verify', badPromptFile, '--strict'], { stdio: 'pipe' });
  } catch {
    ptBlockedBad = true;
  }

  check('Integración pt-cli.mjs: context detecta brownfield + catálogo real y templates expone spec-kit y openspec',
    ptCtx.project.repoMode === 'brownfield'
    && ptCtx.project.recommendedTemplateSource === 'openspec'
    && ptCtx.toolkit.ownSkillsCount >= 40
    && ptTpls.some((t) => t.id === 'spec-kit' && t.available && t.files.length > 0)
    && ptTpls.some((t) => t.id === 'openspec' && t.available && t.files.length > 0));
  check('Integración pt-cli.mjs: verify --strict aprueba 12 parámetros válidos y bloquea skills inventadas',
    ptVerifyOk.passed === true && ptVerifyOk.paramsFound === 12 && ptBlockedBad === true);

  // 7.17b Prueba de pt-cli.mjs gate --strict (auto-revisión unificada) + loop state machine + circuit breaker
  const loopDir = path.join(tmpRoot, 'pt-loop-app');
  fs.mkdirSync(path.join(loopDir, 'src'), { recursive: true });
  fs.mkdirSync(path.join(loopDir, 'tests'), { recursive: true });
  fs.writeFileSync(path.join(loopDir, 'package.json'), '{"name":"loop-demo"}\n', 'utf8');
  fs.writeFileSync(path.join(loopDir, 'src', 'app.ts'), "const JWT_SECRET = 'hardcoded-secret-99999';\nexport { JWT_SECRET };\n", 'utf8');
  fs.writeFileSync(path.join(loopDir, 'tests', 'app.spec.ts'), "it('ok', () => { expect(1 + 1).toBe(2); });\n", 'utf8');

  let gateBlockedDirty = false;
  try {
    execFileSync(process.execPath, [ptScript, 'gate', '--dir', loopDir, '--strict'], { stdio: 'pipe' });
  } catch {
    gateBlockedDirty = true;
  }
  const gateDirtyJson = JSON.parse(execFileSync(process.execPath, [ptScript, 'gate', '--dir', loopDir, '--json'], { encoding: 'utf8' }));

  // Simular auto-corrección del loop
  fs.writeFileSync(path.join(loopDir, 'src', 'app.ts'), 'export const secret = process.env.JWT_SECRET;\n', 'utf8');
  const gateCleanJson = JSON.parse(execFileSync(process.execPath, [ptScript, 'gate', '--dir', loopDir, '--strict', '--json'], { encoding: 'utf8' }));

  // Probar loop init -> FAIL -> PASS -> finish
  execFileSync(process.execPath, [ptScript, 'loop', 'init', '--dir', loopDir, '--goal', 'Demo loop', '--max', '5'], { stdio: 'pipe' });
  execFileSync(process.execPath, [ptScript, 'loop', 'step', '--dir', loopDir, '--status', 'FAIL', '--note', 'SEC-001'], { stdio: 'pipe' });
  execFileSync(process.execPath, [ptScript, 'loop', 'step', '--dir', loopDir, '--status', 'PASS', '--note', 'Auto-fixed'], { stdio: 'pipe' });
  const loopFinished = JSON.parse(execFileSync(process.execPath, [ptScript, 'loop', 'finish', '--dir', loopDir, '--json'], { encoding: 'utf8' }));

  // Probar Circuit Breaker (3 fallos consecutivos -> HALTED)
  execFileSync(process.execPath, [ptScript, 'loop', 'init', '--dir', loopDir, '--goal', 'CB test', '--max', '5'], { stdio: 'pipe' });
  execFileSync(process.execPath, [ptScript, 'loop', 'step', '--dir', loopDir, '--status', 'FAIL', '--note', 'f1'], { stdio: 'pipe' });
  execFileSync(process.execPath, [ptScript, 'loop', 'step', '--dir', loopDir, '--status', 'FAIL', '--note', 'f2'], { stdio: 'pipe' });
  let cbTripped = false;
  try {
    execFileSync(process.execPath, [ptScript, 'loop', 'step', '--dir', loopDir, '--status', 'FAIL', '--note', 'f3'], { stdio: 'pipe' });
  } catch {
    cbTripped = true;
  }
  const cbState = JSON.parse(execFileSync(process.execPath, [ptScript, 'loop', 'status', '--dir', loopDir, '--json'], { encoding: 'utf8' }));

  check('Integración pt-cli.mjs gate: bloquea hallazgos (SELF_FIX_AND_RETRY) y aprueba tras auto-corrección (ADVANCE_OR_COMPLETE)',
    gateBlockedDirty === true
    && gateDirtyJson.nextAction === 'SELF_FIX_AND_RETRY'
    && gateDirtyJson.blockers.some((b) => b.rule === 'SEC-001')
    && gateCleanJson.passed === true
    && gateCleanJson.nextAction === 'ADVANCE_OR_COMPLETE');
  check('Integración pt-cli.mjs loop: persiste ciclo FAIL->PASS->COMPLETED y activa Circuit Breaker al 3.er fallo consecutivo',
    loopFinished.status === 'COMPLETED'
    && loopFinished.iteration === 2
    && cbTripped === true
    && cbState.circuitBreakerTripped === true
    && cbState.status === 'HALTED');

  // 7.18 Prueba real de backend-architect/scripts/backend-cli.mjs (scan + init + audit --strict BE-001..BE-007)
  const beDir = path.join(tmpRoot, 'backend-test-app');
  fs.mkdirSync(path.join(beDir, 'src', 'modules', 'orders', 'controllers'), { recursive: true });
  fs.mkdirSync(path.join(beDir, 'src', 'modules', 'orders', 'services'), { recursive: true });
  fs.writeFileSync(path.join(beDir, 'package.json'), JSON.stringify({
    name: 'demo-backend',
    dependencies: { express: '^4.19.0', prisma: '^6.0.0' },
  }, null, 2), 'utf8');
  fs.writeFileSync(path.join(beDir, 'src', 'modules', 'orders', 'controllers', 'order.controller.ts'), [
    "import { userRepo } from '../../users/repositories/user.repo';",
    'export async function getOrders(req, res) {',
    '  const rows = await prisma.order.findMany();',
    '  const sql = `SELECT * FROM orders WHERE id = ${req.params.id}`;',
    "  const r = await fetch('https://api.example.com/pay');",
    '  try { return res.json({ rows, sql, r, userRepo }); } catch (e) {}',
    '}',
  ].join('\n'), 'utf8');

  const beScript = path.join(SKILLS_DIR, 'backend-architect', 'scripts', 'backend-cli.mjs');
  const beScan = JSON.parse(execFileSync(process.execPath, [beScript, 'scan', '--dir', beDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [beScript, 'init', '--dir', beDir], { stdio: 'pipe' });

  let beBlockedDirty = false;
  try {
    execFileSync(process.execPath, [beScript, 'audit', '--dir', beDir, '--strict'], { stdio: 'pipe' });
  } catch {
    beBlockedDirty = true;
  }
  const beDirtyJson = JSON.parse(execFileSync(process.execPath, [beScript, 'audit', '--dir', beDir, '--json'], { encoding: 'utf8' }));
  const dirtyRules = new Set(beDirtyJson.findings.map((f) => f.rule));

  // Limpiar controller cumpliendo capas, timeout y fronteras
  fs.writeFileSync(path.join(beDir, 'src', 'modules', 'orders', 'controllers', 'order.controller.ts'), [
    "import { orderService } from '../services/order.service';",
    'export async function getOrders(req, res) {',
    '  const data = await orderService.listOrders(req.user.tenantId);',
    '  return res.json({ success: true, data });',
    '}',
  ].join('\n'), 'utf8');
  fs.writeFileSync(path.join(beDir, 'src', 'modules', 'orders', 'services', 'order.service.ts'), [
    'export const orderService = {',
    '  async listOrders(tenantId: string) {',
    "    const resp = await fetch('https://api.example.com/pay', { signal: AbortSignal.timeout(5000) });",
    '    return { tenantId, ok: resp.ok };',
    '  },',
    '};',
  ].join('\n'), 'utf8');
  const beCleanJson = JSON.parse(execFileSync(process.execPath, [beScript, 'audit', '--dir', beDir, '--strict', '--json'], { encoding: 'utf8' }));

  check('Integración backend-cli.mjs: detecta stack Express+Prisma y bloquea BE-001 (SQL en controller), BE-002 (SQLi), BE-003 (sin timeout), BE-004 (catch vacío) y BE-007 (frontera módulo)',
    beScan.frameworks.includes('Express')
    && beScan.orms.includes('Prisma')
    && beBlockedDirty === true
    && dirtyRules.has('BE-001')
    && dirtyRules.has('BE-002')
    && dirtyRules.has('BE-003')
    && dirtyRules.has('BE-004')
    && dirtyRules.has('BE-007'));
  check('Integración backend-cli.mjs: init crea BACKEND_ARCHITECTURE.md + boundaries.json y audit --strict aprueba código limpio',
    fs.existsSync(path.join(beDir, 'docs', 'backend', 'BACKEND_ARCHITECTURE.md'))
    && fs.existsSync(path.join(beDir, 'docs', 'backend', 'boundaries.json'))
    && beCleanJson.passed === true
    && beCleanJson.criticalOrHighCount === 0);

  // 7.19 Prueba real de appsec-engineering/scripts/appsec-cli.mjs (scan + init + audit --strict SEC-001..SEC-008)
  const secDir = path.join(tmpRoot, 'appsec-test-app');
  fs.mkdirSync(path.join(secDir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(secDir, 'package.json'), JSON.stringify({
    name: 'demo-appsec',
    dependencies: { helmet: '^8.0.0', zod: '^3.23.0', argon2: '^0.41.0' },
  }, null, 2), 'utf8');
  fs.writeFileSync(path.join(secDir, '.env'), 'DEMO=1\n', 'utf8');
  fs.writeFileSync(path.join(secDir, '.gitignore'), 'node_modules/\n', 'utf8');
  fs.writeFileSync(path.join(secDir, 'src', 'auth.ts'), [
    "const JWT_SECRET = 'super-hardcoded-secret-12345';",
    "localStorage.setItem('access_token', 'abc');",
    'const html = { dangerouslySetInnerHTML: { __html: userBio } };',
    "const agent = { rejectUnauthorized: false };",
    "const corsCfg = { origin: '*', credentials: true };",
    'export { JWT_SECRET, html, agent, corsCfg };',
  ].join('\n'), 'utf8');

  const secScript = path.join(SKILLS_DIR, 'appsec-engineering', 'scripts', 'appsec-cli.mjs');
  const secScan = JSON.parse(execFileSync(process.execPath, [secScript, 'scan', '--dir', secDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [secScript, 'init', '--dir', secDir], { stdio: 'pipe' });

  let secBlockedDirty = false;
  try {
    execFileSync(process.execPath, [secScript, 'audit', '--dir', secDir, '--strict'], { stdio: 'pipe' });
  } catch {
    secBlockedDirty = true;
  }
  const secDirtyJson = JSON.parse(execFileSync(process.execPath, [secScript, 'audit', '--dir', secDir, '--json'], { encoding: 'utf8' }));
  const secRules = new Set(secDirtyJson.findings.map((f) => f.rule));

  // Limpiar hallazgos: .gitignore cubre .env y código seguro
  fs.writeFileSync(path.join(secDir, '.gitignore'), 'node_modules/\n.env\n', 'utf8');
  fs.writeFileSync(path.join(secDir, 'src', 'auth.ts'), [
    'const secret = process.env.JWT_SECRET;',
    "res.cookie('session_token', token, { httpOnly: true, secure: true, sameSite: 'lax' });",
    'export { secret };',
  ].join('\n'), 'utf8');
  const secCleanJson = JSON.parse(execFileSync(process.execPath, [secScript, 'audit', '--dir', secDir, '--strict', '--json'], { encoding: 'utf8' }));

  check('Integración appsec-cli.mjs: detecta protecciones y bloquea SEC-001 (secreto), SEC-002 (localStorage JWT), SEC-003 (XSS), SEC-005 (CORS *), SEC-007 (TLS off) y SEC-008 (.env sin gitignore)',
    secScan.detectedProtections.includes('helmet')
    && secBlockedDirty === true
    && secRules.has('SEC-001')
    && secRules.has('SEC-002')
    && secRules.has('SEC-003')
    && secRules.has('SEC-005')
    && secRules.has('SEC-007')
    && secRules.has('SEC-008'));
  check('Integración appsec-cli.mjs: init crea APPSEC_BASELINE.md y audit --strict aprueba código limpio',
    fs.existsSync(path.join(secDir, 'docs', 'seguridad', 'APPSEC_BASELINE.md'))
    && secCleanJson.passed === true
    && secCleanJson.criticalOrHighCount === 0);

  // 7.20 Prueba real de engineering-qa/scripts/qa-cli.mjs (scan + init + audit --strict QA-001..QA-005)
  const qaDir = path.join(tmpRoot, 'qa-test-app');
  fs.mkdirSync(path.join(qaDir, 'tests'), { recursive: true });
  fs.writeFileSync(path.join(qaDir, 'package.json'), JSON.stringify({
    name: 'demo-qa',
    scripts: { test: 'vitest run' },
    devDependencies: { vitest: '^2.0.0', '@playwright/test': '^1.48.0' },
  }, null, 2), 'utf8');
  fs.writeFileSync(path.join(qaDir, 'tests', 'bad.spec.ts'), [
    "it.only('focused test', () => {",
    '  expect(true).toBe(true);',
    '});',
  ].join('\n'), 'utf8');
  fs.writeFileSync(path.join(qaDir, 'tests', 'empty.test.ts'), [
    "test('sin aserciones', () => { const a = 1 + 1; });",
  ].join('\n'), 'utf8');

  const qaScript = path.join(SKILLS_DIR, 'engineering-qa', 'scripts', 'qa-cli.mjs');
  const qaScan = JSON.parse(execFileSync(process.execPath, [qaScript, 'scan', '--dir', qaDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [qaScript, 'init', '--dir', qaDir], { stdio: 'pipe' });

  let qaBlockedDirty = false;
  try {
    execFileSync(process.execPath, [qaScript, 'audit', '--dir', qaDir, '--strict'], { stdio: 'pipe' });
  } catch {
    qaBlockedDirty = true;
  }
  const qaDirtyJson = JSON.parse(execFileSync(process.execPath, [qaScript, 'audit', '--dir', qaDir, '--json'], { encoding: 'utf8' }));
  const qaRules = new Set(qaDirtyJson.findings.map((f) => f.rule));

  // Limpiar tests para aprobar --strict
  fs.rmSync(path.join(qaDir, 'tests', 'empty.test.ts'));
  fs.writeFileSync(path.join(qaDir, 'tests', 'bad.spec.ts'), [
    "it('calcula total con impuesto', () => {",
    '  const total = 100 * 1.18;',
    '  expect(total).toBeCloseTo(118);',
    '});',
  ].join('\n'), 'utf8');
  const qaCleanJson = JSON.parse(execFileSync(process.execPath, [qaScript, 'audit', '--dir', qaDir, '--strict', '--json'], { encoding: 'utf8' }));

  check('Integración qa-cli.mjs: detecta Vitest+Playwright y bloquea QA-002 (.only), QA-004 (sin aserciones) y QA-005 (tautología)',
    qaScan.runners.includes('Vitest')
    && qaScan.runners.includes('Playwright')
    && qaBlockedDirty === true
    && qaRules.has('QA-002')
    && qaRules.has('QA-004')
    && qaRules.has('QA-005'));
  check('Integración qa-cli.mjs: init crea QA_STRATEGY.md + qa-report.template.md y audit --strict aprueba suite limpia',
    fs.existsSync(path.join(qaDir, 'docs', 'qa', 'QA_STRATEGY.md'))
    && fs.existsSync(path.join(qaDir, 'docs', 'qa', 'qa-report.template.md'))
    && qaCleanJson.passed === true
    && qaCleanJson.criticalOrHighCount === 0);

  // 7.21 Prueba real de infra-as-is-to-be/scripts/infra-cli.mjs (scan + init + verify --strict)
  const infraDir = path.join(tmpRoot, 'infra-test-app');
  fs.mkdirSync(path.join(infraDir, '.github', 'workflows'), { recursive: true });
  fs.writeFileSync(path.join(infraDir, 'package.json'), JSON.stringify({
    name: 'demo-hybrid-infra',
    dependencies: { pg: '^8.12.0', ioredis: '^5.4.0', '@sentry/nextjs': '^8.0.0' },
  }, null, 2), 'utf8');
  fs.writeFileSync(path.join(infraDir, 'wrangler.jsonc'), '{"name":"demo-edge","r2_buckets":[{"binding":"DOCS","bucket_name":"docs"}]}\n', 'utf8');
  fs.writeFileSync(path.join(infraDir, '.github', 'workflows', 'ci.yml'), 'name: CI\n', 'utf8');

  const infraScript = path.join(SKILLS_DIR, 'infra-as-is-to-be', 'scripts', 'infra-cli.mjs');
  const infraScan = JSON.parse(execFileSync(process.execPath, [infraScript, 'scan', '--dir', infraDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [infraScript, 'init', '--dir', infraDir], { stdio: 'pipe' });
  const infraVerify = JSON.parse(execFileSync(process.execPath, [infraScript, 'verify', '--dir', infraDir, '--strict', '--json'], { encoding: 'utf8' }));

  check('Integración infra-cli.mjs: scan detecta Cloudflare/wrangler, R2, PostgreSQL, Redis, Sentry y CI',
    infraScan.layers.perimeterEdge.cloudflareWrangler === true
    && infraScan.layers.dataAndCache.postgresql === true
    && infraScan.layers.dataAndCache.redis === true
    && infraScan.layers.dataAndCache.objectStorage === true
    && infraScan.layers.observabilityAndResilience.sentry === true
    && infraScan.layers.containersAndIaC.ciWorkflows === true);
  check('Integración infra-cli.mjs: init crea INFRA_AS_IS, INFRA_TO_BE, INFRA_GAP_ROADMAP e infra-baseline y verify --strict aprueba',
    fs.existsSync(path.join(infraDir, 'docs', 'infraestructura', 'INFRA_AS_IS.md'))
    && fs.existsSync(path.join(infraDir, 'docs', 'infraestructura', 'INFRA_TO_BE.md'))
    && fs.existsSync(path.join(infraDir, 'docs', 'infraestructura', 'INFRA_GAP_ROADMAP.md'))
    && fs.existsSync(path.join(infraDir, 'docs', 'infraestructura', 'infra-baseline.json'))
    && infraVerify.passed === true
    && infraVerify.errors.length === 0);

  // 7.22 Prueba real de website-landing-cloner/scripts/cloner-cli.mjs (init + status + approve + verify --strict)
  const cloneDir = path.join(tmpRoot, 'clone-test-app');
  fs.mkdirSync(cloneDir, { recursive: true });
  const clonerScript = path.join(SKILLS_DIR, 'website-landing-cloner', 'scripts', 'cloner-cli.mjs');
  execFileSync(process.execPath, [clonerScript, 'init', '--dir', cloneDir, '--url', 'https://ejemplo.com'], { stdio: 'pipe' });
  const stBefore = JSON.parse(execFileSync(process.execPath, [clonerScript, 'status', '--dir', cloneDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [clonerScript, 'approve', '--dir', cloneDir, '--by', 'TechLead'], { stdio: 'pipe' });
  const stAfter = JSON.parse(execFileSync(process.execPath, [clonerScript, 'status', '--dir', cloneDir, '--json'], { encoding: 'utf8' }));
  const clVerify = JSON.parse(execFileSync(process.execPath, [clonerScript, 'verify', '--dir', cloneDir, '--strict', '--json'], { encoding: 'utf8' }));

  check('Integración cloner-cli.mjs: init crea 13 entregables en docs/landing-clone/, approve habilita Gate 1 y verify --strict aprueba',
    stBefore.presentCount === 13
    && stBefore.totalCount === 13
    && stBefore.gate1Approved === false
    && stAfter.gate1Approved === true
    && clVerify.passed === true
    && clVerify.errors.length === 0);

  // 7.23 Prueba real de generador-requerimientos-csv/scripts/req-csv-cli.mjs (3 hojas CSV RFC 4180 + consolidador + divisor + REQ-001..010)
  const reqDir = path.join(tmpRoot, 'req-csv-test-app');
  fs.mkdirSync(path.join(reqDir, 'docs', 'planeacion'), { recursive: true });
  fs.writeFileSync(path.join(reqDir, 'docs', 'planeacion', 'plan-maestro.md'), '# Plan\n| RF-01 | Login |\n| RF-02 | Registro |\n| RNF-01 | Desempeño |\n', 'utf8');

  const reqScript = path.join(SKILLS_DIR, 'generador-requerimientos-csv', 'scripts', 'req-csv-cli.mjs');
  const reqScan = JSON.parse(execFileSync(process.execPath, [reqScript, 'scan', '--dir', reqDir, '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [reqScript, 'init', '--dir', reqDir, '--cod-proy', 'PRJ-TEST-2026', '--proyecto', 'Sistema Demo', '--canal', 'ESPV', '--analista', 'BFMG'], { stdio: 'pipe' });
  const reqVerifyInit = JSON.parse(execFileSync(process.execPath, [reqScript, 'verify', '--dir', reqDir, '--strict', '--json'], { encoding: 'utf8' }));
  const reqVerifyMerged = JSON.parse(execFileSync(process.execPath, [reqScript, 'verify', '--dir', reqDir, '--file', path.join('docs', 'requerimientos', 'catalogo_completo_requerimientos.csv'), '--strict', '--json'], { encoding: 'utf8' }));

  // Probar split desde el consolidado en carpeta limpia
  const splitOut = path.join('docs', 'requerimientos-split');
  execFileSync(process.execPath, [reqScript, 'dividir', '--dir', reqDir, '--file', path.join('docs', 'requerimientos', 'catalogo_completo_requerimientos.csv'), '--out', splitOut], { stdio: 'pipe' });
  const reqVerifySplit = JSON.parse(execFileSync(process.execPath, [reqScript, 'verify', '--dir', reqDir, '--out', splitOut, '--strict', '--json'], { encoding: 'utf8' }));

  // Probar fallos --strict: REQ-004 (Cant.Reqs), REQ-006 (FK rota), REQ-007 (formato RF/OEP), REQ-009 (BDD), REQ-010 (paridad Estado/Verifica)
  const catPath = path.join(reqDir, 'docs', 'requerimientos', '02_catalogo_requerimientos.csv');
  const accPath = path.join(reqDir, 'docs', 'requerimientos', '03_criterios_aceptacion.csv');
  const catOrig = fs.readFileSync(catPath, 'utf8');
  const accOrig = fs.readFileSync(accPath, 'utf8');

  const catDirty = catOrig
    .replace(',3,Desarrollo Estándar,', ',99,Desarrollo Estándar,')
    .replace(',ESPV,2026-', ',FAKE_CA,2026-')
    .replace(',BFMG,Alta,', ',FAKE_AN,Alta,')
    .replace('RF-01 · Operación Trazable del Módulo Acceso y Seguridad (1). El sistema deberá', 'RF-01 texto sin formato normativo')
    .replace('OEP: avance Pendiente', 'Sin prefijo normativo')
    .replace(',Seguridad:Transversal,Funcional', ',TipoInventado,Funcional');
  const accDirty = accOrig
    .replace('Dado un usuario autenticado con permisos vigentes y datos válidos, cuando ejecuta la operación en la plataforma, entonces el sistema persiste el registro y muestra confirmación trazable.', 'Criterio sin estructura bdd')
    .replace(',BFMG,Aprobado', ',BFMG,Postergado');

  fs.writeFileSync(catPath, catDirty, 'utf8');
  fs.writeFileSync(accPath, accDirty, 'utf8');

  let reqBlockedDirty = false;
  try {
    execFileSync(process.execPath, [reqScript, 'verify', '--dir', reqDir, '--strict'], { stdio: 'pipe' });
  } catch {
    reqBlockedDirty = true;
  }
  const reqDirtyJson = JSON.parse(execFileSync(process.execPath, [reqScript, 'verify', '--dir', reqDir, '--json'], { encoding: 'utf8' }));

  check('Integración req-csv-cli.mjs: scan + init generan 3 hojas (27/18/8 cols) + consolidado y verify/split --strict aprueban',
    reqScan.rfCodes.includes('RF-01')
    && reqScan.rfCodes.includes('RF-02')
    && reqVerifyInit.passed === true
    && reqVerifyInit.rfCount === 2
    && reqVerifyInit.rnfCount === 1
    && reqVerifyInit.totalReqs === 3
    && reqVerifyMerged.passed === true
    && reqVerifySplit.passed === true);
  check('Integración req-csv-cli.mjs: verify --strict bloquea REQ-004 (Cant.Reqs), REQ-006 (FK), REQ-007 (RF/OEP), REQ-009 (BDD) y REQ-010 (paridad)',
    reqBlockedDirty === true
    && reqDirtyJson.errors.some((e) => e.includes('REQ-004'))
    && reqDirtyJson.errors.some((e) => e.includes('REQ-006'))
    && reqDirtyJson.errors.some((e) => e.includes('REQ-007'))
    && reqDirtyJson.errors.some((e) => e.includes('REQ-009'))
    && reqDirtyJson.errors.some((e) => e.includes('REQ-010')));

  // 7.23b seed ciclo actualizar: sella, genera, y --check falla ante contrato sin sellar
  const updCli = path.join(REPO_ROOT, 'scripts', 'iso-lifecycle-cli.mjs');
  const updDir = path.join(tmpRoot, 'iso-update-docs');
  fs.mkdirSync(path.join(tmpRoot, 'iso-update-app'), { recursive: true });
  execFileSync(process.execPath, [updCli, 'iniciar', '--dir', updDir, '--incremento', 'INC-01'], { stdio: 'pipe' });
  const gen = 'node -e "require(\'fs\').writeFileSync(\'gen.txt\', process.env.SEED_DOCS_DIR)"';
  const chk = 'node -e "process.exit(require(\'fs\').existsSync(\'gen.txt\') ? 0 : 1)"';
  fs.writeFileSync(path.join(updDir, 'toolkit.config.json'), JSON.stringify({ contracts: { targets: [{ name: 'app', path: '../iso-update-app', generate: gen, check: chk }] } }));
  const runUpd = (...args) => spawnSync(process.execPath, [updCli, 'actualizar', '--dir', updDir, ...args], { encoding: 'utf8' });
  const updFirst = runUpd();
  const updClean = runUpd('--check');
  const sql = path.join(updDir, 'docs', 'requirements', '03-system-software', 'contracts', 'schema.sql');
  fs.appendFileSync(sql, '\n-- cambio\n');
  const updDirty = runUpd('--check');
  const updReseal = runUpd('--nota', 'cambio de esquema');
  fs.writeFileSync(sql, fs.readFileSync(sql, 'utf8').replace(/\r?\n/g, '\r\n'));
  const updCrlf = runUpd('--check');
  check('Integración iso-lifecycle-cli.mjs actualizar: sella y genera; --check bloquea contrato sin sellar e ignora CRLF',
    updFirst.status === 0 && updClean.status === 0 && updDirty.status === 1 && updReseal.status === 0 && updCrlf.status === 0
    && fs.existsSync(path.join(tmpRoot, 'iso-update-app', 'gen.txt')));

  // 7.24 Prueba real de skills-hierarchy.json (paridad 1:1 con 46 skills) e iso-lifecycle-cli.mjs (mapa + iniciar + auditar + congelar + impacto)
  const hierarchyPath = path.join(REPO_ROOT, 'skills-hierarchy.json');
  const hierarchy = JSON.parse(fs.readFileSync(hierarchyPath, 'utf8'));
  const hierarchyNames = (hierarchy.skills || []).map((s) => s.name).sort();
  const parityOk = hierarchyNames.length === skillDirs.length
    && hierarchyNames.every((n, i) => n === skillDirs[i]);
  check('Integración skills-hierarchy.json: mapea 1:1 exactamente todas las skills del repositorio',
    parityOk && (hierarchy.stages || []).length === 8);

  const isoScript = path.join(REPO_ROOT, 'scripts', 'iso-lifecycle-cli.mjs');
  const isoMapa = JSON.parse(execFileSync(process.execPath, [isoScript, 'mapa', '--json'], { encoding: 'utf8' }));

  const isoDir = path.join(tmpRoot, 'iso-lifecycle-app');
  fs.mkdirSync(isoDir, { recursive: true });
  execFileSync(process.execPath, [isoScript, 'iniciar', '--dir', isoDir, '--incremento', 'INC-01'], { stdio: 'pipe' });
  const isoAuditOk = JSON.parse(execFileSync(process.execPath, [isoScript, 'auditar', '--dir', isoDir, '--strict', '--json'], { encoding: 'utf8' }));

  // Probar fallo --strict ante requisito huérfano (ISO-002) y ambiguo sin métrica (ISO-004)
  const rtmFile = path.join(isoDir, 'docs', 'requisitos', '05-RTM.json');
  const rtmDirty = JSON.parse(fs.readFileSync(rtmFile, 'utf8'));
  rtmDirty.softwareRequirements.push({
    id: 'RF-99',
    type: 'RF',
    increment: 'INC-01',
    status: 'ACTIVO',
    iso25010: 'Eficiencia de Desempeno',
    statement: 'El sistema debe ser rápido y amigable, etc.',
    upstreamStRs: [],
    upstreamOpsCon: [],
    module: 'MOD-99',
    contracts: [],
    gherkin: 'Dado algo, Entonces algo.',
    qaVerification: 'tests/rf99.spec.ts',
  });
  fs.writeFileSync(rtmFile, JSON.stringify(rtmDirty, null, 2), 'utf8');

  let isoBlockedDirty = false;
  try {
    execFileSync(process.execPath, [isoScript, 'auditar', '--dir', isoDir, '--strict'], { stdio: 'pipe' });
  } catch {
    isoBlockedDirty = true;
  }
  const isoAuditDirtyJson = JSON.parse(execFileSync(process.execPath, [isoScript, 'auditar', '--dir', isoDir, '--json'], { encoding: 'utf8' }));

  // Restaurar limpio, congelar línea base v1.0 y probar análisis de impacto bidireccional
  execFileSync(process.execPath, [isoScript, 'iniciar', '--dir', isoDir, '--incremento', 'INC-01', '--force'], { stdio: 'pipe' });
  const isoFreeze = JSON.parse(execFileSync(process.execPath, [isoScript, 'congelar', '--dir', isoDir, '--version', 'v1.0', '--json'], { encoding: 'utf8' }));
  const isoImpact = JSON.parse(execFileSync(process.execPath, [isoScript, 'impacto', 'RF-01', '--dir', isoDir, '--json'], { encoding: 'utf8' }));

  check('Integración iso-lifecycle-cli.mjs: iniciar + auditar --strict aprueba (activo + DIFERIDO) y bloquea huérfano (ISO-002) + ambiguo (ISO-004)',
    isoMapa.skillsCount === skillDirs.length
    && isoAuditOk.passed === true
    && isoBlockedDirty === true
    && isoAuditDirtyJson.errors.some((e) => e.includes('ISO-002'))
    && isoAuditDirtyJson.errors.some((e) => e.includes('ISO-004')));
  check('Integración iso-lifecycle-cli.mjs: congelar v1.0 genera hashes SHA-256 e impacto RF-01 propaga STRS-01 -> OPS-01 -> OBJ-01',
    isoFreeze.passed === true
    && fs.existsSync(path.join(isoDir, 'docs', 'requisitos', 'baselines', 'baseline-v1.0.json'))
    && isoImpact.upwardPropagation.stRs.some((s) => s.id === 'STRS-01')
    && isoImpact.upwardPropagation.opsCon.some((o) => o.id === 'OPS-01')
    && isoImpact.upwardPropagation.brs.some((b) => b.id === 'OBJ-01'));

  // 7.25 Prueba real de validar-doc (6 documentos ISO) + integración en pt-cli.mjs gate
  const isoDocsDir = path.join(tmpRoot, 'iso-docs-app');
  fs.mkdirSync(path.join(isoDocsDir, 'tests'), { recursive: true });
  fs.writeFileSync(path.join(isoDocsDir, 'tests', 'solicitudes.spec.ts'), "it('ok', () => { expect(1 + 1).toBe(2); });\n", 'utf8');
  execFileSync(process.execPath, [isoScript, 'iniciar', '--dir', isoDocsDir, '--incremento', 'INC-01', '--con-syrs'], { stdio: 'pipe' });
  const valAllOk = JSON.parse(execFileSync(process.execPath, [isoScript, 'validar-doc', 'todos', '--dir', isoDocsDir, '--strict', '--json'], { encoding: 'utf8' }));
  const ptGateIsoOk = JSON.parse(execFileSync(process.execPath, [ptScript, 'gate', '--dir', isoDocsDir, '--strict', '--json'], { encoding: 'utf8' }));

  // Contaminar BRS con sesgo técnico, quitar MoE de StRS e inyectar [TBD-CRITICO] en SRS
  fs.writeFileSync(path.join(isoDocsDir, 'docs', 'requisitos', '01-BRS.md'), '# BRS\nOBJ-01\nKPI-01\nBR-01\nIn-Scope\nOut-of-Scope\nCREATE TABLE users (id int);\n', 'utf8');
  fs.writeFileSync(path.join(isoDocsDir, 'docs', 'requisitos', '02-StRS.md'), '# StRS\nSTK-01\nSTRS-01 sin criterio medible\n', 'utf8');
  fs.writeFileSync(path.join(isoDocsDir, 'docs', 'requisitos', '04-SRS.md'), '# SRS\nRF-01 DEBE validar.\nRNF-01 <= 200 ms.\nDado a Cuando b Entonces c\n[TBD-CRITICO] definir regla.\n', 'utf8');

  let valBlockedDirty = false;
  try {
    execFileSync(process.execPath, [isoScript, 'validar-doc', 'todos', '--dir', isoDocsDir, '--strict'], { stdio: 'pipe' });
  } catch {
    valBlockedDirty = true;
  }
  const valDirtyJson = JSON.parse(execFileSync(process.execPath, [isoScript, 'validar-doc', 'todos', '--dir', isoDocsDir, '--json'], { encoding: 'utf8' }));

  let ptGateIsoBlocked = false;
  try {
    execFileSync(process.execPath, [ptScript, 'gate', '--dir', isoDocsDir, '--strict'], { stdio: 'pipe' });
  } catch {
    ptGateIsoBlocked = true;
  }

  check('Integración iso-lifecycle-cli.mjs validar-doc: aprueba los 6 documentos limpios y bloquea sesgo técnico (BRS), falta de MoE (StRS) y [TBD-CRITICO] (SRS)',
    valAllOk.passed === true
    && valAllOk.documents.length === 6
    && valAllOk.documents.every((d) => d.status === 'PASS')
    && valBlockedDirty === true
    && valDirtyJson.errors.some((e) => e.includes('DOC-BRS-TECH'))
    && valDirtyJson.errors.some((e) => e.includes('DOC-STRS-MOE'))
    && valDirtyJson.errors.some((e) => e.includes('DOC-SRS-TBD')));
  check('Integración pt-cli.mjs gate + iso-lifecycle: aprueba ciclo limpio y bloquea automáticamente si docs/requisitos/ tiene incumplimientos ISO',
    ptGateIsoOk.passed === true
    && ptGateIsoOk.checks.some((c) => c.id === 'iso-lifecycle' && c.passed === true)
    && ptGateIsoBlocked === true);

  // 7.26 Prueba real de los 6 scripts create-*.mjs (arquitectura multi-formato docs/requirements/) + tokens/paquete por turno
  const aiReqDir = path.join(tmpRoot, 'iso-ai-multiformat-app');
  fs.mkdirSync(aiReqDir, { recursive: true });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-brs', 'scripts', 'create-brs.mjs'), '--dir', aiReqDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-conops', 'scripts', 'create-conops.mjs'), '--dir', aiReqDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-strs', 'scripts', 'create-strs.mjs'), '--dir', aiReqDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-opscon', 'scripts', 'create-opscon.mjs'), '--dir', aiReqDir, '--id', 'ESC-002', '--title', 'Cálculo de penalidad', '--slug', 'penalidad'], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-syrs', 'scripts', 'create-syrs.mjs'), '--dir', aiReqDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-srs', 'scripts', 'create-srs.mjs'), '--dir', aiReqDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-srs', 'scripts', 'create-srs.mjs'), '--dir', aiReqDir, '--id', 'RF-014', '--title', 'Cálculo de penalidad por retraso', '--brs', 'OBJ-01', '--esc', 'ESC-002', '--api', 'POST /api/v1/orders/penalties'], { stdio: 'pipe' });

  const aiReqBase = path.join(aiReqDir, 'docs', 'requirements');
  const glossaryObj = JSON.parse(fs.readFileSync(path.join(aiReqBase, '00-governance', 'glossary.json'), 'utf8'));
  const scopeObj = JSON.parse(fs.readFileSync(path.join(aiReqBase, '01-business', 'scope-constraints.json'), 'utf8'));
  const rfCatalogObj = JSON.parse(fs.readFileSync(path.join(aiReqBase, '03-system-software', 'rf-catalog.json'), 'utf8'));
  const rtmCsvTxt = fs.readFileSync(path.join(aiReqBase, '04-verification', 'rtm.csv'), 'utf8');
  const rf14MdTxt = fs.readFileSync(path.join(aiReqBase, '03-system-software', 'rf', 'RF-014.md'), 'utf8');
  const tokPackOk = JSON.parse(execFileSync(process.execPath, [isoScript, 'tokens', '--dir', aiReqDir, '--rf', 'RF-001,RF-014', '--strict', '--json'], { encoding: 'utf8' }));

  // Sobredimensionar RF-014.md por encima de 1100 tokens (>4400 chars) para verificar bloqueo [DOC-TOKEN-LIMIT]
  fs.writeFileSync(path.join(aiReqBase, '03-system-software', 'rf', 'RF-014.md'), `${rf14MdTxt}\n${'Regla extra detallada. '.repeat(280)}\n`, 'utf8');
  let tokBlocked = false;
  try {
    execFileSync(process.execPath, [isoScript, 'tokens', '--dir', aiReqDir, '--strict'], { stdio: 'pipe' });
  } catch {
    tokBlocked = true;
  }
  const tokDirtyJson = JSON.parse(execFileSync(process.execPath, [isoScript, 'tokens', '--dir', aiReqDir, '--json'], { encoding: 'utf8' }));

  check('Integración create-*.mjs: genera docs/requirements/ completo (.md, .json, .yaml, .csv, .mmd, .feature, .sql) y sincroniza RF-014',
    Array.isArray(glossaryObj.terms[0].forbidden_aliases)
    && Array.isArray(scopeObj.out_of_scope)
    && fs.existsSync(path.join(aiReqBase, '01-business', 'context-map.mmd'))
    && fs.existsSync(path.join(aiReqBase, '02-operational', 'stakeholders.csv'))
    && fs.existsSync(path.join(aiReqBase, '02-operational', 'opscon', 'ESC-002-penalidad.md'))
    && fs.existsSync(path.join(aiReqBase, '03-system-software', 'system-interfaces.yaml'))
    && fs.existsSync(path.join(aiReqBase, '03-system-software', 'contracts', 'openapi.yaml'))
    && fs.existsSync(path.join(aiReqBase, '04-verification', 'features', 'RF-014.feature'))
    && rfCatalogObj.requirements.some((r) => r.id === 'RF-014')
    && rtmCsvTxt.includes('RF-014')
    && rf14MdTxt.startsWith('---'));
  check('Integración iso-lifecycle-cli.mjs tokens: paquete por turno <= 9000 tokens y bloquea fichas sobredimensionadas ([DOC-TOKEN-LIMIT])',
    tokPackOk.passed === true
    && tokPackOk.turnContextPack.totalTokens <= 9000
    && tokPackOk.turnContextPack.files.some((f) => f.path.endsWith('RF-014.md'))
    && tokBlocked === true
    && tokDirtyJson.errors.some((e) => e.includes('DOC-TOKEN-LIMIT')));

  // 7.27 Prueba integral de remediación: SSOT, create-brs --verify, validador referencial, máquina de 7 fases, forbidden_aliases, anti-drift y pt loop --rf
  const remDir = path.join(tmpRoot, 'iso-remediation-app');
  fs.mkdirSync(path.join(remDir, 'tests'), { recursive: true });
  fs.mkdirSync(path.join(remDir, 'src', 'modules', 'penalties'), { recursive: true });
  fs.writeFileSync(path.join(remDir, 'tests', 'base.spec.ts'), "it('ok', () => { expect(1).toBe(1); });\n", 'utf8');

  // 1) create-brs --verify en proyecto limpio sin docs/requisitos/
  const brsVerifyOk = JSON.parse(execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-brs', 'scripts', 'create-brs.mjs'), '--dir', remDir, '--verify', '--json'], { encoding: 'utf8' }));
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-conops', 'scripts', 'create-conops.mjs'), '--dir', remDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-strs', 'scripts', 'create-strs.mjs'), '--dir', remDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-opscon', 'scripts', 'create-opscon.mjs'), '--dir', remDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-srs', 'scripts', 'create-srs.mjs'), '--dir', remDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-srs', 'scripts', 'create-srs.mjs'), '--dir', remDir, '--id', 'RF-020', '--title', 'Cálculo de penalidad', '--brs', 'OBJ-01', '--esc', 'ESC-001', '--rationale', 'Evitar incumplimientos de entrega'], { stdio: 'pipe' });

  // Verificar que RF-020 nace en draft y api: TBD
  const rf20InitTxt = fs.readFileSync(path.join(remDir, 'docs', 'requirements', '03-system-software', 'rf', 'RF-020.md'), 'utf8');
  const rf20StartsDraft = /status:\s*draft\b/.test(rf20InitTxt) && /api:\s*TBD\b/.test(rf20InitTxt);

  // Verificar que syncDerivedRtmJson sincroniza cuando existe docs/requisitos/ e impacto RF-020 funciona
  fs.mkdirSync(path.join(remDir, 'docs', 'requisitos'), { recursive: true });
  execFileSync(process.execPath, [path.join(SKILLS_DIR, 'spec-srs', 'scripts', 'create-srs.mjs'), '--dir', remDir, '--id', 'RF-020', '--title', 'Cálculo de penalidad', '--brs', 'OBJ-01', '--esc', 'ESC-001', '--rationale', 'Evitar incumplimientos de entrega'], { stdio: 'pipe' });
  const derivedRtm = JSON.parse(fs.readFileSync(path.join(remDir, 'docs', 'requisitos', '05-RTM.json'), 'utf8'));
  const impRf20 = JSON.parse(execFileSync(process.execPath, [isoScript, 'impacto', 'RF-020', '--dir', remDir, '--json'], { encoding: 'utf8' }));
  fs.rmSync(path.join(remDir, 'docs', 'requisitos'), { recursive: true, force: true });

  // 2) Máquina de estados: bloquear salto draft -> approved y probar progresión completa
  let blockedJump = false;
  try {
    execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-020', '--to', 'approved', '--dir', remDir], { stdio: 'pipe' });
  } catch { blockedJump = true; }

  execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-020', '--to', 'specified', '--dir', remDir], { stdio: 'pipe' });

  let blockedContractNoOpenapi = false;
  try {
    execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-020', '--to', 'contracted', '--api', 'POST /api/v1/penalties', '--dir', remDir], { stdio: 'pipe' });
  } catch { blockedContractNoOpenapi = true; }

  // Registrar /api/v1/penalties en openapi.yaml y avanzar a contracted -> approved
  const oaPath = path.join(remDir, 'docs', 'requirements', '03-system-software', 'contracts', 'openapi.yaml');
  fs.appendFileSync(oaPath, '  /api/v1/penalties:\n    post:\n      summary: RF-020\n', 'utf8');
  execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-020', '--to', 'contracted', '--api', 'POST /api/v1/penalties', '--dir', remDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-020', '--to', 'approved', '--dir', remDir], { stdio: 'pipe' });

  let blockedImplNoFile = false;
  try {
    execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-020', '--to', 'implemented', '--module', 'src/modules/penalties/calc.ts', '--dir', remDir], { stdio: 'pipe' });
  } catch { blockedImplNoFile = true; }

  fs.writeFileSync(path.join(remDir, 'src', 'modules', 'penalties', 'calc.ts'), 'export function calcPenalty() { return 0; }\n', 'utf8');
  execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-020', '--to', 'implemented', '--module', 'src/modules/penalties/calc.ts', '--dir', remDir], { stdio: 'pipe' });

  let blockedVerNoTest = false;
  try {
    execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-020', '--to', 'verified', '--test-file', 'tests/rf020.spec.ts', '--dir', remDir], { stdio: 'pipe' });
  } catch { blockedVerNoTest = true; }

  fs.writeFileSync(path.join(remDir, 'tests', 'rf020.spec.ts'), "it('rf020', () => { expect(1).toBe(1); });\n", 'utf8');
  const verifiedRes = JSON.parse(execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-020', '--to', 'verified', '--test-file', 'tests/rf020.spec.ts', '--dir', remDir, '--json'], { encoding: 'utf8' }));

  // 3) pt loop --rf rechaza RF-001 (draft) y aprueba RF-020 (verified) guardando allowed_context_files
  let loopBlockedDraft = false;
  try {
    execFileSync(process.execPath, [ptScript, 'loop', 'init', '--dir', remDir, '--goal', 'Impl RF-001', '--rf', 'RF-001'], { stdio: 'pipe' });
  } catch { loopBlockedDraft = true; }
  execFileSync(process.execPath, [ptScript, 'loop', 'init', '--dir', remDir, '--goal', 'Impl RF-020', '--rf', 'RF-020'], { stdio: 'pipe' });
  const loopStateRem = JSON.parse(fs.readFileSync(path.join(remDir, 'docs', 'pt', 'loop-state.json'), 'utf8'));

  // 4) Anti-drift ISO-005 sobre baseline.json + linter forbidden_aliases + bloqueo de referencias rotas + pt gate tokens
  const rf20Path = path.join(remDir, 'docs', 'requirements', '03-system-software', 'rf', 'RF-020.md');
  const rf20Clean = fs.readFileSync(rf20Path, 'utf8');
  fs.writeFileSync(rf20Path, `${rf20Clean}\nNota extra con Multa prohibida.\n`, 'utf8');
  const auditDriftJson = JSON.parse(execFileSync(process.execPath, [isoScript, 'auditar', '--dir', remDir, '--json'], { encoding: 'utf8' }));

  // Restaurar RF-020 y probar FKs rotas + ISO 25010 obsoleto
  fs.writeFileSync(rf20Path, rf20Clean.replace('source_brs: OBJ-01', 'source_brs: OBJ-999').replace('opscon_ref: ESC-001', 'opscon_ref: ESC-999'), 'utf8');
  const rnfPathRem = path.join(remDir, 'docs', 'requirements', '03-system-software', 'rnf-iso25010.json');
  const rnfClean = fs.readFileSync(rnfPathRem, 'utf8');
  const rnfBroken = JSON.parse(rnfClean);
  rnfBroken.requirements[0].characteristic = 'portability';
  fs.writeFileSync(rnfPathRem, JSON.stringify(rnfBroken, null, 2), 'utf8');
  const auditFkJson = JSON.parse(execFileSync(process.execPath, [isoScript, 'auditar', '--dir', remDir, '--json'], { encoding: 'utf8' }));

  // Restaurar y probar exceso de tokens bloqueado por pt gate --strict
  fs.writeFileSync(rnfPathRem, rnfClean, 'utf8');
  fs.writeFileSync(rf20Path, `${rf20Clean}\n${'Regla extra detallada. '.repeat(280)}\n`, 'utf8');
  let gateBlockedTokens = false;
  try {
    execFileSync(process.execPath, [ptScript, 'gate', '--dir', remDir, '--strict'], { stdio: 'pipe' });
  } catch { gateBlockedTokens = true; }

  check('Remediación SSOT: create-brs --verify pasa sin docs/requisitos/, RF-020 nace en draft y syncDerivedRtmJson sincroniza 05-RTM.json',
    brsVerifyOk.validation.passed === true
    && rf20StartsDraft === true
    && derivedRtm.softwareRequirements.some((r) => r.id === 'RF-020')
    && impRf20.downwardImpact.some((d) => d.id === 'RF-020'));
  check('Remediación Máquina de 7 Fases: transicionar-rf bloquea saltos/faltantes y completa draft->specified->contracted->approved->implemented->verified',
    blockedJump === true
    && blockedContractNoOpenapi === true
    && blockedImplNoFile === true
    && blockedVerNoTest === true
    && verifiedRes.passed === true
    && verifiedRes.to === 'verified');
  check('Remediación /pt loop --rf: rechaza RF en draft, aprueba RF verified y persiste allowed_context_files <= 9000 tokens',
    loopBlockedDraft === true
    && Array.isArray(loopStateRem.allowed_context_files)
    && loopStateRem.allowed_context_files.some((f) => f.endsWith('RF-020.md'))
    && loopStateRem.context_token_budget.totalTokens <= 9000);
  check('Remediación Integridad, Alias, Anti-Drift y Gate: bloquea ISO-005, REF-GLOSSARY-FORBIDDEN, REF-FK-*, REF-ISO25010-ENUM y DOC-TOKEN-LIMIT en pt gate',
    auditDriftJson.errors.some((e) => e.includes('ISO-005'))
    && auditDriftJson.errors.some((e) => e.includes('REF-GLOSSARY-FORBIDDEN'))
    && auditFkJson.errors.some((e) => e.includes('REF-FK-BRS'))
    && auditFkJson.errors.some((e) => e.includes('REF-FK-OPSCON'))
    && auditFkJson.errors.some((e) => e.includes('REF-ISO25010-ENUM'))
    && gateBlockedTokens === true);

  // 7.28 Prueba real Fase 1.1: Compilador Editorial .docx (gate bloqueante + 7 entregables + QA OOXML)
  const docxBadDir = path.join(tmpRoot, 'iso-docx-bad');
  fs.mkdirSync(docxBadDir, { recursive: true });
  execFileSync(process.execPath, [isoScript, 'crear', 'todos', '--dir', docxBadDir], { stdio: 'pipe' });
  const badRf1Path = path.join(docxBadDir, 'docs', 'requirements', '03-system-software', 'rf', 'RF-001.md');
  fs.writeFileSync(badRf1Path, fs.readFileSync(badRf1Path, 'utf8').replace('source_brs: OBJ-01', 'source_brs: OBJ-999'), 'utf8');
  let docxBlockedGate = false;
  try {
    execFileSync(process.execPath, [isoScript, 'exportar-docx', '--dir', docxBadDir], { stdio: 'pipe' });
  } catch { docxBlockedGate = true; }

  const docxOkDir = path.join(tmpRoot, 'iso-docx-ok');
  fs.mkdirSync(path.join(docxOkDir, 'src', 'modules', 'requests'), { recursive: true });
  fs.mkdirSync(path.join(docxOkDir, 'tests'), { recursive: true });
  fs.writeFileSync(path.join(docxOkDir, 'src', 'modules', 'requests', 'handler.ts'), 'export const ok = true;\n', 'utf8');
  fs.writeFileSync(path.join(docxOkDir, 'tests', 'rf001.spec.ts'), "it('ok', () => { expect(1).toBe(1); });\n", 'utf8');
  execFileSync(process.execPath, [isoScript, 'crear', 'todos', '--con-syrs', '--dir', docxOkDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-001', '--to', 'specified', '--dir', docxOkDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-001', '--to', 'contracted', '--api', 'POST /api/v1/requests', '--dir', docxOkDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-001', '--to', 'approved', '--dir', docxOkDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-001', '--to', 'implemented', '--module', 'src/modules/requests/handler.ts', '--dir', docxOkDir], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'transicionar-rf', 'RF-001', '--to', 'verified', '--test-file', 'tests/rf001.spec.ts', '--dir', docxOkDir], { stdio: 'pipe' });

  const exportScript = path.join(SKILLS_DIR, 'spec-deliverables-docx', 'scripts', 'export-docx.mjs');
  const exportRes = JSON.parse(execFileSync(process.execPath, [exportScript, '--dir', docxOkDir, '--org', 'ACME Corp', '--author', 'Arquitectura', '--json'], { encoding: 'utf8' }));
  const auditDocxRes = JSON.parse(execFileSync(process.execPath, [isoScript, 'auditar-docx', '--dir', docxOkDir, '--strict', '--json'], { encoding: 'utf8' }));

  const outPhase11 = path.join(docxOkDir, 'docs', 'deliverables', 'phase-1.1');
  const { readZipArchive, auditDocxFile } = await import(pathToFileURL(path.join(REPO_ROOT, 'scripts', 'iso-docx-qa.mjs')).href);
  const { buildZipBuffer } = await import(pathToFileURL(path.join(REPO_ROOT, 'scripts', 'iso-ooxml-builder.mjs')).href);

  const conopsZip = readZipArchive(fs.readFileSync(path.join(outPhase11, '02-ConOps-Concepto-Operaciones.docx')));
  const srsZip = readZipArchive(fs.readFileSync(path.join(outPhase11, '06-SRS-Especificacion-Requisitos-Software.docx')));
  const srsXml = srsZip.get('word/document.xml').toString('utf8');
  const srsSettingsXml = srsZip.get('word/settings.xml').toString('utf8');
  const rtmXml = readZipArchive(fs.readFileSync(path.join(outPhase11, '07-RTM-Matriz-Trazabilidad-y-Aceptacion.docx'))).get('word/document.xml').toString('utf8');

  // Prueba negativa QA OOXML: inyectar **negrita cruda** en un .docx y verificar [DOCX-QA-002]
  const dirtyZipMap = Object.fromEntries(conopsZip.entries());
  dirtyZipMap['word/document.xml'] = Buffer.from(dirtyZipMap['word/document.xml'].toString('utf8').replace('CONTROL DOCUMENTAL', 'CONTROL DOCUMENTAL **negrita cruda**'), 'utf8');
  const dirtyDocxPath = path.join(tmpRoot, 'dirty-qa.docx');
  fs.writeFileSync(dirtyDocxPath, buildZipBuffer(dirtyZipMap));
  const dirtyQaRes = auditDocxFile(dirtyDocxPath);

  // Prueba ergonómica CLI con subcomandos directos y --proyecto/--titulo + auditar-docx directo a phase-1.1
  const smokeDir = path.join(tmpRoot, 'iso-smoke-direct');
  fs.mkdirSync(smokeDir, { recursive: true });
  execFileSync(process.execPath, [isoScript, 'brs', '--dir', smokeDir, '--proyecto', 'Sistema Gestion Laboratorios'], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'conops', '--dir', smokeDir, '--proyecto', 'Sistema Gestion Laboratorios'], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'opscon', '--dir', smokeDir, '--id', 'ESC-001', '--titulo', 'Reserva de laboratorio'], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'srs', '--dir', smokeDir, '--id', 'RF-001', '--titulo', 'Registrar solicitud de reserva', '--brs', 'OBJ-01', '--esc', 'ESC-001'], { stdio: 'pipe' });
  execFileSync(process.execPath, [isoScript, 'auditar', '--dir', smokeDir, '--strict'], { stdio: 'pipe' });
  const smokeExport = JSON.parse(execFileSync(process.execPath, [isoScript, 'exportar-docx', '--dir', smokeDir, '--doc', 'todos', '--org', 'UNSCH', '--author', 'QA', '--json'], { encoding: 'utf8' }));
  const smokeAuditDocx = JSON.parse(execFileSync(process.execPath, [isoScript, 'auditar-docx', '--dir', path.join(smokeDir, 'docs', 'deliverables', 'phase-1.1'), '--strict', '--json'], { encoding: 'utf8' }));

  check('Fase 1.1 exportar-docx: bloquea si Fase 1 tiene errores y compila los 7 .docx limpios + manifest.json cuando pasa',
    docxBlockedGate === true
    && !fs.existsSync(path.join(docxBadDir, 'docs', 'deliverables', 'phase-1.1', '01-BRS-Especificacion-Requisitos-Negocio.docx'))
    && exportRes.passed === true
    && exportRes.generated.length === 7
    && fs.existsSync(path.join(outPhase11, 'manifest.json')));
  check('Fase 1.1 QA OOXML: ConOps incrusta PNG válido, SRS incluye Rationale + ISO 25010 + TOC + updateFields, RTM es landscape con 8 cols y QA detecta residuos crudos',
    auditDocxRes.passed === true
    && conopsZip.has('word/media/figure1.png')
    && /Justificaci[oó]n \(Rationale\)/i.test(srsXml)
    && /2\. Eficiencia de Desempe/i.test(srsXml)
    && /<w:updateFields w:val="true"\/>/.test(srsSettingsXml)
    && /Ap[eé]ndice A: Glosario Controlado del Dominio/.test(srsXml)
    && /w:orient="landscape"/.test(rtmXml)
    && /Prueba \/ Feature/.test(rtmXml)
    && /Dado \(Precondici/i.test(rtmXml)
    && dirtyQaRes.passed === false
    && dirtyQaRes.errors.some((e) => e.includes('DOCX-QA-002')));
  check('Fase 1 -> Fase 1.1 CLI ergonómico: subcomandos directos (--proyecto/--titulo), auditar --strict y auditar-docx directo a phase-1.1 pasan E2E',
    smokeExport.passed === true
    && smokeExport.generated.length === 6
    && smokeAuditDocx.passed === true
    && smokeAuditDocx.files.length === 6);
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}

console.log('\n=== 8. Capa de Diseño: smoke tests por skill (tests/smoke.mjs) ===');
{
  // Contrato docs/arquitectura/CAPA_DE_DISENO.md §8: cada skill de la capa trae tests/smoke.mjs
  for (const name of skillDirs) {
    const smoke = path.join(SKILLS_DIR, name, 'tests', 'smoke.mjs');
    if (!fs.existsSync(smoke)) continue;
    let ok = true;
    let detail = '';
    try {
      execFileSync(process.execPath, [smoke], { stdio: 'pipe', encoding: 'utf8', timeout: 180000 });
    } catch (err) {
      ok = false;
      detail = String(err.stderr || err.stdout || err.message).trim().slice(0, 600);
    }
    check(`${name}: tests/smoke.mjs`, ok, detail);
  }
  // color-core.mjs se distribuye como copia idéntica en cada skill que lo usa
  const cores = skillDirs
    .map((n) => path.join(SKILLS_DIR, n, 'scripts', 'color-core.mjs'))
    .filter((f) => fs.existsSync(f));
  const firstCore = cores.length ? fs.readFileSync(cores[0], 'utf8') : '';
  check(`color-core.mjs idéntico en ${cores.length} skills`,
    cores.length >= 2 && cores.every((f) => fs.readFileSync(f, 'utf8') === firstCore),
    cores.map((f) => path.relative(REPO_ROOT, f)).join(', '));
  // La copia del contrato en references/ no debe divergir del documento rector
  const rector = path.join(REPO_ROOT, 'docs', 'arquitectura', 'CAPA_DE_DISENO.md');
  if (fs.existsSync(rector)) {
    const rectorTxt = fs.readFileSync(rector, 'utf8');
    const copies = skillDirs
      .map((n) => path.join(SKILLS_DIR, n, 'references', 'design-layer-contract.md'))
      .filter((f) => fs.existsSync(f));
    check(`references/design-layer-contract.md sincronizado con CAPA_DE_DISENO.md (${copies.length} copias)`,
      copies.length > 0 && copies.every((f) => fs.readFileSync(f, 'utf8') === rectorTxt),
      copies.filter((f) => fs.readFileSync(f, 'utf8') !== rectorTxt).map((f) => path.relative(REPO_ROOT, f)).join(', '));
  }
}

console.log(`\n========================================`);
console.log(`Resultado: ${passed} aprobadas, ${failed} fallidas.`);
console.log(`========================================`);
process.exit(failed > 0 ? 1 : 0);
