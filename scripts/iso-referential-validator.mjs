import fs from 'node:fs';
import path from 'node:path';

export const RF_STATES = ['draft', 'specified', 'contracted', 'approved', 'implemented', 'verified'];
export const VERIFICATION_METHODS = ['test', 'inspection', 'analysis', 'demonstration'];
export const ISO_25010_CHARACTERISTICS = [
  'functional_suitability',
  'performance_efficiency',
  'compatibility',
  'interaction_capability',
  'reliability',
  'security',
  'safety',
  'maintainability',
  'flexibility',
];

export const CANONICAL_STAKEHOLDER_HEADERS = [
  'stakeholder_id',
  'role_code',
  'name',
  'category',
  'interest_level',
  'influence_level',
  'acceptance_criteria',
];

export const CANONICAL_RTM_HEADERS = [
  'req_id',
  'brs_id',
  'opscon_id',
  'rnf_ids',
  'api_endpoint',
  'code_module',
  'test_file',
  'status',
];

export function serializeCsvRow(values) {
  return values
    .map((raw) => {
      const s = raw === null || raw === undefined ? '' : String(raw);
      if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    })
    .join(',');
}

export function parseCsv(content) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (content[i + 1] === '\n') i++;
      row.push(field);
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    return { valid: false, error: '[REF-CSV-RFC4180] Comillas sin cerrar en CSV.', headers: [], rows: [], rawRows: [] };
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.length > 1 || row[0] !== '') rows.push(row);
  }

  if (rows.length === 0) return { valid: true, headers: [], rows: [], rawRows: [] };
  const headers = rows[0].map((h) => h.trim());
  const objects = [];
  for (let r = 1; r < rows.length; r++) {
    const vals = rows[r];
    if (vals.length !== headers.length) {
      return {
        valid: false,
        error: `[REF-CSV-RFC4180] Fila ${r + 1} tiene ${vals.length} columnas; esperadas ${headers.length}.`,
        headers,
        rows: objects,
        rawRows: rows,
      };
    }
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx];
    });
    objects.push(obj);
  }
  return { valid: true, headers, rows: objects, rawRows: rows };
}

