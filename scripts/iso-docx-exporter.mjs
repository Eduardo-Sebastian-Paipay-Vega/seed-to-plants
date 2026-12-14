import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ISO_25010_CHARACTERISTICS,
  parseCsv,
  parseYamlFrontmatter,
  validateReferentialIntegrity,
} from './iso-referential-validator.mjs';
import { DocxDocumentBuilder, renderMermaidPng } from './iso-ooxml-builder.mjs';
import { auditDeliverablesDir } from './iso-docx-qa.mjs';

const ISO_25010_LABELS = {
  functional_suitability: '1. Adecuación Funcional',
  performance_efficiency: '2. Eficiencia de Desempeño',
  compatibility: '3. Compatibilidad',
  interaction_capability: '4. Capacidad de Interacción',
  reliability: '5. Fiabilidad',
  security: '6. Seguridad',
  safety: '7. Protección (Safety)',
  maintainability: '8. Mantenibilidad',
  flexibility: '9. Flexibilidad',
};

const DELIVERABLE_FILES = {
  brs: '01-BRS-Especificacion-Requisitos-Negocio.docx',
  conops: '02-ConOps-Concepto-Operaciones.docx',
  strs: '03-StRS-Requisitos-Interesados.docx',
  opscon: '04-OpsCon-Concepto-Operacional-Sistema.docx',
  syrs: '05-SyRS-Requisitos-Sistema.docx',
  srs: '06-SRS-Especificacion-Requisitos-Software.docx',
  rtm: '07-RTM-Matriz-Trazabilidad-y-Aceptacion.docx',
};

function numericSortId(a, b) {
  const na = parseInt((a.match(/\d+/) || ['0'])[0], 10);
  const nb = parseInt((b.match(/\d+/) || ['0'])[0], 10);
  return na - nb || a.localeCompare(b);
}

function readJsonSafe(absPath, fallback = null) {
  if (!fs.existsSync(absPath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(absPath, 'utf8'));
  } catch {
    return fallback;
  }
}

function parseChangelogRows(changelogPath) {
  if (!fs.existsSync(changelogPath)) return [];
  const rows = [];
  for (const line of fs.readFileSync(changelogPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*-\s+\*\*([^*]+)\*\*\s*(.*)$/);
    if (m) {
      const meta = m[1].replace(/:$/, '').trim();
      const desc = m[2].trim();
      const parts = meta.split('·').map((s) => s.trim());
      const date = parts[0] || '';
      const ver = parts[1] || '1.0.0';
      rows.push([ver, date, 'Equipo / Agente IA', desc || 'Actualización documental', 'Product Owner']);
    }
  }
  return rows;
}

function parseSystemInterfacesYaml(yamlText) {
  const nodes = [];
  let cur = null;
  for (const raw of yamlText.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith('- id:')) {
      if (cur) nodes.push(cur);
      cur = { id: line.replace('- id:', '').trim() };
    } else if (cur && line.includes(':')) {
      const idx = line.indexOf(':');
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      cur[k] = v;
    }
  }
  if (cur) nodes.push(cur);
  return nodes;
}

function parseFeatureScenarios(featureText) {
  const scenarios = [];
  let cur = null;
  for (const raw of featureText.split(/\r?\n/)) {
    const line = raw.trim();
    if (/^(Escenario|Scenario)\s*:/i.test(line)) {
      if (cur) scenarios.push(cur);
      cur = { name: line.replace(/^(Escenario|Scenario)\s*:\s*/i, ''), given: [], when: [], then: [] };
    } else if (cur) {
      if (/^(Dado|Given)\b/i.test(line)) cur.given.push(line.replace(/^(Dado|Given)\s+/i, ''));
      else if (/^(Cuando|When)\b/i.test(line)) cur.when.push(line.replace(/^(Cuando|When)\s+/i, ''));
      else if (/^(Entonces|Then)\b/i.test(line)) cur.then.push(line.replace(/^(Entonces|Then)\s+/i, ''));
      else if (/^(Y|And)\b/i.test(line)) {
        if (cur.then.length > 0) cur.then.push(line.replace(/^(Y|And)\s+/i, ''));
        else if (cur.when.length > 0) cur.when.push(line.replace(/^(Y|And)\s+/i, ''));
        else cur.given.push(line.replace(/^(Y|And)\s+/i, ''));
      }
    }
  }
  if (cur) scenarios.push(cur);
  return scenarios;
}

