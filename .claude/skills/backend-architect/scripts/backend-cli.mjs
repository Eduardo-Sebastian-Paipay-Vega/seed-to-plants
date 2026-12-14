#!/usr/bin/env node
/**
 * backend-architect — Auditor de Arquitectura Interna de Backend y Fronteras de Módulos (0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   scan  | escanear [--dir <ruta>] [--json]            Detecta stack backend, capas, ORM y contratos del toolkit
 *   init  | iniciar  [--dir <ruta>] [--force]           Crea docs/backend/BACKEND_ARCHITECTURE.md y boundaries.json
 *   audit | auditar  [--dir <ruta>] [--strict] [--json] Audita reglas BE-001..BE-008 sobre código fuente backend
 */

import fs from 'node:fs';
import path from 'node:path';

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'coverage',
  '__pycache__', '.venv', 'venv', 'target', 'bin', 'obj', '.turbo', '.cache',
]);

const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.py']);
const TEST_FILE_RE = /(\.(spec|test)\.[jt]sx?$|^test_.*\.py$|_test\.py$|__tests__)/i;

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

function walkFiles(rootDir, maxFiles = 2000) {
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
      } else if (CODE_EXTS.has(path.extname(e.name).toLowerCase())) {
        out.push(full);
      }
    }
  }
  return out;
}

function readJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function scanBackend(rootDir) {
  const pkg = readJsonSafe(path.join(rootDir, 'package.json'))
    || readJsonSafe(path.join(rootDir, 'backend', 'package.json'))
    || readJsonSafe(path.join(rootDir, 'api', 'package.json'));
  const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };

  const pyFiles = ['pyproject.toml', 'requirements.txt', 'backend/requirements.txt', 'backend/pyproject.toml']
    .map((rel) => path.join(rootDir, rel))
    .filter((p) => fs.existsSync(p));
  const pyText = pyFiles.map((p) => fs.readFileSync(p, 'utf8')).join('\n').toLowerCase();

  const frameworks = [];
  const orms = [];
  if (deps['@nestjs/core']) frameworks.push('NestJS');
  if (deps.express) frameworks.push('Express');
  if (deps.fastify) frameworks.push('Fastify');
  if (deps.hono) frameworks.push('Hono');
  if (pyText.includes('fastapi')) frameworks.push('FastAPI');
  if (pyText.includes('django')) frameworks.push('Django');
  if (fs.existsSync(path.join(rootDir, 'go.mod'))) frameworks.push('Go');
  if (fs.existsSync(path.join(rootDir, 'pom.xml'))) frameworks.push('Spring/Java');

  if (deps.prisma || deps['@prisma/client']) orms.push('Prisma');
  if (deps['drizzle-orm']) orms.push('Drizzle');
  if (deps.typeorm) orms.push('TypeORM');
  if (deps.sequelize) orms.push('Sequelize');
  if (deps.mongoose) orms.push('Mongoose');
  if (pyText.includes('sqlalchemy')) orms.push('SQLAlchemy');
  if (pyText.includes('django')) orms.push('Django ORM');

  const files = walkFiles(rootDir);
  const relFiles = files.map((f) => path.relative(rootDir, f).replace(/\\/g, '/'));
  const layers = {
    controllers: relFiles.filter((f) => /(^|\/)(controllers?|routes?|handlers?|views\.py)/i.test(f)).length,
    services: relFiles.filter((f) => /(^|\/)(services?|use-?cases?|application)/i.test(f)).length,
    domain: relFiles.filter((f) => /(^|\/)(domain|entities|models?)/i.test(f)).length,
    repositories: relFiles.filter((f) => /(^|\/)(repositories?|repos?|dal|persistence)/i.test(f)).length,
    jobs: relFiles.filter((f) => /(^|\/)(jobs?|workers?|queues?|consumers?)/i.test(f)).length,
  };

  const contracts = {
    backendArchitectureDoc: fs.existsSync(path.join(rootDir, 'docs', 'backend', 'BACKEND_ARCHITECTURE.md')),
    boundariesJson: fs.existsSync(path.join(rootDir, 'docs', 'backend', 'boundaries.json')),
    routesMap: fs.existsSync(path.join(rootDir, 'docs', 'rutas', 'routes-map.json'))
      || fs.existsSync(path.join(rootDir, 'docs', 'arquitectura', 'routes-map.json')),
    dbDictionary: fs.existsSync(path.join(rootDir, 'docs', 'bd', 'DICCIONARIO_BD.md')),
    projectPlaybook: fs.existsSync(path.join(rootDir, 'PROJECT_PLAYBOOK.md')),
  };

  return {
    rootDir,
    frameworks,
    orms,
    codeFilesScanned: files.length,
    layers,
    contracts,
  };
}

