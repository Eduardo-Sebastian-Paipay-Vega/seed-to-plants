#!/usr/bin/env node
/**
 * generador-requerimientos-csv — Auditor de Documentación y Validador CSV RFC 4180 (0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   scan   | escanear  [--dir <ruta>] [--out <subruta>] [--json]            Audita docs/, detecta RFs/CUs y estado de CSVs
 *   init   | iniciar   [--dir <ruta>] [--out <subruta>] [--force]           Genera stakeholders.csv y requerimientos_sistema.csv base
 *   verify | verificar [--dir <ruta>] [--out <subruta>] [--strict] [--json] Valida RFC 4180, 6 columnas, FK, lenguaje coloquial y trazabilidad RF
 */

import fs from 'node:fs';
import path from 'node:path';

const IGNORE_DIRS = new Set([
  'node_modules', '.git', '.next', '.nuxt', 'dist', 'build', 'coverage',
  '.claude', 'external', '__pycache__', '.venv', 'venv',
]);

const STAKEHOLDER_HEADERS = [
  'ID_Stakeholder',
  'Nombre_Entidad_Rol',
  'Categoria',
  'Nivel_Participacion',
  'Necesidad_General_en_el_Sitio',
  'Modulos_Vinculados',
];

const REQUIREMENT_HEADERS = [
  'Modulo',
  'Codigo_Modulo',
  'Nombre_Corto',
  'Descripcion',
  'Stakeholder_Vinculado',
  'Trazabilidad_RF',
];

const TECH_JARGON_RE = /\b(endpoint|api\s+rest|json|jwt|sql|orm|dto|middleware|webhook|foreign\s+key|varchar|postgres|postgresql|prisma|graphql|microservice|microservicio|backend|frontend|query\s+param|status\s+[245]\d\d)\b/i;

function parseArgs(argv) {
  const opts = { cmd: '', dir: process.cwd(), out: path.join('docs', 'requerimientos'), json: false, strict: false, force: false };
  const raw = argv.slice(2);
  if (raw.length > 0 && !raw[0].startsWith('-')) opts.cmd = raw.shift().toLowerCase();
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    if (a === '--dir' && raw[i + 1]) opts.dir = path.resolve(raw[++i]);
    else if (a === '--out' && raw[i + 1]) opts.out = raw[++i];
    else if (a === '--json') opts.json = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--force') opts.force = true;
    else if (a === '-h' || a === '--help') opts.cmd = 'help';
  }
  return opts;
}

function walkMarkdown(rootDir, maxFiles = 1000) {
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
      else if (e.name.toLowerCase().endsWith('.md')) out.push(full);
    }
  }
  return out.sort();
}