function loadContext(targetDir, opts = {}) {
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  const baseline = readJsonSafe(path.join(reqAiDir, '00-governance', 'baseline.json'), { version: '1.0.0', artifacts: {} });
  const glossary = readJsonSafe(path.join(reqAiDir, '00-governance', 'glossary.json'), { terms: [] });
  const scope = readJsonSafe(path.join(reqAiDir, '01-business', 'scope-constraints.json'), { objectives: [], kpis: [], in_scope: [], out_of_scope: [], constraints: [] });
  const catalog = readJsonSafe(path.join(reqAiDir, '03-system-software', 'rf-catalog.json'), { requirements: [] });
  const rnf = readJsonSafe(path.join(reqAiDir, '03-system-software', 'rnf-iso25010.json'), { thresholds: {}, requirements: [] });
  const changelogRows = parseChangelogRows(path.join(reqAiDir, '00-governance', 'CHANGELOG-REQ.md'));
  const stakeholdersCsv = fs.existsSync(path.join(reqAiDir, '02-operational', 'stakeholders.csv'))
    ? parseCsv(fs.readFileSync(path.join(reqAiDir, '02-operational', 'stakeholders.csv'), 'utf8'))
    : { valid: true, headers: [], rows: [] };
  const rtmCsv = fs.existsSync(path.join(reqAiDir, '04-verification', 'rtm.csv'))
    ? parseCsv(fs.readFileSync(path.join(reqAiDir, '04-verification', 'rtm.csv'), 'utf8'))
    : { valid: true, headers: [], rows: [] };

  const baselineHashes = Object.values(baseline.artifacts || {});
  const shortHash = baselineHashes[0]?.sha256 ? baselineHashes[0].sha256.slice(0, 12) : 'SIN-CONGELAR';

  return {
    targetDir,
    reqAiDir,
    project: scope.project || path.basename(targetDir),
    org: opts.org || 'Organización Cliente',
    author: opts.author || 'Arquitectura de Requisitos',
    version: baseline.version || '1.0.0',
    baselineVersion: baseline.version || '1.0.0',
    baselineHash: shortHash,
    date: new Date().toISOString().slice(0, 10),
    baseline,
    glossary,
    scope,
    catalog,
    rnf,
    changelogRows,
    stakeholdersCsv,
    rtmCsv,
  };
}

function createBuilder(ctx, title, docCode, builderOpts = {}) {
  const b = new DocxDocumentBuilder({
    title,
    docCode,
    version: ctx.version,
    org: ctx.org,
    author: ctx.author,
    date: ctx.date,
    orientation: builderOpts.orientation || 'portrait',
  });
  b.addCoverAndControl({
    project: ctx.project,
    baselineVersion: ctx.baselineVersion,
    baselineHash: ctx.baselineHash,
    changelogRows: ctx.changelogRows,
  });
  return b;
}