function cmdScan(opts) {
  const info = scanBackend(opts.dir);
  if (opts.json) {
    console.log(JSON.stringify(info, null, 2));
    return;
  }
  console.log(`⚙️  Backend Architect Scan — ${info.rootDir}`);
  console.log(`  Frameworks: ${info.frameworks.length ? info.frameworks.join(', ') : 'No detectado'}`);
  console.log(`  ORMs / BD:  ${info.orms.length ? info.orms.join(', ') : 'No detectado'}`);
  console.log(`  Capas detectadas (archivos): controllers=${info.layers.controllers}, services=${info.layers.services}, domain=${info.layers.domain}, repositories=${info.layers.repositories}, jobs=${info.layers.jobs}`);
  console.log(`  Contratos:  BACKEND_ARCHITECTURE.md=${info.contracts.backendArchitectureDoc ? 'SÍ' : 'NO'} · routes-map=${info.contracts.routesMap ? 'SÍ' : 'NO'} · DICCIONARIO_BD=${info.contracts.dbDictionary ? 'SÍ' : 'NO'}`);
}

function cmdInit(opts) {
  const info = scanBackend(opts.dir);
  const outDir = path.join(opts.dir, 'docs', 'backend');
  fs.mkdirSync(outDir, { recursive: true });

  const archPath = path.join(outDir, 'BACKEND_ARCHITECTURE.md');
  const boundsPath = path.join(outDir, 'boundaries.json');

  if (!fs.existsSync(archPath) || opts.force) {
    const md = `# Arquitectura Interna de Backend

- **Stack detectado:** ${info.frameworks.join(', ') || 'Por confirmar'}
- **Persistencia / ORM:** ${info.orms.join(', ') || 'Por confirmar'}
- **Fecha de inicialización:** ${new Date().toISOString().slice(0, 10)}

## 1. Separación de Capas Obligatoria
1. **Controller / Router:** Solo parseo, validación DTO, Auth/RBAC y respuesta canónica (cero SQL/ORM directo).
2. **Application Service / Use Case:** Orquestación, transacciones atómicas, idempotencia y publicación de eventos.
3. **Domain:** Reglas e invariantes puras sin dependencias de HTTP ni BD.
4. **Repository / Adapters:** Consultas parametrizadas, locking optimista/pesimista y clientes externos con timeout.

## 2. Reglas Activas de Auditoría (\`seed backend auditar --strict\`)
- \`BE-001\`: Cero SQL/ORM directo en controllers/routes.
- \`BE-002\`: Cero interpolación de variables en sentencias SQL (SQLi).
- \`BE-003\`: Todo cliente HTTP externo debe declarar \`timeout\` o \`AbortSignal\`.
- \`BE-004\`: Cero bloques \`catch\` / \`except\` vacíos o silenciados.
- \`BE-005\`: Cero fuga de \`err.stack\` en respuestas HTTP.
- \`BE-006\`: Usar logger estructurado en lugar de \`console.log\`.
- \`BE-007\`: Respetar fronteras de módulos (no importar \`repositories/\` o \`domain/\` internos de otro módulo).
`;
    fs.writeFileSync(archPath, md, 'utf8');
  }

  if (!fs.existsSync(boundsPath) || opts.force) {
    const bounds = {
      version: '1.0',
      forbidDirectDbInControllers: true,
      forbidCrossModuleInternals: ['repositories', 'repository', 'domain', 'models'],
      requireHttpTimeout: true,
      forbidEmptyCatch: true,
      forbidStackLeak: true,
    };
    fs.writeFileSync(boundsPath, JSON.stringify(bounds, null, 2) + '\n', 'utf8');
  }

  console.log(`✅ Inicializado contrato backend en ${outDir}`);
}

