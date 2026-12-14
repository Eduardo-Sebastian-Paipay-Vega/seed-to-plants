#!/usr/bin/env node
/**
 * generador-requerimientos-csv — Motor Institucional de Catálogo de Requerimientos (3 Hojas CSV RFC 4180, 0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   escanear   | scan   [--dir <ruta>] [--out <subruta>] [--json]
 *   iniciar    | init   [--dir <ruta>] [--out <subruta>] [--cod-proy <COD>] [--proyecto "<Nombre>"] [--tipo-proy "<Tipo>"] [--sistema "<Sis>"] [--canal <INI>] [--analista <INI>] [--force]
 *   verificar  | verify [--dir <ruta>] [--out <subruta>] [--file <csv>] [--strict] [--json]
 *   consolidar | merge  [--dir <ruta>] [--out <subruta>] [--file <salida.csv>]
 *   dividir    | split  --file <consolidado.csv> [--dir <ruta>] [--out <subruta>]
 */

import fs from 'node:fs';
import path from 'node:path';

const IGNORE_DIRS = new Set([
  'node_modules', '.git', '.next', '.nuxt', 'dist', 'build', 'coverage',
  '.claude', 'external', '__pycache__', '.venv', 'venv',
]);

export const FILE_INFO = '01_informacion_adicional.csv';
export const FILE_CATALOG = '02_catalogo_requerimientos.csv';
export const FILE_ACCEPTANCE = '03_criterios_aceptacion.csv';
export const FILE_CONSOLIDATED = 'catalogo_completo_requerimientos.csv';

const DEFAULT_REQ_TYPES = [
  'Ap.Web:Formulario',
  'Ap.Web:Kiosco',
  'Reporte:BI',
  'Reporte:PDF',
  'Reporte:Excel',
  'BD:Configuración',
  'BD:Job',
  'Seguridad:Transversal',
  'API:Integración',
  'Calidad:Transversal',
];

const DEFAULT_ISO25010_MODULES = [
  ['RN1', 'Eficiencia de desempeño (ISO 25010)', 'Aprobado', 'No Funcional'],
  ['RN2', 'Seguridad (ISO 25010)', 'Aprobado', 'No Funcional'],
  ['RN3', 'Fiabilidad (ISO 25010)', 'Aprobado', 'No Funcional'],
  ['RN4', 'Usabilidad (ISO 25010)', 'Aprobado', 'No Funcional'],
  ['RN5', 'Mantenibilidad (ISO 25010)', 'Aprobado', 'No Funcional'],
  ['RN6', 'Portabilidad y compatibilidad (ISO 25010)', 'Aprobado', 'No Funcional'],
];

const VALID_STATES = new Set(['Aprobado', 'Propuesto', 'Postergado']);

function parseArgs(argv) {
  const opts = {
    cmd: '',
    dir: process.cwd(),
    out: path.join('docs', 'requerimientos'),
    file: '',
    codProy: '',
    proyecto: '',
    tipoProy: 'Desarrollo Estándar',
    sistema: '',
    canal: 'CA',
    analista: 'AN',
    json: false,
    strict: false,
    force: false,
  };
  const raw = argv.slice(2);
  if (raw.length > 0 && !raw[0].startsWith('-')) opts.cmd = raw.shift().toLowerCase();
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    if (a === '--dir' && raw[i + 1]) opts.dir = path.resolve(raw[++i]);
    else if (a === '--out' && raw[i + 1]) opts.out = raw[++i];
    else if (a === '--file' && raw[i + 1]) opts.file = raw[++i];
    else if (a === '--cod-proy' && raw[i + 1]) opts.codProy = raw[++i];
    else if ((a === '--proyecto' || a === '--project') && raw[i + 1]) opts.proyecto = raw[++i];
    else if (a === '--tipo-proy' && raw[i + 1]) opts.tipoProy = raw[++i];
    else if (a === '--sistema' && raw[i + 1]) opts.sistema = raw[++i];
    else if (a === '--canal' && raw[i + 1]) opts.canal = raw[++i];
    else if (a === '--analista' && raw[i + 1]) opts.analista = raw[++i];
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

function detectProjectMeta(rootDir) {
  let name = path.basename(rootDir) || 'Sistema Web';
  const scopeFile = path.join(rootDir, 'docs', 'requirements', '01-business', 'scope-constraints.json');
  if (fs.existsSync(scopeFile)) {
    try {
      const sc = JSON.parse(fs.readFileSync(scopeFile, 'utf8'));
      if (sc.project) name = sc.project;
    } catch { /* ignorar */ }
  } else {
    const pkgFile = path.join(rootDir, 'package.json');
    if (fs.existsSync(pkgFile)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
        if (pkg.name) name = pkg.name;
      } catch { /* ignorar */ }
    }
  }
  return { name };
}

function scanDocs(rootDir, outSubdir) {
  const mdFiles = walkMarkdown(rootDir);
  const rfSet = new Set();
  const rnfSet = new Set();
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
    const rnfs = text.match(/\bRNF-[A-Z0-9_-]+\b/gi) || [];
    for (const r of rnfs) rnfSet.add(r.toUpperCase());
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
    rnfCodes: [...rnfSet].sort(),
    cuCodes: [...cuSet].sort(),
    hasOutOfScopeSection: hasOutOfScope,
    infoAdicionalExists: fs.existsSync(path.join(outDir, FILE_INFO)),
    catalogoExists: fs.existsSync(path.join(outDir, FILE_CATALOG)),
    criteriosExists: fs.existsSync(path.join(outDir, FILE_ACCEPTANCE)),
    consolidadoExists: fs.existsSync(path.join(outDir, FILE_CONSOLIDATED)),
  };
}