function buildBrsDocx(ctx) {
  const b = createBuilder(ctx, 'Especificación de Requisitos de Negocio (BRS)', 'DOC-BRS');
  b.addCallout(
    'Cómo leer este documento (ISO/IEC/IEEE 29148:2018)',
    'Este documento establece el propósito estratégico del proyecto, sus objetivos medibles (OBJ-XX), indicadores (KPI-XX) y las exclusiones explícitas de alcance. No impone decisiones técnicas ni de programación.',
  );

  const brsPath = path.join(ctx.reqAiDir, '01-business', 'brs.md');
  if (fs.existsSync(brsPath)) {
    b.addHeading(1, '1. Contexto de Negocio y Visión');
    b.addMarkdownBody(fs.readFileSync(brsPath, 'utf8'));
  }

  b.addHeading(1, '2. Objetivos Estratégicos e Indicadores (KPI)');
  const objRows = (ctx.scope.objectives || []).map((o) => [o.id, o.smart_goal]);
  if (objRows.length > 0) b.addTable(['ID Objetivo', 'Meta SMART'], objRows, [2000, 7360]);

  const kpiRows = (ctx.scope.kpis || []).map((k) => [k.id, k.baseline, k.target, `${k.deadline_days || '-'} días`]);
  if (kpiRows.length > 0) b.addTable(['ID KPI', 'Línea Base', 'Meta Objetivo', 'Plazo'], kpiRows, [1800, 2500, 2860, 2200]);

  b.addHeading(1, '3. Delimitación de Alcance');
  b.addHeading(2, '3.1 Alcance Incluido (In-Scope)');
  for (const item of ctx.scope.in_scope || []) b.addParagraph(`• ${item}`, { indentLeft: 360 });

  b.addHeading(2, '3.2 Exclusiones Explícitas (Out-of-Scope)');
  const outRows = (ctx.scope.out_of_scope || []).map((item, i) => [`EXC-${String(i + 1).padStart(2, '0')}`, item, 'Excluido en esta fase']);
  if (outRows.length > 0) b.addTable(['Código', 'Funcionalidad / Elemento Excluido', 'Estado'], outRows, [1500, 5660, 2200]);

  b.addHeading(2, '3.3 Restricciones de Negocio y Regulatorias');
  for (const c of ctx.scope.constraints || []) b.addParagraph(`• ${c}`, { indentLeft: 360 });

  b.addHeading(1, '4. Glosario Base de Negocio');
  const glRows = (ctx.glossary.terms || []).map((t) => [t.business_term, t.definition]);
  if (glRows.length > 0) b.addTable(['Término', 'Definición Oficial'], glRows, [2800, 6560]);

  b.addSignOffSection([{ role: 'Sponsor / Gerencia' }, { role: 'Product Owner' }]);
  return b.buildDocxBuffer();
}

function buildConOpsDocx(ctx) {
  const b = createBuilder(ctx, 'Concepto de Operaciones Organizacional (ConOps)', 'DOC-CONOPS');
  b.addCallout(
    'Cómo leer este documento (IEEE Std 1362 / ISO 29148)',
    'Describe cómo opera la organización integrando el nuevo sistema visto como una Caja Negra (Entradas, Transformación y Salidas), junto con sus fronteras frente a sistemas vecinos.',
  );

  const conopsPath = path.join(ctx.reqAiDir, '01-business', 'conops.md');
  if (fs.existsSync(conopsPath)) {
    b.addHeading(1, '1. Operación Organizacional');
    b.addMarkdownBody(fs.readFileSync(conopsPath, 'utf8'));
  }

  const mmdPath = path.join(ctx.reqAiDir, '01-business', 'context-map.mmd');
  if (fs.existsSync(mmdPath)) {
    b.addHeading(1, '2. Diagrama de Contexto Operacional');
    const tmpImgDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iso-mmd-'));
    try {
      const pngBuf = renderMermaidPng(fs.readFileSync(mmdPath, 'utf8'), tmpImgDir);
      b.addImageFigure(pngBuf, 'Figura 1: Diagrama de Contexto Operacional y Fronteras del Sistema.');
    } finally {
      fs.rmSync(tmpImgDir, { recursive: true, force: true });
    }
  }

  b.addSignOffSection([{ role: 'Alta Dirección / Gerencia' }, { role: 'Product Owner' }]);
  return b.buildDocxBuffer();
}

function buildStRsDocx(ctx) {
  const b = createBuilder(ctx, 'Especificación de Requisitos de los Interesados (StRS)', 'DOC-STRS');
  b.addCallout(
    'Cómo leer este documento (ISO/IEC/IEEE 29148 Cláusula 9.3)',
    'Identifica a todos los perfiles interesados (directos e invisibles como soporte o auditoría) y define sus necesidades en lenguaje de dominio con Medidas de Efectividad (MoE) verificables.',
  );

  b.addHeading(1, '1. Matriz de Interesados (Stakeholders)');
  if (ctx.stakeholdersCsv.rows.length > 0) {
    const rows = ctx.stakeholdersCsv.rows.map((r) => [
      r.stakeholder_id,
      r.role_code,
      r.name,
      r.category,
      `${r.interest_level} / ${r.influence_level}`,
      r.acceptance_criteria,
    ]);
    b.addTable(['ID', 'Código Rol', 'Nombre / Perfil', 'Categoría', 'Interés / Influencia', 'Criterio de Aceptación (MoE)'], rows, [1000, 1300, 1700, 1200, 1460, 2700]);
  }

  const rulesPath = path.join(ctx.reqAiDir, '02-operational', 'strs-rules.md');
  if (fs.existsSync(rulesPath)) {
    b.addHeading(1, '2. Necesidades por Perfil y Reglas de Dominio');
    b.addMarkdownBody(fs.readFileSync(rulesPath, 'utf8'));
  }

  b.addSignOffSection([{ role: 'Product Owner' }, { role: 'Representante de Usuarios' }]);
  return b.buildDocxBuffer();
}

