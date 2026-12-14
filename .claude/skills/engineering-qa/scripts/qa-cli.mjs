#!/usr/bin/env node
/**
 * engineering-qa — Auditor CLI de Calidad de Suites de Pruebas y Estrategia QA (0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   scan  | escanear [--dir <ruta>] [--json]            Detecta runners de test, scripts y conteo de suites
 *   init  | iniciar  [--dir <ruta>] [--force]           Genera docs/qa/QA_STRATEGY.md y qa-report.template.md
 *   audit | auditar  [--dir <ruta>] [--strict] [--json] Audita reglas QA-001..QA-006 en los tests del proyecto
 */

import fs from 'node:fs';
import path from 'node:path';

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'coverage',
  '__pycache__', '.venv', 'venv', 'target', 'bin', 'obj', '.turbo', '.cache',
]);

const TEST_FILE_RE = /(\.(spec|test)\.[jt]sx?$|^test_.*\.py$|_test\.py$|_test\.go$|Test\.java$|Tests?\.cs$)/i;

function parseArgs(argv) {
  const opts = { cmd: '', dir: process.cwd(), json: false, strict: false, force: false };
  const raw = argv.slice(2);
  if (raw.length > 0 && !raw[0].startsWith('-')) opts.cmd = raw.shift().toLowerCase();
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    if (a === '--dir' && raw[i + 1]) opts.dir = path.resolve(raw[++i]);
    else if (a === '--json') opts.json = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--force') opts.force = true;
    else if (a === '-h' || a === '--help') opts.cmd = 'help';
  }
  return opts;
}

function walkTestFiles(rootDir, maxFiles = 2000) {
  const out = [];
  if (!fs.existsSync(rootDir)) return out;
  const stack = [rootDir];
  while (stack.length && out.length < maxFiles) {
    const cur = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(cur, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (IGNORE_DIRS.has(e.name)) continue;
      const full = path.join(cur, e.name);
      if (e.isDirectory()) {
        stack.push(full);
      } else if (TEST_FILE_RE.test(e.name)) {
        out.push(full);
      }
    }
  }
  return out;
}

function scanQa(rootDir) {
  const pkgPath = path.join(rootDir, 'package.json');
  const pkg = fs.existsSync(pkgPath) ? JSON.parse(fs.readFileSync(pkgPath, 'utf8')) : null;
  const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
  const scripts = pkg?.scripts || {};

  const runners = [];
  if (deps.vitest) runners.push('Vitest');
  if (deps.jest) runners.push('Jest');
  if (deps['@playwright/test'] || deps.playwright) runners.push('Playwright');
  if (deps.cypress) runners.push('Cypress');
  if (deps.mocha) runners.push('Mocha');
  if (deps.supertest) runners.push('Supertest');

  const pyFiles = ['pyproject.toml', 'requirements.txt', 'pytest.ini']
    .map((f) => path.join(rootDir, f))
    .filter((p) => fs.existsSync(p));
  const pyText = pyFiles.map((p) => fs.readFileSync(p, 'utf8')).join('\n').toLowerCase();
  if (pyText.includes('pytest')) runners.push('Pytest');
  if (fs.existsSync(path.join(rootDir, 'go.mod'))) runners.push('go test');

  const testFiles = walkTestFiles(rootDir);
  const relTests = testFiles.map((f) => path.relative(rootDir, f).replace(/\\/g, '/'));
  const breakdown = {
    e2e: relTests.filter((f) => /(^|\/)(e2e|playwright|cypress)\b|\.e2e\./i.test(f)).length,
    integration: relTests.filter((f) => /(^|\/)integration\b|\.int\.|\.integration\./i.test(f)).length,
    unit: 0,
  };
  breakdown.unit = Math.max(0, relTests.length - breakdown.e2e - breakdown.integration);

  const testScripts = Object.fromEntries(
    Object.entries(scripts).filter(([k]) => /test|e2e|spec|coverage|qa/i.test(k)),
  );

  return {
    rootDir,
    runners,
    testScripts,
    testFilesCount: testFiles.length,
    breakdown,
    strategyDoc: fs.existsSync(path.join(rootDir, 'docs', 'qa', 'QA_STRATEGY.md')),
  };
}