function isControllerFile(rel) {
  return /(^|\/)(controllers?|routes?|handlers?|views\.py)/i.test(rel);
}

function cmdAudit(opts) {
  const info = scanBackend(opts.dir);
  const files = walkFiles(opts.dir);
  const findings = [];

  if (!info.contracts.backendArchitectureDoc) {
    findings.push({
      rule: 'BE-008',
      severity: 'MEDIUM',
      file: 'docs/backend/BACKEND_ARCHITECTURE.md',
      line: 1,
      message: 'Falta docs/backend/BACKEND_ARCHITECTURE.md (ejecuta `seed backend iniciar`).',
    });
  }

  for (const abs of files) {
    const rel = path.relative(opts.dir, abs).replace(/\\/g, '/');
    if (TEST_FILE_RE.test(rel)) continue;
    // Ignorar archivos puramente de frontend si viven en carpetas obvias de UI
    if (/(^|\/)(components|pages|styles|public)\//i.test(rel) && !/(^|\/)(api|server|backend)\//i.test(rel)) continue;

    let content = '';
    try {
      content = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }
    const lines = content.split(/\r?\n/);

    // BE-001: SQL/ORM directo dentro de Controller/Route
    if (isControllerFile(rel)) {
      lines.forEach((line, idx) => {
        if (/\b(prisma\.\w+\.(find|create|update|delete|upsert|executeRaw)|db\.query\s*\(|pool\.query\s*\(|\.objects\.(filter|get|create|all)\s*\()/.test(line)) {
          findings.push({
            rule: 'BE-001',
            severity: 'HIGH',
            file: rel,
            line: idx + 1,
            message: 'Consulta directa a BD/ORM dentro de un Controller/Route; mover a Repository/Service.',
          });
        }
      });
    }

    // BE-002: Interpolación insegura de SQL
    lines.forEach((line, idx) => {
      if (/`[^`]*\b(SELECT|INSERT|UPDATE|DELETE)\b[^`]*\$\{[^}]+\}[^`]*`/i.test(line)
        || /f["'][^"']*\b(SELECT|INSERT|UPDATE|DELETE)\b[^"']*\{[^}]+\}[^"']*["']/i.test(line)) {
        findings.push({
          rule: 'BE-002',
          severity: 'CRITICAL',
          file: rel,
          line: idx + 1,
          message: 'Posible SQL Injection: interpolación directa de variables en consulta SQL. Usar parámetros enlazados.',
        });
      }
    });

    // BE-003: Llamada HTTP externa sin timeout / AbortSignal
    lines.forEach((line, idx) => {
      if (/\b(fetch|axios\.(get|post|put|patch|delete)|requests\.(get|post|put|patch|delete))\s*\(/.test(line)) {
        const windowText = lines.slice(idx, Math.min(lines.length, idx + 8)).join(' ');
        if (!/\b(timeout|AbortSignal|signal|AbortController)\b/.test(windowText)) {
          findings.push({
            rule: 'BE-003',
            severity: 'HIGH',
            file: rel,
            line: idx + 1,
            message: 'Llamada HTTP externa sin timeout ni AbortSignal explícito.',
          });
        }
      }
    });

    // BE-004: catch / except vacío
    lines.forEach((line, idx) => {
      if (/catch\s*(\([^)]*\))?\s*\{\s*\}/.test(line) || /^\s*except(\s+\w+)?\s*:\s*pass\b/.test(line)) {
        findings.push({
          rule: 'BE-004',
          severity: 'HIGH',
          file: rel,
          line: idx + 1,
          message: 'Bloque catch/except vacío que silencia excepciones.',
        });
      }
    });

    // BE-005: Fuga de stack trace en respuesta HTTP
    lines.forEach((line, idx) => {
      if (/(res\.(json|send)|return\s*\{)[^;\n]*\berr(or)?\.stack\b/.test(line)) {
        findings.push({
          rule: 'BE-005',
          severity: 'HIGH',
          file: rel,
          line: idx + 1,
          message: 'Fuga de stack trace (error.stack) en respuesta HTTP.',
        });
      }
    });

    // BE-006: console.log en backend
    lines.forEach((line, idx) => {
      if (/\bconsole\.log\s*\(/.test(line)) {
        findings.push({
          rule: 'BE-006',
          severity: 'MEDIUM',
          file: rel,
          line: idx + 1,
          message: 'Uso de console.log en backend; preferir logger estructurado con correlationId.',
        });
      }
    });

    // BE-007: Violación de frontera entre módulos (modules/<A>/ importando internos de modules/<B>/)
    const modMatch = rel.match(/(?:^|\/)modules\/([^/]+)\//i);
    if (modMatch) {
      const currentMod = modMatch[1];
      lines.forEach((line, idx) => {
        const impMatch = line.match(/(?:from\s+['"]|require\(\s*['"])([^'"]+)['"]/);
        if (!impMatch) return;
        const target = impMatch[1];
        const crossMatch = target.match(/(?:\.\.\/)+([^/]+)\/(repositories?|domain|models?)\b/i)
          || target.match(/modules\/([^/]+)\/(repositories?|domain|models?)\b/i);
        if (crossMatch && crossMatch[1] !== currentMod) {
          findings.push({
            rule: 'BE-007',
            severity: 'HIGH',
            file: rel,
            line: idx + 1,
            message: `Violación de frontera: módulo "${currentMod}" importa internos ("${crossMatch[2]}") del módulo "${crossMatch[1]}". Usar su interfaz pública.`,
          });
        }
      });
    }
  }

  const criticalOrHigh = findings.filter((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH');
  const passed = criticalOrHigh.length === 0;
  const result = {
    rootDir: opts.dir,
    passed,
    filesScanned: files.length,
    totalFindings: findings.length,
    criticalOrHighCount: criticalOrHigh.length,
    findings,
  };

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`🔎 Auditoría Backend Architect — ${opts.dir}`);
    console.log(`  Archivos escaneados: ${files.length} · Hallazgos: ${findings.length} (CRITICAL/HIGH: ${criticalOrHigh.length})`);
    for (const f of findings) {
      console.log(`  [${f.severity}] ${f.rule} ${f.file}:${f.line} — ${f.message}`);
    }
    if (passed) console.log('  ✅ Sin violaciones CRITICAL/HIGH de arquitectura backend.');
  }

  if (opts.strict && !passed) process.exit(1);
}

function printHelp() {
  console.log('Uso: node backend-cli.mjs <scan|init|audit | escanear|iniciar|auditar> [opciones]');
  console.log('  escanear [--dir <ruta>] [--json]            Detecta stack backend, capas, ORM y contratos');
  console.log('  iniciar  [--dir <ruta>] [--force]           Crea docs/backend/BACKEND_ARCHITECTURE.md y boundaries.json');
  console.log('  auditar  [--dir <ruta>] [--strict] [--json] Audita reglas BE-001..BE-008 en código backend');
}

const opts = parseArgs(process.argv);
if (opts.cmd === 'scan' || opts.cmd === 'escanear') cmdScan(opts);
else if (opts.cmd === 'init' || opts.cmd === 'iniciar') cmdInit(opts);
else if (opts.cmd === 'audit' || opts.cmd === 'auditar') cmdAudit(opts);
else printHelp();
