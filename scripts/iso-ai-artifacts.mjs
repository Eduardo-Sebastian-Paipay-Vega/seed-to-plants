import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  RF_STATES,
  CANONICAL_STAKEHOLDER_HEADERS,
  CANONICAL_RTM_HEADERS,
  serializeCsvRow,
  parseCsv,
  parseYamlFrontmatter,
  updateYamlFrontmatter,
  validateReferentialIntegrity,
} from './iso-referential-validator.mjs';

export const TOKEN_CEILINGS = {
  glossary: 1800,
  governance: 1500,
  brsBundle: 3500,
  conopsBundle: 3500,
  opsconScenario: 1600,
  strsBundle: 2800,
  syrsBundle: 4500,
  srsIndexBundle: 2200,
  rfCard: 1100,
  rnfBundle: 2800,
  contractFile: 3500,
  rtmCsv: 3500,
  featureFile: 900,
  turnContextPack: 9000,
};

export function estimateTokens(textOrPath) {
  if (!textOrPath) return 0;
  let text = textOrPath;
  if (!textOrPath.includes('\n') && textOrPath.length < 300 && fs.existsSync(textOrPath) && fs.statSync(textOrPath).isFile()) {
    text = fs.readFileSync(textOrPath, 'utf8');
  }
  return Math.ceil(Buffer.byteLength(text, 'utf8') / 4);
}

function sha256File(absPath) {
  // CRLF -> LF: el mismo contrato debe dar el mismo hash en Windows y en CI
  const text = fs.readFileSync(absPath).toString('latin1').replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(text, 'latin1').digest('hex');
}

function writeIfNeeded(absPath, content, force = false) {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  if (!fs.existsSync(absPath) || force) {
    fs.writeFileSync(absPath, content, 'utf8');
    return true;
  }
  return false;
}

function slugify(str) {
  return (str || 'flujo')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'flujo';
}

function ensureGovernanceDocs(reqAiDir, today, force = false) {
  const created = [];
  const govDir = path.join(reqAiDir, '00-governance');

  const glossaryPath = path.join(govDir, 'glossary.json');
  const glossary = {
    version: '1.0.0',
    terms: [
      {
        business_term: 'Solicitud',
        code_entity: 'ServiceRequest',
        db_table: 'service_requests',
        definition: 'Trámite registrado por un interesado para atención operativa trazable.',
        forbidden_aliases: ['TicketSimple', 'PedidoTemp', 'RequestDraft'],
      },
      {
        business_term: 'Penalidad por Retraso',
        code_entity: 'DelayPenalty',
        db_table: 'order_penalties',
        definition: 'Cargo calculado sobre una orden entregada fuera de plazo según reglas vigentes.',
        forbidden_aliases: ['Multa', 'Fine', 'Sancion'],
      },
    ],
  };
  if (writeIfNeeded(glossaryPath, JSON.stringify(glossary, null, 2) + '\n', force)) created.push(glossaryPath);

  const changelogPath = path.join(govDir, 'CHANGELOG-REQ.md');
  const changelog = [
    '# CHANGELOG-REQ — Historial de Requisitos',
    '',
    `- **${today} · v1.0.0:** Inicialización de arquitectura híbrida lista para IA (\`docs/requirements/\`).`,
    '',
  ].join('\n');
  if (writeIfNeeded(changelogPath, changelog, force)) created.push(changelogPath);

  const baselinePath = path.join(govDir, 'baseline.json');
  if (!fs.existsSync(baselinePath) || force) {
    const base = {
      version: '1.0.0',
      updatedAt: today,
      tokenBudgetPerTurn: { min: 4000, max: TOKEN_CEILINGS.turnContextPack },
      artifacts: {},
    };
    writeIfNeeded(baselinePath, JSON.stringify(base, null, 2) + '\n', force);
    created.push(baselinePath);
  }

  return created;
}

function buildRfMarkdown(rf) {
  return [
    '---',
    `id: ${rf.id}`,
    `title: ${rf.title}`,
    `rationale: ${rf.rationale || 'Garantizar operación trazable y verificable alineada al objetivo de negocio.'}`,
    `status: ${rf.status || 'draft'}`,
    `priority: ${rf.priority || 'high'}`,
    `source_brs: ${rf.sourceBrs || 'OBJ-01'}`,
    `opscon_ref: ${rf.opsconRef || 'ESC-001'}`,
    `stakeholders: [${(rf.stakeholders || ['STK-01', 'STK-02']).join(', ')}]`,
    'contracts:',
    `  api: ${rf.api || 'TBD'}`,
    `  schema: ${rf.schema || 'ServiceRequestResult'}`,
    `rnf_refs: [${(rf.rnfRefs || ['RNF-PERF-01', 'RNF-SEC-01']).join(', ')}]`,
    `verification: ${rf.verification || 'test'}`,
    `feature_file: ${rf.featureFile || `docs/requirements/04-verification/features/${rf.id}.feature`}`,
    '---',
    '',
    '## Descripción',
    rf.description || `Cuando un actor autorizado ejecuta la operación ${rf.id}, el sistema DEBE procesar y persistir el resultado de forma atómica y trazable.`,
    '',
    '## Reglas de Negocio',
    `1. **RN-${rf.id.replace(/^RF-/, '')}.1 (Validación de dominio):** Verificar precondiciones obligatorias antes de persistir.`,
    `2. **RN-${rf.id.replace(/^RF-/, '')}.2 (Trazabilidad):** Registrar marca temporal y usuario responsable en auditoría.`,
    '',
    '## Excepciones y Errores Esperados',
    '- `409 Conflict` (`STATE_CONFLICT`): Si el recurso no está en el estado requerido.',
    '- `422 Unprocessable Entity` (`VALIDATION_ERROR`): Si algún campo incumple las reglas de dominio.',
    '',
  ].join('\n');
}

function buildFeatureContent(rf) {
  return [
    '# language: es',
    `Característica: ${rf.id} — ${rf.title}`,
    `  Como stakeholder autorizado (${(rf.stakeholders || ['SOLICITANTE']).join(', ')})`,
    `  Quiero ejecutar ${rf.title}`,
    `  Para cumplir con ${rf.sourceBrs || 'OBJ-01'} (${rf.opsconRef || 'ESC-001'})`,
    '',
    `  Escenario: Flujo principal exitoso de ${rf.id}`,
    '    Dado un actor autenticado con permisos vigentes y datos válidos',
    `    Cuando invoca "${rf.api || 'POST /api/v1/requests'}"`,
    '    Entonces el sistema responde con estado exitoso y persiste el cambio de forma trazable',
    '',
    `  Escenario: Rechazo por validación de dominio en ${rf.id}`,
    '    Dado un actor autenticado con entrada inválida o estado incompatible',
    `    Cuando invoca "${rf.api || 'POST /api/v1/requests'}"`,
    '    Entonces el sistema responde HTTP 409 o 422 sin alterar el estado persistido',
    '',
  ].join('\n');
}

