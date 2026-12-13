#!/usr/bin/env node
/**
 * Developer Autopilot Skills — Motor de Ciclo Normativo ISO/IEC/IEEE 29148:2018 + 15288:2023 + 25010:2023 (0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   mapa        | map          [--stage <E0..E7>] [--ciclo <macro|meso|micro|transversal>] [--json]
 *   iniciar     | init         [--dir <ruta>] [--incremento <INC-01>] [--con-syrs] [--force]
 *   crear       | create       <brs|conops|opscon|strs|syrs|srs|rf|esc|todos> [--id ...] [--json]
 *   tokens      | paquete      [--dir <ruta>] [--rf RF-001,RF-002] [--strict] [--json]
 *   validar-doc | validate-doc <brs|conops|opscon|strs|syrs|srs|todos> [--dir <ruta>] [--strict] [--json]
 *   auditar     | audit        [--dir <ruta>] [--strict] [--json]
 *   congelar    | baseline     --version <v1.0|INC-01> [--dir <ruta>] [--json]
 *   impacto     | impact       <ID> [--dir <ruta>] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  createComponentArtifacts,
  estimateTokens,
  auditTokenBudgets,
  buildTaskContextPack,
  validateAiRequirementsDoc,
  syncGovernanceBaseline,
} from './iso-ai-artifacts.mjs';

export {
  createComponentArtifacts,
  estimateTokens,
  auditTokenBudgets,
  buildTaskContextPack,
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOOLKIT_ROOT = path.resolve(__dirname, '..');
const HIERARCHY_FILE = path.join(TOOLKIT_ROOT, 'skills-hierarchy.json');

const VAGUE_TERMS_RE = /\b(rapido|rápido|amigable|intuitivo|facil|fácil|adecuado|optimo|óptimo|etc\.?|aproximadamente)\b/i;
const MULTI_OBLIGATION_RE = /\by\s+adem[aá]s\s+debe\b/i;
const TECH_BIAS_RE = /\b(CREATE\s+TABLE|SELECT\s+\*\s+FROM|INSERT\s+INTO|ALTER\s+TABLE)\b|\/api\/v?\d+/i;
const TBD_CRITICO_RE = /\[TBD-CR[IÍ]TICO\]|\bTBD-CR[IÍ]TICO\b|<<TBD>>/i;

function parseArgs(argv) {
  const opts = {
    cmd: '',
    positional: [],
    dir: process.cwd(),
    stage: '',
    ciclo: '',
    incremento: 'INC-01',
    version: '',
    id: '',
    title: '',
    slug: '',
    brs: '',
    esc: '',
    api: '',
    module: '',
    rf: '',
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
    else if (a === '--id' && raw[i + 1]) opts.id = raw[++i];
    else if (a === '--title' && raw[i + 1]) opts.title = raw[++i];
    else if (a === '--slug' && raw[i + 1]) opts.slug = raw[++i];
    else if (a === '--brs' && raw[i + 1]) opts.brs = raw[++i];
    else if (a === '--esc' && raw[i + 1]) opts.esc = raw[++i];
    else if (a === '--api' && raw[i + 1]) opts.api = raw[++i];
    else if (a === '--module' && raw[i + 1]) opts.module = raw[++i];
    else if (a === '--rf' && raw[i + 1]) opts.rf = raw[++i];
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
    '01-BRS.md': [
      `# 01. Especificación de Requisitos de Negocio (BRS — Ciclo Macro)`,
      '',
      `- **Fecha:** ${today}`,
      '',
      '## Objetivos de Negocio (SMART)',
      '- **OBJ-01:** Reducir en 30% el tiempo de atención operativa de solicitudes en 90 días.',
      '',
      '## Indicadores Clave (KPI)',
      '- **KPI-01:** Tiempo promedio de atención (Línea base: 48h -> Meta: <= 33h, Fuente: Registro operativo, Plazo: 90 días).',
      '',
      '## Requisitos de Negocio',
      '- **BR-01 [Must -> OBJ-01]:** Permitir el registro y seguimiento trazable de solicitudes de los interesados.',
      '',
      '## Alcance',
      '- **Dentro del Alcance (In-Scope):** Registro y seguimiento digital de solicitudes.',
      '- **Fuera del Alcance (Out-of-Scope):** Pasarelas de cobro comercial y trámites presenciales no digitalizados.',
      '',
      '## Supuestos, Dependencias y Riesgos',
      '- **SUP-01:** Los solicitantes disponen de acceso web.',
      '- **DEP-01:** Validación de identidad institucional.',
      '- **RSK-01:** Baja adopción inicial (Mitigación: mesa de ayuda y guía rápida).',
      '',
    ].join('\n'),
    '01-ConOps.md': [
      `# 01. Concepto de Operaciones Organizacional (ConOps — Ciclo Macro)`,
      '',
      `- **Fecha:** ${today}`,
      '- **Vista:** Sistema como Caja Negra (C4 Nivel 1: Inputs -> Transformación -> Outputs -> Fronteras).',
      '',
      '## Situación Actual (As-Is) y Propuesta (To-Be)',
      '- **As-Is:** Atención manual dispersa sin trazabilidad centralizada.',
      '- **To-Be:** Los interesados interactúan con la caja negra del sistema enviando solicitudes (Inputs) y recibiendo códigos de seguimiento y resoluciones (Outputs).',
      '',
      '## Escenarios Operativos Estratégicos',
      '- **CON-ESC-01 (OBJ-01 / BR-01):** Recepción, validación y resolución trazable de solicitudes entre solicitantes y mesa operativa.',
      '',
      '## Resumen de Impactos',
      '- **Impacto Operativo, Organizacional y Financiero:** Reducción de tiempos de atención y trazabilidad auditable.',
      '',
    ].join('\n'),
    '02-StRS.md': [
      `# 02. Especificación de Requisitos de Stakeholders (StRS — Ciclo Meso)`,
      '',
      `- **Incremento:** ${inc}`,
      '- **Enlace CSV:** docs/requerimientos/stakeholders.csv y docs/requerimientos/requerimientos_sistema.csv',
      '',
      '## Catálogo de Stakeholders',
      '- **STK-01:** Usuario Solicitante (Directo).',
      '- **STK-02:** Soporte / Operaciones (Invisible).',
      '',
      '## Necesidades por Stakeholder',
      '- **STRS-01 (STK-01 -> BR-01 / OBJ-01):** Registrar y consultar solicitudes en línea sin trámites presenciales. **MoE:** >= 95% de envíos exitosos en <= 3 min sin asistencia.',
      '',
      '## Restricciones',
      '- **REST-01:** Cumplir accesibilidad WCAG 2.2 AA y normativa vigente de datos personales.',
      '',
    ].join('\n'),
    '02-OpsCon.md': [
      `# 02. Concepto Operacional del Sistema (OpsCon — Ciclo Meso)`,
      '',
      `- **Incremento:** ${inc}`,
      '',
      '## Situación Actual (As-Is) y Concepto Propuesto (To-Be)',
      '- **As-Is:** Gestión manual sin modos de contingencia documentados.',
      '- **To-Be:** Sistema de Interés (SoI) con operación continua y trazable.',
      '',
      '## Clases de Usuarios y Modos Operacionales',
      '- **Clases de Usuarios:** STK-01 (frecuencia diaria, web/móvil) y STK-02 (soporte continuo).',
      '- **Modos:** Normal, Pico, Degradado, Emergencia, Mantenimiento, Capacitación.',
      '',
      '## Escenarios Paso a Paso',
      '- **OPS-01 (STRS-01):** Quién: STK-01 | Qué: Registra solicitud | Cuándo: Bajo demanda | Dónde: Portal | Por qué: Iniciar trámite | Cómo: Formulario guiado.',
      '  - Precondición: Usuario autenticado. Flujo: Ingresa datos y envía. Excepción: Datos inválidos -> corrección guiada. Postcondición: Código único emitido.',
      '',
    ].join('\n'),
    '04-SRS.md': [
      `# 04. Especificación de Requisitos de Software (SRS + ISO/IEC 25010:2023)`,
      '',
      `- **Incremento Activo:** ${inc}`,
      `- **SyRS:** ${opts.conSyrs ? 'Ver 03-SyRS.md' : 'Consolidado en este SRS por tratarse de software puro.'}`,
      '',
      '## 1. Alcance e Introducción',
      '- Alineado a In-Scope / Out-of-Scope de 01-BRS.md.',
      '',
      `## 2. Requisitos Funcionales Activos (${inc})`,
      '- **RF-01 [Adecuacion Funcional · Origen STRS-01 / OPS-01]:** Cuando un solicitante autenticado envía una solicitud válida, el sistema DEBE registrarla asignando código único en <= 2 segundos.',
      '  - **RN-01:** No permitir duplicados activos en la misma fecha.',
      '  - **Gherkin:** Dado un solicitante autenticado, Cuando envía el formulario válido, Entonces recibe un código único de trámite.',
      '',
      '## 3. Requisitos No Funcionales (ISO/IEC 25010:2023)',
      '- **RNF-01 [Eficiencia de Desempeno]:** El p95 de respuesta en consulta DEBE ser <= 300 ms con 200 usuarios concurrentes (Verificación: Prueba de carga).',
      '',
      '## 4. Apéndices y TBD',
      '- Cero TBD críticos abiertos para el incremento activo.',
      '',
    ].join('\n'),
  };

  if (opts.conSyrs) {
    files['03-SyRS.md'] = [
      `# 03. Especificación del Sistema Integrado (SyRS — Ciclo Macro)`,
      '',
      `- **Fecha:** ${today}`,
      '',
      '## 3.1 Frontera del Sistema (System Boundary)',
      '- Integración de Software, Edge/Redes, Servicios Administrados y Factor Humano.',
      '',
      '## 3.3 Requisitos del Sistema',
      '- **SYS-FUNC-001 (Origen STRS-01):** El sistema integrado DEBE procesar solicitudes de extremo a extremo con trazabilidad.',
      '- **SYS-INT-001:** La frontera perimetral DEBE aceptar tráfico HTTPS TLS 1.3.',
      '- **SYS-PERF-001:** Latencia end-to-end p95 <= 500 ms.',
      '',
      '## 3.4 Matriz RTVM',
      '| ID Sistema | Origen StRS | Método (I/A/D/T) | Criterio |',
      '| :--- | :---: | :---: | :--- |',
      '| SYS-FUNC-001 | STRS-01 | T | Prueba de integración end-to-end |',
      '',
    ].join('\n');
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
    businessRequirements: [
      { id: 'BR-01', priority: 'Must', businessObjectiveId: 'OBJ-01', description: 'Registro y seguimiento trazable de solicitudes' },
    ],
    stakeholderNeeds: [
      { id: 'STRS-01', stakeholderId: 'STK-01', businessObjectiveId: 'OBJ-01', businessRequirementId: 'BR-01', moe: '>= 95% en <= 3 min', need: 'Registrar y consultar solicitudes en línea sin trámites presenciales' },
    ],
    operationalScenarios: [
      { id: 'OPS-01', stRsId: 'STRS-01', title: 'Flujo principal de registro y seguimiento', actor: 'STK-01' },
    ],
    systemRequirements: opts.conSyrs
      ? [{ id: 'SYS-FUNC-001', category: 'FUNC', upstreamStRs: ['STRS-01'], verificationMethod: 'T', statement: 'El sistema integrado DEBE procesar solicitudes de extremo a extremo.' }]
      : [],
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

  createComponentArtifacts(opts.dir, 'todos', {
    incremento: inc,
    conSyrs: opts.conSyrs,
    force: opts.force,
  });

  console.log(`✅ Ciclo normativo ISO 29148/15288 + docs/requirements/ inicializado en ${opts.dir} (incremento activo: ${inc})`);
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
    if (rtm.syrsConsolidated === false) {
      if (!fs.existsSync(path.join(reqDir, '03-SyRS.md'))) {
        errors.push('[ISO-001] syrsConsolidated=false requiere docs/requisitos/03-SyRS.md.');
      }
      const stSet = new Set((rtm.stakeholderNeeds || []).map((s) => s.id));
      for (const sys of rtm.systemRequirements || []) {
        const hasUp = (sys.upstreamStRs || []).some((id) => stSet.has(id));
        if (!hasUp) {
          errors.push(`[ISO-002] Requisito de sistema "${sys.id}" no enlaza a ningún StRS válido.`);
        }
        if (!['I', 'A', 'D', 'T'].includes((sys.verificationMethod || '').toUpperCase())) {
          errors.push(`[ISO-003] Requisito de sistema "${sys.id}" exige método RTVM válido (I, A, D o T).`);
        }
      }
    }

    const srsDocPath = path.join(reqDir, '04-SRS.md');
    if (fs.existsSync(srsDocPath)) {
      const srsText = fs.readFileSync(srsDocPath, 'utf8');
      if (TBD_CRITICO_RE.test(srsText)) {
        errors.push('[ISO-006] docs/requisitos/04-SRS.md contiene marcadores [TBD-CRITICO] o <<TBD>> abiertos; resuélvelos antes de auditar o congelar.');
      }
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

const DOC_FILE_MAP = {
  brs: '01-BRS.md',
  conops: '01-ConOps.md',
  opscon: '02-OpsCon.md',
  strs: '02-StRS.md',
  syrs: '03-SyRS.md',
  srs: '04-SRS.md',
};

export function validateSingleDoc(reqDir, docKey, rtm, { explicit = false } = {}) {
  const fileName = DOC_FILE_MAP[docKey];
  const filePath = path.join(reqDir, fileName);
  const errors = [];
  const warnings = [];

  if (docKey === 'syrs' && !fs.existsSync(filePath)) {
    if (!explicit && (!rtm || rtm.syrsConsolidated !== false)) {
      return { doc: docKey, file: fileName, status: 'SKIPPED', passed: true, errors: [], warnings: ['03-SyRS.md consolidado en 04-SRS.md (software puro).'] };
    }
    errors.push('[DOC-SYRS-001] Falta docs/requisitos/03-SyRS.md.');
    return { doc: docKey, file: fileName, status: 'FAIL', passed: false, errors, warnings };
  }

  if (!fs.existsSync(filePath)) {
    errors.push(`[DOC-${docKey.toUpperCase()}-001] Falta docs/requisitos/${fileName}.`);
    return { doc: docKey, file: fileName, status: 'FAIL', passed: false, errors, warnings };
  }

  const txt = fs.readFileSync(filePath, 'utf8');

  if (docKey === 'brs') {
    if (!/\bOBJ-\d+\b/.test(txt)) errors.push('[DOC-BRS-OBJ] Falta al menos un objetivo SMART (OBJ-XX).');
    if (!/\bKPI-\d+\b/.test(txt)) errors.push('[DOC-BRS-KPI] Falta al menos un indicador KPI (KPI-XX).');
    if (!/\bBR-\d+\b/.test(txt)) errors.push('[DOC-BRS-BR] Falta al menos un requisito de negocio (BR-XX).');
    if (!/(In-Scope|Dentro del Alcance)/i.test(txt) || !/(Out-of-Scope|Fuera del Alcance)/i.test(txt)) {
      errors.push('[DOC-BRS-SCOPE] El BRS debe delimitar explícitamente In-Scope y Out-of-Scope.');
    }
    if (TECH_BIAS_RE.test(txt)) {
      errors.push('[DOC-BRS-TECH] Sesgo técnico detectado en 01-BRS.md (SQL/endpoints/tablas prohibidos en BRS).');
    }
  } else if (docKey === 'conops') {
    if (!/As-Is/i.test(txt) || !/To-Be/i.test(txt)) errors.push('[DOC-CONOPS-FLOW] 01-ConOps.md debe contrastar As-Is y To-Be.');
    if (!/\bCON-ESC-\d+\b/.test(txt)) errors.push('[DOC-CONOPS-ESC] Falta al menos un escenario estratégico CON-ESC-XX.');
    if (!/Impacto/i.test(txt)) errors.push('[DOC-CONOPS-IMP] Falta sección de Resumen de Impactos.');
    if (TECH_BIAS_RE.test(txt)) {
      errors.push('[DOC-CONOPS-TECH] Sesgo técnico detectado en 01-ConOps.md (mantener vista Caja Negra).');
    }
  } else if (docKey === 'opscon') {
    if (!/As-Is/i.test(txt) || !/To-Be/i.test(txt)) errors.push('[DOC-OPSCON-FLOW] 02-OpsCon.md debe incluir As-Is y To-Be.');
    if (!/Normal/i.test(txt) || !/Degradado/i.test(txt)) errors.push('[DOC-OPSCON-MODES] 02-OpsCon.md debe definir modos operacionales (al menos Normal y Degradado).');
    if (!/(Clases de Usuarios|Perfiles)/i.test(txt)) errors.push('[DOC-OPSCON-USERS] Falta sección de Clases de Usuarios / Perfiles.');
    if (!/\b(?:OPS-(?:ESC-)?|ESC-)\d+\b/.test(txt)) errors.push('[DOC-OPSCON-ESC] Falta al menos un escenario operacional OPS-XX / OPS-ESC-XX.');
  } else if (docKey === 'strs') {
    if (!/\bSTK-\d+\b/.test(txt)) errors.push('[DOC-STRS-STK] Falta catálogo de stakeholders (STK-XX).');
    if (!/\bSTRS-\d+\b/i.test(txt)) errors.push('[DOC-STRS-REQ] Falta al menos una necesidad STRS-XX.');
    if (!/\bMoE\b/i.test(txt)) errors.push('[DOC-STRS-MOE] Cada StRS debe incluir Medida de Efectividad (MoE) cuantificable.');
    if (TECH_BIAS_RE.test(txt)) {
      errors.push('[DOC-STRS-TECH] Sesgo técnico detectado en 02-StRS.md (mantener lenguaje de dominio).');
    }
  } else if (docKey === 'syrs') {
    if (!/(System Boundary|Frontera del Sistema)/i.test(txt)) errors.push('[DOC-SYRS-BND] Falta definición de Frontera del Sistema (System Boundary).');
    if (!/\bSYS-(?:FUNC|INT|PERF|HUM|ENV|REQ)?-?\d+\b/.test(txt)) errors.push('[DOC-SYRS-REQ] Falta al menos un requisito SYS-*-XXX.');
    if (!/\bRTVM\b/i.test(txt) || !/\b(I|A|D|T|Inspecci[oó]n|An[aá]lisis|Demostraci[oó]n|Prueba)\b/.test(txt)) {
      errors.push('[DOC-SYRS-RTVM] Falta Matriz RTVM con método de verificación formal (I/A/D/T).');
    }
  } else if (docKey === 'srs') {
    if (!/\bRF-\d+\b/.test(txt)) errors.push('[DOC-SRS-RF] Falta al menos un Requisito Funcional (RF-XX).');
    if (!/\bRNF-\d+\b/.test(txt)) errors.push('[DOC-SRS-RNF] Falta al menos un Requisito No Funcional cuantificado (RNF-XX).');
    if (!/\b(DEBE|NO DEBE|DEBER[IÍ]A|PUEDE|SHALL|MUST)\b/.test(txt)) errors.push('[DOC-SRS-RFC2119] Usa verbos normativos RFC 2119 (DEBE/SHALL).');
    if (!(/\b(Dado|Given)\b/i.test(txt) && /\b(Cuando|When)\b/i.test(txt) && /\b(Entonces|Then)\b/i.test(txt))) {
      errors.push('[DOC-SRS-GHERKIN] Falta criterio de aceptación Gherkin (Dado/Cuando/Entonces).');
    }
    if (!/25010/.test(txt)) warnings.push('Se recomienda referenciar explícitamente ISO/IEC 25010:2023 en RNF.');
    if (TBD_CRITICO_RE.test(txt)) {
      errors.push('[DOC-SRS-TBD] 04-SRS.md contiene [TBD-CRITICO] o <<TBD>> abiertos.');
    }
  }

  const aiRes = validateAiRequirementsDoc(path.resolve(reqDir, '..', '..'), docKey);
  errors.push(...aiRes.errors);
  warnings.push(...aiRes.warnings);

  return {
    doc: docKey,
    file: fileName,
    status: errors.length === 0 ? 'PASS' : 'FAIL',
    passed: errors.length === 0,
    errors,
    warnings,
  };
}

function cmdValidarDoc(opts) {
  const target = (opts.positional[0] || 'todos').toLowerCase();
  const validTargets = ['brs', 'conops', 'opscon', 'strs', 'syrs', 'srs', 'todos', 'all'];
  if (!validTargets.includes(target)) {
    console.error(`❌ Tipo de documento desconocido "${target}". Usa: ${validTargets.join('|')}`);
    process.exit(2);
  }

  const reqDir = path.join(opts.dir, 'docs', 'requisitos');
  let rtm = null;
  const rtmPath = path.join(reqDir, '05-RTM.json');
  if (fs.existsSync(rtmPath)) {
    try {
      rtm = JSON.parse(fs.readFileSync(rtmPath, 'utf8'));
    } catch {
      rtm = null;
    }
  }

  const keys = (target === 'todos' || target === 'all')
    ? ['brs', 'conops', 'opscon', 'strs', 'syrs', 'srs']
    : [target];

  const results = keys.map((k) => validateSingleDoc(reqDir, k, rtm, { explicit: keys.length === 1 }));
  const allErrors = results.flatMap((r) => r.errors);
  const allWarnings = results.flatMap((r) => r.warnings);
  const passed = results.every((r) => r.passed);

  const payload = {
    dir: opts.dir,
    target,
    passed,
    documents: results,
    errors: allErrors,
    warnings: allWarnings,
  };

  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`📑 Validación Normativa de Documentos ISO 29148/15288 — ${opts.dir}`);
    for (const r of results) {
      const icon = r.status === 'PASS' ? '✅' : r.status === 'SKIPPED' ? '⏭️' : '❌';
      console.log(`  ${icon} ${r.doc.toUpperCase()} (${r.file}): ${r.status}`);
      for (const e of r.errors) console.log(`      ❌ ${e}`);
      for (const w of r.warnings) console.log(`      ⚠️  ${w}`);
    }
  }

  if (opts.strict && !passed) process.exit(1);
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
  syncGovernanceBaseline(opts.dir, ver);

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
      syRs: (rtm.systemRequirements || [])
        .filter((sys) => (sys.upstreamStRs || []).some((sid) => upStRs.some((u) => u.id === sid)))
        .map((sys) => ({ id: sys.id, method: sys.verificationMethod, file: 'docs/requisitos/03-SyRS.md' })),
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
      '3. Re-ejecutar pruebas QA afectadas, `autopilot ciclo validar-doc todos --strict` y `autopilot ciclo auditar --strict`.',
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

function cmdCrear(opts) {
  const comp = (opts.positional[0] || 'todos').toLowerCase();
  const valid = ['brs', 'conops', 'opscon', 'strs', 'syrs', 'srs', 'rf', 'esc', 'todos', 'all'];
  if (!valid.includes(comp)) {
    console.error(`❌ Componente desconocido "${comp}". Usa: ${valid.join('|')}`);
    process.exit(2);
  }
  const res = createComponentArtifacts(opts.dir, comp, opts);
  if (opts.json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.log(`🧩 Artefactos multi-formato generados/actualizados (${comp}) en ${res.dir}:`);
    for (const f of res.created) console.log(`  - ${path.relative(opts.dir, f)}`);
  }
}

function cmdTokens(opts) {
  const budget = auditTokenBudgets(opts.dir);
  const rfList = opts.rf ? opts.rf.split(',').map((s) => s.trim()).filter(Boolean) : [];
  const turnContextPack = buildTaskContextPack(opts.dir, rfList);
  const allErrors = [...budget.errors, ...turnContextPack.errors];
  const passed = budget.passed && turnContextPack.passed;
  const payload = {
    dir: opts.dir,
    passed,
    budget,
    turnContextPack,
    errors: allErrors,
  };

  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`🧮 Presupuesto de Tokens IA — ${opts.dir}`);
    for (const c of budget.checks) {
      console.log(`  ${c.withinCeiling ? '✅' : '❌'} ${c.name}: ${c.tokens} / ${c.ceiling} tokens`);
    }
    console.log(`  📦 Paquete por turno (${turnContextPack.rfIds.join(', ') || 'base'}): ${turnContextPack.totalTokens} / ${turnContextPack.budget.ceiling} tokens`);
    for (const e of allErrors) console.log(`  ❌ ${e}`);
  }

  if (opts.strict && !passed) process.exit(1);
}

function printHelp() {
  console.log('Uso: node iso-lifecycle-cli.mjs <mapa|iniciar|crear|tokens|validar-doc|auditar|congelar|impacto> [opciones]');
  console.log('  mapa        [--stage <E0..E7>] [--ciclo <macro|meso|micro>] [--json]  Muestra jerarquía de las 52 skills');
  console.log('  iniciar     [--dir <ruta>] [--incremento <INC-01>] [--con-syrs]        Crea docs/requisitos/ y docs/requirements/ (multi-formato)');
  console.log('  crear       <brs|conops|opscon|strs|syrs|srs|rf|esc|todos> [--id ...] Crea artefactos híbridos (.md+.json/.yaml/.csv/.mmd/.feature)');
  console.log('  tokens      [--dir <ruta>] [--rf RF-001,RF-014] [--strict] [--json]    Audita presupuesto de tokens y arma paquete por turno');
  console.log('  validar-doc <brs|conops|opscon|strs|syrs|srs|todos> [--strict] [--json] Valida estructura y calidad normativa por documento');
  console.log('  auditar     [--dir <ruta>] [--strict] [--json]                       Valida Regla 1 (derivación), Regla 3 (detalle progresivo) e ISO 29148');
  console.log('  congelar    --version <v1.0> [--dir <ruta>] [--json]                 Congela línea base con hashes SHA-256');
  console.log('  impacto     <ID> [--dir <ruta>] [--json]                             Calcula propagación ascendente (Regla 2) e impacto QA');
}

const isDirectEntry = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(process.argv[1]);
  } catch {
    return false;
  }
})();

if (isDirectEntry) {
  const opts = parseArgs(process.argv);
  if (opts.cmd === 'mapa' || opts.cmd === 'map') cmdMapa(opts);
  else if (opts.cmd === 'iniciar' || opts.cmd === 'init') cmdIniciar(opts);
  else if (opts.cmd === 'crear' || opts.cmd === 'create') cmdCrear(opts);
  else if (opts.cmd === 'tokens' || opts.cmd === 'presupuesto' || opts.cmd === 'paquete' || opts.cmd === 'pack') cmdTokens(opts);
  else if (opts.cmd === 'validar-doc' || opts.cmd === 'validate-doc') cmdValidarDoc(opts);
  else if (opts.cmd === 'auditar' || opts.cmd === 'audit') cmdAuditar(opts);
  else if (opts.cmd === 'congelar' || opts.cmd === 'baseline') cmdCongelar(opts);
  else if (opts.cmd === 'impacto' || opts.cmd === 'impact') cmdImpacto(opts);
  else printHelp();
}
