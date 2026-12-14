#!/usr/bin/env node
/**
 * /repo-playbook — CLI sin dependencias (Software Repository Engineering Playbook)
 * (`scan`, `init`, `verify` | `escanear`, `iniciar`, `verificar`)
 *
 * Reconocimiento técnico en solo lectura (F0–F1), generación de los 3 niveles documentales
 * (`PROJECT_PLAYBOOK.md`, `AGENTS.md`, `docs/engineering/baseline.json` + `adr/ADR-001.md`)
 * y verificación documental + anti-fuga de secretos.
 *
 * Uso:
 *   node scripts/playbook-cli.mjs scan   [--dir <ruta>] [--json]
 *   node scripts/playbook-cli.mjs init   [--dir <ruta>] [--full] [--force]
 *   node scripts/playbook-cli.mjs verify [--dir <ruta>] [--strict] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const IGNORED_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.angular', '.nuxt',
  'coverage', '.venv', 'venv', '__pycache__',
]);

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) flags[k] = true;
      else { flags[k] = next; i++; }
    }
  }
  return flags;
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function runGit(root, args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

/* -------------------- Escaneo F0–F1 (Solo lectura) -------------------- */

function scanRepository(root) {
  const branch = runGit(root, ['branch', '--show-current']);
  const commit = runGit(root, ['rev-parse', '--short', 'HEAD']);
  const remote = runGit(root, ['config', '--get', 'remote.origin.url']);
  const statusRaw = runGit(root, ['status', '--short']) || '';
  const dirtyFiles = statusRaw ? statusRaw.split(/\r?\n/).filter(Boolean) : [];

  const topDirs = fs.existsSync(root)
    ? fs.readdirSync(root, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !IGNORED_DIRS.has(e.name) && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort()
    : [];

  const manifestCandidates = [
    'package.json', 'frontend/package.json', 'backend/package.json',
    'requirements.txt', 'backend/requirements.txt', 'pyproject.toml', 'backend/pyproject.toml',
    'pom.xml', 'build.gradle', 'composer.json', 'go.mod', 'Cargo.toml',
  ];
  const manifests = manifestCandidates.filter((m) => fs.existsSync(path.join(root, m)));

  const scripts = {};
  const detectedStack = new Set();
  for (const m of manifests) {
    if (m.endsWith('package.json')) {
      const pkg = readJsonSafe(path.join(root, m));
      if (pkg?.scripts) {
        for (const [k, v] of Object.entries(pkg.scripts)) {
          scripts[`${m === 'package.json' ? '' : `${path.dirname(m)}:`}${k}`] = v;
        }
      }
      const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
      if (deps.next) detectedStack.add(`Next.js ${deps.next}`);
      if (deps['@angular/core']) detectedStack.add(`Angular ${deps['@angular/core']}`);
      if (deps.react && !deps.next) detectedStack.add(`React ${deps.react}`);
      if (deps.vue) detectedStack.add(`Vue ${deps.vue}`);
      if (deps.express) detectedStack.add(`Express ${deps.express}`);
      if (deps['@nestjs/core']) detectedStack.add(`NestJS ${deps['@nestjs/core']}`);
      if (deps.primereact) detectedStack.add(`PrimeReact ${deps.primereact}`);
      if (deps.primeng) detectedStack.add(`PrimeNG ${deps.primeng}`);
      if (deps.tailwindcss) detectedStack.add(`Tailwind CSS ${deps.tailwindcss}`);
      if (deps.prisma || deps['@prisma/client']) detectedStack.add('Prisma');
      if (deps.typescript) detectedStack.add(`TypeScript ${deps.typescript}`);
    } else if (m.endsWith('requirements.txt') || m.endsWith('pyproject.toml')) {
      const txt = fs.readFileSync(path.join(root, m), 'utf8').toLowerCase();
      if (txt.includes('django')) detectedStack.add('Django');
      if (txt.includes('fastapi')) detectedStack.add('FastAPI');
      if (txt.includes('sqlalchemy')) detectedStack.add('SQLAlchemy');
    } else if (m === 'go.mod') detectedStack.add('Go');
    else if (m === 'Cargo.toml') detectedStack.add('Rust');
    else if (m === 'pom.xml' || m === 'build.gradle') detectedStack.add('Java');
    else if (m === 'composer.json') detectedStack.add('PHP');
  }

  const toolkitSources = {
    toolkitConfig: fs.existsSync(path.join(root, 'toolkit.config.json')) ? 'toolkit.config.json' : null,
    planMaestro: fs.existsSync(path.join(root, 'docs', 'planeacion', 'plan-maestro.md')) ? 'docs/planeacion/plan-maestro.md' : null,
    routesMap: fs.existsSync(path.join(root, 'docs', 'arquitectura', 'routes-map.json')) ? 'docs/arquitectura/routes-map.json' : null,
    dbSchema: fs.existsSync(path.join(root, 'docs', 'bd', 'db-schema.json')) ? 'docs/bd/db-schema.json' : null,
    designTokens: fs.existsSync(path.join(root, 'docs', 'diseno', 'design-tokens.json')) ? 'docs/diseno/design-tokens.json' : null,
    seoConfig: fs.existsSync(path.join(root, 'docs', 'seo', 'seo-config.json')) ? 'docs/seo/seo-config.json' : null,
    screensSpec: fs.existsSync(path.join(root, 'docs', 'frontend', 'screens-spec.json')) ? 'docs/frontend/screens-spec.json' : null,
  };

  return {
    projectName: path.basename(root),
    scannedAt: new Date().toISOString().slice(0, 10),
    git: { branch, commit, remote, dirtyCount: dirtyFiles.length, dirtyFiles: dirtyFiles.slice(0, 30) },
    topDirs,
    manifests,
    detectedStack: [...detectedStack],
    scripts,
    toolkitSources,
  };
}

function cmdScan(root, asJson) {
  const info = scanRepository(root);
  if (asJson) {
    console.log(JSON.stringify(info, null, 2));
  } else {
    console.log(`=== Escaneo F0–F1 (/repo-playbook): ${info.projectName} ===`);
    console.log(`Git: rama=${info.git.branch || 'N/D'} · commit=${info.git.commit || 'N/D'} · cambios sin confirmar=${info.git.dirtyCount}`);
    console.log(`Directorios: ${info.topDirs.join(', ') || '(ninguno)'}`);
    console.log(`Manifiestos: ${info.manifests.join(', ') || '(ninguno)'}`);
    console.log(`Stack detectado (CONFIRMADO): ${info.detectedStack.join(', ') || '(por inspeccionar)'}`);
    console.log(`Scripts reales encontrados: ${Object.keys(info.scripts).length}`);
  }
}

/* -------------------- Generación de los 3 niveles documentales -------------------- */

function buildPlaybookMd(info) {
  const stackStr = info.detectedStack.length ? info.detectedStack.join(', ') : '[Por confirmar tras inspección F1]';
  const dirRows = info.topDirs.length
    ? info.topDirs.map((d) => `| \`/${d}\` | [CONFIRMADO — describir responsabilidad] | Según alcance | Respetar arquitectura y pruebas |`)
    : ['| `/src` | Código fuente | Según alcance | Respetar arquitectura |'];
  const scriptRows = Object.keys(info.scripts).length
    ? Object.entries(info.scripts).slice(0, 15).map(([k, v]) => `| \`${k}\` | \`${v}\` | CONFIRMADO |`)
    : ['| `build` / `test` | [Verificar en manifiestos reales] | PENDIENTE |'];

  const linkedDocs = Object.entries(info.toolkitSources)
    .filter(([, v]) => Boolean(v))
    .map(([k, v]) => `- **${k}:** \`${v}\` (**CONFIRMADO**)`);

  return [
    '# PROJECT_PLAYBOOK.md — Manual de Ingeniería, Arquitectura y Desarrollo del Proyecto',
    '',
    '**Tipo de documento:** Software Repository Engineering Playbook  ',
    '**Propósito:** Reconocimiento técnico, documentación arquitectónica y estandarización de modificaciones seguras (Vibe Coding / SDD).  ',
    '**Principio rector:** *Comprender antes de modificar.*',
    '',
    '---',
    '',
    '## 00. Control Documental y Convenciones de Evidencia',
    '',
    '| Parámetro | Valor |',
    '| :--- | :--- |',
    `| **Nombre del proyecto** | ${info.projectName} |`,
    `| **Repositorio** | ${info.git.remote || 'Local (sin remote configurado)'} |`,
    `| **Rama / Commit analizado** | \`${info.git.branch || 'N/D'}\` @ \`${info.git.commit || 'N/D'}\` |`,
    `| **Fecha de auditoría** | ${info.scannedAt} |`,
    `| **Estado documental** | Borrador inicial (en validación F6) |`,
    `| **Stack detectado** | ${stackStr} |`,
    '',
    '### Convenciones de evidencia obligatorias',
    '- **CONFIRMADO:** Evidencia directa en código o configuración.',
    '- **INFERIDO:** Deducido de la implementación sin documentación explícita.',
    '- **NO IDENTIFICADO:** Sin evidencia suficiente.',
    '- **PENDIENTE:** Requiere confirmación del responsable.',
    '- **OBSOLETO:** Presente en el repo pero fuera del flujo vigente.',
    '',
    '---',
    '',
    '## 01. Identidad y Alcance del Proyecto',
    '- **Problema y objetivo:** `[PENDIENTE — completar en F0/F1]`',
    '- **Fuentes vivas ya detectadas en el repositorio:**',
    ...(linkedDocs.length ? linkedDocs : ['- Ninguna fuente auxiliar del toolkit detectada todavía.']),
    '',
    '## 02. Inventario Tecnológico (CONFIRMADO desde Manifiestos)',
    `- **Manifiestos leídos:** ${info.manifests.map((m) => `\`${m}\``).join(', ') || 'Ninguno detectado'}`,
    `- **Tecnologías confirmadas:** ${stackStr}`,
    '',
    '## 03. Arquitectura de Software Real',
    '- **Patrón real:** `[PENDIENTE — demostrar con evidencia en F2, nunca asumir por el README]`',
    '- **Dirección de dependencias:** `Presentación → Aplicación → Dominio ← Infraestructura` *(ajustar a la realidad del repo)*',
    '',
    '```mermaid',
    'flowchart LR',
    '    UI["Frontend / Presentación"] --> APP["Backend / Casos de Uso"]',
    '    APP --> DB[("Base de Datos / Persistencia")]',
    '```',
    '',
    '## 04. Estructura del Repositorio y Archivos Críticos',
    '| Directorio | Responsabilidad | ¿Modificar? | Restricciones |',
    '| :--- | :--- | :---: | :--- |',
    ...dirRows,
    '',
    '## 05. Arquitectura Modular y Matriz de Dependencias',
    '- `[PENDIENTE — inventariar módulos, puntos de entrada, entidades y prohibición de ciclos en F2]`',
    '',
    '## 06. Flujos de Ejecución (E2E y Críticos)',
    '- `[PENDIENTE — reconstruir en F4: arranque, CRUD real, auth, escritura, integraciones]`',
    '',
    '## 07. Arquitectura de Base de Datos',
    `- ${info.toolkitSources.dbSchema ? `Fuente viva confirmada: \`${info.toolkitSources.dbSchema}\` y \`docs/bd/DICCIONARIO_BD.md\` (\`/db-guardian\`).` : '[PENDIENTE — ejecutar `seed bd registrar` o auditar modelos/migraciones en F3].'}`,
    '',
    '## 08. Contratos de Comunicación (API, Internos e Integraciones)',
    `- ${info.toolkitSources.routesMap ? `Fuente viva confirmada: \`${info.toolkitSources.routesMap}\` y \`docs/arquitectura/CATALOGO_RUTAS.md\` (\`/routes-architect\`).` : '[PENDIENTE — ejecutar `seed rutas extraer --merge` en F1/F4].'}`,
    '',
    '## 09. Frontend y Sistema de Diseño',
    `- ${info.toolkitSources.designTokens ? `Tokens confirmados: \`${info.toolkitSources.designTokens}\` (\`/design-tokens-source\`).` : '[PENDIENTE — auditar librería UI y tokens con `/design-tokens-source`].'}`,
    '',
    '## 10. Seguridad y Control de Acceso',
    '- `[PENDIENTE — documentar autenticación, autorización/RBAC, secretos y protección PII sin incluir credenciales reales]`',
    '',
    '## 11. Infraestructura y Despliegue',
    '- `[PENDIENTE — documentar entornos local/staging/prod, CI/CD, CDN y reversión]`',
    '',
    '## 12. Estándares de Desarrollo',
    '- Respetar convenciones existentes, no duplicar lógica, no introducir dependencias sin justificación.',
    '',
    '## 13. Zonas Protegidas y Matriz de Permisos de Modificación',
    '| Tipo de modificación | Política |',
    '| :--- | :--- |',
    '| Lectura y auditoría | Permitida |',
    '| Corrección localizada | Según alcance autorizado |',
    '| Cambios de arquitectura / esquema BD / dependencias | **Requiere aprobación explícita** |',
    '| Seguridad / despliegue / commit y push | **Requiere aprobación explícita** |',
    '',
    '## 14. Testing, Comandos Verificados y Línea Base',
    '| Script | Comando real | Estado |',
    '| :--- | :--- | :---: |',
    ...scriptRows,
    '',
    `- **Línea base registrada:** \`docs/engineering/baseline.json\` (archivos modificados preexistentes al auditar: **${info.git.dirtyCount}**).`,
    '',
    '## 15. Flujo Estándar de Modificación (Fases 0–9)',
    'Seguir obligatoriamente: `0 Delimitar → 1 Auditar → 2 Mapa de Impacto → 3 Diseñar → 4 Autorización → 5 Implementar → 6 Validar → 7 Revisar git diff → 8 Documentar → 9 Integrar (con permiso)`.',
    '',
    '## 16. Deuda Técnica y Riesgos (`DT-XXX`)',
    '| ID | Problema | Impacto | Prioridad | Evidencia | Estado |',
    '| :--- | :--- | :--- | :---: | :--- | :---: |',
    '| `DT-001` | [Registrar hallazgos reales sin corregirlos automáticamente en auditoría] | — | Media | — | Pendiente |',
    '',
    '## 17. Decisiones Arquitectónicas (ADR)',
    '- Registro en `docs/engineering/adr/ADR-001.md` (separar decisiones históricas de propuestas nuevas).',
    '',
    '## 18. Criterios de Finalización del Playbook',
    '- [ ] Stack y estructura confirmados · [ ] Patrón real y capas demostrados · [ ] Módulos y flujos E2E documentados · [ ] BD y contratos mapeados · [ ] Zonas protegidas, comandos y línea base validados.',
    '',
    '## 19. Preguntas Pendientes (`P-XXX`)',
    '| ID | Pregunta | Motivo | Responsable | Estado |',
    '| :--- | :--- | :--- | :--- | :---: |',
    '| `P-001` | [Registrar toda incógnita no verificable en el código] | Evitar suposiciones | Responsable | Pendiente |',
    '',
    '## 20. Principio Final de Ingeniería',
    '**Primero comprender. Después diseñar. Luego implementar. Finalmente validar.**',
    '',
  ].join('\n');
}