function buildRtmCsvLine(rf) {
  const rnfs = (rf.rnfRefs || ['RNF-PERF-01', 'RNF-SEC-01']).join('|');
  const ep = rf.api || 'TBD';
  const mod = rf.module || 'TBD';
  const testFile = rf.testFile || 'TBD';
  const status = rf.status || 'draft';
  return serializeCsvRow([rf.id, rf.sourceBrs || 'OBJ-01', rf.opsconRef || 'ESC-001', rnfs, ep, mod, testFile, status]);
}

function renderIndexMd(catalog) {
  const rows = (catalog.requirements || []).map(
    (r) => `| \`${r.id}\` | ${r.title} | ${r.priority} | ${r.status} | \`${r.path}\` | \`${r.feature_file}\` | ~${r.est_tokens} |`,
  );
  return [
    '---',
    'title: Índice Maestro de Requisitos de Software (SRS)',
    `version: ${catalog.version || '1.0.0'}`,
    '---',
    '',
    '# Índice Maestro SRS (`docs/requirements/03-system-software/`)',
    '',
    '| ID | Título | Prioridad | Estado | Ficha Atómica | Prueba Gherkin | Tokens Est. |',
    '| :--- | :--- | :---: | :---: | :--- | :--- | :---: |',
    ...rows,
    '',
  ].join('\n');
}