function cmdScan(opts) {
  const info = scanQa(opts.dir);
  if (opts.json) {
    console.log(JSON.stringify(info, null, 2));
    return;
  }
  console.log(`🧪 Engineering QA Scan — ${info.rootDir}`);
  console.log(`  Runners detectados: ${info.runners.length ? info.runners.join(', ') : 'No detectado'}`);
  console.log(`  Archivos de test:   ${info.testFilesCount} (unit=${info.breakdown.unit}, integration=${info.breakdown.integration}, e2e=${info.breakdown.e2e})`);
  console.log(`  QA_STRATEGY.md:     ${info.strategyDoc ? 'SÍ' : 'NO'}`);
}

function cmdInit(opts) {
  const info = scanQa(opts.dir);
  const outDir = path.join(opts.dir, 'docs', 'qa');
  fs.mkdirSync(outDir, { recursive: true });

  const strategyPath = path.join(outDir, 'QA_STRATEGY.md');
  const reportPath = path.join(outDir, 'qa-report.template.md');

  if (!fs.existsSync(strategyPath) || opts.force) {
    const md = `# Estrategia de Calidad y Pruebas (Engineering QA)

- **Fecha:** ${new Date().toISOString().slice(0, 10)}
- **Runners detectados:** ${info.runners.join(', ') || 'Por definir'}
- **Scripts de prueba:** ${Object.keys(info.testScripts).join(', ') || 'Por definir'}

## 1. Pirámide de Pruebas
1. **Unitarias:** Lógica de dominio pura y validadores.
2. **Integración:** Servicios + base de datos / transacciones reales, idempotencia y RBAC.
3. **Contrato:** Validación de endpoints contra \`routes-map.json\`.
4. **E2E:** Flujos críticos de usuario sin mocks falsos.

## 2. Regla Verification-Before-Completion
- Ejecutar \`seed qa auditar --strict\` antes de cerrar cualquier tarea.
- Prohibido commitear \`.only\`, tests sin aserciones o aserciones tautológicas (\`expect(true).toBe(true)\`).
- Adjuntar salida real de pruebas en el PR o ficha \`CHG-XXXX\`.
`;
    fs.writeFileSync(strategyPath, md, 'utf8');
  }

  if (!fs.existsSync(reportPath) || opts.force) {
    const tpl = `# Reporte de Verificación QA — <CHG-XXXX / Feature>

- **Fecha:** YYYY-MM-DD
- **Comando ejecutado:** \`<npm test / pytest>\`
- **Resultado:** \`<X aprobadas, 0 fallidas>\`
- **Auditoría estática QA:** \`seed qa auditar --strict\` -> PASS
- **Anti-Mock:** \`seed escanear --strict\` -> PASS
- **AppSec:** \`seed seguridad auditar --strict\` -> PASS

## Criterios de Aceptación Verificados
- [ ] Criterio 1 — Evidencia: \`<archivo de test>\`
- [ ] Criterio 2 — Evidencia: \`<archivo de test>\`
`;
    fs.writeFileSync(reportPath, tpl, 'utf8');
  }

  console.log(`✅ Estrategia QA inicializada en ${outDir}`);
}