function buildAgentsMd(info) {
  const cmds = Object.entries(info.scripts).slice(0, 10).map(([k, v]) => `- \`${k}\`: \`${v}\``);
  return [
    `# AGENTS.md — Reglas Operativas y Contrato de Modificación (${info.projectName})`,
    '',
    '> Documento complementario de `PROJECT_PLAYBOOK.md`. Toda IA (Claude Code, Antigravity, Codex, Cursor) y colaborador debe cumplir estas reglas antes de modificar código.',
    '',
    '## 1. Reglas Obligatorias de Vibe Coding Seguro',
    '1. **Leer `PROJECT_PLAYBOOK.md` y `docs/engineering/baseline.json` antes de editar.**',
    '2. **No asumir arquitectura por el README:** verificar evidencia directa en archivos reales (`CONFIRMADO` vs `INFERIDO`).',
    '3. **Mapa de impacto obligatorio:** antes de modificar cualquier módulo, listar archivos afectados en Frontend, Backend, BD y dependencias.',
    '4. **Separación auditoría vs implementación:** nunca refactorizar ni cambiar arquitectura/esquema/dependencias sin autorización explícita.',
    '5. **Respetar línea base:** diferenciar errores preexistentes (registrados en `baseline.json`) de regresiones nuevas.',
    '6. **Cero secretos en código o documentación** y **prohibido commit/push/deploy sin autorización**.',
    '',
    '## 2. Contrato de Modificación y Zonas Protegidas',
    '- **Solo lectura sin aprobación previa:** migraciones históricas, autenticación/RBAC, configuración de producción/CI, contratos API públicos y componentes compartidos críticos.',
    '- **Permitido dentro del alcance aprobado:** archivos del módulo objetivo y sus pruebas correspondientes.',
    '- **Trazabilidad obligatoria:** `Requerimiento → Módulo → Archivos → Implementación → Pruebas → Evidencias` (usar `/change-governance` en cambios `C2–C4`).',
    '',
    '## 3. Comandos Reales Verificados del Proyecto',
    ...(cmds.length ? cmds : ['- Verificar comandos reales en `package.json` / `pyproject.toml` antes de ejecutar.']),
    '',
    '## 4. Flujo Obligatorio por Cambio',
    '`Auditar código real` → `Mapa de impacto` → `Plan técnico` → `Autorización` → `Implementación mínima segura` → `Pruebas + Build` → `Revisión git diff` → `Actualizar documentación`.',
    '',
  ].join('\n');
}