export function createComponentArtifacts(targetDir, component, opts = {}) {
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  const today = new Date().toISOString().slice(0, 10);
  const inc = opts.incremento || 'INC-01';
  const force = Boolean(opts.force);
  const comp = (component || 'todos').toLowerCase();
  const created = [];

  for (const f of ensureGovernanceDocs(reqAiDir, today, force)) created.push(f);

  const bizDir = path.join(reqAiDir, '01-business');
  const opDir = path.join(reqAiDir, '02-operational');
  const opsconDir = path.join(opDir, 'opscon');
  const sysDir = path.join(reqAiDir, '03-system-software');
  const rfDir = path.join(sysDir, 'rf');
  const contractsDir = path.join(sysDir, 'contracts');
  const verDir = path.join(reqAiDir, '04-verification');
  const featuresDir = path.join(verDir, 'features');

  const runAll = comp === 'todos' || comp === 'all';

  if (runAll || comp === 'brs') {
    const brsMd = [
      '---',
      'id: BRS-001',
      `title: ${opts.title || 'Especificación de Requisitos de Negocio'}`,
      `date: ${today}`,
      'status: approved',
      '---',
      '',
      '# BRS — Negocio y Alcance',
      '',
      '## Objetivos Estratégicos (`OBJ-XX`)',
      '- **`OBJ-01`:** Reducir en 30% el tiempo de atención operativa en 90 días.',
      '',
      '## Indicadores (`KPI-XX`) y Requisitos de Negocio (`BR-XX`)',
      '- **`KPI-01`:** Tiempo promedio <= 33h (Base: 48h).',
      '- **`BR-01` [Must -> `OBJ-01`]:** Registro y seguimiento trazable de solicitudes.',
      '',
    ].join('\n');
    const brsPath = path.join(bizDir, 'brs.md');
    if (writeIfNeeded(brsPath, brsMd, force)) created.push(brsPath);

    const scopeJson = {
      version: '1.0.0',
      project: opts.project || path.basename(targetDir),
      objectives: [{ id: 'OBJ-01', smart_goal: 'Reducir en 30% el tiempo de atención operativa en 90 días.' }],
      kpis: [{ id: 'KPI-01', baseline: '48h', target: '33h', deadline_days: 90 }],
      in_scope: ['Registro digital de solicitudes', 'Seguimiento trazable por código único'],
      out_of_scope: ['Pasarelas de pago comercial', 'Hardware propietario no autorizado'],
      constraints: ['Cumplimiento normativo de protección de datos personales'],
    };
    const scopePath = path.join(bizDir, 'scope-constraints.json');
    if (writeIfNeeded(scopePath, JSON.stringify(scopeJson, null, 2) + '\n', force)) created.push(scopePath);
  }

  if (runAll || comp === 'conops') {
    const conopsMd = [
      '---',
      'id: CONOPS-001',
      `date: ${today}`,
      'view: C4-Level-1-Black-Box',
      '---',
      '',
      '# ConOps — Operación Organizacional Global',
      '',
      '## As-Is vs To-Be',
      '- **As-Is:** Gestión manual dispersa sin trazabilidad central.',
      '- **To-Be:** Interacción unificada con la caja negra del sistema (`Inputs -> Outputs`).',
      '',
      '## Escenarios Estratégicos (`CON-ESC-XX`) e Impactos',
      '- **`CON-ESC-01` (`OBJ-01`):** Solicitud recibida, validada y resuelta dentro de SLA.',
      '- **Impactos:** Reducción operativa de 30% y trazabilidad auditable.',
      '',
    ].join('\n');
    const conopsPath = path.join(bizDir, 'conops.md');
    if (writeIfNeeded(conopsPath, conopsMd, force)) created.push(conopsPath);

    const mmd = [
      'flowchart LR',
      '    STK(["Interesados / Actores Externos"]) -->|"Inputs: Solicitudes y Documentos"| SOI["Sistema de Interés (Caja Negra)"]',
      '    SOI -->|"Outputs: Códigos y Resoluciones"| STK',
      '    SOI <-->|"Fronteras / Interfaces Externas"| EXT["Servicios Externos y Auditoría"]',
      '',
    ].join('\n');
    const mmdPath = path.join(bizDir, 'context-map.mmd');
    if (writeIfNeeded(mmdPath, mmd, force)) created.push(mmdPath);
  }

  if (opts.project) {
    const scopePath = path.join(bizDir, 'scope-constraints.json');
    if (fs.existsSync(scopePath)) {
      try {
        const sc = JSON.parse(fs.readFileSync(scopePath, 'utf8'));
        if (sc.project !== opts.project) {
          sc.project = opts.project;
          fs.writeFileSync(scopePath, JSON.stringify(sc, null, 2) + '\n', 'utf8');
        }
      } catch { /* ignorar JSON inválido */ }
    }
  }

  if (runAll || comp === 'strs' || ((comp === 'srs' || comp === 'rf') && !fs.existsSync(path.join(opDir, 'stakeholders.csv')))) {
    const seedForce = runAll || comp === 'strs' ? force : false;
    const csv = [
      serializeCsvRow(CANONICAL_STAKEHOLDER_HEADERS),
      serializeCsvRow(['STK-01', 'SOLICITANTE', 'Usuario Solicitante', 'Operativo', 'Alto', 'Medio', '>= 95% de envíos en <= 3 min sin soporte']),
      serializeCsvRow(['STK-02', 'OPERADOR', 'Mesa de Soporte', 'Soporte', 'Medio', 'Alto', '>= 98% de consultas resueltas en <= 15 s']),
      '',
    ].join('\n');
    const csvPath = path.join(opDir, 'stakeholders.csv');
    if (writeIfNeeded(csvPath, csv, seedForce)) created.push(csvPath);

    const rulesMd = [
      '---',
      'id: STRS-RULES-001',
      `increment: ${inc}`,
      '---',
      '',
      '# StRS — Reglas de Dominio y Criterios por Perfil',
      '',
      '- **`STRS-01` (`STK-01` -> `OBJ-01`):** Toda solicitud debe quedar confirmada al usuario con código único. **`MoE`:** `>= 95%` en `<= 3 min`.',
      '- **`STRS-02` (`STK-02` -> `OBJ-01`):** Soporte debe consultar historial cronológico sin alterar datos. **`MoE`:** `<= 15 s`.',
      '',
    ].join('\n');
    const rulesPath = path.join(opDir, 'strs-rules.md');
    if (writeIfNeeded(rulesPath, rulesMd, seedForce)) created.push(rulesPath);
  }

  if (runAll || comp === 'opscon' || comp === 'esc') {
    const escId = (opts.id || 'ESC-001').toUpperCase();
    const escTitle = opts.title || 'Registro y seguimiento de solicitud';
    const escSlug = opts.slug || slugify(escTitle);
    const escPath = path.join(opsconDir, `${escId}-${escSlug}.md`);
    const escMd = [
      '---',
      `id: ${escId}`,
      `title: ${escTitle}`,
      `increment: ${inc}`,
      'status: approved',
      'actors: [STK-01, STK-02]',
      `source_brs: ${opts.brs || 'OBJ-01'}`,
      'strs_refs: [STRS-01]',
      'modes: [Normal, Degradado]',
      '---',
      '',
      `# ${escId} — ${escTitle}`,
      '',
      '## Precondición y Disparador',
      '- **Precondición:** Actor autenticado con sesión válida.',
      '- **Disparador:** El actor inicia el flujo operativo desde el portal.',
      '',
      '## Flujo Principal',
      '1. El actor completa los campos obligatorios del trámite.',
      '2. El sistema valida integridad y reglas de negocio.',
      '3. El sistema emite confirmación trazable con código único.',
      '',
      '## Excepciones y Postcondición',
      '- **Excepción E1:** Datos inválidos -> muestra error accionable sin perder la captura.',
      '- **Postcondición:** Registro persistido y disponible para consulta en `<= 2 s`.',
      '',
    ].join('\n');
    if (writeIfNeeded(escPath, escMd, force || comp === 'esc')) created.push(escPath);
  }

  if (comp === 'syrs' || (runAll && opts.conSyrs)) {
    const syrsMd = [
      '---',
      'id: SYRS-001',
      `date: ${today}`,
      'status: active',
      '---',
      '',
      '# SyRS — Requisitos del Sistema Integrado',
      '',
      '## Frontera del Sistema (`System Boundary`)',
      '- Integra frontend web, API backend, base de datos relacional y capa perimetral TLS.',
      '',
      '## Requisitos y Matriz RTVM (`I | A | D | T`)',
      '- **`SYS-FUNC-001` (`STRS-01`):** Procesamiento transaccional end-to-end. Método: `T`.',
      '- **`SYS-INT-001` (`STRS-01`):** Frontera perimetral HTTPS TLS 1.3. Método: `I`.',
      '',
    ].join('\n');
    const syrsPath = path.join(sysDir, 'syrs.md');
    if (writeIfNeeded(syrsPath, syrsMd, force)) created.push(syrsPath);

    const sysYaml = [
      'version: "1.0.0"',
      'system_boundary:',
      '  nodes:',
      '    - id: edge-gateway',
      '      protocol: HTTPS',
      '      port: 443',
      '      tls_min: "1.3"',
      '      rate_limit_rpm: 120',
      '      max_latency_p95_ms: 500',
      '      verification_method: I',
      '    - id: core-api',
      '      protocol: HTTP/2',
      '      port: 8080',
      '      max_latency_p95_ms: 300',
      '      verification_method: T',
      '',
    ].join('\n');
    const sysYamlPath = path.join(sysDir, 'system-interfaces.yaml');
    if (writeIfNeeded(sysYamlPath, sysYaml, force)) created.push(sysYamlPath);
  }

  if (runAll || comp === 'srs' || comp === 'rf') {
    const rnfJson = {
      version: '1.0.0',
      standard: 'ISO/IEC 25010:2023',
      thresholds: {
        p95_ms: 300,
        rbac_enabled: true,
        rate_limit_rpm: 120,
        wcag_level: 'AA',
        availability_pct: 99.9,
        rpo_minutes: 15,
        rto_minutes: 60,
      },
      requirements: [
        {
          id: 'RNF-PERF-01',
          characteristic: 'performance_efficiency',
          statement: 'El percentil 95 de respuesta en consulta DEBE ser <= 300 ms con 200 usuarios concurrentes.',
          verification: 'test',
        },
        {
          id: 'RNF-SEC-01',
          characteristic: 'security',
          statement: 'Toda ruta protegida DEBE exigir sesión válida en cookie HttpOnly y autorización RBAC server-side.',
          verification: 'inspection',
        },
      ],
    };
    const rnfPath = path.join(sysDir, 'rnf-iso25010.json');
    if (writeIfNeeded(rnfPath, JSON.stringify(rnfJson, null, 2) + '\n', force)) created.push(rnfPath);

    const secMd = [
      '---',
      'id: SEC-POLICIES-001',
      'standard: OWASP-ASVS-L2',
      '---',
      '',
      '# Políticas de Seguridad (ISO/IEC 25010)',
      '- Autenticación mediante cookies `HttpOnly`, `Secure` y `SameSite=Lax`.',
      '- Validación estricta de esquemas en servidor y control RBAC en cada endpoint.',
      '- Cero secretos en repositorio y auditoría continua con `seed seguridad auditar --strict`.',
      '',
    ].join('\n');
    const secPath = path.join(sysDir, 'security-policies.md');
    if (writeIfNeeded(secPath, secMd, force)) created.push(secPath);

    const openapi = [
      'openapi: "3.1.0"',
      'info:',
      `  title: ${path.basename(targetDir)} API`,
      '  version: "1.0.0"',
      'paths:',
      '  /api/v1/requests:',
      '    post:',
      '      summary: Registrar solicitud trazable (RF-001)',
      '      responses:',
      '        "201":',
      '          description: Solicitud registrada',
      '        "422":',
      '          description: Error de validación',
      '',
    ].join('\n');
    const openapiPath = path.join(contractsDir, 'openapi.yaml');
    if (writeIfNeeded(openapiPath, openapi, force)) created.push(openapiPath);

    const schemaSql = [
      '-- Contrato relacional base (docs/requirements/03-system-software/contracts/schema.sql)',
      'CREATE TABLE IF NOT EXISTS service_requests (',
      '  id UUID PRIMARY KEY,',
      '  code VARCHAR(32) NOT NULL UNIQUE,',
      '  requester_id UUID NOT NULL,',
      '  status VARCHAR(24) NOT NULL,',
      '  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()',
      ');',
      '',
    ].join('\n');
    const schemaPath = path.join(contractsDir, 'schema.sql');
    if (writeIfNeeded(schemaPath, schemaSql, force)) created.push(schemaPath);

    const eventsJson = {
      version: '1.0.0',
      events: [
        { name: 'ServiceRequestCreated', producer: 'requests-service', payload: ['id', 'code', 'createdAt'] },
      ],
    };
    const eventsPath = path.join(contractsDir, 'domain-events.json');
    if (writeIfNeeded(eventsPath, JSON.stringify(eventsJson, null, 2) + '\n', force)) created.push(eventsPath);

    const rfSpec = {
      id: (opts.id || 'RF-001').toUpperCase(),
      title: opts.title || 'Registro de solicitud trazable',
      rationale: opts.rationale || 'Garantizar operación trazable y verificable alineada al objetivo de negocio.',
      status: opts.status || 'draft',
      priority: opts.priority || 'high',
      sourceBrs: opts.brs || 'OBJ-01',
      opsconRef: opts.esc || 'ESC-001',
      stakeholders: ['STK-01', 'STK-02'],
      api: opts.api || 'TBD',
      schema: opts.schema || 'ServiceRequestResult',
      rnfRefs: ['RNF-PERF-01', 'RNF-SEC-01'],
      module: opts.module || 'TBD',
      testFile: opts.testFile || 'TBD',
      featureFile: `docs/requirements/04-verification/features/${(opts.id || 'RF-001').toUpperCase()}.feature`,
    };

    const rfCardPath = path.join(rfDir, `${rfSpec.id}.md`);
    const rfCardText = buildRfMarkdown(rfSpec);
    if (writeIfNeeded(rfCardPath, rfCardText, force || comp === 'rf')) created.push(rfCardPath);

    const featPath = path.join(featuresDir, `${rfSpec.id}.feature`);
    if (writeIfNeeded(featPath, buildFeatureContent(rfSpec), force || comp === 'rf')) created.push(featPath);

    // Sincronizar rf-catalog.json e index.md
    const catalogPath = path.join(sysDir, 'rf-catalog.json');
    let catalog = { version: '1.0.0', requirements: [] };
    if (fs.existsSync(catalogPath) && !force) {
      try {
        catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
      } catch {
        catalog = { version: '1.0.0', requirements: [] };
      }
    }
    const entry = {
      id: rfSpec.id,
      title: rfSpec.title,
      status: rfSpec.status,
      priority: rfSpec.priority,
      source_brs: rfSpec.sourceBrs,
      opscon_ref: rfSpec.opsconRef,
      path: `docs/requirements/03-system-software/rf/${rfSpec.id}.md`,
      feature_file: rfSpec.featureFile,
      est_tokens: estimateTokens(rfCardText),
    };
    const idxExisting = (catalog.requirements || []).findIndex((r) => r.id === rfSpec.id);
    if (idxExisting >= 0) catalog.requirements[idxExisting] = entry;
    else catalog.requirements.push(entry);

    fs.mkdirSync(sysDir, { recursive: true });
    fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
    if (!created.includes(catalogPath)) created.push(catalogPath);

    const indexPath = path.join(sysDir, 'index.md');
    fs.writeFileSync(indexPath, renderIndexMd(catalog), 'utf8');
    if (!created.includes(indexPath)) created.push(indexPath);

    // Sincronizar rtm.csv (RFC 4180 real)
    const rtmCsvPath = path.join(verDir, 'rtm.csv');
    const csvHeader = serializeCsvRow(CANONICAL_RTM_HEADERS);
    let lines = [csvHeader];
    if (fs.existsSync(rtmCsvPath) && !force) {
      const parsedCsv = parseCsv(fs.readFileSync(rtmCsvPath, 'utf8'));
      if (parsedCsv.valid && parsedCsv.rawRows.length > 0) {
        lines = parsedCsv.rawRows.map((r) => serializeCsvRow(r));
      }
    }
    const newRow = buildRtmCsvLine(rfSpec);
    const rowIdx = lines.findIndex((l, i) => i > 0 && l.startsWith(`${rfSpec.id},`));
    if (rowIdx >= 0) lines[rowIdx] = newRow;
    else lines.push(newRow);
    fs.mkdirSync(verDir, { recursive: true });
    fs.writeFileSync(rtmCsvPath, lines.join('\n') + '\n', 'utf8');
    if (!created.includes(rtmCsvPath)) created.push(rtmCsvPath);
  }

  syncDerivedRtmJson(targetDir);
  return { dir: reqAiDir, component: comp, created };
}

