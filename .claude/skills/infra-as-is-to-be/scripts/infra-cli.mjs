#!/usr/bin/env node
/**
 * infra-as-is-to-be — Pre-Arquitectura (AS-IS) & Arquitectura Objetivo (TO-BE) CLI (0 dependencias)
 *
 * Subcomandos (español o inglés):
 *   scan   | escanear  [--dir <ruta>] [--json]            Detecta señales reales de infraestructura por capa (AS-IS)
 *   init   | iniciar   [--dir <ruta>] [--force]           Genera INFRA_AS_IS.md, INFRA_TO_BE.md, INFRA_GAP_ROADMAP.md e infra-baseline.json
 *   verify | verificar [--dir <ruta>] [--strict] [--json] Valida estructura AS-IS/TO-BE, 6 capas, 4 niveles caché y ausencia de secretos
 */

import fs from 'node:fs';
import path from 'node:path';

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'coverage',
  '__pycache__', '.venv', 'venv', 'target', 'bin', 'obj', '.turbo', '.cache',
]);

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

function walkFiles(rootDir, maxFiles = 2000) {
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
      else out.push(full);
    }
  }
  return out;
}

function readTextSafe(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return '';
  }
}

function scanInfra(rootDir) {
  const files = walkFiles(rootDir);
  const relFiles = files.map((f) => path.relative(rootDir, f).replace(/\\/g, '/'));
  const existsRel = (re) => relFiles.some((f) => re.test(f));

  const pkgFiles = relFiles.filter((f) => /(^|\/)package\.json$/.test(f)).slice(0, 5);
  const pyFiles = relFiles.filter((f) => /(^|\/)(pyproject\.toml|requirements.*\.txt)$/.test(f)).slice(0, 5);
  const goFiles = relFiles.filter((f) => /(^|\/)go\.mod$/.test(f)).slice(0, 5);

  const combinedManifestText = [
    ...pkgFiles.map((f) => readTextSafe(path.join(rootDir, f))),
    ...pyFiles.map((f) => readTextSafe(path.join(rootDir, f))),
    ...goFiles.map((f) => readTextSafe(path.join(rootDir, f))),
  ].join('\n').toLowerCase();

  const wranglerFiles = relFiles.filter((f) => /(^|\/)wrangler\.(jsonc?|toml)$/i.test(f));
  const wranglerText = wranglerFiles.map((f) => readTextSafe(path.join(rootDir, f))).join('\n').toLowerCase();

  const layers = {
    perimeterEdge: {
      cloudflareWrangler: wranglerFiles.length > 0,
      cloudflarePagesOrWorkers: wranglerFiles.length > 0 || /@cloudflare\/|opennextjs\/cloudflare|vinext/.test(combinedManifestText),
      nginxOrReverseProxy: existsRel(/(^|\/)(nginx\.conf|caddyfile|traefik\.)/i),
    },
    containersAndIaC: {
      dockerfile: existsRel(/(^|\/)dockerfile(\.|$)/i),
      dockerCompose: existsRel(/(^|\/)(docker-compose|compose)\.(ya?ml)$/i),
      terraformOrBicep: existsRel(/\.(tf|bicep)$/i),
      ciWorkflows: existsRel(/^\.github\/workflows\/.+\.(ya?ml)$/i),
    },
    dataAndCache: {
      postgresql: /\b(pg|postgres|psycopg|asyncpg|pgx|prisma|drizzle|typeorm|django)\b/.test(combinedManifestText) || /hyperdrive/.test(wranglerText),
      redis: /\b(redis|ioredis|upstash|go-redis)\b/.test(combinedManifestText),
      objectStorage: /\b(r2|s3|aws-sdk|@aws-sdk\/client-s3|minio|boto3)\b/.test(combinedManifestText) || /r2_buckets/.test(wranglerText),
      queues: /\b(bullmq|celery|dramatiq|amqplib|rabbitmq|kafka|sqs)\b/.test(combinedManifestText) || /queues/.test(wranglerText),
      kvOrDurableObjects: /kv_namespaces|durable_objects/.test(wranglerText),
    },
    observabilityAndResilience: {
      sentry: /\bsentry\b/.test(combinedManifestText),
      opentelemetry: /\bopentelemetry\b/.test(combinedManifestText),
      structuredLogger: /\b(pino|winston|structlog|zap|zerolog)\b/.test(combinedManifestText),
      loadTesting: existsRel(/(^|\/)(k6|locust|artillery)\b/i) || /\b(k6|locust|artillery)\b/.test(combinedManifestText),
    },
  };

  const missingCritical = [];
  if (!layers.perimeterEdge.cloudflareWrangler && !layers.perimeterEdge.nginxOrReverseProxy) {
    missingCritical.push('Capa Perimetral / Edge (DNS, CDN, WAF, SSL/TLS)');
  }
  if (!layers.dataAndCache.redis) missingCritical.push('Caché en memoria (Redis administrado)');
  if (!layers.dataAndCache.objectStorage) missingCritical.push('Object Storage (R2 / S3)');
  if (!layers.dataAndCache.queues) missingCritical.push('Colas de tareas asíncronas (Queues / BullMQ / Celery)');
  if (!layers.observabilityAndResilience.sentry && !layers.observabilityAndResilience.opentelemetry) {
    missingCritical.push('Observabilidad (Sentry / Grafana / OTel / Alertas)');
  }
  if (!layers.observabilityAndResilience.loadTesting) {
    missingCritical.push('Pruebas de carga (k6 / Locust / Artillery)');
  }

  return {
    rootDir,
    filesScanned: files.length,
    wranglerFiles,
    layers,
    missingCritical,
    docsPresent: {
      asIs: fs.existsSync(path.join(rootDir, 'docs', 'infraestructura', 'INFRA_AS_IS.md')),
      toBe: fs.existsSync(path.join(rootDir, 'docs', 'infraestructura', 'INFRA_TO_BE.md')),
      gapRoadmap: fs.existsSync(path.join(rootDir, 'docs', 'infraestructura', 'INFRA_GAP_ROADMAP.md')),
      baseline: fs.existsSync(path.join(rootDir, 'docs', 'infraestructura', 'infra-baseline.json')),
    },
  };
}

