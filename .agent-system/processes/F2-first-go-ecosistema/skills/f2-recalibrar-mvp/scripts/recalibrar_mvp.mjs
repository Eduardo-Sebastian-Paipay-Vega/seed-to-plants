#!/usr/bin/env node
/**
 * recalibrar_mvp.mjs — Recalibración de Fase 2 First Go en pistas aisladas FULL vs MVP (SKL-F2-026).
 *
 * Garantiza 0 modificaciones sobre la pista FULL (`dds-f2-plan/inputs/f1-index.yaml`,
 * `dds-f2-plan/implementation-plan.yaml`, `dds-f2-plan/waves/*.yaml`, `_bseg/estado-f2.csv`):
 *  - `proponer`: lee FULL en solo lectura, calcula cierre transitivo DAG, genera `mvp-proposal.yaml`
 *                y congela `full-baseline-lock.json` con SHA-256.
 *  - `generar`:  exige `status: APROBADO` y que FULL no haya cambiado; escribe el plan aislado
 *                en `dds-f2-plan/profiles/mvp/` + `deferred-to-full.yaml` + `00_INDICE_PLAN_MVP.md`.
 *  - `verificar-aislamiento`: comprueba SHA-256 de la pista FULL contra `full-baseline-lock.json`.
 *
 * Uso:
 *   node recalibrar_mvp.mjs proponer --repo . [--modules mod1,mod2] [--approve]
 *   node recalibrar_mvp.mjs generar --repo .
 *   node recalibrar_mvp.mjs verificar-aislamiento --repo .
 *   node recalibrar_mvp.mjs --self-test
 */

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const FULL_INDEX_REL = "dds-f2-plan/inputs/f1-index.yaml";
const FULL_PLAN_REL = "dds-f2-plan/implementation-plan.yaml";
const MVP_DIR_REL = "dds-f2-plan/profiles/mvp";
const PROPOSAL_REL = `${MVP_DIR_REL}/mvp-proposal.yaml`;
const LOCK_REL = `${MVP_DIR_REL}/full-baseline-lock.json`;

