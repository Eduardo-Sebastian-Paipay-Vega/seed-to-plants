#!/usr/bin/env node
/**
 * appsec-engineering — Auditor CLI de Ciberseguridad OWASP & DevSecOps (0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   scan  | escanear [--dir <ruta>] [--json]            Inspecciona postura base de seguridad del repositorio
 *   init  | iniciar  [--dir <ruta>] [--force]           Genera docs/seguridad/APPSEC_BASELINE.md
 *   audit | auditar  [--dir <ruta>] [--strict] [--json] Audita reglas SEC-001..SEC-010 en el código fuente
 */

import fs from 'node:fs';
import path from 'node:path';

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'coverage',
  '__pycache__', '.venv', 'venv', 'target', 'bin', 'obj', '.turbo', '.cache',
]);

const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.json', '.yml', '.yaml']);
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

function walkFiles(rootDir, maxFiles = 2500) {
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
      if (e.isDirectory()) stack.push(full);
      else if (CODE_EXTS.has(path.extname(e.name).toLowerCase())) out.push(full);
    }
  }
  return out;
}

function scanSecurityPosture(rootDir) {
  const gitignorePath = path.join(rootDir, '.gitignore');
  const gitignore = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, 'utf8') : '';
  const envExists = fs.existsSync(path.join(rootDir, '.env'));
  const envIgnored = /(^|\r?\n)\s*\.env(\*|\r?\n|$)/.test(gitignore);
  const baselineDoc = fs.existsSync(path.join(rootDir, 'docs', 'seguridad', 'APPSEC_BASELINE.md'));
  const pkgPath = path.join(rootDir, 'package.json');
  const pkg = fs.existsSync(pkgPath) ? JSON.parse(fs.readFileSync(pkgPath, 'utf8')) : null;
  const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };

  const detectedProtections = [];
  if (deps.helmet) detectedProtections.push('helmet');
  if (deps.zod || deps.valibot || deps.joi || deps['class-validator']) detectedProtections.push('schema-validation');
  if (deps['express-rate-limit'] || deps['@nestjs/throttler']) detectedProtections.push('rate-limiting');
  if (deps.argon2 || deps.bcrypt || deps.bcryptjs) detectedProtections.push('strong-password-hashing');
  if (deps.dompurify || deps['isomorphic-dompurify']) detectedProtections.push('dompurify');

  return {
    rootDir,
    envExists,
    envIgnored,
    baselineDoc,
    detectedProtections,
  };
}

function cmdScan(opts) {
  const info = scanSecurityPosture(opts.dir);
  if (opts.json) {
    console.log(JSON.stringify(info, null, 2));
    return;
  }
  console.log(`🛡️  AppSec Engineering Scan — ${info.rootDir}`);
  console.log(`  .env presente:       ${info.envExists ? 'SÍ' : 'NO'} · Cubierto en .gitignore: ${info.envIgnored ? 'SÍ' : 'NO'}`);
  console.log(`  APPSEC_BASELINE.md:  ${info.baselineDoc ? 'SÍ' : 'NO'}`);
  console.log(`  Protecciones deps:   ${info.detectedProtections.length ? info.detectedProtections.join(', ') : 'Ninguna detectada en package.json'}`);
}