function statusTag(flag) {
  return flag ? 'CONFIRMADO' : 'AUSENTE / NO IDENTIFICADO';
}

function cmdScan(opts) {
  const info = scanInfra(opts.dir);
  if (opts.json) {
    console.log(JSON.stringify(info, null, 2));
    return;
  }
  console.log(`🏗️  Infra AS-IS Scan — ${info.rootDir}`);
  console.log(`  Archivos escaneados: ${info.filesScanned}`);
  console.log(`  Edge / Cloudflare:   wrangler=${statusTag(info.layers.perimeterEdge.cloudflareWrangler)} · proxy=${statusTag(info.layers.perimeterEdge.nginxOrReverseProxy)}`);
  console.log(`  Contenedores / IaC:  Dockerfile=${statusTag(info.layers.containersAndIaC.dockerfile)} · CI=${statusTag(info.layers.containersAndIaC.ciWorkflows)} · IaC=${statusTag(info.layers.containersAndIaC.terraformOrBicep)}`);
  console.log(`  Datos & Procesos:    PostgreSQL=${statusTag(info.layers.dataAndCache.postgresql)} · Redis=${statusTag(info.layers.dataAndCache.redis)} · Storage=${statusTag(info.layers.dataAndCache.objectStorage)} · Queues=${statusTag(info.layers.dataAndCache.queues)}`);
  console.log(`  Observabilidad:      Sentry=${statusTag(info.layers.observabilityAndResilience.sentry)} · OTel=${statusTag(info.layers.observabilityAndResilience.opentelemetry)} · LoadTest=${statusTag(info.layers.observabilityAndResilience.loadTesting)}`);
  console.log(`  Brechas detectadas:  ${info.missingCritical.length}`);
}