function buildOpsConDocx(ctx) {
  const b = createBuilder(ctx, 'Concepto Operacional del Sistema (OpsCon)', 'DOC-OPSCON');
  b.addCallout(
    'Cómo leer este documento (ISO/IEC/IEEE 29148 Anexo A)',
    'Guía operativa paso a paso del Sistema de Interés (SoI). Cada escenario describe precondiciones, disparador, flujo principal, excepciones y postcondición para validación funcional con usuarios clave.',
  );

  const opsDir = path.join(ctx.reqAiDir, '02-operational', 'opscon');
  const escFiles = fs.existsSync(opsDir) ? fs.readdirSync(opsDir).filter((n) => n.endsWith('.md')).sort(numericSortId) : [];

  b.addHeading(1, '1. Catálogo de Escenarios Operacionales');
  const indexRows = [];
  const parsedEscs = [];
  for (const f of escFiles) {
    const raw = fs.readFileSync(path.join(opsDir, f), 'utf8');
    const parsed = parseYamlFrontmatter(raw);
    const fm = parsed.data || {};
    parsedEscs.push({ file: f, fm, raw });
    indexRows.push([
      fm.id || f.replace(/\.md$/i, ''),
      fm.title || f,
      Array.isArray(fm.actors) ? fm.actors.join(', ') : (fm.actors || '-'),
      fm.source_brs || '-',
      Array.isArray(fm.modes) ? fm.modes.join(', ') : (fm.modes || 'Normal'),
    ]);
  }
  if (indexRows.length > 0) b.addTable(['ID', 'Título del Escenario', 'Actores', 'Origen BRS', 'Modos'], indexRows, [1100, 3260, 1600, 1300, 2100]);

  b.addHeading(1, '2. Desarrollo Paso a Paso de Escenarios');
  for (const esc of parsedEscs) {
    const fm = esc.fm;
    b.addHeading(2, `${fm.id || esc.file} — ${fm.title || ''}`);
    b.addTable(
      ['Atributo Operativo', 'Valor'],
      [
        ['ID Escenario', fm.id || '-'],
        ['Actores Participantes', Array.isArray(fm.actors) ? fm.actors.join(', ') : (fm.actors || '-')],
        ['Origen de Negocio (BRS)', fm.source_brs || '-'],
        ['Necesidades StRS', Array.isArray(fm.strs_refs) ? fm.strs_refs.join(', ') : (fm.strs_refs || '-')],
        ['Modos de Operación', Array.isArray(fm.modes) ? fm.modes.join(', ') : (fm.modes || 'Normal')],
      ],
      [2800, 6560],
    );
    b.addMarkdownBody(esc.raw);
  }

  b.addSignOffSection([{ role: 'Product Owner' }, { role: 'Líder de Usuarios Operativos' }]);
  return b.buildDocxBuffer();
}