function cmdInit(opts) {
  const info = scanSecurityPosture(opts.dir);
  const outDir = path.join(opts.dir, 'docs', 'seguridad');
  fs.mkdirSync(outDir, { recursive: true });
  const baselinePath = path.join(outDir, 'APPSEC_BASELINE.md');

  if (!fs.existsSync(baselinePath) || opts.force) {
    const md = `# Baseline de Ciberseguridad (AppSec & DevSecOps)

- **Fecha de creación:** ${new Date().toISOString().slice(0, 10)}
- **Protecciones detectadas:** ${info.detectedProtections.join(', ') || 'Por configurar'}

## 1. Controles Obligatorios Activos
- [ ] OWASP Top 10: prevención XSS, SQLi parametrizada, CSRF, SSRF (bloqueo IPs privadas) e IDOR/BOLA.
- [ ] IAM/Auth: sesiones JWT en cookies \`HttpOnly + Secure + SameSite\`, contraseñas con \`Argon2id\` o \`bcrypt\` (cost ≥12).
- [ ] Autorización Server-Side: RBAC/ABAC y aislamiento \`tenant_id\` desde sesión en el servidor + RLS en BD.
- [ ] Validación estricta de entradas (\`Zod\` / \`Pydantic\` / \`class-validator\`).
- [ ] CORS restringido a orígenes explícitos + Rate Limiting + Cabeceras HTTP de seguridad.
- [ ] Gestión de secretos: cero credenciales en código y \`.env*\` excluido en \`.gitignore\`.
- [ ] Auditoría automática: \`seed seguridad auditar --strict\` + \`npm audit\` / \`pip-audit\`.
`;
    fs.writeFileSync(baselinePath, md, 'utf8');
  }
  console.log(`✅ Baseline AppSec generado en ${baselinePath}`);
}