export function syncDerivedRtmJson(targetDir) {
  const legacyDir = path.join(targetDir, 'docs', 'requisitos');
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  if (!fs.existsSync(legacyDir) || !fs.existsSync(reqAiDir)) return null;

  const rtmJsonPath = path.join(legacyDir, '05-RTM.json');
  let rtm = {
    version: '1.0.0',
    activeIncrement: 'INC-01',
    syrsConsolidated: !fs.existsSync(path.join(reqAiDir, '03-system-software', 'syrs.md')),
    businessObjectives: [],
    businessRequirements: [],
    stakeholderNeeds: [{ id: 'STRS-01', stakeholderId: 'STK-01', businessObjectiveId: 'OBJ-01', need: 'Necesidad base' }],
    operationalScenarios: [],
    systemRequirements: [],
    softwareRequirements: [],
    changeHistory: [],
  };
  if (fs.existsSync(rtmJsonPath)) {
    try {
      rtm = JSON.parse(fs.readFileSync(rtmJsonPath, 'utf8'));
    } catch { /* mantener default */ }
  }

  // Sincronizar objectives desde scope-constraints.json
  const scopePath = path.join(reqAiDir, '01-business', 'scope-constraints.json');
  if (fs.existsSync(scopePath)) {
    try {
      const sc = JSON.parse(fs.readFileSync(scopePath, 'utf8'));
      for (const obj of sc.objectives || []) {
        if (!rtm.businessObjectives.some((o) => o.id === obj.id)) {
          rtm.businessObjectives.push({ id: obj.id, title: obj.smart_goal || obj.id, metric: obj.smart_goal || '' });
        }
      }
    } catch { /* ignorar */ }
  }

  // Sincronizar operationalScenarios desde opscon/ESC-*.md
  const opsDir = path.join(reqAiDir, '02-operational', 'opscon');
  if (fs.existsSync(opsDir)) {
    for (const f of fs.readdirSync(opsDir).filter((n) => n.endsWith('.md'))) {
      const parsed = parseYamlFrontmatter(fs.readFileSync(path.join(opsDir, f), 'utf8'));
      if (parsed.hasFrontmatter && parsed.data.id) {
        const eid = parsed.data.id;
        const stRsId = Array.isArray(parsed.data.strs_refs) && parsed.data.strs_refs[0] ? parsed.data.strs_refs[0] : 'STRS-01';
        const actor = Array.isArray(parsed.data.actors) && parsed.data.actors[0] ? parsed.data.actors[0] : 'STK-01';
        if (!rtm.operationalScenarios.some((o) => o.id === eid)) {
          rtm.operationalScenarios.push({ id: eid, stRsId, title: parsed.data.title || eid, actor });
        }
      }
    }
  }

  // Sincronizar softwareRequirements desde rf-catalog.json + rf/*.md + rtm.csv
  const catalogPath = path.join(reqAiDir, '03-system-software', 'rf-catalog.json');
  const rtmCsvPath = path.join(reqAiDir, '04-verification', 'rtm.csv');
  const rtmRows = new Map();
  if (fs.existsSync(rtmCsvPath)) {
    const csv = parseCsv(fs.readFileSync(rtmCsvPath, 'utf8'));
    if (csv.valid) csv.rows.forEach((r) => rtmRows.set(r.req_id, r));
  }

  if (fs.existsSync(catalogPath)) {
    try {
      const cat = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
      for (const entry of cat.requirements || []) {
        const rfAbs = path.join(reqAiDir, '03-system-software', 'rf', `${entry.id}.md`);
        const fm = fs.existsSync(rfAbs) ? parseYamlFrontmatter(fs.readFileSync(rfAbs, 'utf8')).data : {};
        const csvRow = rtmRows.get(entry.id) || {};
        const legacyStatus = ['approved', 'implemented', 'verified'].includes(entry.status) ? 'ACTIVO' : 'EN_ESPECIFICACION';
        const item = {
          id: entry.id,
          type: 'RF',
          increment: rtm.activeIncrement || 'INC-01',
          status: legacyStatus,
          aiStatus: entry.status,
          iso25010: 'Adecuacion Funcional',
          statement: entry.title || entry.id,
          upstreamStRs: ['STRS-01'],
          upstreamOpsCon: [fm.opscon_ref || entry.opscon_ref || 'ESC-001'],
          module: csvRow.code_module && csvRow.code_module !== 'TBD' ? csvRow.code_module : 'MOD-SSOT',
          contracts: [fm.contracts?.api || csvRow.api_endpoint || 'TBD'],
          gherkin: 'Dado un actor autorizado, Cuando ejecuta la operación, Entonces recibe resultado verificable.',
          qaVerification: csvRow.test_file && csvRow.test_file !== 'TBD' ? csvRow.test_file : entry.feature_file,
        };
        const idx = (rtm.softwareRequirements || []).findIndex((r) => r.id === entry.id);
        if (idx >= 0) rtm.softwareRequirements[idx] = { ...rtm.softwareRequirements[idx], ...item };
        else rtm.softwareRequirements.push(item);
      }
    } catch { /* ignorar */ }
  }

  fs.writeFileSync(rtmJsonPath, JSON.stringify(rtm, null, 2) + '\n', 'utf8');
  return rtmJsonPath;
}

