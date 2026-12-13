#!/usr/bin/env node
/**
 * Developer Autopilot Skills — Motor de Ciclo Normativo ISO/IEC/IEEE 29148:2018 + 15288:2023 + 25010:2023 (0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   mapa     | map      [--stage <E0..E7>] [--ciclo <macro|meso|micro|transversal>] [--json]
 *   iniciar  | init     [--dir <ruta>] [--incremento <INC-01>] [--con-syrs] [--force]
 *   auditar  | audit    [--dir <ruta>] [--strict] [--json]
 *   congelar | baseline --version <v1.0|INC-01> [--dir <ruta>] [--json]
 *   impacto  | impact   <ID> [--dir <ruta>] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOOLKIT_ROOT = path.resolve(__dirname, '..');
const HIERARCHY_FILE = path.join(TOOLKIT_ROOT, 'skills-hierarchy.json');

const VAGUE_TERMS_RE = /\b(rapido|rápido|amigable|intuitivo|facil|fácil|adecuado|optimo|óptimo|etc\.?|aproximadamente)\b/i;
const MULTI_OBLIGATION_RE = /\by\s+adem[aá]s\s+debe\b/i;

function parseArgs(argv) {
  const opts = {
    cmd: '',
    positional: [],
    dir: process.cwd(),
    stage: '',
    ciclo: '',
    incremento: 'INC-01',
    version: '',
    conSyrs: false,
    force: false,
    strict: false,
    json: false,
  };
  const raw = argv.slice(2);
  if (raw.length > 0 && !raw[0].startsWith('-')) opts.cmd = raw.shift().toLowerCase();
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    if (a === '--dir' && raw[i + 1]) opts.dir = path.resolve(raw[++i]);
    else if (a === '--stage' && raw[i + 1]) opts.stage = raw[++i].toUpperCase();
    else if (a === '--ciclo' && raw[i + 1]) opts.ciclo = raw[++i].toUpperCase();
    else if ((a === '--incremento' || a === '--increment') && raw[i + 1]) opts.incremento = raw[++i];
    else if (a === '--version' && raw[i + 1]) opts.version = raw[++i];
    else if (a === '--con-syrs') opts.conSyrs = true;
    else if (a === '--force') opts.force = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--json') opts.json = true;
    else if (a === '-h' || a === '--help') opts.cmd = 'help';
    else if (!a.startsWith('-')) opts.positional.push(a);
  }
  return opts;
}

function sha256File(absPath) {
  const buf = fs.readFileSync(absPath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function loadHierarchy() {
  if (!fs.existsSync(HIERARCHY_FILE)) {
    console.error(`❌ No existe ${HIERARCHY_FILE}`);
    process.exit(2);
  }
  return JSON.parse(fs.readFileSync(HIERARCHY_FILE, 'utf8'));
}

function cmdMapa(opts) {
  const h = loadHierarchy();
  let skills = h.skills || [];
  let stages = h.stages || [];
  if (opts.stage) {
    skills = skills.filter((s) => s.stage === opts.stage);
    stages = stages.filter((st) => st.id === opts.stage);
  }
  if (opts.ciclo) {
    skills = skills.filter((s) => s.cycle.toUpperCase().includes(opts.ciclo));
  }

  const out = {
    version: h.version,
    standards: h.standards,
    operativeRules: h.operativeRules,
    stagesCount: stages.length,
    skillsCount: skills.length,
    stages,
    skills,
  };

  if (opts.json) {
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  console.log(`🏛️  Jerarquía Normativa (${h.standards.join(' · ')})`);
  console.log(`   Etapas: ${stages.length} · Skills mapeadas: ${skills.length}`);
  for (const st of stages) {
    const stSkills = skills.filter((s) => s.stage === st.id);
    console.log(`\n  [${st.id}] ${st.name} (Ciclo: ${st.cycle}) — ${stSkills.length} skills`);
    for (const sk of stSkills) {
      console.log(`    - /${sk.name} [${sk.tier}]`);
    }
  }
}

function renderRtmMarkdown(rtm) {
  const rows = (rtm.softwareRequirements || []).map((r) => {
    const up = [...(r.upstreamStRs || []), ...(r.upstreamOpsCon || [])].join('; ') || '—';
    return `| ${r.id} | ${r.type} | ${r.increment} | ${r.status} | ${r.iso25010 || '—'} | ${up} | ${r.module || '—'} | ${r.qaVerification || '—'} |`;
  });
  return [
    '# 05. Matriz de Trazabilidad Bidireccional de Requisitos (RTM)',
    '',
    `- **Incremento Activo:** \`${rtm.activeIncrement}\``,
    `- **SyRS consolidado en SRS:** \`${rtm.syrsConsolidated ? 'Sí' : 'No (03-SyRS.md activo)'}\``,
    '',
    '## Requisitos de Software y Trazabilidad',
    '| ID | Tipo | Incremento | Estado | ISO/IEC 25010:2023 | Origen (StRS/OpsCon) | Módulo | Prueba QA |',
    '| :--- | :---: | :---: | :---: | :--- | :--- | :---: | :--- |',
    ...rows,
    '',
  ].join('\n');
}

function cmdIniciar(opts) {
  const reqDir = path.join(opts.dir, 'docs', 'requisitos');
  fs.mkdirSync(reqDir, { recursive: true });
  const inc = opts.incremento || 'INC-01';
  const today = new Date().toISOString().slice(0, 10);

  const files = {
    '00-GLOSARIO.md': `# 00. Glosario del Dominio\n\n- **Fecha:** ${today}\n\n| Término | Definición Canónica |\n| :--- | :--- |\n| **Solicitud** | Trámite ingresado por un interesado para atención operativa. |\n`,
    '01-BRS.md': `# 01. Especificación de Requisitos de Negocio (BRS — Ciclo Macro)\n\n- **Fecha:** ${today}\n\n## Objetivos de Negocio\n- **OBJ-01:** Reducir en 30% el tiempo de atención operativa de solicitudes.\n\n## Restricciones y Alcance Macro\n- Cumplimiento normativo aplicable y presupuesto aprobado.\n`,
    '01-ConOps.md': `# 01. Concepto de Operaciones Organizacional (ConOps — Ciclo Macro)\n\n- **Fecha:** ${today}\n- **Vista:** Sistema como caja negra dentro de la organización.\n\n## Operación Actual y Esperada\n- Los interesados interactúan con el sistema para registrar y consultar trámites de manera trazable.\n`,
    '02-StRS.md': `# 02. Especificación de Requisitos de Stakeholders (StRS — Ciclo Meso)\n\n- **Incremento:** ${inc}\n- **Enlace CSV:** \`docs/requerimientos/stakeholders.csv\` y \`docs/requerimientos/requerimientos_sistema.csv\`\n\n## Necesidades por Stakeholder\n- **STRS-01 (STK-01 -> OBJ-01):** Registrar y consultar solicitudes en línea sin trámites presenciales.\n`,
    '02-OpsCon.md': `# 02. Concepto Operacional del Sistema (OpsCon — Ciclo Meso)\n\n- **Incremento:** ${inc}\n\n## Escenarios Paso a Paso\n- **OPS-01 (STRS-01):** El actor \`STK-01\` ingresa al portal, registra su solicitud y obtiene su código único de seguimiento.\n`,
    '04-SRS.md': `# 04. Especificación de Requisitos de Software (SRS + ISO/IEC 25010:2023)\n\n- **Incremento Activo:** ${inc}\n- **SyRS:** ${opts.conSyrs ? 'Ver \`03-SyRS.md\`' : 'Consolidado en este SRS por tratarse de software puro.'}\n\n## Requisitos Activos (${inc})\n- **RF-01 [Adecuacion Funcional]:** El sistema debe registrar una solicitud asignando código único en menos de 2 segundos.\n  - **Gherkin:** Dado un solicitante autenticado, Cuando envía el formulario válido, Entonces recibe un código único de trámite.\n\n## Características de Calidad (ISO/IEC 25010:2023)\n1. Adecuación Funcional · 2. Eficiencia de Desempeño · 3. Compatibilidad · 4. Capacidad de Interacción · 5. Fiabilidad · 6. Seguridad · 7. Mantenibilidad · 8. Flexibilidad · 9. Protección (Safety).\n`,
  };

  if (opts.conSyrs) {
    files['03-SyRS.md'] = `# 03. Especificación del Sistema Integrado (SyRS — Ciclo Macro)\n\n- **Fecha:** ${today}\n\n## Fronteras e Interfaces Externas\n- Integración de subsistemas, red/Edge, servicios administrados y observabilidad.\n`;
  }

  for (const [name, content] of Object.entries(files)) {
    const abs = path.join(reqDir, name);
    if (!fs.existsSync(abs) || opts.force) fs.writeFileSync(abs, content, 'utf8');
  }

  const rtmPath = path.join(reqDir, '05-RTM.json');
  const rtmMdPath = path.join(reqDir, '05-RTM.md');
  const rtm = {
    version: '1.0.0',
    activeIncrement: inc,
    syrsConsolidated: !opts.conSyrs,
    businessObjectives: [
      { id: 'OBJ-01', title: 'Objetivo estratégico inicial', metric: 'Reducción de 30% en tiempo operativo' },
    ],
    stakeholderNeeds: [
      { id: 'STRS-01', stakeholderId: 'STK-01', businessObjectiveId: 'OBJ-01', need: 'Registrar y consultar solicitudes en línea sin trámites presenciales' },
    ],
    operationalScenarios: [
      { id: 'OPS-01', stRsId: 'STRS-01', title: 'Flujo principal de registro y seguimiento', actor: 'STK-01' },
    ],
    softwareRequirements: [
      {
        id: 'RF-01',
        type: 'RF',
        increment: inc,
        status: 'ACTIVO',
        iso25010: 'Adecuacion Funcional',
        statement: 'El sistema debe registrar una solicitud asignando código único en menos de 2 segundos.',
        upstreamStRs: ['STRS-01'],
        upstreamOpsCon: ['OPS-01'],
        module: 'MOD-01',
        contracts: ['docs/rutas/routes-map.json'],
        gherkin: 'Dado un solicitante autenticado, Cuando envía el formulario válido, Entonces recibe un código único de trámite.',
        qaVerification: 'tests/solicitudes.spec.ts',
      },
      {
        id: 'RF-02',
        type: 'RF',
        increment: 'INC-02',
        status: 'DIFERIDO',
        iso25010: 'Capacidad de Interaccion',
        statement: 'El sistema permitirá exportar reportes históricos anuales en formato tabular.',
        upstreamStRs: ['STRS-01'],
        upstreamOpsCon: [],
        module: '',
        contracts: [],
        gherkin: '',
        qaVerification: '',
      },
    ],
    changeHistory: [],
  };

  if (!fs.existsSync(rtmPath) || opts.force) {
    fs.writeFileSync(rtmPath, JSON.stringify(rtm, null, 2) + '\n', 'utf8');
    fs.writeFileSync(rtmMdPath, renderRtmMarkdown(rtm), 'utf8');
  }

  console.log(`✅ Ciclo normativo ISO 29148/15288 inicializado en ${reqDir} (incremento activo: ${inc})`);
}

function evaluateAudit(targetDir, { checkBaseline = true } = {}) {
  const reqDir = path.join(targetDir, 'docs', 'requisitos');
  const errors = [];
  const warnings = [];

  const requiredDocs = ['00-GLOSARIO.md', '01-BRS.md', '01-ConOps.md', '02-StRS.md', '02-OpsCon.md', '04-SRS.md', '05-RTM.json'];
  for (const f of requiredDocs) {
    if (!fs.existsSync(path.join(reqDir, f))) {
      errors.push(`[ISO-001] Falta archivo obligatorio: docs/requisitos/${f} (ejecuta \`autopilot ciclo iniciar\`)`);
    }
  }

  const rtmPath = path.join(reqDir, '05-RTM.json');
  let rtm = null;
  if (fs.existsSync(rtmPath)) {
    try {
      rtm = JSON.parse(fs.readFileSync(rtmPath, 'utf8'));
    } catch {
      errors.push('[ISO-001] docs/requisitos/05-RTM.json no es JSON válido.');
    }
  }

  if (rtm) {
    if (rtm.syrsConsolidated === false && !fs.existsSync(path.join(reqDir, '03-SyRS.md'))) {
      errors.push('[ISO-001] syrsConsolidated=false requiere docs/requisitos/03-SyRS.md.');
    }

    const objIds = new Set((rtm.businessObjectives || []).map((o) => o.id));
    const stRsIds = new Set((rtm.stakeholderNeeds || []).map((s) => s.id));
    const opsIds = new Set((rtm.operationalScenarios || []).map((o) => o.id));

    // ISO-002: Derivación descendente estricta (Regla 1)
    for (const s of rtm.stakeholderNeeds || []) {
      if (!s.businessObjectiveId || !objIds.has(s.businessObjectiveId)) {
        errors.push(`[ISO-002] StRS "${s.id}" no enlaza a un businessObjectiveId válido del BRS.`);
      }
    }
    for (const o of rtm.operationalScenarios || []) {
      if (!o.stRsId || !stRsIds.has(o.stRsId)) {
        errors.push(`[ISO-002] OpsCon "${o.id}" no enlaza a un stRsId válido del StRS.`);
      }
    }
    for (const r of rtm.softwareRequirements || []) {
      const validStRs = (r.upstreamStRs || []).filter((id) => stRsIds.has(id));
      const validOps = (r.upstreamOpsCon || []).filter((id) => opsIds.has(id));
      if (validStRs.length === 0 && validOps.length === 0) {
        errors.push(`[ISO-002] Requisito "${r.id}" es huérfano: debe derivar de al menos un StRS u OpsCon válido (Regla 1).`);
      }

      const isActive = r.status === 'ACTIVO' || (r.increment === rtm.activeIncrement && r.status !== 'DIFERIDO');
      if (isActive) {
        // ISO-003: Detalle progresivo para incremento activo (Regla 3)
        if (!r.module || !r.gherkin || !r.qaVerification) {
          errors.push(`[ISO-003] Requisito activo "${r.id}" incompleto: exige module, gherkin y qaVerification.`);
        } else if (!(/\b(dado|given)\b/i.test(r.gherkin) && /\b(entonces|then)\b/i.test(r.gherkin))) {
          errors.push(`[ISO-003] Requisito activo "${r.id}" tiene gherkin sin estructura verificable (Dado/Given ... Entonces/Then).`);
        }

        // ISO-004: Calidad ISO 29148 (no ambigüedad y singularidad)
        const stmt = r.statement || '';
        if (VAGUE_TERMS_RE.test(stmt) && !/\d+/.test(stmt)) {
          errors.push(`[ISO-004] Requisito activo "${r.id}" usa término ambiguo sin métrica numérica verificable: "${stmt}"`);
        }
        if (MULTI_OBLIGATION_RE.test(stmt)) {
          errors.push(`[ISO-004] Requisito activo "${r.id}" viola singularidad ("y además debe"): dividir en requisitos atómicos.`);
        }
      }
    }

    // ISO-005: Control de Línea Base / Regla 2
    if (checkBaseline) {
      const curBasePath = path.join(reqDir, 'baselines', 'current-baseline.json');
      if (fs.existsSync(curBasePath)) {
        const base = JSON.parse(fs.readFileSync(curBasePath, 'utf8'));
        const curHash = sha256File(rtmPath);
        const frozenHash = base.hashes && base.hashes['05-RTM.json'];
        const curChanges = (rtm.changeHistory || []).length;
        const baseChanges = base.baselineChangeCount || 0;
        if (frozenHash && curHash !== frozenHash && curChanges <= baseChanges) {
          errors.push('[ISO-005] 05-RTM.json cambió respecto a la línea base congelada sin registrar propagación en changeHistory (CHG-XXXX) ni re-congelar.');
        }
      }
    }
  }

  return {
    dir: targetDir,
    passed: errors.length === 0,
    activeIncrement: rtm ? rtm.activeIncrement : null,
    requirementsCount: rtm ? (rtm.softwareRequirements || []).length : 0,
    errors,
    warnings,
    rtm,
  };
}

function cmdAuditar(opts) {
  const result = evaluateAudit(opts.dir, { checkBaseline: true });
  const payload = {
    dir: result.dir,
    passed: result.passed,
    activeIncrement: result.activeIncrement,
    requirementsCount: result.requirementsCount,
    errors: result.errors,
    warnings: result.warnings,
  };

  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`🔎 Auditoría Ciclo ISO 29148/15288 — ${opts.dir}`);
    console.log(`  Incremento activo: ${payload.activeIncrement || 'N/A'} · Requisitos: ${payload.requirementsCount}`);
    for (const e of payload.errors) console.log(`  ❌ ${e}`);
    for (const w of payload.warnings) console.log(`  ⚠️  ${w}`);
    if (payload.passed) console.log('  ✅ Trazabilidad, calidad ISO 29148 y detalle progresivo verificados sin errores.');
  }

  if (opts.strict && !payload.passed) process.exit(1);
}

function cmdCongelar(opts) {
  const ver = opts.version || 'v1.0';
  const check = evaluateAudit(opts.dir, { checkBaseline: false });
  if (!check.passed) {
    if (opts.json) console.log(JSON.stringify({ passed: false, errors: check.errors }, null, 2));
    else {
      console.error('❌ No se puede congelar la línea base porque la auditoría tiene errores:');
      for (const e of check.errors) console.error(`  - ${e}`);
    }
    process.exit(1);
  }

  const reqDir = path.join(opts.dir, 'docs', 'requisitos');
  const baseDir = path.join(reqDir, 'baselines');
  fs.mkdirSync(baseDir, { recursive: true });

  // Regenerar 05-RTM.md actualizado
  fs.writeFileSync(path.join(reqDir, '05-RTM.md'), renderRtmMarkdown(check.rtm), 'utf8');

  const hashes = {};
  for (const entry of fs.readdirSync(reqDir, { withFileTypes: true })) {
    if (entry.isFile() && (entry.name.endsWith('.md') || entry.name === '05-RTM.json')) {
      hashes[entry.name] = sha256File(path.join(reqDir, entry.name));
    }
  }
  const optionalContracts = [
    path.join('docs', 'rutas', 'routes-map.json'),
    path.join('docs', 'arquitectura', 'routes-map.json'),
    path.join('docs', 'bd', 'DICCIONARIO_BD.md'),
    path.join('docs', 'diseno', 'design-tokens.json'),
  ];
  for (const rel of optionalContracts) {
    const abs = path.join(opts.dir, rel);
    if (fs.existsSync(abs)) hashes[rel.replace(/\\/g, '/')] = sha256File(abs);
  }

  const safeVer = ver.replace(/[^a-zA-Z0-9._-]/g, '_');
  const snapshot = {
    version: ver,
    activeIncrement: check.rtm.activeIncrement,
    baselineChangeCount: (check.rtm.changeHistory || []).length,
    frozenAt: new Date().toISOString(),
    hashes,
  };

  const verPath = path.join(baseDir, `baseline-${safeVer}.json`);
  const curPath = path.join(baseDir, 'current-baseline.json');
  fs.writeFileSync(verPath, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
  fs.writeFileSync(curPath, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');

  if (opts.json) console.log(JSON.stringify({ passed: true, baselineFile: verPath, snapshot }, null, 2));
  else console.log(`🧊 Línea base congelada (${ver}) en ${verPath}`);
}

function cmdImpacto(opts) {
  const targetId = opts.positional[0];
  if (!targetId) {
    console.error('❌ Indica un ID para analizar impacto: autopilot ciclo impacto <RF-01|STRS-01|OPS-01|OBJ-01>');
    process.exit(2);
  }
  const rtmPath = path.join(opts.dir, 'docs', 'requisitos', '05-RTM.json');
  if (!fs.existsSync(rtmPath)) {
    console.error(`❌ No existe ${rtmPath}. Ejecuta primero: autopilot ciclo iniciar`);
    process.exit(2);
  }
  const rtm = JSON.parse(fs.readFileSync(rtmPath, 'utf8'));
  const upper = targetId.toUpperCase();

  const objMap = new Map((rtm.businessObjectives || []).map((o) => [o.id.toUpperCase(), o]));
  const stRsMap = new Map((rtm.stakeholderNeeds || []).map((s) => [s.id.toUpperCase(), s]));
  const opsMap = new Map((rtm.operationalScenarios || []).map((o) => [o.id.toUpperCase(), o]));
  const reqs = rtm.softwareRequirements || [];

  const upOps = [];
  const upStRs = [];
  const upObj = [];
  const downReqs = [];

  const matchedReq = reqs.find((r) => r.id.toUpperCase() === upper);
  if (matchedReq) {
    downReqs.push(matchedReq);
    for (const oid of matchedReq.upstreamOpsCon || []) {
      const o = opsMap.get(oid.toUpperCase());
      if (o) {
        upOps.push(o);
        const s = stRsMap.get((o.stRsId || '').toUpperCase());
        if (s) upStRs.push(s);
      }
    }
    for (const sid of matchedReq.upstreamStRs || []) {
      const s = stRsMap.get(sid.toUpperCase());
      if (s && !upStRs.some((x) => x.id === s.id)) upStRs.push(s);
    }
    for (const s of upStRs) {
      const b = objMap.get((s.businessObjectiveId || '').toUpperCase());
      if (b && !upObj.some((x) => x.id === b.id)) upObj.push(b);
    }
  } else if (opsMap.has(upper)) {
    const o = opsMap.get(upper);
    upOps.push(o);
    const s = stRsMap.get((o.stRsId || '').toUpperCase());
    if (s) {
      upStRs.push(s);
      const b = objMap.get((s.businessObjectiveId || '').toUpperCase());
      if (b) upObj.push(b);
    }
    for (const r of reqs) {
      if ((r.upstreamOpsCon || []).some((id) => id.toUpperCase() === upper)) downReqs.push(r);
    }
  } else if (stRsMap.has(upper)) {
    const s = stRsMap.get(upper);
    upStRs.push(s);
    const b = objMap.get((s.businessObjectiveId || '').toUpperCase());
    if (b) upObj.push(b);
    for (const o of rtm.operationalScenarios || []) {
      if ((o.stRsId || '').toUpperCase() === upper) upOps.push(o);
    }
    for (const r of reqs) {
      if ((r.upstreamStRs || []).some((id) => id.toUpperCase() === upper)) downReqs.push(r);
    }
  } else {
    for (const r of reqs) {
      if ((r.module || '').toUpperCase() === upper || (r.upstreamStRs || []).some((sid) => {
        const s = stRsMap.get(sid.toUpperCase());
        return s && (s.businessObjectiveId || '').toUpperCase() === upper;
      })) {
        downReqs.push(r);
      }
    }
    if (objMap.has(upper)) upObj.push(objMap.get(upper));
  }

  const out = {
    target: targetId,
    upwardPropagation: {
      opsCon: upOps.map((o) => ({ id: o.id, title: o.title, file: 'docs/requisitos/02-OpsCon.md' })),
      stRs: upStRs.map((s) => ({ id: s.id, need: s.need, file: 'docs/requisitos/02-StRS.md' })),
      brs: upObj.map((b) => ({ id: b.id, title: b.title, file: 'docs/requisitos/01-BRS.md' })),
    },
    downwardImpact: downReqs.map((r) => ({
      id: r.id,
      module: r.module || 'POR_DEFINIR',
      contracts: r.contracts || [],
      qaVerification: r.qaVerification || 'POR_DEFINIR',
    })),
    requiredActions: [
      '1. Actualizar primero OpsCon (02-OpsCon.md) y StRS (02-StRS.md) si cambia el comportamiento operativo.',
      '2. Actualizar 04-SRS.md y 05-RTM.json agregando entrada en changeHistory (CHG-XXXX).',
      '3. Re-ejecutar pruebas QA afectadas y `autopilot ciclo auditar --strict`.',
      '4. Congelar nueva revisión con `autopilot ciclo congelar --version <vX.Y>`.',
    ],
  };

  if (opts.json) {
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  console.log(`🔄 Análisis de Impacto Bidireccional — ${targetId}`);
  console.log(`  Propagación ascendente (Regla 2): OpsCon=[${upOps.map((x) => x.id).join(', ') || '—'}] -> StRS=[${upStRs.map((x) => x.id).join(', ') || '—'}] -> BRS=[${upObj.map((x) => x.id).join(', ') || '—'}]`);
  console.log(`  Impacto descendente: ${downReqs.map((r) => `${r.id} (${r.module || 'sin módulo'} / ${r.qaVerification || 'sin test'})`).join(', ') || 'Ninguno'}`);
  for (const act of out.requiredActions) console.log(`  ${act}`);
}

function printHelp() {
  console.log('Uso: node iso-lifecycle-cli.mjs <mapa|iniciar|auditar|congelar|impacto> [opciones]');
  console.log('  mapa     [--stage <E0..E7>] [--ciclo <macro|meso|micro>] [--json]  Muestra jerarquía de las 46 skills');
  console.log('  iniciar  [--dir <ruta>] [--incremento <INC-01>] [--con-syrs]        Crea docs/requisitos/ (BRS, ConOps, StRS, OpsCon, SRS, RTM)');
  console.log('  auditar  [--dir <ruta>] [--strict] [--json]                       Valida Regla 1 (derivación), Regla 3 (detalle progresivo) e ISO 29148');
  console.log('  congelar --version <v1.0> [--dir <ruta>] [--json]                 Congela línea base con hashes SHA-256');
  console.log('  impacto  <ID> [--dir <ruta>] [--json]                             Calcula propagación ascendente (Regla 2) e impacto QA');
}

const opts = parseArgs(process.argv);
if (opts.cmd === 'mapa' || opts.cmd === 'map') cmdMapa(opts);
else if (opts.cmd === 'iniciar' || opts.cmd === 'init') cmdIniciar(opts);
else if (opts.cmd === 'auditar' || opts.cmd === 'audit') cmdAuditar(opts);
else if (opts.cmd === 'congelar' || opts.cmd === 'baseline') cmdCongelar(opts);
else if (opts.cmd === 'impacto' || opts.cmd === 'impact') cmdImpacto(opts);
else printHelp();