function cmdInit(opts) {
  const info = scanInfra(opts.dir);
  const outDir = path.join(opts.dir, 'docs', 'infraestructura');
  fs.mkdirSync(outDir, { recursive: true });
  const today = new Date().toISOString().slice(0, 10);

  const asIsPath = path.join(outDir, 'INFRA_AS_IS.md');
  const toBePath = path.join(outDir, 'INFRA_TO_BE.md');
  const gapPath = path.join(outDir, 'INFRA_GAP_ROADMAP.md');
  const basePath = path.join(outDir, 'infra-baseline.json');

  if (!fs.existsSync(asIsPath) || opts.force) {
    const md = `# Documentación de Pre-Arquitectura de Infraestructura (AS-IS)

- **Fecha de auditoría:** ${today}
- **Principio:** Toda afirmación debe basarse en evidencia real (\`CONFIRMADO | INFERIDO | NO IDENTIFICADO | AUSENTE\`).

## 1. Inventario Actual por Capa (AS-IS)

| Capa | Componente evaluado | Estado | Evidencia / Observación |
| :--- | :--- | :---: | :--- |
| **1. Perimetral / Edge** | Cloudflare / Reverse Proxy (\`wrangler\`, \`nginx\`) | **${statusTag(info.layers.perimeterEdge.cloudflareWrangler || info.layers.perimeterEdge.nginxOrReverseProxy)}** | Archivos wrangler: ${info.wranglerFiles.join(', ') || 'ninguno detectado'} |
| **2. CI/CD e IaC** | Contenedores (\`Dockerfile\` / \`compose\`) y CI (\`.github/workflows\`) | **${statusTag(info.layers.containersAndIaC.dockerfile || info.layers.containersAndIaC.ciWorkflows)}** | Dockerfile=${info.layers.containersAndIaC.dockerfile}, CI=${info.layers.containersAndIaC.ciWorkflows}, IaC=${info.layers.containersAndIaC.terraformOrBicep} |
| **3. Datos Persistentes** | PostgreSQL / Base de datos relacional | **${statusTag(info.layers.dataAndCache.postgresql)}** | Detectado en manifests/dependencias |
| **4. Caché en Memoria** | Redis administrado / caché de aplicación | **${statusTag(info.layers.dataAndCache.redis)}** | — |
| **5. Storage y Colas** | Object Storage (R2/S3) y Colas asíncronas | **${statusTag(info.layers.dataAndCache.objectStorage || info.layers.dataAndCache.queues)}** | Storage=${info.layers.dataAndCache.objectStorage}, Queues=${info.layers.dataAndCache.queues} |
| **6. Observabilidad & Carga** | Sentry / OTel / Logs estructurados / Pruebas de carga | **${statusTag(info.layers.observabilityAndResilience.sentry || info.layers.observabilityAndResilience.opentelemetry)}** | Sentry=${info.layers.observabilityAndResilience.sentry}, OTel=${info.layers.observabilityAndResilience.opentelemetry}, LoadTest=${info.layers.observabilityAndResilience.loadTesting} |

## 2. Diagrama de Situación Actual (AS-IS)

\`\`\`mermaid
flowchart LR
    U(["Usuarios / Navegadores"]) --> APP["Aplicación Actual<br/>(Documentar host y flujo real)"]
    APP --> DB[("Base de Datos Actual")]
\`\`\`

## 3. Riesgos y Cuellos de Botella Actuales
- ${info.missingCritical.length ? info.missingCritical.map((m) => `Brecha detectada: **${m}**`).join('\n- ') : 'Sin brechas críticas detectadas automáticamente; validar capacidad, backups y SLA manualmente.'}
`;
    fs.writeFileSync(asIsPath, md, 'utf8');
  }

  if (!fs.existsSync(toBePath) || opts.force) {
    const md = `# Arquitectura Objetivo de Infraestructura Escalable (TO-BE)

- **Fecha de diseño:** ${today}
- **Modelo:** Arquitectura híbrida distribuida por responsabilidades lógicas (6 Capas + Caché de 4 Niveles).

## 1. Diagrama de Arquitectura Objetivo (TO-BE)

\`\`\`mermaid
flowchart TD
    U(["👥 Usuarios / Web / Móvil"])
    subgraph L1["1. Capa Perimetral — Edge (Cloudflare)"]
        EDGE["DNS · CDN · WAF · DDoS · SSL/TLS · Rate Limiting"]
    end
    subgraph L2["2. Capa de Entrada y Distribución"]
        GW["API Gateway / Reverse Proxy / Load Balancer"]
    end
    subgraph L3["3. Capa de Aplicación"]
        FE["Frontend (Pages / Workers / SSR)"]
        BE["Backend (Monolito Modular: API + Dominio)"]
    end
    subgraph L4["4. Capa de Datos, Caché y Procesamiento"]
        PG[("PostgreSQL Administrado<br/>(Fuente de Verdad)")]
        RD[("Redis Administrado<br/>(Caché / Sesiones)")]
        OBJ[("Object Storage<br/>(Cloudflare R2 / S3)")]
        MQ["Message Queue<br/>(Queues / Workers)"]
    end
    subgraph L5["5. Operación y Observabilidad"]
        OBS["Métricas · Logs JSON · Trazas · Sentry · Alertas"]
    end

    U --> EDGE --> GW
    GW --> FE
    GW --> BE
    BE --> RD --> PG
    BE --> OBJ
    BE --> MQ
    BE -.-> OBS
    FE -.-> OBS
\`\`\`

## 2. Distribución Híbrida de Tecnologías (Dónde se Aloja Cada Componente)

| Capa | Componente | Tecnología Recomendada | Dónde se Aloja |
| :--- | :--- | :--- | :--- |
| Perimetral | DNS, CDN, WAF, SSL/TLS | Cloudflare DNS / CDN / WAF / SSL | Cloudflare Edge |
| Entrada | Gateway / Balanceador | Cloudflare / Reverse Proxy | Edge + Host |
| Aplicación | Frontend | SPA / SSR (Pages / Workers) | Cloudflare Pages o Workers |
| Aplicación | Backend | Monolito modular (Django / Go / Node) | Servidor de aplicaciones / Workers (si compatible) |
| Datos | Base de datos principal | PostgreSQL administrado (+ Hyperdrive si usa Workers) | Proveedor administrado |
| Datos | Caché en memoria | Redis administrado (con TTL e invalidación) | Servicio Redis administrado |
| Datos | Archivos / Objetos | Cloudflare R2 / S3 | Cloudflare R2 |
| Datos | Colas / EFímeros / Tiempo Real | Queues / Workers KV / Durable Objects | Cloudflare |
| Operación | Errores, métricas y logs | Sentry + Grafana / OTel + Alertas | Observabilidad dedicada |

## 3. Jerarquía de Caché en 4 Niveles (Reglas de Seguridad)
1. **Nivel 1 — Navegador:** Activos estáticos, fuentes e imágenes inmutables.
2. **Nivel 2 — CDN / Cloudflare:** Solo contenido público y respuestas HTTP explícitamente cacheables *(prohibido cachear datos privados de usuario en caché compartida)*.
3. **Nivel 3 — Redis:** Sesiones, resultados frecuentes y datos temporales con TTL e invalidación controlada.
4. **Nivel 4 — PostgreSQL:** Fuente única de verdad persistente.
`;
    fs.writeFileSync(toBePath, md, 'utf8');
  }

  if (!fs.existsSync(gapPath) || opts.force) {
    const md = `# Análisis de Brechas (AS-IS → TO-BE) y Roadmap por Fases

- **Fecha:** ${today}
- **Regla de oro:** No contratar 15 servicios el día 1. Evolucionar en **6 fases verificables**, resolviendo primero cuellos de botella en código/BD (índices, N+1, conexiones) y validando con pruebas de carga.

## 1. Brechas Detectadas Automáticamente
${info.missingCritical.length ? info.missingCritical.map((m) => `- [ ] **Pendiente:** ${m}`).join('\n') : '- [x] Cobertura base inicial detectada (validar detalles en `INFRA_AS_IS.md`).'}

## 2. Plan de Implementación por Fases (1..6)

| Fase | Componentes a Implementar | Prioridad | Criterio de Salida |
| :---: | :--- | :---: | :--- |
| **1. Fundamentos** | DNS, SSL/TLS, CDN, WAF, Frontend, Backend modular, PostgreSQL | **Esencial** | HTTPS activo, WAF básico y BD persistente con backups |
| **2. Rendimiento** | Redis administrado, caché HTTP pública/privada, índices BD | **Alta** | Reducción medida de latencia P95 y carga en PostgreSQL |
| **3. Procesamiento** | Colas asíncronas (Queues) y Object Storage (R2/S3) | **Según necesidad** | Tareas pesadas desacopladas fuera del request HTTP |
| **4. Escalabilidad** | Load Balancer, múltiples instancias, réplicas de lectura + load tests | **Según carga** | Pruebas de carga superadas sin saturar conexiones |
| **5. Observabilidad** | Sentry, métricas, logs JSON centralizados, trazas y alertas | **Alta en producción** | Alertas activas de error rate y latencia |
| **6. Alta Disponibilidad** | Backups automáticos, pruebas de restauración y plan DR | **Alta en producción** | Restore probado en entorno aislado |
`;
    fs.writeFileSync(gapPath, md, 'utf8');
  }

  if (!fs.existsSync(basePath) || opts.force) {
    fs.writeFileSync(basePath, JSON.stringify({
      version: '1.0',
      generatedAt: new Date().toISOString(),
      layers: info.layers,
      missingCritical: info.missingCritical,
    }, null, 2) + '\n', 'utf8');
  }

  console.log(`✅ Documentación AS-IS / TO-BE generada en ${outDir}`);
}