function buildSyRsDocx(ctx) {
  const syrsPath = path.join(ctx.reqAiDir, '03-system-software', 'syrs.md');
  if (!fs.existsSync(syrsPath)) return null;

  const b = createBuilder(ctx, 'Especificación de Requisitos del Sistema Integrado (SyRS)', 'DOC-SYRS');
  b.addCallout(
    'Cómo leer este documento (ISO/IEC/IEEE 15288 / 29148)',
    'Define la frontera integral del sistema (Software, Red/Edge, Servicios Administrados y Factor Humano), junto con interfaces externas y métodos de verificación formal (I: Inspección, A: Análisis, D: Demostración, T: Prueba).',
  );

  b.addHeading(1, '1. Requisitos del Sistema Integrado');
  b.addMarkdownBody(fs.readFileSync(syrsPath, 'utf8'));

  const ymlPath = path.join(ctx.reqAiDir, '03-system-software', 'system-interfaces.yaml');
  if (fs.existsSync(ymlPath)) {
    const nodes = parseSystemInterfacesYaml(fs.readFileSync(ymlPath, 'utf8'));
    if (nodes.length > 0) {
      b.addHeading(1, '2. Interfaces Externas y Nodos del Sistema');
      const rows = nodes.map((n) => [
        n.id || '-',
        n.protocol || '-',
        n.port || '-',
        n.tls_min || 'N/A',
        `${n.max_latency_p95_ms || '-'} ms`,
        n.verification_method || 'I',
      ]);
      b.addTable(['Nodo / Interfaz', 'Protocolo', 'Puerto', 'TLS Mín.', 'Latencia p95 Máx.', 'Verificación (I/A/D/T)'], rows, [1900, 1400, 1000, 1200, 1960, 1900]);
    }
  }

  b.addSignOffSection([{ role: 'Ingeniero de Sistemas' }, { role: 'Líder Técnico / Arquitectura' }]);
  return b.buildDocxBuffer();
}

function buildSrsDocx(ctx) {
  const b = createBuilder(ctx, 'Especificación de Requisitos de Software (SRS)', 'DOC-SRS');
  b.addCallout(
    'Cómo leer este documento (ISO/IEC/IEEE 29148:2018 & ISO/IEC 25010:2023)',
    'Cada Requisito Funcional (RF-XXX) se presenta con su ficha técnica de trazabilidad y justificación de negocio, seguida de sus reglas y manejo de errores. Los Requisitos No Funcionales se agrupan bajo las 9 características vigentes de ISO/IEC 25010:2023.',
  );

  b.addHeading(1, '1. Propósito, Alcance y Convenciones Normativas');
  b.addParagraph('Este documento consolida la especificación funcional y de calidad del software. Los verbos normativos DEBE y NO DEBE expresan obligatoriedad contractual. Métodos de verificación: test (Prueba), inspection (Inspección), analysis (Análisis), demonstration (Demostración).');

  const rfDir = path.join(ctx.reqAiDir, '03-system-software', 'rf');
  const catalogList = [...(ctx.catalog.requirements || [])].sort((a, z) => numericSortId(a.id, z.id));

  b.addHeading(1, '2. Resumen Ejecutivo de Requisitos Funcionales');
  if (catalogList.length > 0) {
    const sumRows = catalogList.map((r) => [r.id, r.title, r.priority, r.opscon_ref || '-', r.source_brs || '-', r.status]);
    b.addTable(['ID', 'Título', 'Prioridad', 'Escenario OpsCon', 'Objetivo BRS', 'Estado'], sumRows, [1000, 3260, 1100, 1400, 1300, 1300]);
  }

  b.addHeading(1, '3. Especificación Detallada de Requisitos Funcionales');
  for (const entry of catalogList) {
    const rfAbs = path.join(rfDir, `${entry.id}.md`);
    if (!fs.existsSync(rfAbs)) continue;
    const raw = fs.readFileSync(rfAbs, 'utf8');
    const parsed = parseYamlFrontmatter(raw);
    const fm = parsed.data || {};

    b.addHeading(2, `${entry.id} — ${fm.title || entry.title}`);
    b.addTable(
      ['Campo Técnico', 'Detalle Trazable'],
      [
        ['Identificador / Estado', `${fm.id || entry.id} (${fm.status || entry.status}) · Prioridad: ${fm.priority || entry.priority}`],
        ['Justificación (Rationale)', fm.rationale || '-'],
        ['Origen (BRS / OpsCon)', `${fm.source_brs || '-'} · Escenario ${fm.opscon_ref || '-'}`],
        ['Interesados (Stakeholders)', Array.isArray(fm.stakeholders) ? fm.stakeholders.join(', ') : (fm.stakeholders || '-')],
        ['Contratos (API / Esquema)', `${fm.contracts?.api || 'TBD'} · ${fm.contracts?.schema || '-'}`],
        ['RNF Relacionados / Verificación', `${Array.isArray(fm.rnf_refs) ? fm.rnf_refs.join(', ') : '-'} · Método: ${fm.verification || 'test'}`],
      ],
      [2900, 6460],
    );
    b.addMarkdownBody(raw);
  }

  b.addHeading(1, '4. Requisitos No Funcionales (ISO/IEC 25010:2023)');
  const byChar = new Map();
  for (const ch of ISO_25010_CHARACTERISTICS) byChar.set(ch, []);
  for (const r of ctx.rnf.requirements || []) {
    if (!byChar.has(r.characteristic)) byChar.set(r.characteristic, []);
    byChar.get(r.characteristic).push(r);
  }
  const rnfRows = [];
  for (const [charKey, items] of byChar.entries()) {
    const label = ISO_25010_LABELS[charKey] || charKey;
    if (items.length === 0) {
      rnfRows.push([label, '-', 'Sin requisitos específicos adicionales en este ciclo', '-']);
    } else {
      for (const it of items) rnfRows.push([label, it.id, it.statement, it.verification || 'test']);
    }
  }
  b.addTable(['Característica ISO/IEC 25010:2023', 'ID', 'Especificación Cuantificable', 'Verificación'], rnfRows, [2500, 1300, 4260, 1300]);

  const secPath = path.join(ctx.reqAiDir, '03-system-software', 'security-policies.md');
  if (fs.existsSync(secPath)) {
    b.addHeading(2, '4.1 Políticas de Seguridad');
    b.addMarkdownBody(fs.readFileSync(secPath, 'utf8'));
  }

  b.addHeading(1, 'Apéndice A: Glosario Controlado del Dominio', { pageBreakBefore: true });
  const glRows = (ctx.glossary.terms || []).map((t) => [
    t.business_term,
    t.definition,
    Array.isArray(t.forbidden_aliases) ? t.forbidden_aliases.join(', ') : '-',
  ]);
  if (glRows.length > 0) b.addTable(['Término Oficial', 'Definición de Negocio', 'Términos a Evitar'], glRows, [2200, 4860, 2300]);

  b.addSignOffSection([{ role: 'Product Owner' }, { role: 'Arquitecto de Software' }, { role: 'Líder QA' }]);
  return b.buildDocxBuffer();
}