function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function normDep(d) {
  return d.trim().replace(/^["']|["']$/g, "").replace(/\/public$/, "");
}

function parseF1Index(raw) {
  const modules = [];
  const blocks = raw.split(/^\s*-\s*module_id:\s*/m).slice(1);
  for (const blk of blocks) {
    const moduleId = blk.split(/\r?\n/)[0].trim().replace(/^["']|["']$/g, "");
    const dbMatch = blk.match(/db_schema:\s*["']?([a-z0-9_]+)["']?/);
    const depsMatch = blk.match(/outbound_dependencies:\s*\[([^\]]*)\]/);
    const deps = depsMatch && depsMatch[1].trim()
      ? depsMatch[1].split(",").map(normDep).filter(Boolean)
      : [];
    const rfMatch = blk.match(/rf_ids:\s*\[([^\]]*)\]/);
    const rfs = rfMatch && rfMatch[1].trim()
      ? rfMatch[1].split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean)
      : [];
    const cus = [...blk.matchAll(/\{\s*cu_id:\s*["']?([^"',}]+)["']?\s*,\s*type:\s*["']?([^"',}]+)["']?\s*,\s*rf_ref:\s*["']?([^"',}]+)["']?\s*\}/g)].map((m) => ({
      cu_id: m[1].trim(),
      type: m[2].trim(),
      rf_ref: m[3].trim(),
    }));
    modules.push({
      module_id: moduleId,
      db_schema: dbMatch ? dbMatch[1] : moduleId,
      outbound_dependencies: deps,
      rf_ids: rfs,
      cu: cus,
    });
  }
  return modules;
}

function collectFullFiles(repoRoot) {
  const rels = [FULL_INDEX_REL, FULL_PLAN_REL];
  const wavesDir = path.join(repoRoot, "dds-f2-plan/waves");
  if (fs.existsSync(wavesDir)) {
    for (const f of fs.readdirSync(wavesDir).sort()) {
      if (f.endsWith(".yaml") || f.endsWith(".yml")) rels.push(`dds-f2-plan/waves/${f}`);
    }
  }
  return rels.filter((r) => fs.existsSync(path.join(repoRoot, r)));
}

function buildLock(repoRoot) {
  const files = {};
  for (const rel of collectFullFiles(repoRoot)) {
    files[rel] = sha256File(path.join(repoRoot, rel));
  }
  return { generated_at: new Date().toISOString(), track: "FULL", files };
}

export function verifyIsolation(repoRoot) {
  const lockPath = path.join(repoRoot, LOCK_REL);
  if (!fs.existsSync(lockPath)) {
    return { pass: false, code: "ERR_LOCK_MISSING", msg: `Falta ${LOCK_REL}. Ejecuta 'proponer' primero.` };
  }
  const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
  const changed = [];
  for (const [rel, expectedHash] of Object.entries(lock.files || {})) {
    const abs = path.join(repoRoot, rel);
    if (!fs.existsSync(abs)) {
      changed.push({ file: rel, reason: "missing" });
    } else if (sha256File(abs) !== expectedHash) {
      changed.push({ file: rel, reason: "modified" });
    }
  }
  if (changed.length > 0) {
    return { pass: false, code: "ERR_FULL_TRACK_MODIFIED", changed };
  }
  return { pass: true, status: "PASS", checkedFiles: Object.keys(lock.files || {}).length };
}

function computeTransitiveClosure(modules, seedIds) {
  const byId = new Map(modules.map((m) => [m.module_id, m]));
  const selected = new Map(); // id -> reason
  const stack = [];
  for (const id of seedIds) {
    if (!byId.has(id)) throw new Error(`ERR_UNKNOWN_MODULE: módulo '${id}' no existe en f1-index.yaml.`);
    if (!selected.has(id)) {
      selected.set(id, "objetivo_mvp");
      stack.push(id);
    }
  }
  while (stack.length > 0) {
    const cur = byId.get(stack.pop());
    for (const dep of cur.outbound_dependencies) {
      if (!byId.has(dep)) throw new Error(`ERR_UNKNOWN_DEPENDENCY: '${cur.module_id}' depende de '${dep}' no registrado.`);
      if (!selected.has(dep)) {
        selected.set(dep, "dependencia_transitiva");
        stack.push(dep);
      }
    }
  }
  return selected;
}

function computeLevels(modules) {
  const byId = new Map(modules.map((m) => [m.module_id, m]));
  const memo = new Map();
  const visiting = new Set();
  function lvl(id) {
    if (memo.has(id)) return memo.get(id);
    if (visiting.has(id)) throw new Error(`ERR_CYCLIC_DAG: ciclo detectado en '${id}'.`);
    visiting.add(id);
    const deps = byId.get(id).outbound_dependencies;
    const val = deps.length === 0 ? 0 : Math.max(...deps.map(lvl)) + 1;
    visiting.delete(id);
    memo.set(id, val);
    return val;
  }
  for (const m of modules) lvl(m.module_id);
  return memo;
}

export function proposeMVP(repoRoot, seedModules = [], autoApprove = false) {
  const idxPath = path.join(repoRoot, FULL_INDEX_REL);
  if (!fs.existsSync(idxPath)) throw new Error(`ERR_FULL_INDEX_MISSING: falta ${FULL_INDEX_REL}.`);

  const modules = parseF1Index(fs.readFileSync(idxPath, "utf8"));
  const levels = computeLevels(modules);
  const seeds = seedModules.length > 0
    ? seedModules
    : modules.filter((m) => levels.get(m.module_id) === 0).map((m) => m.module_id);

  const closure = computeTransitiveClosure(modules, seeds);
  const mvpDir = path.join(repoRoot, MVP_DIR_REL);
  fs.mkdirSync(mvpDir, { recursive: true });

  const lock = buildLock(repoRoot);
  fs.writeFileSync(path.join(repoRoot, LOCK_REL), `${JSON.stringify(lock, null, 2)}\n`, "utf8");

  const status = autoApprove ? "APROBADO" : "PROPUESTO";
  const includedLines = [];
  const deferredLines = [];
  for (const m of modules) {
    if (closure.has(m.module_id)) {
      includedLines.push(
        `  - { module_id: "${m.module_id}", dag_level: ${levels.get(m.module_id)}, razon: "${closure.get(m.module_id)}", rf_count: ${m.rf_ids.length}, cu_count: ${m.cu.length} }`
      );
    } else {
      deferredLines.push(
        `  - { module_id: "${m.module_id}", dag_level: ${levels.get(m.module_id)}, estado: "DIFERIDO_A_FULL", rf_count: ${m.rf_ids.length}, cu_count: ${m.cu.length} }`
      );
    }
  }

  const proposalYaml = [
    `schema_version: "1.0.0"`,
    `profile_id: "MVP-001"`,
    `track_source: "FULL"`,
    `source_index: "${FULL_INDEX_REL}"`,
    `status: "${status}"`,
    `created_at: "${new Date().toISOString()}"`,
    `included_modules:`,
    ...(includedLines.length ? includedLines : ["  []"]),
    `deferred_modules:`,
    ...(deferredLines.length ? deferredLines : ["  []"]),
    "",
  ].join("\n");

  fs.writeFileSync(path.join(repoRoot, PROPOSAL_REL), proposalYaml, "utf8");
  return {
    ok: true,
    status,
    proposalPath: PROPOSAL_REL,
    lockPath: LOCK_REL,
    includedCount: closure.size,
    deferredCount: modules.length - closure.size,
    included: [...closure.entries()].map(([module_id, razon]) => ({ module_id, razon })),
  };
}

function parseProposal(raw) {
  const statusMatch = raw.match(/^status:\s*["']?([A-Z_]+)["']?/m);
  const includedSection = (raw.split(/^deferred_modules:/m)[0] || "");
  const ids = [...includedSection.matchAll(/module_id:\s*["']?([a-z0-9_]+)["']?/g)].map((m) => m[1]);
  return { status: statusMatch ? statusMatch[1] : "", includedIds: [...new Set(ids)] };
}

export function generateMVP(repoRoot) {
  const iso = verifyIsolation(repoRoot);
  if (!iso.pass) throw new Error(`${iso.code}: pista FULL modificada o lock faltante.`);

  const propPath = path.join(repoRoot, PROPOSAL_REL);
  if (!fs.existsSync(propPath)) throw new Error(`ERR_PROPOSAL_MISSING: falta ${PROPOSAL_REL}.`);
  const prop = parseProposal(fs.readFileSync(propPath, "utf8"));
  if (prop.status !== "APROBADO") {
    throw new Error(`ERR_PROPOSAL_NOT_APPROVED: status actual '${prop.status}'. Cambia a 'APROBADO' antes de generar.`);
  }

  const modules = parseF1Index(fs.readFileSync(path.join(repoRoot, FULL_INDEX_REL), "utf8"));
  const levels = computeLevels(modules);
  const closure = computeTransitiveClosure(modules, prop.includedIds);

  const mvpMods = modules.filter((m) => closure.has(m.module_id));
  const defMods = modules.filter((m) => !closure.has(m.module_id));

  // 1. f1-index.mvp.yaml
  const idxLines = [
    `schema_version: "1.0.0"`,
    `profile: "MVP"`,
    `source_full_index: "${FULL_INDEX_REL}"`,
    `modules:`,
  ];
  for (const m of mvpMods) {
    const depsFmt = m.outbound_dependencies.map((d) => `"${d}/public"`).join(", ");
    const rfFmt = m.rf_ids.map((r) => `"${r}"`).join(", ");
    idxLines.push(`  - module_id: "${m.module_id}"`);
    idxLines.push(`    db_schema: "${m.db_schema}"`);
    idxLines.push(`    outbound_dependencies: [${depsFmt}]`);
    idxLines.push(`    rf_ids: [${rfFmt}]`);
    idxLines.push(`    cu:`);
    for (const c of m.cu) {
      idxLines.push(`      - { cu_id: "${c.cu_id}", type: "${c.type}", rf_ref: "${c.rf_ref}" }`);
    }
  }
  const mvpDir = path.join(repoRoot, MVP_DIR_REL);
  const wavesDir = path.join(mvpDir, "waves");
  fs.mkdirSync(wavesDir, { recursive: true });
  fs.writeFileSync(path.join(mvpDir, "f1-index.mvp.yaml"), `${idxLines.join("\n")}\n`, "utf8");

  // 2. waves/W0..W4.yaml y implementation-plan.mvp.yaml
  const w0 = [
    { wp_id: "WP-W0-001", title: "MVP Bootstrap go.mod, platform base y /health", module_id: "platform", dag_level: 0, layer_target: "platform", language_target: "go", depends_on_wp: [], rf_refs: [], cu_refs: [], verification_cmd: "go build ./cmd/server && go test -race ./internal/platform/..." },
    { wp_id: "WP-W0-002", title: "MVP Guardrails tests/arch/ operativos", module_id: "platform", dag_level: 0, layer_target: "arch_tests", language_target: "go", depends_on_wp: ["WP-W0-001"], rf_refs: [], cu_refs: [], verification_cmd: "go test -v ./tests/arch/..." },
  ];
  let w1n = 1, w2n = 1, w3n = 1;
  const w1 = [], w2 = [], w3 = [];
  const pubWpByMod = new Map();
  for (const m of mvpMods) {
    const id = `WP-W1-${String(w1n++).padStart(3, "0")}`;
    pubWpByMod.set(m.module_id, id);
    w1.push({ wp_id: id, title: `MVP contrato public/ de ${m.module_id}`, module_id: m.module_id, dag_level: levels.get(m.module_id), layer_target: "public", language_target: "go", depends_on_wp: ["WP-W0-002"], rf_refs: m.rf_ids, cu_refs: m.cu.map((c) => c.cu_id), verification_cmd: `go build ./internal/modules/${m.module_id}/public/... && go test ./tests/arch/...` });
  }
  const ordered = [...mvpMods].sort((a, b) => levels.get(a.module_id) - levels.get(b.module_id) || a.module_id.localeCompare(b.module_id));
  for (const m of ordered) {
    const lv = levels.get(m.module_id);
    const isRoot = lv === 0;
    const arr = isRoot ? w2 : w3;
    const prefix = isRoot ? "W2" : "W3";
    const counter = () => String(isRoot ? w2n++ : w3n++).padStart(3, "0");
    let prev = pubWpByMod.get(m.module_id);
    for (const layer of ["domain", "application", "outbound", "inbound"]) {
      const id = `WP-${prefix}-${counter()}`;
      arr.push({
        wp_id: id,
        title: `MVP ${m.module_id} ${layer}`,
        module_id: m.module_id,
        dag_level: lv,
        layer_target: layer,
        language_target: "go",
        depends_on_wp: [prev],
        rf_refs: m.rf_ids,
        cu_refs: m.cu.map((c) => c.cu_id),
        verification_cmd: `go test -race ./internal/modules/${m.module_id}/... && go test ./tests/arch/...`,
      });
      prev = id;
    }
  }
  const w4 = [
    { wp_id: "WP-W4-001", title: "MVP Composition root, hardening, E2E y cierre", module_id: "bootstrap", dag_level: 0, layer_target: "e2e", language_target: "go", depends_on_wp: (w3.length ? [w3[w3.length - 1].wp_id] : w2.length ? [w2[w2.length - 1].wp_id] : ["WP-W0-002"]), rf_refs: [], cu_refs: [], verification_cmd: "go test -race -tags=e2e ./tests/e2e/... && go test ./tests/arch/... && go build ./cmd/server" },
  ];

  const waveDefs = [
    ["W0", "Fundación y Guardrails (MVP)", "W0_fundacion.yaml", "go test ./tests/arch/... && go build ./cmd/server", w0],
    ["W1", "Contratos Públicos (MVP)", "W1_contratos.yaml", "go build ./internal/modules/... && go test ./tests/arch/...", w1],
    ["W2", "Módulos Raíz Nivel 0 (MVP)", "W2_dag_nivel_0.yaml", "go test -race ./internal/modules/... && go test ./tests/arch/...", w2],
    ["W3", "Módulos Dependientes Nivel 1..N (MVP)", "W3_dag_nivel_1_n.yaml", "go test -race ./internal/modules/... && go test ./tests/arch/...", w3],
    ["W4", "Cableado E2E, Hardening y Cierre (MVP)", "W4_integracion_cierre.yaml", "go test -race -tags=e2e ./tests/e2e/... && go build ./cmd/server", w4],
  ];

  const fmtWp = (wp) => [
    `  - wp_id: "${wp.wp_id}"`,
    `    title: "${wp.title}"`,
    `    module_id: "${wp.module_id}"`,
    `    dag_level: ${wp.dag_level}`,
    `    layer_target: "${wp.layer_target}"`,
    `    language_target: "${wp.language_target}"`,
    `    rf_refs: [${wp.rf_refs.map((x) => `"${x}"`).join(", ")}]`,
    `    cu_refs: [${wp.cu_refs.map((x) => `"${x}"`).join(", ")}]`,
    `    depends_on_wp: [${wp.depends_on_wp.map((x) => `"${x}"`).join(", ")}]`,
    `    verification_cmd: "${wp.verification_cmd}"`,
  ].join("\n");

  const planLines = [
    `schema_version: "1.0.0"`,
    `plan_id: "PLN-F2-MVP"`,
    `profile: "MVP"`,
    `source_full_lock: "${LOCK_REL}"`,
    `waves:`,
  ];
  for (const [wid, wname, wfile, wgate, wps] of waveDefs) {
    const wContent = [`wave_id: "${wid}"`, `name: "${wname}"`, `exit_gate: "${wgate}"`, `work_packages:`, ...(wps.length ? wps.map(fmtWp) : ["  []"])].join("\n") + "\n";
    fs.writeFileSync(path.join(wavesDir, wfile), wContent, "utf8");
    planLines.push(`  - wave_id: "${wid}"`);
    planLines.push(`    name: "${wname}"`);
    planLines.push(`    exit_gate: "${wgate}"`);
    planLines.push(`    work_packages:${wps.length ? "" : " []"}`);
    for (const wp of wps) planLines.push(fmtWp(wp).replace(/^  /gm, "      "));
  }
  fs.writeFileSync(path.join(mvpDir, "implementation-plan.mvp.yaml"), `${planLines.join("\n")}\n`, "utf8");

  // 3. deferred-to-full.yaml
  const defLines = [
    `schema_version: "1.0.0"`,
    `profile: "MVP"`,
    `target_track: "FULL"`,
    `deferred_modules:`,
    ...(defMods.length ? defMods.map((m) => `  - { module_id: "${m.module_id}", estado: "DIFERIDO_A_FULL", rf_ids: [${m.rf_ids.map((r) => `"${r}"`).join(", ")}], cu_ids: [${m.cu.map((c) => `"${c.cu_id}"`).join(", ")}] }`) : ["  []"]),
    "",
  ];
  fs.writeFileSync(path.join(mvpDir, "deferred-to-full.yaml"), defLines.join("\n"), "utf8");

  // 4. 00_INDICE_PLAN_MVP.md
  const totalMvpRf = mvpMods.reduce((a, m) => a + m.rf_ids.length, 0);
  const totalDefRf = defMods.reduce((a, m) => a + m.rf_ids.length, 0);
  const md = [
    `# Índice del Plan Recalibrado — Pista \`MVP\` (\`Fase 2 First Go\`)`,
    ``,
    `- **Pista origen intacta:** \`FULL\` (verificada por SHA-256 en \`${LOCK_REL}\`)`,
    `- **Módulos en \`MVP\`:** \`${mvpMods.length}\` (${mvpMods.map((m) => `\`${m.module_id}\``).join(", ") || "ninguno"}) · **\`RF\`:** \`${totalMvpRf}\``,
    `- **Módulos diferidos a \`FULL\`:** \`${defMods.length}\` (${defMods.map((m) => `\`${m.module_id}\``).join(", ") || "ninguno"}) · **\`RF\`:** \`${totalDefRf}\``,
    `- **Cola persistente independiente:** \`_bseg/estado-f2-mvp.csv\` (no modifica \`_bseg/estado-f2.csv\`)`,
    ``,
    `## Olas generadas`,
    `- \`W0\`: ${w0.length} WP · \`W1\`: ${w1.length} WP · \`W2\`: ${w2.length} WP · \`W3\`: ${w3.length} WP · \`W4\`: ${w4.length} WP`,
    "",
  ].join("\n");
  fs.writeFileSync(path.join(mvpDir, "00_INDICE_PLAN_MVP.md"), md, "utf8");

  return { ok: true, mvpDir: MVP_DIR_REL, mvpModules: mvpMods.length, deferredModules: defMods.length, isolation: verifyIsolation(repoRoot) };
}

function runSelfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "f2-mvp-test-"));
  try {
    fs.mkdirSync(path.join(tmp, "dds-f2-plan/inputs"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "dds-f2-plan/waves"), { recursive: true });
    const fullIdx = `schema_version: "1.0.0"\nmodules:\n  - module_id: "inventory"\n    db_schema: "inventory"\n    outbound_dependencies: []\n    rf_ids: ["RF-010"]\n    cu:\n      - { cu_id: "CU-010", type: "query", rf_ref: "RF-010" }\n  - module_id: "orders"\n    db_schema: "orders"\n    outbound_dependencies: ["inventory/public"]\n    rf_ids: ["RF-020"]\n    cu:\n      - { cu_id: "CU-020", type: "command", rf_ref: "RF-020" }\n  - module_id: "analytics"\n    db_schema: "analytics"\n    outbound_dependencies: ["orders/public"]\n    rf_ids: ["RF-030"]\n    cu:\n      - { cu_id: "CU-030", type: "query", rf_ref: "RF-030" }\n`;
    const fullIdxPath = path.join(tmp, FULL_INDEX_REL);
    const fullPlanPath = path.join(tmp, FULL_PLAN_REL);
    fs.writeFileSync(fullIdxPath, fullIdx, "utf8");
    fs.writeFileSync(fullPlanPath, `plan_id: "PLN-F2-001"\n`, "utf8");
    const origIdxHash = sha256File(fullIdxPath);
    const origPlanHash = sha256File(fullPlanPath);

    // Caso B (borde): pedir solo "orders" debe arrastrar "inventory" (cierre transitivo) y diferir "analytics"
    const p1 = proposeMVP(tmp, ["orders"], false);
    if (p1.includedCount !== 2 || p1.deferredCount !== 1) throw new Error(`Cierre transitivo inesperado: ${JSON.stringify(p1)}`);

    // Caso C1 (inválido): intentar generar sin aprobación debe fallar
    let blockedUnapproved = false;
    try { generateMVP(tmp); } catch (e) { blockedUnapproved = e.message.includes("ERR_PROPOSAL_NOT_APPROVED"); }
    if (!blockedUnapproved) throw new Error("Debió bloquear generación de propuesta no aprobada");

    // Caso A (válido): aprobar y generar MVP sin tocar FULL
    const propPath = path.join(tmp, PROPOSAL_REL);
    fs.writeFileSync(propPath, fs.readFileSync(propPath, "utf8").replace('status: "PROPUESTO"', 'status: "APROBADO"'), "utf8");
    const gen = generateMVP(tmp);
    if (!gen.ok || !gen.isolation.pass) throw new Error(`Generación MVP falló: ${JSON.stringify(gen)}`);
    if (sha256File(fullIdxPath) !== origIdxHash || sha256File(fullPlanPath) !== origPlanHash) {
      throw new Error("VIOLACIÓN: la pista FULL fue modificada");
    }

    // Caso C2 (inválido): alterar un byte de FULL debe ser detectado por verificar-aislamiento
    fs.appendFileSync(fullPlanPath, "# tamper\n", "utf8");
    const isoFail = verifyIsolation(tmp);
    if (isoFail.pass || isoFail.code !== "ERR_FULL_TRACK_MODIFIED") {
      throw new Error(`Debió detectar modificación en FULL: ${JSON.stringify(isoFail)}`);
    }

    console.log("SELF-TEST recalibrar_mvp.mjs: PASS (Casos A, B [cierre transitivo], C1 [no aprobado] y C2 [tamper FULL] verificados)");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function getFlag(args, flag, fallback = "") {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
}

const args = process.argv.slice(2);
if (args[0] === "--self-test") {
  runSelfTest();
} else {
  const cmd = args[0];
  const repoRoot = path.resolve(getFlag(args, "--repo", "."));
  try {
    if (cmd === "proponer") {
      const modsArg = getFlag(args, "--modules", "");
      const seeds = modsArg ? modsArg.split(",").map((s) => s.trim()).filter(Boolean) : [];
      console.log(JSON.stringify(proposeMVP(repoRoot, seeds, args.includes("--approve")), null, 2));
    } else if (cmd === "generar") {
      console.log(JSON.stringify(generateMVP(repoRoot), null, 2));
    } else if (cmd === "verificar-aislamiento") {
      const res = verifyIsolation(repoRoot);
      console.log(JSON.stringify(res, null, 2));
      process.exit(res.pass ? 0 : 1);
    } else {
      console.error("Uso: node recalibrar_mvp.mjs proponer|generar|verificar-aislamiento --repo <ruta> [--modules m1,m2] [--approve] | --self-test");
      process.exit(2);
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
