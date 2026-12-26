#!/usr/bin/env node
/**
 * validate-fas002.mjs — Validador determinista de arquitectura FAS-002
 * (Monolito Modular Hexagonal con Contratos Explícitos — Nivel 2 Extraction-Ready en Go).
 *
 * Alineado 1:1 con arquitectura_monolito_modular_hexagonal_en_go.md (R-01..R-12, §3.4, §5.2, §5.3).
 *
 * Uso:
 *   node validate-fas002.mjs --self-test
 *   node validate-fas002.mjs --spec <module-spec.json>
 *   node validate-fas002.mjs --repo <ruta-repo-go>
 */

import fs from "node:fs";
import path from "node:path";

const REQUIRED_LAYERS = [
  "public",
  "domain",
  "application/commands",
  "application/queries",
  "application/ports",
  "adapters/inbound",
  "adapters/outbound",
];

const MATURITY_LEVELS = new Set(["L1_ENCAPSULATED", "L2_EXTRACTION_READY", "L3_MICROSERVICE"]);
const TRANSPORTS = new Set(["in_process", "http_rest", "grpc", "async_event"]);
const SATELLITE_PROTOCOLS = new Set(["grpc", "http_rest", "mcp", "cli_stdio"]);
const FORBIDDEN_SCHEMAS = new Set(["public", "shared", "common"]);
const USE_CASE_TYPES = new Set(["command", "query"]);
const IDENT_RE = /^[a-z][a-z0-9_]{2,31}$/;
const CONTRACT_VERSION_RE = /^v[1-9][0-9]*$/;
const RF_ID_RE = /^(?:RF-[0-9]{2,4}|RF-[A-Z0-9]+-[A-Z0-9]+-[0-9]{3,})$/;
const EVENT_NAME_RE = /^[a-z][a-z0-9_]{2,31}\.[a-z][a-z0-9_]*\.v[1-9][0-9]*$/;
const FORBIDDEN_DOMAIN_IMPORT_PATTERNS = [
  "database/sql",
  "net/http",
  "gorm.io/",
  "github.com/jackc/pgx",
  "github.com/gin-gonic/",
  "github.com/gofiber/",
  "github.com/go-chi/",
  "github.com/labstack/echo",
  "google.golang.org/grpc",
  "/adapters/",
  "/application/",
  "/platform/",
];
const DB_TAG_RE = /`[^`]*(?:db|gorm|sql):"[^"]*"[^`]*`/;

