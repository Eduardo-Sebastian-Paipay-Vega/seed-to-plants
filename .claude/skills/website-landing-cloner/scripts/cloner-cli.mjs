#!/usr/bin/env node
/**
 * website-landing-cloner — CLI de Gestión Documental y Gates (0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   init    | iniciar   [--dir <ruta>] [--url <url>] [--force]  Crea los 13 entregables base en docs/landing-clone/
 *   status  | estado    [--dir <ruta>] [--json]                 Muestra avance de Fases 0..8 y estado de Autorización 1
 *   approve | autorizar [--dir <ruta>] [--by <nombre>]          Registra aprobación explícita del Punto de Autorización 1
 *   verify  | verificar [--dir <ruta>] [--strict] [--json]      Valida estructura de docs/landing-clone/, TOKENS.json y cero secretos
 */

import fs from 'node:fs';
import path from 'node:path';

const DELIVERABLES = [
  'PROJECT_AUDIT.md',
  'REFERENCE_AUDIT.md',
  'SECTION_INVENTORY.md',
  'INTERACTIONS.md',
  'RESPONSIVE_ANALYSIS.md',
  'DESIGN.md',
  'TOKENS.json',
  'COMPONENTS.md',
  'ASSETS.md',
  'IMPLEMENTATION_PLAN.md',
  'QA_REPORT.md',
  'PERFORMANCE_REPORT.md',
  'FINAL_REPORT.md',
];

function parseArgs(argv) {
  const opts = { cmd: '', dir: process.cwd(), url: 'https://referencia.ejemplo', by: 'Usuario', json: false, strict: false, force: false };
  const raw = argv.slice(2);
  if (raw.length > 0 && !raw[0].startsWith('-')) opts.cmd = raw.shift().toLowerCase();
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    if (a === '--dir' && raw[i + 1]) opts.dir = path.resolve(raw[++i]);
    else if (a === '--url' && raw[i + 1]) opts.url = raw[++i];
    else if (a === '--by' && raw[i + 1]) opts.by = raw[++i];
    else if (a === '--json') opts.json = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--force') opts.force = true;
    else if (a === '-h' || a === '--help') opts.cmd = 'help';
  }
  return opts;
}

function getCloneDir(rootDir) {
  return path.join(rootDir, 'docs', 'landing-clone');
}