function cmdAudit(opts) {
  const info = scanSecurityPosture(opts.dir);
  const files = walkFiles(opts.dir);
  const findings = [];

  if (info.envExists && !info.envIgnored) {
    findings.push({
      rule: 'SEC-008',
      severity: 'HIGH',
      file: '.gitignore',
      line: 1,
      message: 'Existe archivo .env pero no está excluido en .gitignore.',
    });
  }
  if (!info.baselineDoc) {
    findings.push({
      rule: 'SEC-010',
      severity: 'MEDIUM',
      file: 'docs/seguridad/APPSEC_BASELINE.md',
      line: 1,
      message: 'Falta docs/seguridad/APPSEC_BASELINE.md (ejecuta `seed seguridad iniciar`).',
    });
  }

  for (const abs of files) {
    const rel = path.relative(opts.dir, abs).replace(/\\/g, '/');
    if (TEST_FILE_RE.test(rel) || rel.endsWith('package-lock.json') || rel.endsWith('pnpm-lock.yaml')) continue;

    let content = '';
    try {
      content = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }
    const lines = content.split(/\r?\n/);

    lines.forEach((line, idx) => {
      const ln = idx + 1;

      // SEC-001: Secretos o llaves embebidas
      if (/\bAKIA[0-9A-Z]{16}\b/.test(line)
        || /\bsk-[a-zA-Z0-9]{20,}\b/.test(line)
        || /\bghp_[a-zA-Z0-9]{20,}\b/.test(line)
        || /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(line)
        || /\b(JWT_SECRET|SUPABASE_SERVICE_ROLE_KEY|API_SECRET|DB_PASSWORD)\s*[:=]\s*['"][^'"${}]{8,}['"]/.test(line)) {
        findings.push({
          rule: 'SEC-001',
          severity: 'CRITICAL',
          file: rel,
          line: ln,
          message: 'Posible secreto o credencial hardcoded en código fuente. Mover a variables de entorno.',
        });
      }

      // SEC-002: Token JWT/sesión en localStorage o sessionStorage
      if (/\b(localStorage|sessionStorage)\.setItem\s*\(\s*['"][^'"]*(token|jwt|auth|session|refresh)[^'"]*['"]/i.test(line)) {
        findings.push({
          rule: 'SEC-002',
          severity: 'HIGH',
          file: rel,
          line: ln,
          message: 'Almacenamiento inseguro de token/sesión en localStorage/sessionStorage. Usar cookies HttpOnly.',
        });
      }

      // SEC-003: XSS potencial sin sanitización
      if ((/dangerouslySetInnerHTML/.test(line) || /\.innerHTML\s*=/.test(line)) && !/(DOMPurify|sanitize)/i.test(line)) {
        findings.push({
          rule: 'SEC-003',
          severity: 'HIGH',
          file: rel,
          line: ln,
          message: 'Renderizado HTML crudo (dangerouslySetInnerHTML/innerHTML) sin sanitización explícita.',
        });
      }

      // SEC-004: eval / new Function / command injection
      if (/\beval\s*\(/.test(line)
        || /\bnew\s+Function\s*\(/.test(line)
        || /\bexec\s*\(\s*`[^`]*\$\{/.test(line)) {
        findings.push({
          rule: 'SEC-004',
          severity: 'HIGH',
          file: rel,
          line: ln,
          message: 'Ejecución dinámica insegura (eval/new Function/exec con interpolación).',
        });
      }

      // SEC-005: CORS wildcard peligroso
      if (/Access-Control-Allow-Origin['"]?\s*[:,]\s*['"]\*['"]/i.test(line)
        || (/origin\s*:\s*['"]\*['"]/.test(line) && /credentials\s*:\s*true/.test(lines.slice(Math.max(0, idx - 3), idx + 4).join(' ')))) {
        findings.push({
          rule: 'SEC-005',
          severity: 'HIGH',
          file: rel,
          line: ln,
          message: 'Configuración CORS wildcard (*) insegura. Usar lista blanca explícita desde variables de entorno.',
        });
      }

      // SEC-006: Hash débil de contraseña
      if (/\b(md5|sha1)\b/i.test(line) && /\b(password|passwd|pwd)\b/i.test(line)) {
        findings.push({
          rule: 'SEC-006',
          severity: 'HIGH',
          file: rel,
          line: ln,
          message: 'Hash criptográfico débil (MD5/SHA1) aplicado a contraseñas. Usar Argon2id o bcrypt.',
        });
      }

      // SEC-007: TLS desactivado
      if (/rejectUnauthorized\s*:\s*false/.test(line) || /NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0['"]?/.test(line)) {
        findings.push({
          rule: 'SEC-007',
          severity: 'CRITICAL',
          file: rel,
          line: ln,
          message: 'Verificación TLS desactivada (rejectUnauthorized: false / NODE_TLS_REJECT_UNAUTHORIZED=0).',
        });
      }

      // SEC-009: Cookie de sesión sin httpOnly
      if (/\b(res\.cookie|set_cookie)\s*\(\s*['"][^'"]*(session|token|jwt|auth)[^'"]*['"]/i.test(line)) {
        const win = lines.slice(idx, Math.min(lines.length, idx + 5)).join(' ');
        if (!/\bhttpOnly\s*:\s*true\b/i.test(win) && !/\bhttponly\s*=\s*True\b/.test(win)) {
          findings.push({
            rule: 'SEC-009',
            severity: 'MEDIUM',
            file: rel,
            line: ln,
            message: 'Cookie de sesión/auth sin flag httpOnly explícito.',
          });
        }
      }
    });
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
    console.log(`🛡️  Auditoría AppSec Engineering — ${opts.dir}`);
    console.log(`  Archivos escaneados: ${files.length} · Hallazgos: ${findings.length} (CRITICAL/HIGH: ${criticalOrHigh.length})`);
    for (const f of findings) {
      console.log(`  [${f.severity}] ${f.rule} ${f.file}:${f.line} — ${f.message}`);
    }
    if (passed) console.log('  ✅ Sin hallazgos CRITICAL/HIGH de seguridad AppSec.');
  }

  if (opts.strict && !passed) process.exit(1);
}

function printHelp() {
  console.log('Uso: node appsec-cli.mjs <scan|init|audit | escanear|iniciar|auditar> [opciones]');
  console.log('  escanear [--dir <ruta>] [--json]            Inspecciona postura base de seguridad (.env, .gitignore, deps)');
  console.log('  iniciar  [--dir <ruta>] [--force]           Crea docs/seguridad/APPSEC_BASELINE.md');
  console.log('  auditar  [--dir <ruta>] [--strict] [--json] Audita reglas SEC-001..SEC-010 sobre el código fuente');
}

const opts = parseArgs(process.argv);
if (opts.cmd === 'scan' || opts.cmd === 'escanear') cmdScan(opts);
else if (opts.cmd === 'init' || opts.cmd === 'iniciar') cmdInit(opts);
else if (opts.cmd === 'audit' || opts.cmd === 'auditar') cmdAudit(opts);
else printHelp();