export function transitionRfStatus(targetDir, rfIdRaw, targetStatusRaw, opts = {}) {
  const rfId = (rfIdRaw || '').toUpperCase();
  const targetStatus = (targetStatusRaw || '').toLowerCase();
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  const sysDir = path.join(reqAiDir, '03-system-software');
  const rfPath = path.join(sysDir, 'rf', `${rfId}.md`);
  const verDir = path.join(reqAiDir, '04-verification');
  const rtmCsvPath = path.join(verDir, 'rtm.csv');
  const catalogPath = path.join(sysDir, 'rf-catalog.json');
  const errors = [];

  if (!RF_STATES.includes(targetStatus)) {
    return { passed: false, rfId, targetStatus, errors: [`[STATE-INVALID] Estado destino inválido "${targetStatus}". Permitidos: ${RF_STATES.join(', ')}.`] };
  }
  if (!fs.existsSync(rfPath)) {
    return { passed: false, rfId, targetStatus, errors: [`[STATE-NOT-FOUND] No existe ${rfPath}.`] };
  }

  let rfText = fs.readFileSync(rfPath, 'utf8');
  const updates = {};
  if (opts.api) updates['contracts.api'] = opts.api;
  if (opts.schema) updates['contracts.schema'] = opts.schema;
  if (Object.keys(updates).length > 0) {
    rfText = updateYamlFrontmatter(rfText, updates);
    fs.writeFileSync(rfPath, rfText, 'utf8');
  }

  // Actualizar rtm.csv si se pasan --api, --module o --test-file
  let rtmRows = [];
  if (fs.existsSync(rtmCsvPath)) {
    const parsedCsv = parseCsv(fs.readFileSync(rtmCsvPath, 'utf8'));
    if (parsedCsv.valid) rtmRows = parsedCsv.rows;
  }
  let rtmRow = rtmRows.find((r) => r.req_id === rfId);
  if (rtmRow && (opts.api || opts.module || opts.testFile)) {
    if (opts.api) rtmRow.api_endpoint = opts.api;
    if (opts.module) rtmRow.code_module = opts.module;
    if (opts.testFile) rtmRow.test_file = opts.testFile;
    const csvLines = [serializeCsvRow(CANONICAL_RTM_HEADERS), ...rtmRows.map((r) => serializeCsvRow(CANONICAL_RTM_HEADERS.map((h) => r[h] ?? '')))];
    fs.writeFileSync(rtmCsvPath, csvLines.join('\n') + '\n', 'utf8');
  }

  const parsedRf = parseYamlFrontmatter(rfText);
  const fm = parsedRf.data;
  const currentStatus = (fm.status || 'draft').toLowerCase();
  const curIdx = RF_STATES.indexOf(currentStatus);
  const tgtIdx = RF_STATES.indexOf(targetStatus);

  if (tgtIdx !== curIdx && tgtIdx !== curIdx + 1) {
    return {
      passed: false,
      rfId,
      from: currentStatus,
      to: targetStatus,
      errors: [`[STATE-INVALID-JUMP] Transición no permitida "${currentStatus} -> ${targetStatus}". Orden obligatorio: ${RF_STATES.join(' -> ')}.`],
    };
  }

  // Evaluar compuerta de entrada al estado destino
  if (targetStatus === 'specified' || tgtIdx >= 1) {
    if (!fm.rationale || /^TBD$/i.test(String(fm.rationale).trim())) {
      errors.push(`[GATE-SPECIFIED] ${rfId} exige rationale no vacío.`);
    }
    const scopePath = path.join(reqAiDir, '01-business', 'scope-constraints.json');
    if (fs.existsSync(scopePath)) {
      const sc = JSON.parse(fs.readFileSync(scopePath, 'utf8'));
      const objs = new Set([...(sc.objectives || []).map((o) => o.id), ...(sc.business_requirements || []).map((b) => b.id)]);
      if (!objs.has(fm.source_brs)) errors.push(`[GATE-SPECIFIED] source_brs="${fm.source_brs}" no existe en scope-constraints.json.`);
    }
    const opsDir = path.join(reqAiDir, '02-operational', 'opscon');
    const opsFiles = fs.existsSync(opsDir) ? fs.readdirSync(opsDir).filter((n) => n.endsWith('.md')) : [];
    if (!fm.opscon_ref || !opsFiles.some((f) => f.toUpperCase().startsWith(String(fm.opscon_ref).toUpperCase()))) {
      errors.push(`[GATE-SPECIFIED] opscon_ref="${fm.opscon_ref}" no existe en 02-operational/opscon/.`);
    }
    if (!/\bRN-[A-Z0-9.-]+\b/.test(parsedRf.body)) {
      errors.push(`[GATE-SPECIFIED] ${rfId}.md debe incluir al menos una regla de negocio RN-XXX.1.`);
    }
    if (!/Excepciones|Errores/i.test(parsedRf.body)) {
      errors.push(`[GATE-SPECIFIED] ${rfId}.md debe incluir sección de Excepciones y Errores Esperados.`);
    }
  }

  if (targetStatus === 'contracted' || tgtIdx >= 2) {
    const apiVal = fm.contracts && fm.contracts.api ? String(fm.contracts.api).trim() : 'TBD';
    if (!apiVal || /^TBD$/i.test(apiVal)) {
      errors.push(`[GATE-CONTRACTED] ${rfId} exige contracts.api distinto de TBD.`);
    } else {
      const apiPath = apiVal.split(/\s+/).find((p) => p.startsWith('/')) || apiVal;
      const openapiPath = path.join(sysDir, 'contracts', 'openapi.yaml');
      const openapiTxt = fs.existsSync(openapiPath) ? fs.readFileSync(openapiPath, 'utf8') : '';
      if (!openapiTxt.includes(apiPath)) {
        errors.push(`[GATE-CONTRACTED] Endpoint "${apiPath}" no está declarado en contracts/openapi.yaml.`);
      }
    }
    if (!Array.isArray(fm.rnf_refs) || fm.rnf_refs.length === 0) {
      errors.push(`[GATE-CONTRACTED] ${rfId} exige al menos un rnf_refs válido.`);
    }
  }

  if (targetStatus === 'approved' || tgtIdx >= 3) {
    const featPath = path.join(verDir, 'features', `${rfId}.feature`);
    if (!fs.existsSync(featPath)) {
      errors.push(`[GATE-APPROVED] Falta ${featPath}.`);
    } else {
      const featTxt = fs.readFileSync(featPath, 'utf8');
      if (!(/\b(Dado|Given)\b/i.test(featTxt) && /\b(Cuando|When)\b/i.test(featTxt) && /\b(Entonces|Then)\b/i.test(featTxt))) {
        errors.push(`[GATE-APPROVED] ${rfId}.feature debe contener escenarios Dado/Cuando/Entonces.`);
      }
    }
    const refCheck = validateReferentialIntegrity(targetDir);
    if (!refCheck.passed) {
      errors.push(...refCheck.errors.map((e) => `[GATE-APPROVED] ${e}`));
    }
  }

  if (targetStatus === 'implemented' || tgtIdx >= 4) {
    const modPath = rtmRow && rtmRow.code_module ? String(rtmRow.code_module).trim() : 'TBD';
    if (!modPath || /^TBD$/i.test(modPath) || !fs.existsSync(path.join(targetDir, modPath))) {
      errors.push(`[GATE-IMPLEMENTED] ${rfId} exige code_module real existente en disco (actual: "${modPath}").`);
    }
  }

  if (targetStatus === 'verified') {
    const testPath = rtmRow && rtmRow.test_file ? String(rtmRow.test_file).trim() : 'TBD';
    if (!testPath || /^TBD$/i.test(testPath) || !fs.existsSync(path.join(targetDir, testPath))) {
      errors.push(`[GATE-VERIFIED] ${rfId} exige test_file real existente en disco (actual: "${testPath}").`);
    }
    if (rtmRow) {
      for (const h of CANONICAL_RTM_HEADERS) {
        if (!rtmRow[h] || /^TBD$/i.test(String(rtmRow[h]).trim())) {
          errors.push(`[GATE-VERIFIED] Columna "${h}" en rtm.csv para ${rfId} sigue vacía o en TBD.`);
        }
      }
    }
  }

  if (errors.length > 0) {
    return { passed: false, rfId, from: currentStatus, to: targetStatus, errors };
  }

  // Persistir nuevo estado atómicamente en RF-XXX.md, rf-catalog.json, index.md, rtm.csv y 05-RTM.json
  const updatedRf = updateYamlFrontmatter(rfText, { status: targetStatus });
  fs.writeFileSync(rfPath, updatedRf, 'utf8');

  if (fs.existsSync(catalogPath)) {
    const cat = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    const entry = (cat.requirements || []).find((r) => r.id === rfId);
    if (entry) {
      entry.status = targetStatus;
      entry.est_tokens = estimateTokens(updatedRf);
    }
    fs.writeFileSync(catalogPath, JSON.stringify(cat, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(sysDir, 'index.md'), renderIndexMd(cat), 'utf8');
  }

  if (rtmRow) {
    rtmRow.status = targetStatus;
    const csvLines = [serializeCsvRow(CANONICAL_RTM_HEADERS), ...rtmRows.map((r) => serializeCsvRow(CANONICAL_RTM_HEADERS.map((h) => r[h] ?? '')))];
    fs.writeFileSync(rtmCsvPath, csvLines.join('\n') + '\n', 'utf8');
  }

  syncDerivedRtmJson(targetDir);
  let baselineFile = null;
  if (targetStatus === 'verified') {
    baselineFile = syncGovernanceBaseline(targetDir, opts.version || `verified-${rfId}`);
  }

  return { passed: true, rfId, from: currentStatus, to: targetStatus, baselineFile, errors: [] };
}

export function syncGovernanceBaseline(targetDir, version = '1.0.0', { note = 'Línea base congelada.' } = {}) {
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  if (!fs.existsSync(reqAiDir)) return null;
  const govDir = path.join(reqAiDir, '00-governance');
  fs.mkdirSync(govDir, { recursive: true });

  const chgPath = path.join(govDir, 'CHANGELOG-REQ.md');
  const entry = `- **${new Date().toISOString().slice(0, 10)} · ${version}:** ${note}\n`;
  if (fs.existsSync(chgPath)) {
    const prev = fs.readFileSync(chgPath, 'utf8');
    if (!prev.includes(`· ${version}:`)) fs.writeFileSync(chgPath, prev + entry, 'utf8');
  } else {
    fs.writeFileSync(chgPath, `# CHANGELOG-REQ — Historial de Requisitos\n\n${entry}`, 'utf8');
  }
  const changelogEntryCount = fs.readFileSync(chgPath, 'utf8')
    .split(/\r?\n/)
    .filter((l) => /^\s*-\s+\*\*/.test(l)).length;

  const artifacts = {};
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else {
        const rel = path.relative(reqAiDir, full).replace(/\\/g, '/');
        if (rel === '00-governance/baseline.json') continue;
        artifacts[rel] = { sha256: sha256File(full), est_tokens: estimateTokens(full) };
      }
    }
  };
  walk(reqAiDir);

  const baseline = {
    version,
    frozenAt: new Date().toISOString(),
    changelogEntryCount,
    tokenBudgetPerTurn: { min: 4000, max: TOKEN_CEILINGS.turnContextPack },
    artifacts,
  };
  const basePath = path.join(govDir, 'baseline.json');
  fs.writeFileSync(basePath, JSON.stringify(baseline, null, 2) + '\n', 'utf8');
  return basePath;
}