function cmdInit(opts) {
  const outDir = getCloneDir(opts.dir);
  fs.mkdirSync(outDir, { recursive: true });
  const today = new Date().toISOString().slice(0, 10);

  const templates = {
    'PROJECT_AUDIT.md': `# Auditoría del Proyecto Destino (Fase 0)\n\n- **Fecha:** ${today}\n- **Estado:** PENDIENTE\n\n## Stack y Arquitectura Actual\n- Framework / Lenguaje / Gestor de paquetes / Librería UI / Estilos / Build\n\n## Restricciones y Riesgos\n- Documentar restricciones antes de modificar código.\n`,
    'REFERENCE_AUDIT.md': `# Auditoría del Sitio de Referencia (Fase 1)\n\n- **URL:** ${opts.url}\n- **Fecha:** ${today}\n\n## Reconocimiento General (Chrome DevTools + Playwright)\n- Objetivo, identidad visual, navegación principal y páginas relacionadas.\n`,
    'SECTION_INVENTORY.md': `# Inventario de Secciones (Fase 1)\n\n| Orden | Sección | Elementos | Fondo / Dimensiones | Interacciones |\n| :---: | :--- | :--- | :--- | :--- |\n| 1 | Header | Por completar | — | — |\n`,
    'INTERACTIONS.md': `# Análisis de Interacciones (Fase 1)\n\n- Menú principal, menú móvil, dropdowns, carruseles, acordeones, modales, formularios y estados hover/focus.\n`,
    'RESPONSIVE_ANALYSIS.md': `# Análisis Responsive (Fase 1 — Playwright)\n\n| Resolución | Cambios de Menú | Columnas | Overflow Horizontal |\n| :--- | :--- | :--- | :---: |\n| 1440 × 900 | — | — | 0px |\n| 1366 × 768 | — | — | 0px |\n| 768 × 1024 | — | — | 0px |\n| 390 × 844 | — | — | 0px |\n| 360 × 800 | — | — | 0px |\n`,
    'DESIGN.md': `# Sistema de Diseño Extraído (Fase 2)\n\n- **Fuente:** ${opts.url}\n\n## Colores, Tipografía, Espaciado, Bordes, Sombras, Layout y Animaciones\n- Sincronizado con \`TOKENS.json\`.\n`,
    'TOKENS.json': JSON.stringify({
      sourceUrl: opts.url,
      extractedAt: today,
      colors: { primary: '', secondary: '', accent: '', background: '', surface: '', text: '', muted: '', border: '' },
      typography: { primaryFamily: '', secondaryFamily: '', weights: [], scale: {} },
      spacing: { xs: '', sm: '', md: '', lg: '', xl: '' },
      breakpoints: { desktop: 1440, laptop: 1366, tablet: 768, mobile: 390, mobileSm: 360 },
    }, null, 2) + '\n',
    'COMPONENTS.md': `# Catálogo de Componentes Identificados (Fase 2)\n\n- Header, Navigation, Hero, Buttons, Cards, Feature sections, Testimonials, Forms, CTA, Footer.\n`,
    'ASSETS.md': `# Inventario y Procedencia de Assets (Fase 3)\n\n| Nombre | Tipo | Origen | Sección | Dimensiones | Uso | Estado |\n| :--- | :--- | :--- | :--- | :--- | :--- | :---: |\n`,
    'IMPLEMENTATION_PLAN.md': `# Plan de Reconstrucción Frontend (Fase 4 — Punto de Autorización 1)\n\n- **URL Referencia:** ${opts.url}\n- **Estado de autorización:** PENDIENTE\n\n## Arquitectura Propuesta y Archivos\n- Componentes nuevos, reutilizables, estrategia responsive, assets, animaciones y pruebas.\n`,
    'QA_REPORT.md': `# Reporte de Validación con Playwright (Fase 6)\n\n- **Resoluciones probadas:** 1440×900, 1366×768, 768×1024, 390×844, 360×800\n- **Errores de consola/red:** 0\n`,
    'PERFORMANCE_REPORT.md': `# Auditoría de Rendimiento y Calidad (Fase 7 — Chrome DevTools / Lighthouse)\n\n- **Performance / Accessibility / Best Practices / SEO / LCP / INP / CLS**\n`,
    'FINAL_REPORT.md': `# Informe Final de Fidelidad y Calidad (Fase 8)\n\n- **URL de Referencia:** ${opts.url}\n- **Estado:** PENDIENTE\n\n## Rúbrica de Aceptación (100%)\n| Dimensión | Peso | Puntaje |\n| :--- | :---: | :---: |\n| Fidelidad visual | 35% | 0 |\n| Estructura y contenido | 20% | 0 |\n| Funcionalidad | 15% | 0 |\n| Responsive | 15% | 0 |\n| Calidad técnica | 10% | 0 |\n| Accesibilidad | 5% | 0 |\n`,
  };

  for (const [name, content] of Object.entries(templates)) {
    const abs = path.join(outDir, name);
    if (!fs.existsSync(abs) || opts.force) fs.writeFileSync(abs, content, 'utf8');
  }

  const statePath = path.join(outDir, 'clone-state.json');
  if (!fs.existsSync(statePath) || opts.force) {
    fs.writeFileSync(statePath, JSON.stringify({
      version: '1.0',
      referenceUrl: opts.url,
      gate1Approved: false,
      approvedBy: null,
      approvedAt: null,
      createdAt: new Date().toISOString(),
    }, null, 2) + '\n', 'utf8');
  }

  console.log(`✅ Inicializados ${DELIVERABLES.length} entregables en ${outDir}`);
}

function cmdApprove(opts) {
  const outDir = getCloneDir(opts.dir);
  const statePath = path.join(outDir, 'clone-state.json');
  if (!fs.existsSync(statePath)) {
    console.error(`❌ No existe ${statePath}. Ejecuta primero: autopilot clonar iniciar`);
    process.exit(2);
  }
  const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  state.gate1Approved = true;
  state.approvedBy = opts.by;
  state.approvedAt = new Date().toISOString();
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2) + '\n', 'utf8');
  console.log(`✅ Punto de Autorización 1 aprobado por ${opts.by}. Habilitada Fase 5 (reconstrucción).`);
}