function buildRtmDocx(ctx) {
  const b = createBuilder(ctx, 'Matriz de Trazabilidad Bidireccional y Aceptación (RTM)', 'DOC-RTM', { orientation: 'landscape' });
  b.addCallout(
    'Cómo leer este documento (ISO/IEC/IEEE 29148 & BDD)',
    'Conecta cada objetivo de negocio con su escenario de usuario, requisito funcional, contrato de software y escenarios de prueba ejecutables para validación formal.',
  );

  b.addHeading(1, '1. Matriz de Trazabilidad Bidireccional');
  if (ctx.rtmCsv.rows.length > 0) {
    const rows = ctx.rtmCsv.rows.map((r) => [
      r.req_id,
      r.brs_id,
      r.opscon_id,
      r.rnf_ids,
      r.api_endpoint,
      r.code_module,
      r.test_file,
      r.status,
    ]);
    b.addTable(
      ['ID RF', 'BRS', 'OpsCon', 'RNF', 'Endpoint API', 'Módulo', 'Prueba / Feature', 'Estado'],
      rows,
      [1000, 950, 1100, 1750, 2400, 2300, 2260, 1200],
    );
  }

  b.addHeading(1, '2. Línea Base Aprobada (Control de Integridad)');
  const artEntries = Object.entries(ctx.baseline.artifacts || {});
  if (artEntries.length > 0) {
    const baseRows = artEntries.slice(0, 30).map(([rel, meta]) => [rel, String(meta.est_tokens ?? '-'), (meta.sha256 || '').slice(0, 16)]);
    b.addTable(['Artefacto SSOT', 'Tokens Est.', 'SHA-256 (prefijo)'], baseRows, [7460, 2000, 3500]);
  } else {
    b.addParagraph('Línea base pendiente de congelación formal.');
  }

  b.addHeading(1, '3. Escenarios de Aceptación Funcional (Gherkin)');
  const featDir = path.join(ctx.reqAiDir, '04-verification', 'features');
  const featFiles = fs.existsSync(featDir) ? fs.readdirSync(featDir).filter((n) => n.endsWith('.feature')).sort(numericSortId) : [];
  for (const ff of featFiles) {
    const rfId = ff.replace(/\.feature$/i, '');
    const scenarios = parseFeatureScenarios(fs.readFileSync(path.join(featDir, ff), 'utf8'));
    b.addHeading(2, `Criterios de Aceptación — ${rfId}`);
    if (scenarios.length > 0) {
      const sRows = scenarios.map((sc) => [
        sc.name,
        sc.given.join('; ') || '-',
        sc.when.join('; ') || '-',
        sc.then.join('; ') || '-',
      ]);
      b.addTable(['Escenario', 'Dado (Precondición)', 'Cuando (Acción)', 'Entonces (Resultado Esperado)'], sRows, [2960, 3300, 3300, 3400]);
    }
  }

  b.addSignOffSection([{ role: 'Product Owner' }, { role: 'Líder QA' }]);
  return b.buildDocxBuffer();
}