function parseYamlValue(raw) {
  const v = raw.trim();
  if (v.startsWith('[') && v.endsWith(']')) {
    const inner = v.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((item) => item.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  }
  return v.replace(/^["']|["']$/g, '');
}

export function parseYamlFrontmatter(mdText) {
  const m = mdText.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) return { hasFrontmatter: false, data: {}, body: mdText };

  const rawYaml = m[1];
  const body = mdText.slice(m[0].length);
  const data = {};
  let currentParent = null;

  for (const line of rawYaml.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const nestedMatch = line.match(/^\s{2,}([a-zA-Z0-9_]+)\s*:\s*(.*)$/);
    if (nestedMatch && currentParent) {
      if (typeof data[currentParent] !== 'object' || Array.isArray(data[currentParent])) {
        data[currentParent] = {};
      }
      data[currentParent][nestedMatch[1]] = parseYamlValue(nestedMatch[2]);
      continue;
    }
    const topMatch = line.match(/^([a-zA-Z0-9_]+)\s*:\s*(.*)$/);
    if (topMatch) {
      const key = topMatch[1];
      const val = topMatch[2].trim();
      if (val === '') {
        data[key] = {};
        currentParent = key;
      } else {
        data[key] = parseYamlValue(val);
        currentParent = null;
      }
    }
  }
  return { hasFrontmatter: true, data, body };
}

export function updateYamlFrontmatter(mdText, updates) {
  const parsed = parseYamlFrontmatter(mdText);
  if (!parsed.hasFrontmatter) return mdText;
  const data = { ...parsed.data };
  for (const [k, v] of Object.entries(updates)) {
    if (k.includes('.')) {
      const [parent, child] = k.split('.');
      if (typeof data[parent] !== 'object' || Array.isArray(data[parent])) data[parent] = {};
      data[parent][child] = v;
    } else {
      data[k] = v;
    }
  }

  const lines = ['---'];
  for (const [k, v] of Object.entries(data)) {
    if (Array.isArray(v)) {
      lines.push(`${k}: [${v.join(', ')}]`);
    } else if (v && typeof v === 'object') {
      lines.push(`${k}:`);
      for (const [ck, cv] of Object.entries(v)) {
        lines.push(`  ${ck}: ${cv}`);
      }
    } else {
      lines.push(`${k}: ${v}`);
    }
  }
  lines.push('---');
  return `${lines.join('\n')}\n${parsed.body.replace(/^\r?\n/, '\n')}`;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function validateReferentialIntegrity(targetDir) {
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  if (!fs.existsSync(reqAiDir)) return { exists: false, passed: true, errors: [], warnings: [] };

  const errors = [];
  const warnings = [];

  // 1. Validar stakeholders.csv (7 columnas canónicas)
  const validStakeholders = new Set();
  const stkPath = path.join(reqAiDir, '02-operational', 'stakeholders.csv');
  if (fs.existsSync(stkPath)) {
    const csv = parseCsv(fs.readFileSync(stkPath, 'utf8'));
    if (!csv.valid) {
      errors.push(csv.error);
    } else {
      const headerMatch = CANONICAL_STAKEHOLDER_HEADERS.every((h, idx) => csv.headers[idx] === h);
      if (!headerMatch || csv.headers.length !== CANONICAL_STAKEHOLDER_HEADERS.length) {
        errors.push(`[REF-STK-SCHEMA] stakeholders.csv debe tener exactamente columnas: ${CANONICAL_STAKEHOLDER_HEADERS.join(',')}`);
      }
      for (const row of csv.rows) {
        if (row.stakeholder_id) validStakeholders.add(row.stakeholder_id.trim());
        if (row.role_code) validStakeholders.add(row.role_code.trim());
      }
    }
  }

  // 2. Validar scope-constraints.json (objectives + out_of_scope)
  const validObjectives = new Set();
  const scopePath = path.join(reqAiDir, '01-business', 'scope-constraints.json');
  if (fs.existsSync(scopePath)) {
    try {
      const sc = JSON.parse(fs.readFileSync(scopePath, 'utf8'));
      if (!Array.isArray(sc.out_of_scope)) errors.push('[DOC-BRS-AI] scope-constraints.json debe incluir out_of_scope[].');
      for (const obj of sc.objectives || []) {
        if (obj.id) validObjectives.add(obj.id.trim());
      }
      for (const br of sc.business_requirements || []) {
        if (br.id) validObjectives.add(br.id.trim());
      }
    } catch {
      errors.push('[DOC-BRS-AI] scope-constraints.json no es JSON válido.');
    }
  }

  // 3. Validar rnf-iso25010.json (9 características vigentes 2023)
  const validRnfs = new Set();
  const rnfPath = path.join(reqAiDir, '03-system-software', 'rnf-iso25010.json');
  if (fs.existsSync(rnfPath)) {
    try {
      const rnf = JSON.parse(fs.readFileSync(rnfPath, 'utf8'));
      for (const item of rnf.requirements || []) {
        if (item.id) validRnfs.add(item.id.trim());
        if (!ISO_25010_CHARACTERISTICS.includes(item.characteristic)) {
          errors.push(`[REF-ISO25010-ENUM] RNF "${item.id || '?'}" usa característica inválida "${item.characteristic}". Permitidas (2023): ${ISO_25010_CHARACTERISTICS.join(', ')}.`);
        }
      }
    } catch {
      errors.push('[REF-RNF-JSON] rnf-iso25010.json no es JSON válido.');
    }
  }

  // 4. Escenarios OpsCon disponibles
  const opsDir = path.join(reqAiDir, '02-operational', 'opscon');
  const opsFiles = fs.existsSync(opsDir) ? fs.readdirSync(opsDir).filter((n) => n.endsWith('.md')) : [];

  // 5. OpenAPI YAML disponible
  const openapiPath = path.join(reqAiDir, '03-system-software', 'contracts', 'openapi.yaml');
  const openapiTxt = fs.existsSync(openapiPath) ? fs.readFileSync(openapiPath, 'utf8') : '';

  // 6. Leer rf-catalog.json, rf/RF-*.md, rtm.csv y features/RF-*.feature
  const sysDir = path.join(reqAiDir, '03-system-software');
  const rfDir = path.join(sysDir, 'rf');
  const verDir = path.join(reqAiDir, '04-verification');
  const featDir = path.join(verDir, 'features');

  const catalogPath = path.join(sysDir, 'rf-catalog.json');
  let catalogReqs = [];
  if (fs.existsSync(catalogPath)) {
    try {
      const cat = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
      catalogReqs = cat.requirements || [];
    } catch {
      errors.push('[REF-CATALOG-JSON] rf-catalog.json no es JSON válido.');
    }
  }

  const rtmPath = path.join(verDir, 'rtm.csv');
  const rtmMap = new Map();
  if (fs.existsSync(rtmPath)) {
    const rtmCsv = parseCsv(fs.readFileSync(rtmPath, 'utf8'));
    if (!rtmCsv.valid) {
      errors.push(rtmCsv.error);
    } else {
      const headerOk = CANONICAL_RTM_HEADERS.every((h, idx) => rtmCsv.headers[idx] === h);
      if (!headerOk || rtmCsv.headers.length !== CANONICAL_RTM_HEADERS.length) {
        errors.push(`[REF-RTM-SCHEMA] rtm.csv debe tener columnas: ${CANONICAL_RTM_HEADERS.join(',')}`);
      }
      for (const row of rtmCsv.rows) {
        if (row.req_id) rtmMap.set(row.req_id.trim(), row);
      }
    }
  }

  const catalogIds = new Set(catalogReqs.map((r) => r.id));
  const rfFiles = fs.existsSync(rfDir) ? fs.readdirSync(rfDir).filter((n) => /^RF-.*\.md$/i.test(n)) : [];
  const featFiles = fs.existsSync(featDir) ? fs.readdirSync(featDir).filter((n) => /^RF-.*\.feature$/i.test(n)) : [];

  // Huérfanos en disco o en rtm.csv que no estén en rf-catalog.json
  for (const f of rfFiles) {
    const id = f.replace(/\.md$/i, '');
    if (!catalogIds.has(id)) errors.push(`[REF-1TO1-ORPHAN] Ficha rf/${f} no está registrada en rf-catalog.json.`);
  }
  for (const f of featFiles) {
    const id = f.replace(/\.feature$/i, '');
    if (!catalogIds.has(id)) errors.push(`[REF-1TO1-ORPHAN] Feature features/${f} no está registrada en rf-catalog.json.`);
  }
  for (const rtmId of rtmMap.keys()) {
    if (!catalogIds.has(rtmId)) errors.push(`[REF-1TO1-ORPHAN] Fila "${rtmId}" en rtm.csv no está registrada en rf-catalog.json.`);
  }

  // Verificar paridad 1:1 y frontmatter completo para cada RF en rf-catalog.json
  for (const catEntry of catalogReqs) {
    const id = catEntry.id;
    const rfAbs = path.join(rfDir, `${id}.md`);
    const featAbs = path.join(featDir, `${id}.feature`);
    const rtmRow = rtmMap.get(id);

    if (!fs.existsSync(rfAbs)) errors.push(`[REF-1TO1-MISSING] Falta ficha física rf/${id}.md para entrada en rf-catalog.json.`);
    if (!fs.existsSync(featAbs)) errors.push(`[REF-1TO1-MISSING] Falta archivo Gherkin features/${id}.feature para "${id}".`);
    if (!rtmRow) errors.push(`[REF-1TO1-MISSING] Falta fila de "${id}" en rtm.csv.`);
    if (!fs.existsSync(rfAbs)) continue;

    const parsed = parseYamlFrontmatter(fs.readFileSync(rfAbs, 'utf8'));
    if (!parsed.hasFrontmatter) {
      errors.push(`[DOC-SRS-AI] docs/requirements/03-system-software/rf/${id}.md debe iniciar con YAML frontmatter.`);
      continue;
    }

    const fm = parsed.data;
    const requiredScalar = ['id', 'title', 'rationale', 'status', 'priority', 'source_brs', 'opscon_ref', 'verification', 'feature_file'];
    for (const k of requiredScalar) {
      if (!fm[k] || String(fm[k]).trim() === '' || /^TBD$/i.test(String(fm[k]).trim())) {
        errors.push(`[REF-RF-ATTR] ${id}.md carece de atributo obligatorio "${k}".`);
      }
    }
    if (fm.id && fm.id !== id) errors.push(`[REF-RF-ATTR] ${id}.md tiene id="${fm.id}" distinto del nombre de archivo.`);
    if (fm.status && !RF_STATES.includes(fm.status)) {
      errors.push(`[REF-RF-ATTR] ${id}.md tiene status inválido "${fm.status}". Permitidos: ${RF_STATES.join(', ')}.`);
    }
    if (fm.verification && !VERIFICATION_METHODS.includes(fm.verification)) {
      errors.push(`[REF-RF-ATTR] ${id}.md tiene verification inválido "${fm.verification}". Permitidos: ${VERIFICATION_METHODS.join(', ')}.`);
    }
    if (!Array.isArray(fm.stakeholders) || fm.stakeholders.length === 0) {
      errors.push(`[REF-RF-ATTR] ${id}.md debe declarar stakeholders[] no vacío.`);
    }
    if (!Array.isArray(fm.rnf_refs) || fm.rnf_refs.length === 0) {
      errors.push(`[REF-RF-ATTR] ${id}.md debe declarar rnf_refs[] no vacío.`);
    }
    if (!fm.contracts || typeof fm.contracts !== 'object' || !fm.contracts.api || !fm.contracts.schema) {
      errors.push(`[REF-RF-ATTR] ${id}.md debe declarar contracts.api y contracts.schema.`);
    }

    // Consistencia de status
    if (fm.status && catEntry.status && fm.status !== catEntry.status) {
      errors.push(`[REF-STATUS-DRIFT] ${id}: status en RF-${id}.md ("${fm.status}") != rf-catalog.json ("${catEntry.status}").`);
    }
    if (fm.status && rtmRow && rtmRow.status && fm.status !== rtmRow.status) {
      errors.push(`[REF-STATUS-DRIFT] ${id}: status en RF-${id}.md ("${fm.status}") != rtm.csv ("${rtmRow.status}").`);
    }

    // Claves foráneas
    if (fm.source_brs && validObjectives.size > 0 && !validObjectives.has(fm.source_brs)) {
      errors.push(`[REF-FK-BRS] ${id}.md referencia source_brs="${fm.source_brs}" inexistente en scope-constraints.json.`);
    }
    if (fm.opscon_ref) {
      const prefix = String(fm.opscon_ref).toUpperCase();
      if (!opsFiles.some((f) => f.toUpperCase().startsWith(prefix))) {
        errors.push(`[REF-FK-OPSCON] ${id}.md referencia opscon_ref="${fm.opscon_ref}" sin archivo en 02-operational/opscon/.`);
      }
    }
    if (Array.isArray(fm.rnf_refs) && validRnfs.size > 0) {
      for (const rnfId of fm.rnf_refs) {
        if (!validRnfs.has(rnfId)) {
          errors.push(`[REF-FK-RNF] ${id}.md referencia RNF "${rnfId}" inexistente en rnf-iso25010.json.`);
        }
      }
    }
    if (Array.isArray(fm.stakeholders) && validStakeholders.size > 0) {
      for (const st of fm.stakeholders) {
        if (!validStakeholders.has(st)) {
          errors.push(`[REF-FK-STK] ${id}.md referencia stakeholder "${st}" inexistente en stakeholders.csv.`);
        }
      }
    }
    if (fm.contracts && fm.contracts.api && !/^TBD$/i.test(String(fm.contracts.api).trim())) {
      const apiParts = String(fm.contracts.api).trim().split(/\s+/);
      const apiPath = apiParts.find((p) => p.startsWith('/')) || apiParts[apiParts.length - 1];
      if (!openapiTxt || !openapiTxt.includes(apiPath)) {
        errors.push(`[REF-FK-OPENAPI] ${id}.md declara endpoint "${apiPath}" ausente en contracts/openapi.yaml.`);
      }
    }
  }

  // 7. Linter activo de forbidden_aliases (00-governance/glossary.json)
  const glossaryPath = path.join(reqAiDir, '00-governance', 'glossary.json');
  if (fs.existsSync(glossaryPath)) {
    try {
      const glossary = JSON.parse(fs.readFileSync(glossaryPath, 'utf8'));
      const aliases = (glossary.terms || [])
        .flatMap((t) => (Array.isArray(t.forbidden_aliases) ? t.forbidden_aliases : []))
        .map((a) => String(a).trim())
        .filter((a) => a.length >= 3);

      if (aliases.length > 0) {
        const scanTargets = [];
        for (const f of rfFiles) scanTargets.push({ rel: `03-system-software/rf/${f}`, abs: path.join(rfDir, f) });
        for (const f of opsFiles) scanTargets.push({ rel: `02-operational/opscon/${f}`, abs: path.join(opsDir, f) });
        const contractsDir = path.join(sysDir, 'contracts');
        if (fs.existsSync(contractsDir)) {
          for (const f of fs.readdirSync(contractsDir)) {
            const abs = path.join(contractsDir, f);
            if (fs.statSync(abs).isFile()) scanTargets.push({ rel: `03-system-software/contracts/${f}`, abs });
          }
        }

        for (const target of scanTargets) {
          const text = fs.readFileSync(target.abs, 'utf8');
          for (const alias of aliases) {
            const re = new RegExp(`\\b${escapeRegExp(alias)}\\b`, 'i');
            if (re.test(text)) {
              errors.push(`[REF-GLOSSARY-FORBIDDEN] Término prohibido "${alias}" (glossary.json) detectado en docs/requirements/${target.rel}.`);
            }
          }
        }
      }
    } catch {
      errors.push('[REF-GLOSSARY-JSON] glossary.json no es JSON válido.');
    }
  }

  return { exists: true, passed: errors.length === 0, errors, warnings };
}
