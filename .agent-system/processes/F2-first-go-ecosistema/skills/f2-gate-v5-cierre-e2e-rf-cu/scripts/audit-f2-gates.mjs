#!/usr/bin/env node
/**
 * audit-f2-gates.mjs — Validador determinista de las 5 Compuertas Auditoras V1..V5 de Fase 2 First Go
 * (FAS-003-W0..W4 cruzado contra F1-ART-05 [RF-Impl], F1-ART-06 [CU-Impl], f1-index.yaml y wp-status.yaml).
 *
 * Uso:
 *   node audit-f2-gates.mjs --gate V1|V2|V3|V4|V5 --repo <ruta> [--json]
 *   node audit-f2-gates.mjs --self-test
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function walkFiles(dir, predicate) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (![".git", "node_modules", "vendor"].includes(ent.name)) {
        out.push(...walkFiles(full, predicate));
      }
    } else if (!predicate || predicate(full, ent.name)) {
      out.push(full);
    }
  }
  return out.sort();
}

function parseF1IndexBasic(raw) {
  // Parser ligero sin dependencias externas para extraer módulos, dag/outbound_dependencies, rf_ids y cu_ids
  const modules = [];
  const modBlocks = raw.split(/^\s*-\s*module_id:\s*/m).slice(1);
  for (const blk of modBlocks) {
    const firstLine = blk.split(/\r?\n/)[0].trim().replace(/^["']|["']$/g, "");
    const dbMatch = blk.match(/db_schema:\s*["']?([a-z0-9_]+)["']?/);
    const depsLine = blk.match(/outbound_dependencies:\s*\[([^\]]*)\]/);
    const deps = depsLine && depsLine[1].trim()
      ? depsLine[1].split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean)
      : [];
    const rfs = [...blk.matchAll(/RF-(?:[0-9]{2,4}|[0-9]{2}-[0-9]{3}(?:\.[0-9]+)?|[A-Z0-9]+-[A-Z0-9]+-[0-9]{3,}(?:\.[0-9]+)?)/g)].map((m) => m[0]);
    const cus = [...blk.matchAll(/cu_id:\s*["']?(CU-(?:[0-9]{2,4}|[A-Z0-9]+-[0-9]{3,}))["']?/g)].map((m) => m[1]);
    modules.push({
      moduleId: firstLine,
      dbSchema: dbMatch ? dbMatch[1] : firstLine,
      isRoot: deps.length === 0,
      deps,
      rfs: [...new Set(rfs)],
      cus: [...new Set(cus)],
    });
  }
  return modules;
}

export function auditGate(gate, repoRoot) {
  const g = String(gate || "").toUpperCase();
  const findings = [];
  const add = (code, severity, target, msg) => findings.push({ code, severity, target, msg });

  const idxPath = path.join(repoRoot, "dds-f2-plan/inputs/f1-index.yaml");
  const modules = fs.existsSync(idxPath) ? parseF1IndexBasic(fs.readFileSync(idxPath, "utf8")) : [];
  if (!fs.existsSync(idxPath)) {
    add(`${g}-IDX`, "HIGH", "dds-f2-plan/inputs/f1-index.yaml", "Falta índice de trazabilidad F1 (RF/CU/módulos) en dds-f2-plan/inputs/f1-index.yaml.");
  }

  if (g === "V1") {
    // Post-W0: Fundación y Guardrails
    for (const reqPath of ["go.mod", "cmd/server/main.go", "internal/platform", "tests/arch"]) {
      if (!fs.existsSync(path.join(repoRoot, reqPath))) {
        add("GV1-01", "HIGH", reqPath, `Falta artefacto obligatorio de W0: '${reqPath}'.`);
      }
    }
    const archTests = walkFiles(path.join(repoRoot, "tests/arch"), (_, n) => n.endsWith("_test.go"));
    if (archTests.length === 0) {
      add("GV1-02", "HIGH", "tests/arch", "No existen archivos *_test.go en tests/arch/.");
    }
    const modGoFiles = walkFiles(path.join(repoRoot, "internal/modules"), (_, n) => n.endsWith(".go"));
    if (modGoFiles.length > 0) {
      add("GV1-04", "HIGH", "internal/modules", `W0 prohíbe código de módulos de negocio; se hallaron ${modGoFiles.length} archivos .go.`);
    }
    for (const m of modules) {
      if (m.dbSchema === "public") {
        add("GV1-03", "HIGH", m.moduleId, `El módulo '${m.moduleId}' declara db_schema='public' prohibido.`);
      }
    }
  } else if (g === "V2") {
    // Post-W1: Contratos Públicos y Topología vs RF/CU
    for (const m of modules) {
      const pubDir = path.join(repoRoot, "internal/modules", m.moduleId, "public");
      for (const f of ["contract.go", "dto.go", "events.go", "errors.go"]) {
        const fp = path.join(pubDir, f);
        if (!fs.existsSync(fp)) {
          add("GV2-01", "HIGH", `internal/modules/${m.moduleId}/public/${f}`, `Falta archivo de frontera W1 para el módulo '${m.moduleId}'.`);
        }
      }
      const contractPath = path.join(pubDir, "contract.go");
      if (fs.existsSync(contractPath)) {
        const src = fs.readFileSync(contractPath, "utf8");
        if (!src.includes("context.Context")) {
          add("GV2-02", "HIGH", `internal/modules/${m.moduleId}/public/contract.go`, "El contrato público no incluye context.Context.");
        }
      }
      const dtoPath = path.join(pubDir, "dto.go");
      if (fs.existsSync(dtoPath)) {
        const src = fs.readFileSync(dtoPath, "utf8");
        if (/(?:db|gorm|sql):"/i.test(src)) {
          add("GV2-03", "HIGH", `internal/modules/${m.moduleId}/public/dto.go`, "DTO público filtra etiquetas de base de datos (db:/gorm:/sql:).");
        }
      }
    }
  } else if (g === "V3") {
    // Post-W2: Módulos Raíz (dag_level == 0) vs RF/ERS y CU
    const rootMods = modules.filter((m) => m.isRoot);
    if (modules.length > 0 && rootMods.length === 0) {
      add("GV3-01", "HIGH", "dds-f2-plan/inputs/f1-index.yaml", "No hay módulos raíz (outbound_dependencies: []) para auditar en V3.");
    }
    for (const m of rootMods) {
      const mDir = path.join(repoRoot, "internal/modules", m.moduleId);
      for (const sub of ["domain", "application", "adapters/inbound", "adapters/outbound", "README.md"]) {
        if (!fs.existsSync(path.join(mDir, sub))) {
          add("GV3-01", "HIGH", `internal/modules/${m.moduleId}/${sub}`, `Falta pieza obligatoria de W2 en módulo raíz '${m.moduleId}'.`);
        }
      }
      // Verificar 1:1 cada CU del módulo raíz -> archivo en application/commands o application/queries y referencia RF
      const appFiles = walkFiles(path.join(mDir, "application"), (_, n) => n.endsWith(".go") && !n.endsWith("_test.go"));
      const appCombined = appFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");
      for (const cu of m.cus) {
        const cuNum = cu.replace(/^CU-(?:[A-Z0-9]+-)?/i, "").toLowerCase();
        const hasFileOrTag = appFiles.some((f) => path.basename(f).toLowerCase().includes(`cu${cuNum}`)) || appCombined.includes(cu);
        if (!hasFileOrTag) {
          add("GV3-01", "HIGH", `internal/modules/${m.moduleId}/application`, `Caso de Uso '${cu}' (F1-ART-06 / Lt-V6) no tiene implementación trazada en application/.`);
        }
      }
      for (const rf of m.rfs) {
        if (!appCombined.includes(rf)) {
          add("GV3-01", "WARN", `internal/modules/${m.moduleId}/application`, `RF '${rf}' (F1-ART-05 / PK-V5) no figura citado en cabecera de trazabilidad de application/.`);
        }
      }
      // Verificar 0 imports hacia cualquier otro módulo
      const allModGo = walkFiles(mDir, (_, n) => n.endsWith(".go"));
      for (const gf of allModGo) {
        const src = fs.readFileSync(gf, "utf8");
        const crossMatch = src.match(/internal\/modules\/([a-z0-9_]+)\//g) || [];
        for (const cm of crossMatch) {
          if (!cm.includes(`internal/modules/${m.moduleId}/`)) {
            add("GV3-02", "HIGH", path.relative(repoRoot, gf), `Módulo raíz '${m.moduleId}' importa módulo ajeno '${cm}' (viola aislamiento Nivel 0).`);
          }
        }
      }
    }
  } else if (g === "V4") {
    // Post-W3: Módulos Dependientes (dag_level >= 1) vs RF/CU, ACL, Outbox e idempotencia
    const depMods = modules.filter((m) => !m.isRoot);
    for (const m of depMods) {
      const mDir = path.join(repoRoot, "internal/modules", m.moduleId);
      const aclDir = path.join(mDir, "adapters/outbound");
      if (!fs.existsSync(aclDir)) {
        add("GV4-02", "HIGH", `internal/modules/${m.moduleId}/adapters/outbound`, `Módulo dependiente '${m.moduleId}' carece de adapters/outbound (ACL y persistencia).`);
      }
      // Prohibir <dep>/public en domain/ (Leaky Domain)
      const domFiles = walkFiles(path.join(mDir, "domain"), (_, n) => n.endsWith(".go"));
      for (const df of domFiles) {
        const src = fs.readFileSync(df, "utf8");
        if (/internal\/modules\/[a-z0-9_]+\/public/.test(src)) {
          add("GV4-02", "HIGH", path.relative(repoRoot, df), `Leaky Domain: 'domain/' de '${m.moduleId}' importa '<dep>/public' directamente en lugar de usar ACL.`);
        }
      }
      // Trazabilidad CU -> application/
      const appFiles = walkFiles(path.join(mDir, "application"), (_, n) => n.endsWith(".go") && !n.endsWith("_test.go"));
      const appCombined = appFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");
      for (const cu of m.cus) {
        const cuNum = cu.replace(/^CU-(?:[A-Z0-9]+-)?/i, "").toLowerCase();
        const hasFileOrTag = appFiles.some((f) => path.basename(f).toLowerCase().includes(`cu${cuNum}`)) || appCombined.includes(cu);
        if (!hasFileOrTag) {
          add("GV4-01", "HIGH", `internal/modules/${m.moduleId}/application`, `Caso de Uso dependiente '${cu}' sin archivo/traza en application/.`);
        }
      }
      // Prohibir SQL cruzado a esquemas de otros módulos
      const sqlAndGo = walkFiles(path.join(mDir, "adapters/outbound"), (_, n) => n.endsWith(".go") || n.endsWith(".sql"));
      for (const sf of sqlAndGo) {
        const src = fs.readFileSync(sf, "utf8");
        for (const other of modules) {
          if (other.moduleId === m.moduleId) continue;
          const reCrossSql = new RegExp(`\\b(?:FROM|JOIN|INTO|UPDATE|REFERENCES)\\s+${other.dbSchema}\\.`, "i");
          if (reCrossSql.test(src)) {
            add("GV4-03", "HIGH", path.relative(repoRoot, sf), `Bypass SQL detectado hacia esquema ajeno '${other.dbSchema}.*' desde '${m.moduleId}'.`);
          }
        }
      }
    }
  } else if (g === "V5") {
    // Post-W4: Cierre Backend Completo E2E, Hardening y Paridad 100%
    for (const reqPath of [
      "cmd/server/main.go",
      "tests/arch",
      "tests/e2e",
      "docs/metrics-baseline.md",
      "docs/phase2-closure/handoff-phase2-exit.yaml",
    ]) {
      if (!fs.existsSync(path.join(repoRoot, reqPath))) {
        add("GV5-03", "HIGH", reqPath, `Falta entregable obligatorio de cierre W4/V5: '${reqPath}'.`);
      }
    }
    const e2eTests = walkFiles(path.join(repoRoot, "tests/e2e"), (_, n) => n.endsWith("_test.go"));
    if (e2eTests.length === 0) {
      add("GV5-02", "HIGH", "tests/e2e", "No existen pruebas End-to-End (*_test.go) en tests/e2e/.");
    }
    const statusPath = path.join(repoRoot, "dds-f2-plan/state/wp-status.yaml");
    if (!fs.existsSync(statusPath)) {
      add("GV5-01", "HIGH", "dds-f2-plan/state/wp-status.yaml", "Falta ledger dds-f2-plan/state/wp-status.yaml.");
    } else {
      const ledger = fs.readFileSync(statusPath, "utf8");
      if (/state:\s*["']?(?:LOCKED|READY|IN_PROGRESS|GATE_CHECK|BLOCKED)["']?/.test(ledger)) {
        add("GV5-01", "HIGH", "dds-f2-plan/state/wp-status.yaml", "Existen Work Packages que aún no están en estado DONE en wp-status.yaml.");
      }
    }
    const exitPath = path.join(repoRoot, "docs/phase2-closure/handoff-phase2-exit.yaml");
    if (fs.existsSync(exitPath)) {
      const exitRaw = fs.readFileSync(exitPath, "utf8");
      if (!/(?:READY_FOR_PRODUCTION|BACKEND_COMPLETO|READY_FOR_PHASE_3)/.test(exitRaw)) {
        add("GV5-03", "HIGH", "docs/phase2-closure/handoff-phase2-exit.yaml", "El sello handoff-phase2-exit.yaml no declara estado válido de cierre (READY_FOR_PRODUCTION / BACKEND_COMPLETO).");
      }
    }
  } else {
    throw new Error(`Gate desconocido '${gate}'. Valores válidos: V1, V2, V3, V4, V5.`);
  }

  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  const warnCount = findings.filter((f) => f.severity === "WARN").length;
  return {
    gate: g,
    pass: highCount === 0,
    status: highCount === 0 ? "PASS" : "FAIL",
    modulesChecked: modules.length,
    highCount,
    warnCount,
    findings,
  };
}

function runSelfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "f2-gates-test-"));
  try {
    const idxYaml = `schema_version: "1.0.0"\nmodules:\n  - module_id: "inventory"\n    db_schema: "inventory"\n    outbound_dependencies: []\n    rf_ids: ["RF-INV-STK-001"]\n    cu:\n      - { cu_id: "CU-INV-001", type: "command", rf_ref: "RF-INV-STK-001" }\n  - module_id: "orders"\n    db_schema: "orders"\n    outbound_dependencies: ["inventory/public"]\n    rf_ids: ["RF-ORD-CRT-001"]\n    cu:\n      - { cu_id: "CU-ORD-001", type: "command", rf_ref: "RF-ORD-CRT-001" }\n`;

    // 1. Probar V1 PASS
    const repo = path.join(tmp, "repo");
    fs.mkdirSync(path.join(repo, "dds-f2-plan/inputs"), { recursive: true });
    fs.mkdirSync(path.join(repo, "dds-f2-plan/state"), { recursive: true });
    fs.mkdirSync(path.join(repo, "cmd/server"), { recursive: true });
    fs.mkdirSync(path.join(repo, "internal/platform"), { recursive: true });
    fs.mkdirSync(path.join(repo, "internal/modules"), { recursive: true });
    fs.mkdirSync(path.join(repo, "tests/arch"), { recursive: true });
    fs.writeFileSync(path.join(repo, "dds-f2-plan/inputs/f1-index.yaml"), idxYaml);
    fs.writeFileSync(path.join(repo, "go.mod"), "module example.com/app\n\ngo 1.24\n");
    fs.writeFileSync(path.join(repo, "cmd/server/main.go"), "package main\nfunc main() {}\n");
    fs.writeFileSync(path.join(repo, "tests/arch/arch_test.go"), "package arch\n");

    const v1 = auditGate("V1", repo);
    if (!v1.pass) throw new Error(`V1 debía pasar: ${JSON.stringify(v1)}`);

    // 2. Probar V2 PASS tras agregar public/ de ambos módulos
    for (const m of ["inventory", "orders"]) {
      const p = path.join(repo, "internal/modules", m, "public");
      fs.mkdirSync(p, { recursive: true });
      fs.writeFileSync(path.join(p, "contract.go"), `package public\nimport "context"\ntype Svc interface { Ping(ctx context.Context) error }\n`);
      fs.writeFileSync(path.join(p, "dto.go"), `package public\ntype Req struct { ID string \`json:"id"\` }\n`);
      fs.writeFileSync(path.join(p, "events.go"), `package public\n`);
      fs.writeFileSync(path.join(p, "errors.go"), `package public\n`);
    }
    const v2 = auditGate("V2", repo);
    if (!v2.pass) throw new Error(`V2 debía pasar: ${JSON.stringify(v2)}`);

    // 3. Probar V3 PASS para módulo raíz inventory
    for (const d of ["domain", "application/commands", "adapters/inbound", "adapters/outbound"]) {
      fs.mkdirSync(path.join(repo, "internal/modules/inventory", d), { recursive: true });
    }
    fs.writeFileSync(path.join(repo, "internal/modules/inventory/README.md"), "# inventory\n");
    fs.writeFileSync(
      path.join(repo, "internal/modules/inventory/application/commands/cu001_reserve.go"),
      "// CU-INV-001 · RF-INV-STK-001\npackage commands\n"
    );
    const v3 = auditGate("V3", repo);
    if (!v3.pass) throw new Error(`V3 debía pasar: ${JSON.stringify(v3)}`);

    // 4. Probar V4 FAIL cuando orders hace JOIN cruzado a inventory.items y Leaky Domain, luego PASS al corregirlo
    for (const d of ["domain", "application/commands", "adapters/inbound", "adapters/outbound/acl"]) {
      fs.mkdirSync(path.join(repo, "internal/modules/orders", d), { recursive: true });
    }
    fs.writeFileSync(path.join(repo, "internal/modules/orders/domain/bad.go"), `package domain\nimport _ "example.com/app/internal/modules/inventory/public"\n`);
    fs.writeFileSync(path.join(repo, "internal/modules/orders/adapters/outbound/bad.sql"), "SELECT * FROM inventory.items;\n");
    const v4Fail = auditGate("V4", repo);
    if (v4Fail.pass) throw new Error("V4 debía fallar ante Leaky Domain, CU faltante y SQL cruzado");

    fs.unlinkSync(path.join(repo, "internal/modules/orders/domain/bad.go"));
    fs.unlinkSync(path.join(repo, "internal/modules/orders/adapters/outbound/bad.sql"));
    fs.writeFileSync(
      path.join(repo, "internal/modules/orders/application/commands/cu001_create.go"),
      "// CU-ORD-001 · RF-ORD-CRT-001\npackage commands\n"
    );
    const v4Pass = auditGate("V4", repo);
    if (!v4Pass.pass) throw new Error(`V4 debía pasar tras corregir: ${JSON.stringify(v4Pass)}`);

    // 5. Probar V5 PASS al cerrar W4
    fs.mkdirSync(path.join(repo, "tests/e2e"), { recursive: true });
    fs.mkdirSync(path.join(repo, "docs/phase2-closure"), { recursive: true });
    fs.writeFileSync(path.join(repo, "tests/e2e/critical_flows_test.go"), "package e2e\n");
    fs.writeFileSync(path.join(repo, "docs/metrics-baseline.md"), "# baseline\n");
    fs.writeFileSync(path.join(repo, "dds-f2-plan/state/wp-status.yaml"), `work_packages:\n  WP-W0-001: { state: "DONE" }\n`);
    fs.writeFileSync(path.join(repo, "docs/phase2-closure/handoff-phase2-exit.yaml"), `state: "READY_FOR_PRODUCTION"\nverdict: "BACKEND_COMPLETO"\n`);
    const v5 = auditGate("V5", repo);
    if (!v5.pass) throw new Error(`V5 debía pasar: ${JSON.stringify(v5)}`);

    console.log("SELF-TEST audit-f2-gates.mjs: PASS (V1, V2, V3, V4 [fail+pass] y V5 verificados)");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
if (args.includes("--self-test")) {
  runSelfTest();
  process.exit(0);
}

const gateIdx = args.indexOf("--gate");
const gateVal = gateIdx >= 0 ? args[gateIdx + 1] : "";
const repoIdx = args.indexOf("--repo");
const repoVal = repoIdx >= 0 ? args[repoIdx + 1] : ".";
const asJson = args.includes("--json");

if (!gateVal) {
  console.error("Uso: node audit-f2-gates.mjs --gate V1|V2|V3|V4|V5 --repo <ruta> [--json] | --self-test");
  process.exit(2);
}

const res = auditGate(gateVal, path.resolve(repoVal));
if (asJson) {
  console.log(JSON.stringify(res, null, 2));
} else {
  console.log(`F2 GATE ${res.gate} [${res.status}] — módulos: ${res.modulesChecked} · HIGH: ${res.highCount} · WARN: ${res.warnCount}`);
  for (const f of res.findings) {
    console.log(`  [${f.severity}] ${f.code} (${f.target}): ${f.msg}`);
  }
}
process.exit(res.pass ? 0 : 1);