export function auditTokenBudgets(targetDir) {
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  const checks = [];
  const errors = [];
  if (!fs.existsSync(reqAiDir)) {
    return { exists: false, passed: true, checks, errors };
  }

  const measure = (rel) => {
    const abs = path.join(reqAiDir, rel);
    return fs.existsSync(abs) ? estimateTokens(abs) : 0;
  };
  const checkBudget = (name, files, tokens, ceiling) => {
    const ok = tokens <= ceiling;
    checks.push({ name, files, tokens, ceiling, withinCeiling: ok });
    if (!ok) {
      errors.push(`[DOC-TOKEN-LIMIT] "${name}" (${files.join(' + ')}) consume ${tokens} tokens y excede el techo de ${ceiling} tokens.`);
    }
  };

  if (fs.existsSync(path.join(reqAiDir, '00-governance', 'glossary.json'))) {
    checkBudget('Glossary', ['00-governance/glossary.json'], measure('00-governance/glossary.json'), TOKEN_CEILINGS.glossary);
  }
  if (fs.existsSync(path.join(reqAiDir, '00-governance', 'baseline.json'))) {
    // Los hashes son datos para las máquinas: el agente solo necesita la cabecera del sello
    let header = fs.readFileSync(path.join(reqAiDir, '00-governance', 'baseline.json'), 'utf8');
    try { header = JSON.stringify({ ...JSON.parse(header), artifacts: undefined }, null, 2); } catch { /* JSON inválido: se mide entero */ }
    const t = estimateTokens(header) + measure('00-governance/CHANGELOG-REQ.md');
    checkBudget('Governance Bundle', ['00-governance/baseline.json', '00-governance/CHANGELOG-REQ.md'], t, TOKEN_CEILINGS.governance);
  }
  if (fs.existsSync(path.join(reqAiDir, '01-business', 'brs.md'))) {
    const t = measure('01-business/brs.md') + measure('01-business/scope-constraints.json');
    checkBudget('BRS Bundle', ['01-business/brs.md', '01-business/scope-constraints.json'], t, TOKEN_CEILINGS.brsBundle);
  }
  if (fs.existsSync(path.join(reqAiDir, '01-business', 'conops.md'))) {
    const t = measure('01-business/conops.md') + measure('01-business/context-map.mmd');
    checkBudget('ConOps Bundle', ['01-business/conops.md', '01-business/context-map.mmd'], t, TOKEN_CEILINGS.conopsBundle);
  }
  if (fs.existsSync(path.join(reqAiDir, '02-operational', 'stakeholders.csv'))) {
    const t = measure('02-operational/stakeholders.csv') + measure('02-operational/strs-rules.md');
    checkBudget('StRS Bundle', ['02-operational/stakeholders.csv', '02-operational/strs-rules.md'], t, TOKEN_CEILINGS.strsBundle);
  }

  const opsDir = path.join(reqAiDir, '02-operational', 'opscon');
  if (fs.existsSync(opsDir)) {
    for (const f of fs.readdirSync(opsDir).filter((n) => n.endsWith('.md'))) {
      const rel = `02-operational/opscon/${f}`;
      checkBudget(`OpsCon ${f}`, [rel], measure(rel), TOKEN_CEILINGS.opsconScenario);
    }
  }

  if (fs.existsSync(path.join(reqAiDir, '03-system-software', 'syrs.md'))) {
    const t = measure('03-system-software/syrs.md') + measure('03-system-software/system-interfaces.yaml');
    checkBudget('SyRS Bundle', ['03-system-software/syrs.md', '03-system-software/system-interfaces.yaml'], t, TOKEN_CEILINGS.syrsBundle);
  }
  if (fs.existsSync(path.join(reqAiDir, '03-system-software', 'index.md'))) {
    const t = measure('03-system-software/index.md') + measure('03-system-software/rf-catalog.json');
    checkBudget('SRS Index', ['03-system-software/index.md', '03-system-software/rf-catalog.json'], t, TOKEN_CEILINGS.srsIndexBundle);
  }
  if (fs.existsSync(path.join(reqAiDir, '03-system-software', 'rnf-iso25010.json'))) {
    const t = measure('03-system-software/rnf-iso25010.json') + measure('03-system-software/security-policies.md');
    checkBudget('RNF ISO 25010', ['03-system-software/rnf-iso25010.json', '03-system-software/security-policies.md'], t, TOKEN_CEILINGS.rnfBundle);
  }

  const rfDir = path.join(reqAiDir, '03-system-software', 'rf');
  if (fs.existsSync(rfDir)) {
    for (const f of fs.readdirSync(rfDir).filter((n) => n.endsWith('.md'))) {
      const rel = `03-system-software/rf/${f}`;
      checkBudget(`Ficha ${f}`, [rel], measure(rel), TOKEN_CEILINGS.rfCard);
    }
  }

  const contractsDir = path.join(reqAiDir, '03-system-software', 'contracts');
  if (fs.existsSync(contractsDir)) {
    for (const f of fs.readdirSync(contractsDir)) {
      const abs = path.join(contractsDir, f);
      if (fs.statSync(abs).isFile()) {
        const rel = `03-system-software/contracts/${f}`;
        checkBudget(`Contract ${f}`, [rel], measure(rel), TOKEN_CEILINGS.contractFile);
      }
    }
  }

  const featDir = path.join(reqAiDir, '04-verification', 'features');
  if (fs.existsSync(featDir)) {
    for (const f of fs.readdirSync(featDir).filter((n) => n.endsWith('.feature'))) {
      const rel = `04-verification/features/${f}`;
      checkBudget(`Feature ${f}`, [rel], measure(rel), TOKEN_CEILINGS.featureFile);
    }
  }

  if (fs.existsSync(path.join(reqAiDir, '04-verification', 'rtm.csv'))) {
    checkBudget('RTM CSV', ['04-verification/rtm.csv'], measure('04-verification/rtm.csv'), TOKEN_CEILINGS.rtmCsv);
  }

  return { exists: true, passed: errors.length === 0, checks, errors };
}