function cmdInit(root, flags) {
  const info = scanRepository(root);
  const force = Boolean(flags.force);
  const engDir = path.join(root, 'docs', 'engineering');
  const adrDir = path.join(engDir, 'adr');
  const diagDir = path.join(engDir, 'diagrams');

  fs.mkdirSync(adrDir, { recursive: true });
  fs.mkdirSync(diagDir, { recursive: true });

  const written = [];
  const writeIf = (filePath, content) => {
    if (force || !fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, content, 'utf8');
      written.push(path.relative(root, filePath).replace(/\\/g, '/'));
    }
  };

  writeIf(path.join(root, 'PROJECT_PLAYBOOK.md'), buildPlaybookMd(info));
  writeIf(path.join(root, 'AGENTS.md'), buildAgentsMd(info));
  writeIf(path.join(engDir, 'baseline.json'), `${JSON.stringify({
    capturedAt: new Date().toISOString(),
    projectName: info.projectName,
    git: info.git,
    manifests: info.manifests,
    detectedStack: info.detectedStack,
    scripts: info.scripts,
    preexistingErrors: [],
    note: 'Registrar aquí fallos de tests/build preexistentes antes de iniciar modificaciones.',
  }, null, 2)}\n`);
  writeIf(path.join(adrDir, 'ADR-001.md'), `# ADR-001: Registro Inicial de Arquitectura Existente\n\n- **Estado:** Histórica (En validación)\n- **Fecha:** ${info.scannedAt}\n- **Evidencia:** \`PROJECT_PLAYBOOK.md\` y manifiestos detectados (${info.manifests.join(', ') || 'N/D'}).\n\n## Contexto\nDocumentación de línea base al ingresar al repositorio \`${info.projectName}\`.\n`);

  if (flags.full) {
    const modularDocs = [
      '01-project-overview.md', '02-tech-stack.md', '03-architecture.md', '04-repository-map.md',
      '05-modules.md', '06-execution-flows.md', '07-database-architecture.md', '08-api-contracts.md',
      '09-security.md', '10-infrastructure.md', '11-development-standards.md', '12-testing-strategy.md',
      '13-restrictions.md', '14-change-management.md', '15-technical-debt.md',
    ];
    for (const f of modularDocs) {
      writeIf(path.join(engDir, f), `# ${f.replace(/\.md$/, '')} — ${info.projectName}\n\n> Estado: **PENDIENTE** — Completar con evidencia directa del código (\`CONFIRMADO\` / \`INFERIDO\`).\n`);
    }
  }

  console.log(`✅ Playbook de ingeniería inicializado (${written.length} archivos creados):`);
  for (const w of written.slice(0, 12)) console.log(`   • ${w}`);
  if (written.length > 12) console.log(`   • ... (+${written.length - 12} archivos modulares en docs/engineering/)`);
}