export function csvEscape(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function rowsToCsv(rows) {
  return rows.map((r) => r.map(csvEscape).join(',')).join('\n') + '\n';
}

export function parseCsvRfc4180(rawText) {
  const text = String(rawText ?? '').replace(/^\uFEFF/, '');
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
  // Eliminar únicamente líneas totalmente vacías sin comas (trailing newline)
  const cleanRows = rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
  return { error: null, rows: cleanRows };
}

function normSpace(s) {
  return String(s ?? '').replace(/\s+/g, ' ').trim();
}

function padRow(arr, len) {
  const out = new Array(len).fill('');
  for (let i = 0; i < Math.min(arr.length, len); i++) out[i] = String(arr[i] ?? '');
  return out;
}

export function splitConsolidatedRows(allRows) {
  let idxInfo = -1;
  let idxCat = -1;
  let idxCrit = -1;

  for (let i = 0; i < allRows.length; i++) {
    const c0 = normSpace(allRows[i][0]);
    if (idxInfo < 0 && /^Informaci[oó]n adicional$/i.test(c0)) idxInfo = i;
    else if (idxCat < 0 && /^CAT[AÁ]LOGO DE REQUERIMIENTOS$/i.test(c0)) idxCat = i;
    else if (idxCrit < 0 && /^CRITERIOS DE ACEPTACI[OÓ]N DE REQUERIM/i.test(c0)) idxCrit = i;
  }

  if (idxInfo < 0 || idxCat < 0 || idxCrit < 0) {
    return {
      error: 'El archivo consolidado no contiene las 3 hojas esperadas ("Información adicional", "CATALOGO DE REQUERIMIENTOS", "CRITERIOS DE ACEPTACIÓN DE REQUERIMENTOS").',
      infoRows: [],
      catalogRows: [],
      acceptanceRows: [],
    };
  }
  if (!(idxInfo < idxCat && idxCat < idxCrit)) {
    return {
      error: 'Orden de hojas inválido en archivo consolidado. Debe ser: Información adicional -> CATALOGO DE REQUERIMIENTOS -> CRITERIOS DE ACEPTACIÓN.',
      infoRows: [],
      catalogRows: [],
      acceptanceRows: [],
    };
  }

  return {
    error: null,
    infoRows: allRows.slice(idxInfo, idxCat),
    catalogRows: allRows.slice(idxCat, idxCrit),
    acceptanceRows: allRows.slice(idxCrit),
  };
}

function buildInitialSheets({ codProy, projectName, tipoProy, sistema, canalIni, analistaIni, rfCodes, rnfCodes }) {
  const today = new Date().toISOString().slice(0, 10);
  const sysName = sistema || `Plataforma ${projectName}`;
  const mod1Name = 'Acceso y Seguridad';

  // --- HOJA 1: 01_informacion_adicional.csv (27 columnas) ---
  const infoRows = [];
  infoRows.push(padRow(['Información adicional'], 27));
  infoRows.push(padRow([
    '', '', '', '', '', '', '', '', '', '', 'Sistemas Relacionados', '', 'Módulos',
  ], 27));
  infoRows.push(padRow([
    'Area', '', '', 'Canal Autorizado', '', '', '', 'Analistas', '', '', '', '', 'R+Código del Módulo', '', '', '', '', '', '', 'Criterios',
  ], 27));
  infoRows.push(padRow([
    'Nombre', 'Iniciales', '', 'Nombre y apellidos', 'Iniciales', 'Area', '', 'Nombre y apellidos', 'Iniciales', '', 'Descripción', '', '', 'Descripción', '', 'Estado Req.', 'Funcional/No Funcional', 'Tipo_Requerimiento', '',
    'Prioridad', '', 'Dificultad', '', 'Visibilidad', '', 'Riesgo', '',
  ], 27));

  const areas = [
    ['Dirección / Gerencia', 'DIR'],
    ['Operaciones / Coordinación', 'OPE'],
    ['Equipo de Desarrollo', 'EDS'],
  ];
  const canales = [
    ['Responsable del Producto (Canal Autorizado)', canalIni, 'Dirección / Gerencia'],
  ];
  const analistas = [
    ['Analista Principal de Requisitos', analistaIni],
  ];
  const sistemasRel = [
    'Servicio de correo institucional (SMTP)',
  ];
  const modulos = [
    ['R1', `Módulo 1: ${mod1Name} (M1)`, 'Aprobado', 'Funcional'],
    ...DEFAULT_ISO25010_MODULES,
  ];
  const criteriosRows = [
    ['Alta', 'A', 'Alta', 'A', 'Visible', 'V', 'Alto', 'A'],
    ['Media', 'M', 'Media', 'M', 'Oculto', 'O', 'Medio', 'M'],
    ['Baja', 'B', 'Baja', 'B', '', '', 'Bajo', 'B'],
  ];

  const maxDataRows = Math.max(areas.length, canales.length, analistas.length, sistemasRel.length, modulos.length, DEFAULT_REQ_TYPES.length, criteriosRows.length);
  for (let i = 0; i < maxDataRows; i++) {
    const r = new Array(27).fill('');
    if (areas[i]) {
      r[0] = areas[i][0];
      r[1] = areas[i][1];
    }
    if (canales[i]) {
      r[3] = canales[i][0];
      r[4] = canales[i][1];
      r[5] = canales[i][2];
    }
    if (analistas[i]) {
      r[7] = analistas[i][0];
      r[8] = analistas[i][1];
    }
    if (sistemasRel[i]) r[10] = sistemasRel[i];
    if (modulos[i]) {
      r[12] = modulos[i][0];
      r[13] = modulos[i][1];
      r[15] = modulos[i][2];
      r[16] = modulos[i][3];
    }
    if (DEFAULT_REQ_TYPES[i]) r[17] = DEFAULT_REQ_TYPES[i];
    if (criteriosRows[i]) {
      for (let c = 0; c < 8; c++) r[19 + c] = criteriosRows[i][c];
    }
    infoRows.push(r);
  }

  // --- HOJA 2: 02_catalogo_requerimientos.csv (18 columnas) ---
  const rfList = rfCodes.length > 0 ? rfCodes.slice(0, 5) : ['RF-01'];
  const rnfList = rnfCodes.length > 0 ? rnfCodes.slice(0, 2) : ['RNF-01'];
  const totalCount = rfList.length + rnfList.length;

  const catRows = [];
  catRows.push(padRow(['CATALOGO DE REQUERIMIENTOS'], 18));
  catRows.push(padRow([], 18));
  catRows.push(padRow([], 18));
  catRows.push(padRow([], 18));
  catRows.push(padRow(['Información General:'], 18));
  catRows.push(padRow(['Cód.Proy.', '', '', codProy, 'Cant.Reqs.', 'Tipo Proyecto'], 18));
  catRows.push(padRow(['Nombre:', '', '', projectName, String(totalCount), tipoProy], 18));
  catRows.push(padRow([
    'Objetivo del Proy.:', '', '',
    `Digitalizar y estandarizar los procesos operativos de ${projectName} con trazabilidad verificable y control de acceso seguro.`,
  ], 18));
  catRows.push(padRow([], 18));

  const catHdr1 = [
    'Correlat.Req.', 'Cód.Req.', '', 'Requerimiento', 'Canal Autoriz. (iniciales)', 'Fecha', 'Analista (iniciales)',
    'Atributos', '', '', '', '',
    'Obs./Recomendaciones del Equipo de Proyecto (EP) o Canal Autorizado (CA).                                         Nota: Identificar con OEP:Obs.EP;                   OCA: Obs CA; REP: Recom.EP o RCA: Recom.CA.',
    'Estado', 'Sistema(s)', 'Módulo(s)', 'Tipo Req.', 'Funcional o No Funcional',
  ];
  const catHdr2 = [
    'Correlativo', 'R+Cód.Módulo', 'N°Req-Módulo', '', '', '', '',
    'Prioridad', 'Dificultad', 'Visibilidad', 'Riesgo', 'Dependencia',
    '', '', '', '', '', '',
  ];

  catRows.push(catHdr1);
  catRows.push(catHdr2);
  catRows.push(padRow(['', '', 'FUNCIONALES'], 18));
  catRows.push(padRow(['', 'R1', '', `Módulo 1: ${mod1Name} (M1)`], 18));

  rfList.forEach((rfId, idx) => {
    const num = idx + 1;
    const cuId = `CU-SEG-${String(num).padStart(2, '0')}`;
    const huId = `HU-${String(num).padStart(2, '0')}`;
    catRows.push([
      String(num),
      'R1',
      String(num),
      `${rfId} · Operación Trazable del Módulo ${mod1Name} (${num}). El sistema deberá ejecutar y validar la operación solicitada por el usuario autorizado garantizando integridad de datos y registro de auditoría.`,
      canalIni,
      today,
      analistaIni,
      'Alta',
      'Media',
      'Visible',
      'Medio',
      'RN-SEG-01',
      `OEP: avance Pendiente al ${today} · ${cuId} · ${huId} (propuesta) · Pruebas: sin prueba automatizada; crear CP manual`,
      'Aprobado',
      sysName,
      mod1Name,
      'Seguridad:Transversal',
      'Funcional',
    ]);
  });

  catRows.push(padRow([], 18));
  catRows.push(catHdr1.map((h, i) => (i === 17 ? 'Funcional  o No Funcional' : h)));
  catRows.push(catHdr2);
  catRows.push(padRow(['', '', 'NO FUNCIONALES'], 18));
  catRows.push(padRow(['', 'RN1', '', 'Eficiencia de desempeño (ISO 25010)'], 18));

  rnfList.forEach((rnfId, idx) => {
    const num = idx + 1;
    catRows.push([
      String(num),
      'RN1',
      String(num),
      `${rnfId} · El sistema deberá responder las operaciones de consulta y registro en menos de 1,5 s en una red estándar.`,
      canalIni,
      today,
      analistaIni,
      'Alta',
      'Media',
      'Oculto',
      'Medio',
      rfList[0] || 'RF-01',
      'OEP: método de verificación: Prueba de carga y medición en navegador. Métrica: por medir.',
      'Propuesto',
      sysName,
      'Eficiencia de desempeño',
      'Calidad:Transversal',
      'No Funcional',
    ]);
  });

  // --- HOJA 3: 03_criterios_aceptacion.csv (8 columnas) ---
  const accRows = [];
  accRows.push(padRow(['CRITERIOS DE ACEPTACIÓN DE REQUERIMENTOS'], 8));
  accRows.push(padRow([], 8));
  accRows.push(padRow(['Nº', 'Criterios de aceptación generales (aplican a todo requerimiento del sistema)', '', 'Aplica a', 'Cómo se verifica', 'Responsable'], 8));

  const generalCriteria = [
    ['1', 'Todo requerimiento debe estar vinculado a una necesidad operativa real identificada con la entidad solicitante.', 'Todos (RF y RNF)', 'Matriz de trazabilidad', canalIni],
    ['2', 'Todo requerimiento debe estar redactado como enunciado verificable ("El sistema deberá…") y tener al menos un criterio Dado / Cuando / Entonces.', 'Todos (RF y RNF)', 'Revisión del catálogo y criterios', 'Analista'],
    ['3', 'Todo requerimiento debe ser aprobado por el Canal Autorizado antes de pasar a desarrollo.', 'Todos (RF y RNF)', 'Estado "Aprobado" en el catálogo', canalIni],
    ['4', 'La implementación debe respetar las reglas de control de acceso por rol (RBAC) y protección de datos.', 'RF de Seguridad y RNF', 'Pruebas de roles y permisos', analistaIni],
    ['5', 'Todo requerimiento funcional debe contar con al menos un caso de prueba para éxito y otro para fallo.', 'RF', 'Columna "Prueba que lo cubre"', 'Analista'],
  ];
  for (const gc of generalCriteria) {
    accRows.push([gc[0], gc[1], '', gc[2], gc[3], gc[4], '', '']);
  }

  accRows.push(padRow([], 8));
  accRows.push(padRow(['CRITERIOS DE ACEPTACIÓN POR REQUISITO FUNCIONAL (formato Dado / Cuando / Entonces)'], 8));
  accRows.push(['Nº', 'Requisito funcional', 'Criterio de éxito (Dado / Cuando / Entonces)', 'Caso de fallo (Dado / Cuando / Entonces)', 'Prueba que lo cubre', 'Responsable validador (usuario)', 'Verifica (EP)', 'Estado']);

  rfList.forEach((rfId, idx) => {
    const num = idx + 1;
    accRows.push([
      String(num),
      `${rfId} · Operación Trazable del Módulo ${mod1Name} (${num})`,
      'Dado un usuario autenticado con permisos vigentes y datos válidos, cuando ejecuta la operación en la plataforma, entonces el sistema persiste el registro y muestra confirmación trazable.',
      'Dado un usuario sin permisos o con datos obligatorios incompletos, cuando intenta ejecutar la operación, entonces el sistema rechaza la acción con un aviso claro y no altera los datos.',
      'CP manual pendiente (por crear)',
      'Usuario Validador',
      analistaIni,
      'Aprobado',
    ]);
  });

  return { infoRows, catalogRows: catRows, acceptanceRows: accRows };
}

function validateSheets(infoRows, catalogRows, acceptanceRows) {
  const errors = [];
  const warnings = [];

  // REQ-002: Geometría exacta de columnas (27, 18, 8)
  if (!infoRows.length) errors.push('[REQ-002] Hoja 1 (01_informacion_adicional.csv) está vacía.');
  if (!catalogRows.length) errors.push('[REQ-002] Hoja 2 (02_catalogo_requerimientos.csv) está vacía.');
  if (!acceptanceRows.length) errors.push('[REQ-002] Hoja 3 (03_criterios_aceptacion.csv) está vacía.');

  infoRows.forEach((r, idx) => {
    if (r.length !== 27) errors.push(`[REQ-002] Hoja 1 fila ${idx + 1}: se esperan 27 columnas, encontradas ${r.length}.`);
  });
  catalogRows.forEach((r, idx) => {
    if (r.length !== 18) errors.push(`[REQ-002] Hoja 2 fila ${idx + 1}: se esperan 18 columnas, encontradas ${r.length}.`);
  });
  acceptanceRows.forEach((r, idx) => {
    if (r.length !== 8) errors.push(`[REQ-002] Hoja 3 fila ${idx + 1}: se esperan 8 columnas, encontradas ${r.length}.`);
  });

  // REQ-003: Catálogos maestros en Hoja 1
  const infoHdrIdx = infoRows.findIndex((r) => normSpace(r[0]) === 'Nombre' && normSpace(r[1]) === 'Iniciales');
  if (infoHdrIdx < 0) {
    errors.push('[REQ-002] Hoja 1: falta fila de encabezados ("Nombre,Iniciales,...,Tipo_Requerimiento,...,Prioridad,...").');
  }

  const areasSet = new Set();
  const canalSet = new Set();
  const analistaSet = new Set();
  const modulosMap = new Map(); // R1 -> { desc, estado, fnType }
  const tipoReqSet = new Set();
  const prioridadesSet = new Set();
  const dificultadesSet = new Set();
  const visibilidadesSet = new Set();
  const riesgosSet = new Set();

  if (infoHdrIdx >= 0) {
    for (let i = infoHdrIdx + 1; i < infoRows.length; i++) {
      const r = infoRows[i];
      if (r.length < 27) continue;
      const areaNom = normSpace(r[0]);
      const areaIni = normSpace(r[1]);
      if (areaNom) areasSet.add(areaNom);
      if (areaIni) areasSet.add(areaIni);

      const canalNom = normSpace(r[3]);
      const canalIni = normSpace(r[4]);
      const canalArea = normSpace(r[5]);
      if (canalNom && !canalIni) errors.push(`[REQ-003] Hoja 1 fila ${i + 1}: Canal Autorizado "${canalNom}" sin iniciales.`);
      if (canalIni) canalSet.add(canalIni);
      if (canalArea && areasSet.size > 0 && !areasSet.has(canalArea)) {
        warnings.push(`[REQ-003] Hoja 1 fila ${i + 1}: área de Canal Autorizado "${canalArea}" no figura arriba en tabla Area.`);
      }

      const anNom = normSpace(r[7]);
      const anIni = normSpace(r[8]);
      if (anNom && !anIni) errors.push(`[REQ-003] Hoja 1 fila ${i + 1}: Analista "${anNom}" sin iniciales.`);
      if (anIni) analistaSet.add(anIni);

      const modCode = normSpace(r[12]);
      const modDesc = normSpace(r[13]);
      const modEstado = normSpace(r[15]);
      const modFn = normSpace(r[16]);
      if (modCode) {
        if (!/^(R|RN)\d+$/i.test(modCode)) {
          errors.push(`[REQ-003] Hoja 1 fila ${i + 1}: código de módulo inválido "${modCode}" (esperado R<N> o RN<N>).`);
        }
        if (modulosMap.has(modCode.toUpperCase())) {
          errors.push(`[REQ-003] Hoja 1 fila ${i + 1}: código de módulo duplicado "${modCode}".`);
        }
        modulosMap.set(modCode.toUpperCase(), { desc: modDesc, estado: modEstado, fnType: modFn });
      }

      const tReq = normSpace(r[17]);
      if (tReq) tipoReqSet.add(tReq);

      const p = normSpace(r[19]);
      const d = normSpace(r[21]);
      const v = normSpace(r[23]);
      const rg = normSpace(r[25]);
      if (p) prioridadesSet.add(p);
      if (d) dificultadesSet.add(d);
      if (v) visibilidadesSet.add(v);
      if (rg) riesgosSet.add(rg);
    }

    if (canalSet.size === 0) errors.push('[REQ-003] Hoja 1: debe declarar al menos 1 Canal Autorizado con iniciales.');
    if (analistaSet.size === 0) errors.push('[REQ-003] Hoja 1: debe declarar al menos 1 Analista con iniciales.');
    if (modulosMap.size === 0) errors.push('[REQ-003] Hoja 1: debe declarar los módulos R1.. y RN1..RN6.');
    if (tipoReqSet.size === 0) errors.push('[REQ-003] Hoja 1: debe declarar la lista de Tipo_Requerimiento.');
  }

  // REQ-004: Información General de Hoja 2
  let codProy = '';
  let projNombre = '';
  let cantReqsRaw = '';
  let tipoProyecto = '';
  let objProy = '';

  for (let i = 0; i < Math.min(15, catalogRows.length); i++) {
    const r = catalogRows[i];
    if (r.length < 6) continue;
    const c0 = normSpace(r[0]);
    if (/^C[oó]d\.?\s*Proy\.?$/i.test(c0)) {
      codProy = normSpace(r[3]);
    } else if (/^Nombre:?$/i.test(c0)) {
      projNombre = normSpace(r[3]);
      cantReqsRaw = normSpace(r[4]);
      tipoProyecto = normSpace(r[5]);
    } else if (/^Objetivo del Proy\.?:?$/i.test(c0)) {
      objProy = normSpace(r[3]);
    }
  }
  if (!codProy) errors.push('[REQ-004] Hoja 2: falta Cód.Proy. en Información General.');
  if (!projNombre) errors.push('[REQ-004] Hoja 2: falta Nombre del proyecto en Información General.');
  if (!objProy) errors.push('[REQ-004] Hoja 2: falta Objetivo del Proy. en Información General.');
  if (!tipoProyecto) errors.push('[REQ-004] Hoja 2: falta Tipo Proyecto en Información General.');
  const cantReqsDecl = Number(cantReqsRaw);
  if (!cantReqsRaw || Number.isNaN(cantReqsDecl) || cantReqsDecl <= 0) {
    errors.push(`[REQ-004] Hoja 2: Cant.Reqs. inválido ("${cantReqsRaw}").`);
  }

  // REQ-005, REQ-006, REQ-007: Recorrido de FUNCIONALES y NO FUNCIONALES en Hoja 2
  let section = ''; // 'RF' | 'RNF'
  let currentModCode = '';
  let expectedCorrRf = 0;
  let expectedCorrRnf = 0;
  let expectedModNum = 0;
  const rfList = [];
  const rnfList = [];
  const seenReqIds = new Set();

  for (let i = 0; i < catalogRows.length; i++) {
    const r = catalogRows[i];
    if (r.length < 18) continue;
    const c0 = normSpace(r[0]);
    const c1 = normSpace(r[1]);
    const c2 = normSpace(r[2]);
    const c3 = normSpace(r[3]);
    const lineNo = i + 1;

    if (!c0 && !c1 && c2 === 'FUNCIONALES') {
      section = 'RF';
      currentModCode = '';
      continue;
    }
    if (!c0 && !c1 && c2 === 'NO FUNCIONALES') {
      section = 'RNF';
      currentModCode = '';
      continue;
    }
    // Cabeceras repetidas
    if (/^Correlat\.Req\.$/i.test(c0) || /^Correlativo$/i.test(c0)) continue;

    // Sub-encabezado de módulo: ,R1,,Módulo 1: ... o ,RN1,,Eficiencia ...
    if (!c0 && /^(R|RN)\d+$/i.test(c1) && !c2 && c3) {
      currentModCode = c1.toUpperCase();
      expectedModNum = 0;
      if (modulosMap.size > 0 && !modulosMap.has(currentModCode)) {
        errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: sub-encabezado de módulo "${currentModCode}" no existe en Hoja 1.`);
      }
      continue;
    }

    if (!section) continue;
    if (!c0 && !c1 && !c2 && !c3) continue;

    // Fila de requerimiento
    const corr = Number(c0);
    const modCol = c1.toUpperCase();
    const modNum = Number(c2);
    const reqText = normSpace(c3);
    const canal = normSpace(r[4]);
    const fecha = normSpace(r[5]);
    const analista = normSpace(r[6]);
    const prio = normSpace(r[7]);
    const dif = normSpace(r[8]);
    const vis = normSpace(r[9]);
    const ries = normSpace(r[10]);
    const dep = normSpace(r[11]);
    const obs = normSpace(r[12]);
    const estado = normSpace(r[13]);
    const sistema = normSpace(r[14]);
    const moduloNom = normSpace(r[15]);
    const tipoReq = normSpace(r[16]);
    const fnFlag = normSpace(r[17]);

    if (section === 'RF') {
      expectedCorrRf += 1;
      if (corr !== expectedCorrRf) {
        errors.push(`[REQ-005] Hoja 2 fila ${lineNo}: Correlativo RF esperado ${expectedCorrRf}, encontrado "${c0}".`);
      }
      if (fnFlag !== 'Funcional') {
        errors.push(`[REQ-005] Hoja 2 fila ${lineNo}: col 18 debe ser "Funcional" (encontrado "${fnFlag}").`);
      }
      const mRf = reqText.match(/^(RF-\d+)\s*·\s*([^.]+)\.\s*El sistema deber[aá]\s+(.+)/i);
      if (!mRf) {
        errors.push(`[REQ-007] Hoja 2 fila ${lineNo}: RF debe seguir el formato "RF-XX · <Título>. El sistema deberá ...".`);
      } else {
        const rfId = mRf[1].toUpperCase();
        if (seenReqIds.has(rfId)) errors.push(`[REQ-005] Hoja 2 fila ${lineNo}: código duplicado ${rfId}.`);
        seenReqIds.add(rfId);
        rfList.push({ rfId, corr, analista, estado, lineNo });
      }
    } else if (section === 'RNF') {
      expectedCorrRnf += 1;
      if (corr !== expectedCorrRnf) {
        errors.push(`[REQ-005] Hoja 2 fila ${lineNo}: Correlativo RNF esperado ${expectedCorrRnf}, encontrado "${c0}".`);
      }
      if (fnFlag !== 'No Funcional') {
        errors.push(`[REQ-005] Hoja 2 fila ${lineNo}: col 18 debe ser "No Funcional" (encontrado "${fnFlag}").`);
      }
      const mRnf = reqText.match(/^(RNF-\d+)\s*·\s*.+\sdeber[aá](?:\s|$|[.,;:])/i);
      if (!mRnf) {
        errors.push(`[REQ-007] Hoja 2 fila ${lineNo}: RNF debe seguir el formato "RNF-XX · ... deberá ...".`);
      } else {
        const rnfId = mRnf[1].toUpperCase();
        if (seenReqIds.has(rnfId)) errors.push(`[REQ-005] Hoja 2 fila ${lineNo}: código duplicado ${rnfId}.`);
        seenReqIds.add(rnfId);
        rnfList.push({ rnfId, corr, lineNo });
      }
    }

    expectedModNum += 1;
    if (modNum !== expectedModNum) {
      errors.push(`[REQ-005] Hoja 2 fila ${lineNo}: N°Req-Módulo esperado ${expectedModNum} en bloque ${currentModCode || '?'}, encontrado "${c2}".`);
    }
    if (currentModCode && modCol !== currentModCode) {
      errors.push(`[REQ-005] Hoja 2 fila ${lineNo}: R+Cód.Módulo "${modCol}" no coincide con el bloque activo "${currentModCode}".`);
    }

    if (modulosMap.size > 0 && !modulosMap.has(modCol)) {
      errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: R+Cód.Módulo "${modCol}" no existe en Hoja 1.`);
    }
    if (canalSet.size > 0 && !canalSet.has(canal)) {
      errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: Canal Autoriz. "${canal}" no existe en Hoja 1.`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: Fecha "${fecha}" debe usar formato YYYY-MM-DD.`);
    }
    if (analistaSet.size > 0 && !analistaSet.has(analista)) {
      errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: Analista "${analista}" no existe en Hoja 1.`);
    }
    if (prioridadesSet.size > 0 && !prioridadesSet.has(prio)) {
      errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: Prioridad "${prio}" no existe en Hoja 1.`);
    }
    if (dificultadesSet.size > 0 && !dificultadesSet.has(dif)) {
      errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: Dificultad "${dif}" no existe en Hoja 1.`);
    }
    if (visibilidadesSet.size > 0 && !visibilidadesSet.has(vis)) {
      errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: Visibilidad "${vis}" no existe en Hoja 1.`);
    }
    if (riesgosSet.size > 0 && !riesgosSet.has(ries)) {
      errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: Riesgo "${ries}" no existe en Hoja 1.`);
    }
    if (tipoReqSet.size > 0 && !tipoReqSet.has(tipoReq)) {
      errors.push(`[REQ-006] Hoja 2 fila ${lineNo}: Tipo Req. "${tipoReq}" no existe en Hoja 1.`);
    }

    if (!dep) errors.push(`[REQ-007] Hoja 2 fila ${lineNo}: Dependencia vacía.`);
    if (!/(?:^|\s)(OEP|OCA|REP|RCA):/.test(obs)) {
      errors.push(`[REQ-007] Hoja 2 fila ${lineNo}: Obs./Recomendaciones debe incluir prefijo OEP:, OCA:, REP: o RCA:.`);
    }
    if (!VALID_STATES.has(estado)) {
      errors.push(`[REQ-007] Hoja 2 fila ${lineNo}: Estado "${estado}" inválido (permitidos: Aprobado, Propuesto, Postergado).`);
    }
    if (!sistema) errors.push(`[REQ-007] Hoja 2 fila ${lineNo}: Sistema(s) vacío.`);
    if (!moduloNom) errors.push(`[REQ-007] Hoja 2 fila ${lineNo}: Módulo(s) vacío.`);
  }

  const totalParsed = rfList.length + rnfList.length;
  if (!Number.isNaN(cantReqsDecl) && cantReqsDecl > 0 && cantReqsDecl !== totalParsed) {
    errors.push(`[REQ-004] Hoja 2: Cant.Reqs. declara ${cantReqsDecl}, pero existen ${totalParsed} requerimientos (${rfList.length} RF + ${rnfList.length} RNF).`);
  }

  // REQ-008, REQ-009, REQ-010: Hoja 3 (Criterios generales + Criterios BDD por RF)
  let genHdrIdx = -1;
  let bddHdrIdx = -1;
  for (let i = 0; i < acceptanceRows.length; i++) {
    const r = acceptanceRows[i];
    if (r.length < 8) continue;
    const c0 = normSpace(r[0]);
    const c1 = normSpace(r[1]);
    if (genHdrIdx < 0 && /^N[º°]$/i.test(c0) && /^Criterios de aceptaci[oó]n generales/i.test(c1)) {
      genHdrIdx = i;
    }
    if (bddHdrIdx < 0 && /^N[º°]$/i.test(c0) && /^Requisito funcional$/i.test(c1)) {
      bddHdrIdx = i;
    }
  }

  if (genHdrIdx < 0) {
    errors.push('[REQ-008] Hoja 3: falta cabecera de Criterios de aceptación generales.');
  } else {
    let genCount = 0;
    const endGen = bddHdrIdx > genHdrIdx ? bddHdrIdx : acceptanceRows.length;
    for (let i = genHdrIdx + 1; i < endGen; i++) {
      const r = acceptanceRows[i];
      const c0 = normSpace(r[0]);
      const c1 = normSpace(r[1]);
      if (!c0 && !c1) continue;
      if (/^CRITERIOS DE ACEPTACI/i.test(c0)) break;
      genCount += 1;
      if (Number(c0) !== genCount) {
        errors.push(`[REQ-008] Hoja 3 fila ${i + 1}: correlativo de criterio general esperado ${genCount}, encontrado "${c0}".`);
      }
      if (!c1 || !normSpace(r[3]) || !normSpace(r[4]) || !normSpace(r[5])) {
        errors.push(`[REQ-008] Hoja 3 fila ${i + 1}: criterio general incompleto (Criterio, Aplica a, Cómo se verifica o Responsable).`);
      }
    }
    if (genCount === 0) errors.push('[REQ-008] Hoja 3: debe incluir al menos 1 criterio de aceptación general.');
  }

  const accRfRows = [];
  if (bddHdrIdx < 0) {
    errors.push('[REQ-009] Hoja 3: falta cabecera "Nº,Requisito funcional,Criterio de éxito (Dado / Cuando / Entonces),..."');
  } else {
    const bddRe = /\bdado\b[\s\S]+\bcuando\b[\s\S]+\bentonces\b/i;
    for (let i = bddHdrIdx + 1; i < acceptanceRows.length; i++) {
      const r = acceptanceRows[i];
      if (r.length < 8) continue;
      const c0 = normSpace(r[0]);
      const c1 = normSpace(r[1]);
      if (!c0 && !c1) continue;
      const lineNo = i + 1;
      const okBdd = normSpace(r[2]);
      const failBdd = normSpace(r[3]);
      const prueba = normSpace(r[4]);
      const validador = normSpace(r[5]);
      const verificaEp = normSpace(r[6]);
      const estado = normSpace(r[7]);

      if (!bddRe.test(okBdd)) {
        errors.push(`[REQ-009] Hoja 3 fila ${lineNo}: Criterio de éxito no contiene estructura "Dado ... cuando ... entonces ...".`);
      }
      if (!bddRe.test(failBdd)) {
        errors.push(`[REQ-009] Hoja 3 fila ${lineNo}: Caso de fallo no contiene estructura "Dado ... cuando ... entonces ...".`);
      }
      if (!prueba) errors.push(`[REQ-009] Hoja 3 fila ${lineNo}: Prueba que lo cubre vacía.`);
      if (!validador) errors.push(`[REQ-009] Hoja 3 fila ${lineNo}: Responsable validador (usuario) vacío.`);

      const mId = c1.match(/^(RF-\d+)\b/i);
      if (!mId) {
        errors.push(`[REQ-010] Hoja 3 fila ${lineNo}: Requisito funcional "${c1}" no inicia con código RF-XX.`);
      } else {
        accRfRows.push({
          num: Number(c0),
          rfId: mId[1].toUpperCase(),
          verificaEp,
          estado,
          lineNo,
        });
      }
    }
  }

  // REQ-010: Paridad 1:1 Hoja 2 <-> Hoja 3
  if (rfList.length !== accRfRows.length) {
    errors.push(`[REQ-010] Paridad Hoja 2 <-> Hoja 3 rota: Hoja 2 tiene ${rfList.length} RF, Hoja 3 tiene ${accRfRows.length} filas BDD.`);
  } else {
    for (let idx = 0; idx < rfList.length; idx++) {
      const cat = rfList[idx];
      const acc = accRfRows[idx];
      if (acc.num !== cat.corr) {
        errors.push(`[REQ-010] Hoja 3 fila ${acc.lineNo}: Nº=${acc.num} no coincide con Correlativo=${cat.corr} de Hoja 2.`);
      }
      if (acc.rfId !== cat.rfId) {
        errors.push(`[REQ-010] Hoja 3 fila ${acc.lineNo}: ${acc.rfId} no coincide en orden con ${cat.rfId} de Hoja 2.`);
      }
      if (analistaSet.size > 0 && !analistaSet.has(acc.verificaEp)) {
        errors.push(`[REQ-010] Hoja 3 fila ${acc.lineNo}: Verifica (EP) "${acc.verificaEp}" no existe en Analistas de Hoja 1.`);
      }
      if (acc.estado !== cat.estado) {
        errors.push(`[REQ-010] Hoja 3 fila ${acc.lineNo} (${acc.rfId}): Estado "${acc.estado}" difiere de Hoja 2 ("${cat.estado}").`);
      }
    }
  }

  return {
    passed: errors.length === 0,
    rfCount: rfList.length,
    rnfCount: rnfList.length,
    totalReqs: totalParsed,
    acceptanceRfCount: accRfRows.length,
    modulesCount: modulosMap.size,
    errors,
    warnings,
  };
}

function cmdScan(opts) {
  const info = scanDocs(opts.dir, opts.out);
  if (opts.json) {
    console.log(JSON.stringify(info, null, 2));
    return;
  }
  console.log(`📊 Auditoría Catálogo Institucional (3 Hojas CSV) — ${info.rootDir}`);
  console.log(`  Documentos .md:      ${info.markdownFilesCount}`);
  console.log(`  Códigos RF hallados: ${info.rfCodes.length ? info.rfCodes.join(', ') : 'Ninguno'}`);
  console.log(`  Códigos RNF:         ${info.rnfCodes.length ? info.rnfCodes.join(', ') : 'Ninguno'}`);
  console.log(`  Códigos CU hallados: ${info.cuCodes.length ? info.cuCodes.join(', ') : 'Ninguno'}`);
  console.log(`  ${FILE_INFO}: ${info.infoAdicionalExists ? 'EXISTE' : 'PENDIENTE'}`);
  console.log(`  ${FILE_CATALOG}: ${info.catalogoExists ? 'EXISTE' : 'PENDIENTE'}`);
  console.log(`  ${FILE_ACCEPTANCE}: ${info.criteriosExists ? 'EXISTE' : 'PENDIENTE'}`);
}

function cmdInit(opts) {
  const info = scanDocs(opts.dir, opts.out);
  const meta = detectProjectMeta(opts.dir);
  const projectName = opts.proyecto || meta.name;
  const codProy = opts.codProy || `PRJ-${projectName.replace(/[^A-Za-z0-9]+/g, '').slice(0, 8).toUpperCase() || 'SYS'}-2026`;

  fs.mkdirSync(info.outDir, { recursive: true });
  const { infoRows, catalogRows, acceptanceRows } = buildInitialSheets({
    codProy,
    projectName,
    tipoProy: opts.tipoProy,
    sistema: opts.sistema,
    canalIni: opts.canal,
    analistaIni: opts.analista,
    rfCodes: info.rfCodes,
    rnfCodes: info.rnfCodes,
  });

  const p1 = path.join(info.outDir, FILE_INFO);
  const p2 = path.join(info.outDir, FILE_CATALOG);
  const p3 = path.join(info.outDir, FILE_ACCEPTANCE);
  const pAll = path.join(info.outDir, FILE_CONSOLIDATED);

  if (!fs.existsSync(p1) || opts.force) fs.writeFileSync(p1, rowsToCsv(infoRows), 'utf8');
  if (!fs.existsSync(p2) || opts.force) fs.writeFileSync(p2, rowsToCsv(catalogRows), 'utf8');
  if (!fs.existsSync(p3) || opts.force) fs.writeFileSync(p3, rowsToCsv(acceptanceRows), 'utf8');
  if (!fs.existsSync(pAll) || opts.force) {
    fs.writeFileSync(pAll, rowsToCsv([...infoRows, ...catalogRows, ...acceptanceRows]), 'utf8');
  }

  console.log(`✅ Plantillas institucionales (3 hojas + consolidado RFC 4180) generadas en ${info.outDir}`);
}

function cmdMerge(opts) {
  const outDir = path.resolve(opts.dir, opts.out);
  const p1 = path.join(outDir, FILE_INFO);
  const p2 = path.join(outDir, FILE_CATALOG);
  const p3 = path.join(outDir, FILE_ACCEPTANCE);

  for (const p of [p1, p2, p3]) {
    if (!fs.existsSync(p)) {
      console.error(`❌ Falta ${p}`);
      process.exit(1);
    }
  }

  const r1 = parseCsvRfc4180(fs.readFileSync(p1, 'utf8'));
  const r2 = parseCsvRfc4180(fs.readFileSync(p2, 'utf8'));
  const r3 = parseCsvRfc4180(fs.readFileSync(p3, 'utf8'));
  if (r1.error || r2.error || r3.error) {
    console.error(`❌ Error RFC 4180 al consolidar: ${r1.error || r2.error || r3.error}`);
    process.exit(1);
  }

  const target = opts.file ? path.resolve(opts.dir, opts.file) : path.join(outDir, FILE_CONSOLIDATED);
  fs.writeFileSync(target, rowsToCsv([...r1.rows, ...r2.rows, ...r3.rows]), 'utf8');
  console.log(`✅ Archivo consolidado generado: ${target}`);
}

function cmdSplit(opts) {
  if (!opts.file) {
    console.error('❌ Indica --file <consolidado.csv> para dividir en las 3 hojas.');
    process.exit(2);
  }
  const srcPath = path.resolve(opts.dir, opts.file);
  if (!fs.existsSync(srcPath)) {
    console.error(`❌ No existe ${srcPath}`);
    process.exit(1);
  }
  const parsed = parseCsvRfc4180(fs.readFileSync(srcPath, 'utf8'));
  if (parsed.error) {
    console.error(`❌ ${parsed.error}`);
    process.exit(1);
  }
  const split = splitConsolidatedRows(parsed.rows);
  if (split.error) {
    console.error(`❌ ${split.error}`);
    process.exit(1);
  }

  const outDir = path.resolve(opts.dir, opts.out);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, FILE_INFO), rowsToCsv(split.infoRows), 'utf8');
  fs.writeFileSync(path.join(outDir, FILE_CATALOG), rowsToCsv(split.catalogRows), 'utf8');
  fs.writeFileSync(path.join(outDir, FILE_ACCEPTANCE), rowsToCsv(split.acceptanceRows), 'utf8');
  console.log(`✅ 3 hojas CSV extraídas en ${outDir} (${split.infoRows.length} + ${split.catalogRows.length} + ${split.acceptanceRows.length} filas).`);
}

function cmdVerify(opts) {
  const outDir = path.resolve(opts.dir, opts.out);
  const errors = [];
  let infoRows = [];
  let catalogRows = [];
  let acceptanceRows = [];
  let validation = null;

  if (opts.file) {
    const srcPath = path.resolve(opts.dir, opts.file);
    if (!fs.existsSync(srcPath)) {
      errors.push(`[REQ-001] No existe ${opts.file}`);
    } else {
      const parsed = parseCsvRfc4180(fs.readFileSync(srcPath, 'utf8'));
      if (parsed.error) {
        errors.push(`[REQ-001] ${parsed.error}`);
      } else {
        const split = splitConsolidatedRows(parsed.rows);
        if (split.error) errors.push(`[REQ-001] ${split.error}`);
        else {
          infoRows = split.infoRows;
          catalogRows = split.catalogRows;
          acceptanceRows = split.acceptanceRows;
        }
      }
    }
  } else {
    const p1 = path.join(outDir, FILE_INFO);
    const p2 = path.join(outDir, FILE_CATALOG);
    const p3 = path.join(outDir, FILE_ACCEPTANCE);
    for (const [label, p] of [[FILE_INFO, p1], [FILE_CATALOG, p2], [FILE_ACCEPTANCE, p3]]) {
      if (!fs.existsSync(p)) errors.push(`[REQ-001] Falta ${path.relative(opts.dir, p)}`);
    }
    if (errors.length === 0) {
      const r1 = parseCsvRfc4180(fs.readFileSync(p1, 'utf8'));
      const r2 = parseCsvRfc4180(fs.readFileSync(p2, 'utf8'));
      const r3 = parseCsvRfc4180(fs.readFileSync(p3, 'utf8'));
      if (r1.error) errors.push(`[REQ-001] ${FILE_INFO}: ${r1.error}`);
      if (r2.error) errors.push(`[REQ-001] ${FILE_CATALOG}: ${r2.error}`);
      if (r3.error) errors.push(`[REQ-001] ${FILE_ACCEPTANCE}: ${r3.error}`);
      infoRows = r1.rows;
      catalogRows = r2.rows;
      acceptanceRows = r3.rows;
    }
  }

  let warnings = [];
  let summary = { rfCount: 0, rnfCount: 0, totalReqs: 0, acceptanceRfCount: 0, modulesCount: 0 };
  if (errors.length === 0) {
    validation = validateSheets(infoRows, catalogRows, acceptanceRows);
    errors.push(...validation.errors);
    warnings = validation.warnings;
    summary = {
      rfCount: validation.rfCount,
      rnfCount: validation.rnfCount,
      totalReqs: validation.totalReqs,
      acceptanceRfCount: validation.acceptanceRfCount,
      modulesCount: validation.modulesCount,
    };
  }

  const passed = errors.length === 0;
  const result = {
    dir: opts.file ? path.resolve(opts.dir, opts.file) : outDir,
    passed,
    ...summary,
    errors,
    warnings,
  };

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`🔎 Verificación Catálogo Institucional (3 Hojas CSV) — ${result.dir}`);
    console.log(`  Módulos: ${summary.modulesCount} · RF: ${summary.rfCount} · RNF: ${summary.rnfCount} · Total: ${summary.totalReqs} · Criterios BDD: ${summary.acceptanceRfCount}`);
    for (const e of errors) console.log(`  ❌ ${e}`);
    for (const w of warnings) console.log(`  ⚠️  ${w}`);
    if (passed) console.log('  ✅ Formato institucional de 3 hojas, catálogos maestros, RFC 4180 y paridad 1:1 verificados.');
  }

  if (opts.strict && !passed) process.exit(1);
}

function printHelp() {
  console.log('Uso: node req-csv-cli.mjs <escanear|iniciar|verificar|consolidar|dividir> [opciones]');
  console.log('  escanear   [--dir <ruta>] [--out <subruta>] [--json]                         Audita docs/ y detecta RF/RNF/CU');
  console.log('  iniciar    [--dir <ruta>] [--cod-proy <COD>] [--proyecto "<Nom>"] [--force]  Genera 01_informacion_adicional, 02_catalogo_requerimientos, 03_criterios_aceptacion y consolidado');
  console.log('  verificar  [--dir <ruta>] [--file <csv>] [--strict] [--json]                 Valida geometría (27/18/8), FKs, formato RF/RNF, BDD y paridad 1:1');
  console.log('  consolidar [--dir <ruta>] [--out <subruta>] [--file <salida.csv>]            Une las 3 hojas en catalogo_completo_requerimientos.csv');
  console.log('  dividir    --file <consolidado.csv> [--dir <ruta>] [--out <subruta>]         Separa un CSV consolidado en las 3 hojas oficiales');
}

const isDirectEntry = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(fileURLToPathSafe(import.meta.url)) === fs.realpathSync(process.argv[1]);
  } catch {
    return true;
  }
})();

function fileURLToPathSafe(u) {
  return decodeURIComponent(new URL(u).pathname.replace(/^\/([A-Za-z]:)/, '$1').replace(/\//g, path.sep));
}

if (isDirectEntry) {
  const opts = parseArgs(process.argv);
  if (opts.cmd === 'scan' || opts.cmd === 'escanear') cmdScan(opts);
  else if (opts.cmd === 'init' || opts.cmd === 'iniciar') cmdInit(opts);
  else if (opts.cmd === 'verify' || opts.cmd === 'verificar') cmdVerify(opts);
  else if (opts.cmd === 'merge' || opts.cmd === 'consolidar') cmdMerge(opts);
  else if (opts.cmd === 'split' || opts.cmd === 'dividir') cmdSplit(opts);
  else printHelp();
}