export function validateModuleSpec(payload) {
  const errors = [];
  const err = (rule, code, msg) => errors.push({ rule, code, msg });
  const modules = Array.isArray(payload?.modules) ? payload.modules : [];
  const modMap = new Map(modules.map((m) => [m.module_id || m.id, m]));
  const schemasUsed = new Map();

  for (const m of modules) {
    const id = m.module_id || m.id || "<sin-id>";
    if (!IDENT_RE.test(id)) {
      err("R-01", "ERR_INVALID_MODULE_ID", `${id}: module_id debe cumplir ^[a-z][a-z0-9_]{2,31}$.`);
    }

    const level = m.maturity_level || "L2_EXTRACTION_READY";
    if (!MATURITY_LEVELS.has(level)) {
      err("R-01", "ERR_INVALID_MATURITY", `${id}: maturity_level inválido "${level}".`);
    }

    // R-01: capas canónicas obligatorias
    const layerSet = new Set(Array.isArray(m.layers) ? m.layers : []);
    for (const req of REQUIRED_LAYERS) {
      if (!layerSet.has(req)) {
        err("R-01", "ERR_MISSING_LAYER", `${id}: falta capa obligatoria "${req}".`);
      }
    }

    // R-02: trazabilidad RF y CU (1..50, command|query)
    const rfIds = Array.isArray(m.rf_ids) ? m.rf_ids : [];
    if (rfIds.length === 0) {
      err("R-02", "ERR_MISSING_RF_TRACE", `${id}: requiere al menos un rf_id.`);
    }
    for (const rf of rfIds) {
      if (!RF_ID_RE.test(String(rf))) {
        err("R-02", "ERR_INVALID_RF_ID", `${id}: rf_id "${rf}" no cumple ^RF-[0-9]{2,4}$.`);
      }
    }
    const useCases = Array.isArray(m.use_cases) ? m.use_cases : [];
    if (useCases.length === 0 || useCases.length > 50) {
      err("R-02", "ERR_USE_CASE_COUNT", `${id}: use_cases (${useCases.length}) fuera de rango [1, 50].`);
    }
    for (const uc of useCases) {
      if (typeof uc === "object" && uc !== null && !USE_CASE_TYPES.has(uc.type)) {
        err("R-02", "ERR_INVALID_UC_TYPE", `${id}: ${uc.cu_id || "CU"} type inválido "${uc.type}" (esperado command|query).`);
      }
    }

    // R-03 y R-10: frontera public/ (context.Context, DTOs sin tags db:/gorm:, máx 20 métodos ISP)
    const pub = m.public_contract || {};
    if (pub.uses_context !== true) {
      err("R-03", "ERR_MISSING_CTX", `${id}: public/ DEBE usar context.Context como primer parámetro.`);
    }
    if (pub.has_db_tags === true) {
      err("R-10", "ERR_PUBLIC_DB_TAG", `${id}: DTOs en public/ NO DEBEN contener tags db: o gorm:.`);
    }
    if (pub.exposes_domain_entity === true) {
      err("R-10", "ERR_PUBLIC_DOMAIN_ENTITY", `${id}: public/ NO DEBE exponer entidades de dominio internas.`);
    }
    const cv = m.contract_version || pub.contract_version;
    if (!CONTRACT_VERSION_RE.test(String(cv || ""))) {
      err("R-03", "ERR_CONTRACT_VERSION", `${id}: contract_version "${cv}" no cumple ^v[1-9][0-9]*$.`);
    }
    if (Array.isArray(pub.methods) && pub.methods.length > 20) {
      err("R-03", "ERR_PUBLIC_ISP_LIMIT", `${id}: interfaz pública con ${pub.methods.length} métodos (máx 20).`);
    }

    // R-04: aislamiento db_schema (prohibidos public, shared, common)
    if (m.has_persistence !== false) {
      const schema = String(m.db_schema || "").trim().toLowerCase();
      if (!schema || FORBIDDEN_SCHEMAS.has(schema) || !IDENT_RE.test(schema)) {
        err("R-04", "ERR_PUBLIC_DB_SCHEMA", `${id}: db_schema inválido o prohibido ("${m.db_schema}").`);
      } else if (schemasUsed.has(schema)) {
        err("R-04", "ERR_PUBLIC_DB_SCHEMA", `${id}: db_schema "${schema}" ya pertenece a ${schemasUsed.get(schema)}.`);
      } else {
        schemasUsed.set(schema, id);
      }
    }

    // Hueco 3 (FAS-002-INJ §3): satélites Python/Rust solo en adapters/outbound/ detrás de puerto Go + ADR
    if (m.language && m.language !== "Go" && m.language !== "go") {
      err("R-01", "ERR_SATELLITE_OWNS_MODULE", `${id}: lenguaje "${m.language}" no puede ser dueño de un módulo (solo Go).`);
    }
    for (const sat of m.outbound_satellites || []) {
      const proto = String(sat.protocol || "").trim();
      if (!String(sat.adapter_path || "").includes("adapters/outbound/")) {
        err("R-08", "ERR_SATELLITE_ADAPTER_PATH", `${id}: satélite ${sat.language} debe ubicarse en adapters/outbound/.`);
      }
      if (!String(sat.go_port || "").trim()) {
        err("R-08", "ERR_SATELLITE_NO_PORT", `${id}: satélite ${sat.language} requiere go_port en Go.`);
      }
      if (!String(sat.adr_ref || "").trim()) {
        err("R-08", "ERR_SATELLITE_NO_ADR", `${id}: satélite ${sat.language} requiere adr_ref.`);
      }
      if (!SATELLITE_PROTOCOLS.has(proto)) {
        err("R-10", "ERR_SATELLITE_PROTOCOL", `${id}: satélite ${sat.language} protocolo inválido "${proto}" (prohibida memoria compartida/cgo sin ADR).`);
      }
    }

    // R-11: nomenclatura de eventos Outbox <module_id>.<evento>.v<N>
    for (const ev of m.async_events?.published || []) {
      if (!EVENT_NAME_RE.test(String(ev))) {
        err("R-11", "ERR_INVALID_EVENT_NAME", `${id}: evento "${ev}" no cumple <module_id>.<evento>.v<N>.`);
      }
    }

    // R-07: pureza de domain/ (sin BD, HTTP, ORMs, adapters, application ni platform)
    for (const imp of m.domain_imports || []) {
      if (FORBIDDEN_DOMAIN_IMPORT_PATTERNS.some((pat) => imp.includes(pat))) {
        err("R-07", "ERR_DOMAIN_INFRA_IMPORT", `${id}: domain/ NO DEBE importar "${imp}".`);
      }
    }

    // R-08, transporte, timeouts y L3_MICROSERVICE
    if (m.transport_mode && !TRANSPORTS.has(m.transport_mode)) {
      err("R-03", "ERR_INVALID_TRANSPORT", `${id}: transport_mode inválido "${m.transport_mode}".`);
    }
    if (level === "L3_MICROSERVICE" && m.transport_mode === "in_process") {
      err("R-03", "ERR_L3_IN_PROCESS", `${id}: L3_MICROSERVICE NO DEBE usar transporte in_process.`);
    }
    for (const dep of m.outbound_dependencies || []) {
      const target = dep.target || "<sin-target>";
      if (dep.imports_internal === true) {
        err("R-08", "ERR_CROSS_MODULE_INTERNAL_IMPORT", `${id} -> ${target}: prohibido importar paquetes internos.`);
      }
      const tr = dep.transport_mode || m.transport_mode;
      if (tr && !TRANSPORTS.has(tr)) {
        err("R-03", "ERR_INVALID_TRANSPORT", `${id} -> ${target}: transport_mode inválido "${tr}".`);
      }
      if (level === "L3_MICROSERVICE" && tr === "in_process") {
        err("R-03", "ERR_L3_IN_PROCESS", `${id} -> ${target}: L3_MICROSERVICE NO DEBE usar transporte in_process.`);
      }
      if (!CONTRACT_VERSION_RE.test(String(dep.contract_version || ""))) {
        err("R-03", "ERR_CONTRACT_VERSION", `${id} -> ${target}: contract_version "${dep.contract_version}" no cumple ^v[1-9][0-9]*$.`);
      }
      const timeout = dep.timeout_ms;
      if (!Number.isInteger(timeout) || timeout < 100 || timeout > 30000) {
        err("R-03", "ERR_TIMEOUT_OUT_OF_RANGE", `${id} -> ${target}: timeout_ms (${timeout}) fuera de [100, 30000].`);
      }
      if (dep.shared_memory === true) {
        err("R-08", "ERR_SHARED_MEMORY", `${id} -> ${target}: prohibida memoria compartida entre módulos/satélites.`);
      }
    }
  }

  // R-09: DAG acíclico + profundidad síncrona <= 3 (§5.2)
  const state = new Map();
  const dfs = (id, stack) => {
    const st = state.get(id) || 0;
    if (st === 1) {
      err("R-09", "ERR_DAG_CYCLE", `Ciclo entre módulos: ${[...stack, id].join(" -> ")}`);
      return;
    }
    if (st === 2) return;
    if (stack.length > 3) {
      err("R-11", "ERR_SYNC_DEPTH_EXCEEDED", `Profundidad síncrona > 3: ${[...stack, id].join(" -> ")}`);
    }
    state.set(id, 1);
    const mod = modMap.get(id);
    for (const dep of mod?.outbound_dependencies || []) {
      if (modMap.has(dep.target)) dfs(dep.target, [...stack, id]);
    }
    state.set(id, 2);
  };
  for (const m of modules) {
    const id = m.module_id || m.id;
    if ((state.get(id) || 0) === 0) dfs(id, []);
  }

  return {
    pass: errors.length === 0,
    status: errors.length === 0 ? "APROBADO" : "ARCH_VIOLATION",
    totalModules: modules.length,
    errors,
  };
}

function walkGoFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkGoFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".go")) results.push(full);
  }
  return results;
}

function extractGoImports(source) {
  const imports = [];
  const blockRe = /import\s*\(([\s\S]*?)\)/g;
  const singleRe = /^\s*import\s+(?:[A-Za-z0-9_.]+\s+)?"([^"]+)"/gm;
  let m;
  while ((m = blockRe.exec(source))) {
    for (const line of m[1].split("\n")) {
      const lm = line.match(/"([^"]+)"/);
      if (lm) imports.push(lm[1]);
    }
  }
  while ((m = singleRe.exec(source))) imports.push(m[1]);
  return imports;
}

export function scanGoRepo(repoPath) {
  const errors = [];
  const err = (rule, code, msg) => errors.push({ rule, code, msg });

  // R-05: tests/arch/ obligatorio
  if (!fs.existsSync(path.join(repoPath, "tests", "arch"))) {
    err("R-05", "ERR_MISSING_TESTS_ARCH", `Falta directorio tests/arch/ en ${repoPath}`);
  }
  // §7.2: prohibido shared/domain
  if (fs.existsSync(path.join(repoPath, "internal", "shared", "domain")) || fs.existsSync(path.join(repoPath, "shared", "domain"))) {
    err("CHK-06", "ERR_SHARED_DOMAIN", `Prohibido paquete shared/domain en ${repoPath}`);
  }

  const modulesRoot = path.join(repoPath, "internal", "modules");
  if (!fs.existsSync(modulesRoot)) {
    err("R-01", "ERR_MISSING_MODULES_ROOT", `No existe internal/modules/ en ${repoPath}`);
    return { pass: false, status: "ARCH_VIOLATION", totalModules: 0, errors };
  }
  const modNames = fs.readdirSync(modulesRoot, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

  for (const modName of modNames) {
    const modDir = path.join(modulesRoot, modName);
    for (const req of REQUIRED_LAYERS) {
      if (!fs.existsSync(path.join(modDir, req))) {
        err("R-01", "ERR_MISSING_LAYER", `modulo "${modName}": falta directorio "${req}".`);
      }
    }
    for (const file of walkGoFiles(modDir)) {
      const rel = path.relative(modDir, file).replace(/\\/g, "/");
      const src = fs.readFileSync(file, "utf8");
      const imports = extractGoImports(src);

      if (rel.startsWith("domain/")) {
        for (const imp of imports) {
          if (FORBIDDEN_DOMAIN_IMPORT_PATTERNS.some((pat) => imp.includes(pat))) {
            err("R-07", "ERR_DOMAIN_INFRA_IMPORT", `${modName}/${rel}: import prohibido "${imp}".`);
          }
        }
      }
      if (rel.startsWith("public/") && DB_TAG_RE.test(src)) {
        err("R-10", "ERR_PUBLIC_DB_TAG", `${modName}/${rel}: DTO público contiene tag db: o gorm:.`);
      }
      for (const imp of imports) {
        const cross = imp.match(/internal\/modules\/([^/]+)\/(domain|application|adapters)(\/|$)/);
        if (cross && cross[1] !== modName) {
          err("R-08", "ERR_CROSS_MODULE_INTERNAL_IMPORT", `${modName}/${rel}: importa paquete interno "${imp}".`);
        }
      }
    }
  }
  return {
    pass: errors.length === 0,
    status: errors.length === 0 ? "APROBADO" : "ARCH_VIOLATION",
    totalModules: modNames.length,
    errors,
  };
}

function runSelfTest() {
  const casoA = {
    modules: [
      {
        module_id: "inventory",
        maturity_level: "L2_EXTRACTION_READY",
        has_persistence: true,
        db_schema: "inventory",
        contract_version: "v1",
        transport_mode: "in_process",
        rf_ids: ["RF-010"],
        use_cases: [{ cu_id: "CU-010", type: "query", rf_ref: "RF-010" }],
        layers: REQUIRED_LAYERS,
        public_contract: { contract_version: "v1", uses_context: true, has_db_tags: false, exposes_domain_entity: false },
        domain_imports: ["context", "errors", "time"],
        outbound_dependencies: [],
      },
      {
        module_id: "sales",
        maturity_level: "L2_EXTRACTION_READY",
        has_persistence: true,
        db_schema: "sales",
        contract_version: "v1",
        transport_mode: "in_process",
        rf_ids: ["RF-020"],
        use_cases: [{ cu_id: "CU-020", type: "command", rf_ref: "RF-020" }],
        layers: REQUIRED_LAYERS,
        public_contract: { contract_version: "v1", uses_context: true, has_db_tags: false, exposes_domain_entity: false },
        domain_imports: ["errors", "time"],
        outbound_dependencies: [
          { target: "inventory", transport_mode: "in_process", contract_version: "v1", timeout_ms: 2500, imports_internal: false },
        ],
      },
    ],
  };

  const casoB = {
    modules: [
      {
        module_id: "notifications",
        maturity_level: "L3_MICROSERVICE",
        has_persistence: false,
        contract_version: "v2",
        transport_mode: "grpc",
        rf_ids: ["RF-090"],
        use_cases: [{ cu_id: "CU-090", type: "command", rf_ref: "RF-090" }],
        layers: REQUIRED_LAYERS,
        public_contract: { contract_version: "v2", uses_context: true, has_db_tags: false },
        domain_imports: ["errors"],
        outbound_dependencies: [
          { target: "inventory", transport_mode: "grpc", contract_version: "v2", timeout_ms: 100, imports_internal: false },
        ],
      },
    ],
  };

  const casoC = {
    modules: [
      {
        module_id: "Bad-Mod",
        maturity_level: "L3_MICROSERVICE",
        has_persistence: true,
        db_schema: "public",
        contract_version: "1.0",
        transport_mode: "in_process",
        rf_ids: ["REQ-999"],
        use_cases: [{ cu_id: "CU-01", type: "service" }],
        layers: ["public", "domain"],
        public_contract: { contract_version: "1.0", uses_context: false, has_db_tags: true, exposes_domain_entity: true },
        domain_imports: ["database/sql", "github.com/gofiber/fiber/v2", "internal/platform/database"],
        outbound_dependencies: [
          { target: "sales_b", transport_mode: "in_process", contract_version: "v0", timeout_ms: 0, imports_internal: true, shared_memory: true },
        ],
      },
      {
        module_id: "sales_b",
        maturity_level: "L2_EXTRACTION_READY",
        has_persistence: true,
        db_schema: "sales_b",
        contract_version: "v1",
        transport_mode: "http_rest",
        rf_ids: ["RF-01"],
        use_cases: [{ cu_id: "CU-01", type: "query", rf_ref: "RF-01" }],
        layers: REQUIRED_LAYERS,
        public_contract: { contract_version: "v1", uses_context: true, has_db_tags: false },
        outbound_dependencies: [
          { target: "Bad-Mod", transport_mode: "http_rest", contract_version: "v1", timeout_ms: 30001, imports_internal: false },
        ],
      },
    ],
  };

  const rA = validateModuleSpec(casoA);
  const rB = validateModuleSpec(casoB);
  const rC = validateModuleSpec(casoC);
  console.log("Caso A (L2 válido):", { pass: rA.pass, status: rA.status, errors: rA.errors.length });
  console.log("Caso B (L3 borde):", { pass: rB.pass, status: rB.status, errors: rB.errors.length });
  console.log("Caso C (Inválido):", { pass: rC.pass, status: rC.status, codes: [...new Set(rC.errors.map((e) => e.code))] });
  process.exit(rA.pass && rB.pass && !rC.pass ? 0 : 1);
}

const args = process.argv.slice(2);
if (args[0] === "--self-test") {
  runSelfTest();
} else if (args[0] === "--spec" && args[1]) {
  const res = validateModuleSpec(JSON.parse(fs.readFileSync(args[1], "utf8")));
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
} else if (args[0] === "--repo" && args[1]) {
  const res = scanGoRepo(args[1]);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
} else {
  console.error("Uso: node validate-fas002.mjs --self-test | --spec <file.json> | --repo <go-dir>");
  process.exit(2);
}