function cmdAudit(opts) {
  const info = scanQa(opts.dir);
  const testFiles = walkTestFiles(opts.dir);
  const findings = [];

  if (testFiles.length === 0) {
    findings.push({
      rule: 'QA-001',
      severity: 'HIGH',
      file: '.',
      line: 1,
      message: 'No se encontraron archivos de prueba en el repositorio.',
    });
  }
  if (!info.strategyDoc) {
    findings.push({
      rule: 'QA-006',
      severity: 'MEDIUM',
      file: 'docs/qa/QA_STRATEGY.md',
      line: 1,
      message: 'Falta docs/qa/QA_STRATEGY.md (ejecuta `seed qa iniciar`).',
    });
  }

  const assertionRe = /\b(expect|assert|should|assertEqual|assertTrue|assertFalse|assertRaises|t\.Error|t\.Fatal|Assert\.|check)\s*[.(]/;

  for (const abs of testFiles) {
    const rel = path.relative(opts.dir, abs).replace(/\\/g, '/');
    let content = '';
    try {
      content = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }

    if (!assertionRe.test(content)) {
      findings.push({
        rule: 'QA-004',
        severity: 'HIGH',
        file: rel,
        line: 1,
        message: 'Archivo de prueba sin ninguna aserción real (expect/assert).',
      });
    }

    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const ln = idx + 1;
      if (/\b(it|test|describe)\.only\s*\(/.test(line) || /\b(fit|fdescribe)\s*\(/.test(line)) {
        findings.push({
          rule: 'QA-002',
          severity: 'HIGH',
          file: rel,
          line: ln,
          message: 'Test enfocado (.only/fit/fdescribe) desactiva el resto de la suite.',
        });
      }
      if (/\b(it|test|describe)\.skip\s*\(/.test(line) || /\b(xit|xdescribe)\s*\(/.test(line) || /@pytest\.mark\.skip\b/.test(line)) {
        findings.push({
          rule: 'QA-003',
          severity: 'MEDIUM',
          file: rel,
          line: ln,
          message: 'Test saltado (.skip/xit/pytest.mark.skip). Verificar que no oculte una regresión.',
        });
      }
      if (/expect\s*\(\s*true\s*\)\s*\.toBe\s*\(\s*true\s*\)/.test(line)
        || /expect\s*\(\s*1\s*\)\s*\.toBe\s*\(\s*1\s*\)/.test(line)
        || /^\s*assert\s+True\s*$/.test(line)) {
        findings.push({
          rule: 'QA-005',
          severity: 'HIGH',
          file: rel,
          line: ln,
          message: 'Aserción tautológica detectada (expect(true).toBe(true) / assert True).',
        });
      }
    });
  }

  const criticalOrHigh = findings.filter((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH');
  const passed = criticalOrHigh.length === 0;
  const result = {
    rootDir: opts.dir,
    passed,
    testFilesScanned: testFiles.length,
    totalFindings: findings.length,
    criticalOrHighCount: criticalOrHigh.length,
    findings,
  };

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`🧪 Auditoría Engineering QA — ${opts.dir}`);
    console.log(`  Archivos de test: ${testFiles.length} · Hallazgos: ${findings.length} (CRITICAL/HIGH: ${criticalOrHigh.length})`);
    for (const f of findings) {
      console.log(`  [${f.severity}] ${f.rule} ${f.file}:${f.line} — ${f.message}`);
    }
    if (passed) console.log('  ✅ Suite de pruebas sin hallazgos CRITICAL/HIGH.');
  }

  if (opts.strict && !passed) process.exit(1);
}

function printHelp() {
  console.log('Uso: node qa-cli.mjs <scan|init|audit | escanear|iniciar|auditar> [opciones]');
  console.log('  escanear [--dir <ruta>] [--json]            Detecta runners, scripts y conteo de suites');
  console.log('  iniciar  [--dir <ruta>] [--force]           Genera docs/qa/QA_STRATEGY.md y qa-report.template.md');
  console.log('  auditar  [--dir <ruta>] [--strict] [--json] Audita reglas QA-001..QA-006 en los tests');
}

const opts = parseArgs(process.argv);
if (opts.cmd === 'scan' || opts.cmd === 'escanear') cmdScan(opts);
else if (opts.cmd === 'init' || opts.cmd === 'iniciar') cmdInit(opts);
else if (opts.cmd === 'audit' || opts.cmd === 'auditar') cmdAudit(opts);
else printHelp();