function cmdVerify(opts) {
  const outDir = path.join(opts.dir, 'docs', 'infraestructura');
  const requiredFiles = ['INFRA_AS_IS.md', 'INFRA_TO_BE.md', 'INFRA_GAP_ROADMAP.md', 'infra-baseline.json'];
  const errors = [];
  const warnings = [];

  for (const f of requiredFiles) {
    if (!fs.existsSync(path.join(outDir, f))) {
      errors.push(`Falta archivo obligatorio: docs/infraestructura/${f} (ejecuta \`autopilot infra iniciar\`)`);
    }
  }

  const secretPatterns = [
    /AKIA[0-9A-Z]{16}/,
    /sk-[a-zA-Z0-9]{20,}/,
    /ghp_[a-zA-Z0-9]{20,}/,
    /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  ];

  const toBePath = path.join(outDir, 'INFRA_TO_BE.md');
  if (fs.existsSync(toBePath)) {
    const content = fs.readFileSync(toBePath, 'utf8');
    if (!content.includes('```mermaid')) errors.push('INFRA_TO_BE.md debe incluir diagrama Mermaid.');
    if (!/PostgreSQL/i.test(content) || !/Redis/i.test(content)) errors.push('INFRA_TO_BE.md debe documentar PostgreSQL y Redis.');
    if (!/Nivel 1/i.test(content) || !/Nivel 4/i.test(content)) warnings.push('INFRA_TO_BE.md debería detallar los 4 niveles de caché.');
    if (secretPatterns.some((re) => re.test(content))) errors.push('Posible secreto real expuesto en INFRA_TO_BE.md.');
  }

  const asIsPath = path.join(outDir, 'INFRA_AS_IS.md');
  if (fs.existsSync(asIsPath)) {
    const content = fs.readFileSync(asIsPath, 'utf8');
    if (secretPatterns.some((re) => re.test(content))) errors.push('Posible secreto real expuesto en INFRA_AS_IS.md.');
  }

  const passed = errors.length === 0;
  const result = { dir: opts.dir, passed, errors, warnings };

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`🔎 Verificación Infra AS-IS / TO-BE — ${opts.dir}`);
    for (const e of errors) console.log(`  ❌ ${e}`);
    for (const w of warnings) console.log(`  ⚠️  ${w}`);
    if (passed) console.log('  ✅ Documentación AS-IS / TO-BE verificada correctamente.');
  }

  if (opts.strict && !passed) process.exit(1);
}

function printHelp() {
  console.log('Uso: node infra-cli.mjs <scan|init|verify | escanear|iniciar|verificar> [opciones]');
  console.log('  escanear  [--dir <ruta>] [--json]            Escanea señales reales de infraestructura por capa');
  console.log('  iniciar   [--dir <ruta>] [--force]           Genera INFRA_AS_IS.md, INFRA_TO_BE.md, INFRA_GAP_ROADMAP.md y baseline');
  console.log('  verificar [--dir <ruta>] [--strict] [--json] Valida completitud documental y ausencia de secretos');
}

const opts = parseArgs(process.argv);
if (opts.cmd === 'scan' || opts.cmd === 'escanear') cmdScan(opts);
else if (opts.cmd === 'init' || opts.cmd === 'iniciar') cmdInit(opts);
else if (opts.cmd === 'verify' || opts.cmd === 'verificar') cmdVerify(opts);
else printHelp();