export function buildTaskContextPack(targetDir, rfIds = []) {
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  const files = [];
  const errors = [];
  const addIfExists = (rel) => {
    const abs = path.join(reqAiDir, rel);
    if (fs.existsSync(abs) && !files.some((f) => f.path === rel)) {
      files.push({ path: `docs/requirements/${rel}`, tokens: estimateTokens(abs) });
    }
  };

  addIfExists('00-governance/glossary.json');
  addIfExists('01-business/scope-constraints.json');
  addIfExists('03-system-software/rnf-iso25010.json');

  const rfDir = path.join(reqAiDir, '03-system-software', 'rf');
  let selectedRfs = rfIds.map((id) => id.trim().toUpperCase()).filter(Boolean);
  if (selectedRfs.length === 0 && fs.existsSync(rfDir)) {
    selectedRfs = fs.readdirSync(rfDir).filter((n) => n.endsWith('.md')).slice(0, 3).map((n) => n.replace(/\.md$/i, ''));
  }

  const opsDir = path.join(reqAiDir, '02-operational', 'opscon');
  const escFiles = fs.existsSync(opsDir) ? fs.readdirSync(opsDir).filter((n) => n.endsWith('.md')) : [];

  for (const rfId of selectedRfs) {
    addIfExists(`03-system-software/rf/${rfId}.md`);
    addIfExists(`04-verification/features/${rfId}.feature`);
    const rfAbs = path.join(reqAiDir, '03-system-software', 'rf', `${rfId}.md`);
    if (fs.existsSync(rfAbs)) {
      const parsed = parseYamlFrontmatter(fs.readFileSync(rfAbs, 'utf8'));
      const fm = parsed.data || {};
      if (fm.opscon_ref) {
        const escPrefix = String(fm.opscon_ref).toUpperCase();
        for (const ef of escFiles) {
          if (ef.toUpperCase().startsWith(escPrefix)) addIfExists(`02-operational/opscon/${ef}`);
        }
      }
      if (fm.contracts && fm.contracts.api && !/^TBD$/i.test(String(fm.contracts.api))) {
        addIfExists('03-system-software/contracts/openapi.yaml');
      }
      if (fm.contracts && fm.contracts.schema && !/^TBD$/i.test(String(fm.contracts.schema))) {
        addIfExists('03-system-software/contracts/schema.sql');
      }
    }
  }

  const totalTokens = files.reduce((acc, f) => acc + f.tokens, 0);
  if (totalTokens > TOKEN_CEILINGS.turnContextPack) {
    errors.push(`[TOK-PACK-LIMIT] El paquete de contexto (${totalTokens} tokens) supera el techo recomendado por turno (${TOKEN_CEILINGS.turnContextPack} tokens).`);
  }

  return {
    rfIds: selectedRfs,
    files,
    totalTokens,
    budget: { recommendedMin: 4000, ceiling: TOKEN_CEILINGS.turnContextPack },
    passed: errors.length === 0,
    errors,
  };
}