function cmdStatus(opts) {
  const outDir = getCloneDir(opts.dir);
  const statePath = path.join(outDir, 'clone-state.json');
  const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : { gate1Approved: false };
  const present = DELIVERABLES.filter((d) => fs.existsSync(path.join(outDir, d)));
  const payload = {
    dir: outDir,
    presentCount: present.length,
    totalCount: DELIVERABLES.length,
    gate1Approved: Boolean(state.gate1Approved),
    referenceUrl: state.referenceUrl || null,
  };
  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  console.log(`🧬 Website Landing Cloner — ${outDir}`);
  console.log(`  Entregables: ${payload.presentCount}/${payload.totalCount}`);
  console.log(`  Autorización 1 (pre-Fase 5): ${payload.gate1Approved ? 'APROBADA' : 'PENDIENTE'}`);
}

function cmdVerify(opts) {
  const outDir = getCloneDir(opts.dir);
  const errors = [];
  const warnings = [];

  for (const d of DELIVERABLES) {
    if (!fs.existsSync(path.join(outDir, d))) {
      errors.push(`Falta entregable: docs/landing-clone/${d}`);
    }
  }

  const tokensPath = path.join(outDir, 'TOKENS.json');
  if (fs.existsSync(tokensPath)) {
    try {
      JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
    } catch {
      errors.push('docs/landing-clone/TOKENS.json no es JSON válido.');
    }
  }

  const statePath = path.join(outDir, 'clone-state.json');
  if (!fs.existsSync(statePath)) {
    warnings.push('Falta clone-state.json (ejecuta `autopilot clonar iniciar`).');
  } else {
    const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    if (!state.gate1Approved) warnings.push('Punto de Autorización 1 aún pendiente (`autopilot clonar autorizar`).');
  }

  const secretPatterns = [/AKIA[0-9A-Z]{16}/, /sk-[a-zA-Z0-9]{20,}/, /ghp_[a-zA-Z0-9]{20,}/];
  for (const d of DELIVERABLES) {
    const p = path.join(outDir, d);
    if (fs.existsSync(p)) {
      const txt = fs.readFileSync(p, 'utf8');
      if (secretPatterns.some((re) => re.test(txt))) errors.push(`Posible secreto real detectado en ${d}`);
    }
  }

  const passed = errors.length === 0;
  const result = { dir: outDir, passed, errors, warnings };
  if (opts.json) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`🔎 Verificación Website Landing Cloner — ${outDir}`);
    for (const e of errors) console.log(`  ❌ ${e}`);
    for (const w of warnings) console.log(`  ⚠️  ${w}`);
    if (passed) console.log('  ✅ Estructura de docs/landing-clone/ verificada.');
  }
  if (opts.strict && !passed) process.exit(1);
}

function printHelp() {
  console.log('Uso: node cloner-cli.mjs <iniciar|estado|autorizar|verificar> [opciones]');
  console.log('  iniciar   [--dir <ruta>] [--url <url>] [--force] Crea los 13 entregables en docs/landing-clone/');
  console.log('  estado    [--dir <ruta>] [--json]                Muestra progreso y estado del Punto de Autorización 1');
  console.log('  autorizar [--dir <ruta>] [--by <nombre>]         Aprueba el Punto de Autorización 1 (pre-Fase 5)');
  console.log('  verificar [--dir <ruta>] [--strict] [--json]     Valida entregables, TOKENS.json y cero secretos');
}

const opts = parseArgs(process.argv);
if (opts.cmd === 'init' || opts.cmd === 'iniciar') cmdInit(opts);
else if (opts.cmd === 'status' || opts.cmd === 'estado') cmdStatus(opts);
else if (opts.cmd === 'approve' || opts.cmd === 'autorizar') cmdApprove(opts);
else if (opts.cmd === 'verify' || opts.cmd === 'verificar') cmdVerify(opts);
else printHelp();