/* -------------------- Verificación documental -------------------- */

function cmdVerify(root, strict, asJson) {
  const errors = [];
  const warnings = [];

  const playbookPath = path.join(root, 'PROJECT_PLAYBOOK.md');
  const agentsPath = path.join(root, 'AGENTS.md');
  const baselinePath = path.join(root, 'docs', 'engineering', 'baseline.json');

  if (!fs.existsSync(playbookPath)) errors.push('Falta PROJECT_PLAYBOOK.md en la raíz del repositorio.');
  if (!fs.existsSync(agentsPath)) errors.push('Falta AGENTS.md en la raíz del repositorio.');
  if (!fs.existsSync(baselinePath)) errors.push('Falta docs/engineering/baseline.json (línea base obligatoria).');

  const secretLeakRe = /(?:AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----)/;

  if (fs.existsSync(playbookPath)) {
    const txt = fs.readFileSync(playbookPath, 'utf8');
    if (secretLeakRe.test(txt)) errors.push('Posible credencial/secreto real detectado en PROJECT_PLAYBOOK.md.');
    for (const req of ['CONFIRMADO', 'INFERIDO', 'PENDIENTE', 'Zonas Protegidas', 'Flujo Estándar de Modificación']) {
      if (!txt.includes(req)) warnings.push(`PROJECT_PLAYBOOK.md no incluye la sección/convención "${req}".`);
    }
  }
  if (fs.existsSync(agentsPath)) {
    const txt = fs.readFileSync(agentsPath, 'utf8');
    if (secretLeakRe.test(txt)) errors.push('Posible credencial/secreto real detectado en AGENTS.md.');
    if (!/Contrato de Modificaci[oó]n|Zonas Protegidas/i.test(txt)) {
      warnings.push('AGENTS.md no especifica Contrato de Modificación / Zonas Protegidas.');
    }
  }

  if (asJson) {
    console.log(JSON.stringify({ errors, warnings }, null, 2));
  } else {
    console.log(`=== Verificación Documental (/repo-playbook): ${root} ===`);
    console.log(`Resumen: ${errors.length} errores bloqueantes, ${warnings.length} avisos.`);
    for (const e of errors) console.error(`  ERROR: ${e}`);
    for (const w of warnings) console.warn(`  WARN:  ${w}`);
  }

  if (strict && errors.length > 0) process.exit(1);
}

function main() {
  const [rawCmd, ...rest] = process.argv.slice(2);
  const cmd = (rawCmd || '').toLowerCase();
  const flags = parseFlags(rest);
  const root = path.resolve(flags.dir || process.cwd());

  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'ayuda') {
    console.log('Uso: node scripts/playbook-cli.mjs <scan|init|verify | escanear|iniciar|verificar> [opciones]');
    process.exit(0);
  }
  if (cmd === 'scan' || cmd === 'escanear') cmdScan(root, Boolean(flags.json));
  else if (cmd === 'init' || cmd === 'iniciar') cmdInit(root, flags);
  else if (cmd === 'verify' || cmd === 'verificar') cmdVerify(root, Boolean(flags.strict), Boolean(flags.json));
  else {
    console.error(`❌ Subcomando desconocido: ${rawCmd}`);
    process.exit(2);
  }
}

main();