export function validateAiRequirementsDoc(targetDir, docKey) {
  const reqAiDir = path.join(targetDir, 'docs', 'requirements');
  if (!fs.existsSync(reqAiDir)) return { errors: [], warnings: [] };
  const errors = [];
  const warnings = [];

  if (docKey === 'brs') {
    const scopePath = path.join(reqAiDir, '01-business', 'scope-constraints.json');
    if (fs.existsSync(scopePath)) {
      try {
        const sc = JSON.parse(fs.readFileSync(scopePath, 'utf8'));
        if (!Array.isArray(sc.out_of_scope)) errors.push('[DOC-BRS-AI] scope-constraints.json debe incluir out_of_scope[].');
      } catch {
        errors.push('[DOC-BRS-AI] scope-constraints.json no es JSON válido.');
      }
    }
  } else if (docKey === 'conops') {
    const mmdPath = path.join(reqAiDir, '01-business', 'context-map.mmd');
    if (fs.existsSync(mmdPath) && !/flowchart|graph/i.test(fs.readFileSync(mmdPath, 'utf8'))) {
      errors.push('[DOC-CONOPS-AI] context-map.mmd debe contener un diagrama Mermaid válido.');
    }
  } else if (docKey === 'strs') {
    const csvPath = path.join(reqAiDir, '02-operational', 'stakeholders.csv');
    if (fs.existsSync(csvPath)) {
      const csv = parseCsv(fs.readFileSync(csvPath, 'utf8'));
      if (!csv.valid) {
        errors.push(csv.error);
      } else {
        const ok = CANONICAL_STAKEHOLDER_HEADERS.every((h, i) => csv.headers[i] === h);
        if (!ok || csv.headers.length !== CANONICAL_STAKEHOLDER_HEADERS.length) {
          errors.push(`[DOC-STRS-AI] stakeholders.csv debe incluir columnas: ${CANONICAL_STAKEHOLDER_HEADERS.join(',')}`);
        }
      }
    }
  } else if (docKey === 'opscon') {
    const opsDir = path.join(reqAiDir, '02-operational', 'opscon');
    if (fs.existsSync(opsDir)) {
      for (const f of fs.readdirSync(opsDir).filter((n) => n.endsWith('.md'))) {
        const abs = path.join(opsDir, f);
        if (estimateTokens(abs) > TOKEN_CEILINGS.opsconScenario) {
          errors.push(`[DOC-TOKEN-LIMIT] docs/requirements/02-operational/opscon/${f} excede ${TOKEN_CEILINGS.opsconScenario} tokens.`);
        }
      }
    }
  } else if (docKey === 'syrs') {
    const ymlPath = path.join(reqAiDir, '03-system-software', 'system-interfaces.yaml');
    if (fs.existsSync(ymlPath) && !/protocol:/i.test(fs.readFileSync(ymlPath, 'utf8'))) {
      errors.push('[DOC-SYRS-AI] system-interfaces.yaml debe definir protocol:.');
    }
  } else if (docKey === 'srs') {
    const refRes = validateReferentialIntegrity(targetDir);
    errors.push(...refRes.errors);
    warnings.push(...refRes.warnings);

    const rfDir = path.join(reqAiDir, '03-system-software', 'rf');
    if (fs.existsSync(rfDir)) {
      for (const f of fs.readdirSync(rfDir).filter((n) => n.endsWith('.md'))) {
        const abs = path.join(rfDir, f);
        if (estimateTokens(abs) > TOKEN_CEILINGS.rfCard) {
          errors.push(`[DOC-TOKEN-LIMIT] docs/requirements/03-system-software/rf/${f} excede ${TOKEN_CEILINGS.rfCard} tokens.`);
        }
      }
    }
  }

  return { errors, warnings };
}