export function exportPhase11Deliverables(targetDir, opts = {}) {
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  if (!fs.existsSync(reqAiDir)) {
    return {
      passed: false,
      gateBlocked: true,
      errors: ['[PHASE11-GATE] No existe docs/requirements/. Ejecuta primero la Fase 1 (`autopilot ciclo iniciar`).'],
      generated: [],
    };
  }

  // Compuerta bloqueante de entrada (Fase 1 estricta)
  const gateErrors = [];
  if (typeof opts.auditPhase1Fn === 'function') {
    const auditRes = opts.auditPhase1Fn(targetDir, { checkBaseline: true });
    if (!auditRes.passed) gateErrors.push(...auditRes.errors);
  } else {
    const refRes = validateReferentialIntegrity(targetDir);
    if (!refRes.passed) gateErrors.push(...refRes.errors);
  }

  if (gateErrors.length > 0) {
    return {
      passed: false,
      gateBlocked: true,
      errors: gateErrors,
      generated: [],
    };
  }

  const docFilter = (opts.doc || 'todos').toLowerCase();
  const validDocs = ['todos', 'all', 'brs', 'conops', 'strs', 'opscon', 'syrs', 'srs', 'rtm'];
  if (!validDocs.includes(docFilter)) {
    return {
      passed: false,
      gateBlocked: false,
      errors: [`[PHASE11-ARG] Documento desconocido "${docFilter}". Usa: ${validDocs.join('|')}.`],
      generated: [],
    };
  }

  const ctx = loadContext(targetDir, opts);
  const outDir = path.join(targetDir, 'docs', 'deliverables', 'phase-1.1');
  fs.mkdirSync(outDir, { recursive: true });

  const builders = {
    brs: () => buildBrsDocx(ctx),
    conops: () => buildConOpsDocx(ctx),
    strs: () => buildStRsDocx(ctx),
    opscon: () => buildOpsConDocx(ctx),
    syrs: () => buildSyRsDocx(ctx),
    srs: () => buildSrsDocx(ctx),
    rtm: () => buildRtmDocx(ctx),
  };

  const keys = (docFilter === 'todos' || docFilter === 'all')
    ? ['brs', 'conops', 'strs', 'opscon', 'syrs', 'srs', 'rtm']
    : [docFilter];

  const generated = [];
  for (const k of keys) {
    const buf = builders[k]();
    if (!buf) {
      if (keys.length === 1 && k === 'syrs') {
        return {
          passed: false,
          gateBlocked: false,
          errors: ['[PHASE11-SYRS] No existe docs/requirements/03-system-software/syrs.md en este proyecto.'],
          generated,
        };
      }
      continue;
    }
    const fileName = DELIVERABLE_FILES[k];
    const absOut = path.join(outDir, fileName);
    fs.writeFileSync(absOut, buf);
    generated.push({ key: k, file: fileName, path: absOut, bytes: buf.length });
  }

  const qa = auditDeliverablesDir(outDir);
  const manifest = {
    phase: '1.1',
    generatedAt: new Date().toISOString(),
    project: ctx.project,
    organization: ctx.org,
    author: ctx.author,
    baselineVersion: ctx.baselineVersion,
    qaPassed: qa.passed,
    deliverables: generated.map((g) => ({ key: g.key, file: g.file, bytes: g.bytes })),
    qaErrors: qa.errors,
  };
  const manifestPath = path.join(outDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  return {
    passed: qa.passed,
    gateBlocked: false,
    outDir,
    manifestPath,
    generated,
    qa,
    errors: qa.errors,
  };
}