function scanDocs(rootDir, outSubdir) {
  const mdFiles = walkMarkdown(rootDir);
  const rfSet = new Set();
  const cuSet = new Set();
  let hasOutOfScope = false;

  for (const abs of mdFiles) {
    let text = '';
    try {
      text = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }
    const rfs = text.match(/\bRF-[A-Z0-9_-]+\b/gi) || [];
    for (const r of rfs) rfSet.add(r.toUpperCase());
    const cus = text.match(/\bCU-[A-Z0-9_-]+\b/gi) || [];
    for (const c of cus) cuSet.add(c.toUpperCase());
    if (/out-of-scope|fuera\s+de\s+alcance/i.test(text)) hasOutOfScope = true;
  }

  const outDir = path.resolve(rootDir, outSubdir);
  return {
    rootDir,
    outDir,
    markdownFilesCount: mdFiles.length,
    markdownFiles: mdFiles.map((f) => path.relative(rootDir, f).replace(/\\/g, '/')),
    rfCodes: [...rfSet].sort(),
    cuCodes: [...cuSet].sort(),
    hasOutOfScopeSection: hasOutOfScope,
    stakeholdersCsvExists: fs.existsSync(path.join(outDir, 'stakeholders.csv')),
    requerimientosCsvExists: fs.existsSync(path.join(outDir, 'requerimientos_sistema.csv')),
  };
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(headers, rows) {
  const lines = [headers.map(csvEscape).join(',')];
  for (const r of rows) lines.push(r.map(csvEscape).join(','));
  return lines.join('\n') + '\n';
}

function parseCsvRfc4180(rawText) {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      if (field.length === 0) inQuotes = true;
      else field += ch;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    return { error: 'Comillas dobles sin cerrar en archivo CSV (violación RFC 4180).', rows: [] };
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const nonEmptyRows = rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
  return { error: null, rows: nonEmptyRows };
}

function cmdScan(opts) {
  const info = scanDocs(opts.dir, opts.out);
  if (opts.json) {
    console.log(JSON.stringify(info, null, 2));
    return;
  }
  console.log(`📊 Auditoría Frontera del Sitio — ${info.rootDir}`);
  console.log(`  Documentos .md:      ${info.markdownFilesCount}`);
  console.log(`  Códigos RF hallados: ${info.rfCodes.length ? info.rfCodes.join(', ') : 'Ninguno'}`);
  console.log(`  Códigos CU hallados: ${info.cuCodes.length ? info.cuCodes.join(', ') : 'Ninguno'}`);
  console.log(`  Delimitación Scope:  ${info.hasOutOfScopeSection ? 'SÍ (Out-of-Scope detectado)' : 'NO detectado'}`);
  console.log(`  stakeholders.csv:    ${info.stakeholdersCsvExists ? 'EXISTE' : 'PENDIENTE'}`);
  console.log(`  requerimientos.csv:  ${info.requerimientosCsvExists ? 'EXISTE' : 'PENDIENTE'}`);
}

function cmdInit(opts) {
  const info = scanDocs(opts.dir, opts.out);
  fs.mkdirSync(info.outDir, { recursive: true });
  const firstRf = info.rfCodes[0] || 'RF-01';

  const stkPath = path.join(info.outDir, 'stakeholders.csv');
  const reqPath = path.join(info.outDir, 'requerimientos_sistema.csv');

  if (!fs.existsSync(stkPath) || opts.force) {
    const stkCsv = toCsv(STAKEHOLDER_HEADERS, [[
      'STK-01',
      'Usuario Final del Sitio',
      'Externo',
      'Primario',
      'Consultar información y completar sus gestiones en línea de forma clara y rápida',
      'Portal Principal',
    ]]);
    fs.writeFileSync(stkPath, stkCsv, 'utf8');
  }

  if (!fs.existsSync(reqPath) || opts.force) {
    const reqCsv = toCsv(REQUIREMENT_HEADERS, [[
      'Portal Principal',
      'MOD-01',
      'Consulta inicial en el sitio',
      'La persona visitante necesita encontrar las opciones principales del sitio desde el inicio, sin confusiones',
      'STK-01',
      firstRf,
    ]]);
    fs.writeFileSync(reqPath, reqCsv, 'utf8');
  }

  console.log(`✅ Plantillas CSV RFC 4180 generadas en ${info.outDir}`);
}

function cmdVerify(opts) {
  const outDir = path.resolve(opts.dir, opts.out);
  const stkPath = path.join(outDir, 'stakeholders.csv');
  const reqPath = path.join(outDir, 'requerimientos_sistema.csv');
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(stkPath)) errors.push(`[REQ-001] Falta ${path.relative(opts.dir, stkPath)}`);
  if (!fs.existsSync(reqPath)) errors.push(`[REQ-001] Falta ${path.relative(opts.dir, reqPath)}`);

  let stkParsed = null;
  let reqParsed = null;

  if (fs.existsSync(stkPath)) {
    stkParsed = parseCsvRfc4180(fs.readFileSync(stkPath, 'utf8'));
    if (stkParsed.error) errors.push(`[REQ-001] stakeholders.csv: ${stkParsed.error}`);
  }
  if (fs.existsSync(reqPath)) {
    reqParsed = parseCsvRfc4180(fs.readFileSync(reqPath, 'utf8'));
    if (reqParsed.error) errors.push(`[REQ-001] requerimientos_sistema.csv: ${reqParsed.error}`);
  }

  const validStakeholderKeys = new Set();
  let stakeholdersCount = 0;
  let requirementsCount = 0;

  if (stkParsed && !stkParsed.error) {
    const rows = stkParsed.rows;
    if (rows.length < 2) {
      errors.push('[REQ-002] stakeholders.csv debe tener encabezados y al menos 1 fila de datos.');
    } else {
      const hdr = rows[0].map((h) => h.trim());
      if (hdr.length !== STAKEHOLDER_HEADERS.length || hdr.some((h, idx) => h !== STAKEHOLDER_HEADERS[idx])) {
        errors.push(`[REQ-002] Encabezados inválidos en stakeholders.csv. Esperado: ${STAKEHOLDER_HEADERS.join(',')}`);
      }
      const seenIds = new Set();
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const lineNo = i + 1;
        if (r.length !== STAKEHOLDER_HEADERS.length) {
          errors.push(`[REQ-002] stakeholders.csv línea ${lineNo}: se esperan 6 columnas, encontradas ${r.length}.`);
          continue;
        }
        stakeholdersCount += 1;
        const [id, nombre, cat, nivel, necesidad, modulos] = r.map((v) => v.trim());
        if (!id || !nombre || !cat || !nivel || !necesidad || !modulos) {
          errors.push(`[REQ-003] stakeholders.csv línea ${lineNo}: contiene campos vacíos obligatorios.`);
        }
        if (id) {
          if (seenIds.has(id)) errors.push(`[REQ-003] stakeholders.csv línea ${lineNo}: ID_Stakeholder duplicado (${id}).`);
          seenIds.add(id);
          validStakeholderKeys.add(id);
        }
        if (nombre) validStakeholderKeys.add(nombre);
        if (TECH_JARGON_RE.test(necesidad)) {
          errors.push(`[REQ-005] stakeholders.csv línea ${lineNo}: Necesidad_General_en_el_Sitio contiene jerga técnica prohibida.`);
        }
      }
    }
  }

  if (reqParsed && !reqParsed.error) {
    const rows = reqParsed.rows;
    if (rows.length < 2) {
      errors.push('[REQ-002] requerimientos_sistema.csv debe tener encabezados y al menos 1 fila de datos.');
    } else {
      const hdr = rows[0].map((h) => h.trim());
      if (hdr.length !== REQUIREMENT_HEADERS.length || hdr.some((h, idx) => h !== REQUIREMENT_HEADERS[idx])) {
        errors.push(`[REQ-002] Encabezados inválidos en requerimientos_sistema.csv. Esperado: ${REQUIREMENT_HEADERS.join(',')}`);
      }
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const lineNo = i + 1;
        if (r.length !== REQUIREMENT_HEADERS.length) {
          errors.push(`[REQ-002] requerimientos_sistema.csv línea ${lineNo}: se esperan 6 columnas, encontradas ${r.length}.`);
          continue;
        }
        requirementsCount += 1;
        const [modulo, codMod, nombreCorto, descripcion, stkRef, rfRef] = r.map((v) => v.trim());
        if (!modulo || !codMod || !nombreCorto || !descripcion || !stkRef || !rfRef) {
          errors.push(`[REQ-003] requerimientos_sistema.csv línea ${lineNo}: contiene campos vacíos obligatorios.`);
        }
        if (stkRef && validStakeholderKeys.size > 0) {
          const refs = stkRef.split(/[;|]/).map((s) => s.trim()).filter(Boolean);
          for (const ref of refs) {
            if (!validStakeholderKeys.has(ref)) {
              errors.push(`[REQ-004] requerimientos_sistema.csv línea ${lineNo}: Stakeholder_Vinculado "${ref}" no existe en stakeholders.csv.`);
            }
          }
        }
        if (TECH_JARGON_RE.test(descripcion) || TECH_JARGON_RE.test(nombreCorto)) {
          errors.push(`[REQ-005] requerimientos_sistema.csv línea ${lineNo}: redacción contiene jerga técnica prohibida (usar lenguaje coloquial ISO 29148 / BABOK v3).`);
        }
        if (rfRef && !/\bRF-[A-Z0-9_-]+\b/i.test(rfRef)) {
          errors.push(`[REQ-006] requerimientos_sistema.csv línea ${lineNo}: Trazabilidad_RF "${rfRef}" no referencia ningún código RF-... válido.`);
        }
      }
    }
  }

  const passed = errors.length === 0;
  const result = {
    dir: outDir,
    passed,
    stakeholdersCount,
    requirementsCount,
    errors,
    warnings,
  };

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`🔎 Verificación Requerimientos CSV — ${outDir}`);
    console.log(`  Stakeholders: ${stakeholdersCount} · Requerimientos: ${requirementsCount}`);
    for (const e of errors) console.log(`  ❌ ${e}`);
    for (const w of warnings) console.log(`  ⚠️  ${w}`);
    if (passed) console.log('  ✅ Ambos CSV cumplen RFC 4180, integridad referencial, trazabilidad RF y lenguaje coloquial.');
  }

  if (opts.strict && !passed) process.exit(1);
}

function printHelp() {
  console.log('Uso: node req-csv-cli.mjs <escanear|iniciar|verificar> [opciones]');
  console.log('  escanear  [--dir <ruta>] [--out <subruta>] [--json]            Audita docs/ y extrae códigos RF/CU');
  console.log('  iniciar   [--dir <ruta>] [--out <subruta>] [--force]           Crea stakeholders.csv y requerimientos_sistema.csv base');
  console.log('  verificar [--dir <ruta>] [--out <subruta>] [--strict] [--json] Valida RFC 4180, FK, lenguaje coloquial y trazabilidad RF');
}

const opts = parseArgs(process.argv);
if (opts.cmd === 'scan' || opts.cmd === 'escanear') cmdScan(opts);
else if (opts.cmd === 'init' || opts.cmd === 'iniciar') cmdInit(opts);
else if (opts.cmd === 'verify' || opts.cmd === 'verificar') cmdVerify(opts);
else printHelp();
