#!/usr/bin/env node
/**
 * audit-vibe-go.mjs — Auditor determinista de Vibecoding en Go (FAS-004-VIBE / SKL-F2-017).
 *
 * Verifica sobre un repositorio Go de Fase 2 (First Go):
 *  - VGO-01: go.mod >= 1.22 y sin frameworks/ORMs prohibidos (gin, fiber, echo, gorm, sqlx) salvo ADR.
 *  - VGO-02: Cero errores ignorados explícitamente (`_ = pkg.Fn(...)`) y fmt.Errorf con `%w` al pasar err.
 *  - VGO-03: Presencia de Table-Driven Tests (`[]struct` + `t.Run(`) en paquetes con código de negocio.
 *  - VGO-04: Evidencia/configuración de `-race` en scripts/workflows o plan si existen.
 *  - VGO-06: Modularidad pequeña (WARN > 300 líneas, FAIL > 500 líneas en `.go` productivos).
 *  - VGO-07: Concurrencia segura (`go func` o `go handler(` requiere manejo de `ctx.Done()` o cierre explícito).
 *
 * Uso:
 *   node audit-vibe-go.mjs --repo <ruta> [--allow-deps dep1,dep2] [--json]
 *   node audit-vibe-go.mjs --self-test
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const FORBIDDEN_DEPS = [
  "github.com/gin-gonic/gin",
  "github.com/gofiber/fiber",
  "github.com/labstack/echo",
  "gorm.io/gorm",
  "github.com/jmoiron/sqlx",
];

function walkGoFiles(root) {
  const out = [];
  const skip = new Set([".git", "node_modules", "vendor", ".claude", ".dds"]);
  function rec(dir) {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (!skip.has(ent.name)) rec(path.join(dir, ent.name));
      } else if (ent.name.endsWith(".go")) {
        out.push(path.join(dir, ent.name));
      }
    }
  }
  rec(root);
  return out.sort();
}

export function auditGoRepo(repoRoot, opts = {}) {
  const allowDeps = new Set(opts.allowDeps || []);
  const findings = [];
  const add = (code, severity, file, msg) => findings.push({ code, severity, file, msg });

  const goModPath = path.join(repoRoot, "go.mod");
  if (!fs.existsSync(goModPath)) {
    add("VGO-01", "HIGH", "go.mod", "No existe go.mod en la raíz auditada.");
  } else {
    const modRaw = fs.readFileSync(goModPath, "utf8");
    const verMatch = modRaw.match(/^go\s+1\.(\d+)(?:\.\d+)?/m);
    if (!verMatch) {
      add("VGO-01", "HIGH", "go.mod", "Directiva 'go 1.xx' ausente o inválida en go.mod.");
    } else {
      const minor = Number(verMatch[1]);
      if (minor < 22) {
        add("VGO-01", "HIGH", "go.mod", `Versión Go 1.${minor} < 1.22 mínima requerida (recomendado 1.24+).`);
      }
    }
    for (const dep of FORBIDDEN_DEPS) {
      if (modRaw.includes(dep) && !allowDeps.has(dep)) {
        add("VGO-01", "HIGH", "go.mod", `Dependencia externa no autorizada '${dep}' sin ADR (viola stdlib-first / FAS-002).`);
      }
    }
  }

  const goFiles = walkGoFiles(repoRoot);
  const pkgStats = new Map(); // dir -> { prodFiles: number, hasTableTest: boolean, isBusinessPkg: boolean }

  for (const full of goFiles) {
    const rel = path.relative(repoRoot, full).replace(/\\/g, "/");
    const dir = path.dirname(rel);
    const raw = fs.readFileSync(full, "utf8");
    const lines = raw.split(/\r?\n/);
    const isTest = rel.endsWith("_test.go");

    if (!pkgStats.has(dir)) {
      const isBusinessPkg = /(?:^|\/)(?:domain|application)(?:\/|$)/.test(dir);
      pkgStats.set(dir, { prodFiles: 0, testFiles: 0, hasTableTest: false, isBusinessPkg });
    }
    const st = pkgStats.get(dir);

    if (isTest) {
      st.testFiles++;
      if (/\[\]\s*struct\s*\{/.test(raw) && /\bt\.Run\s*\(/.test(raw)) {
        st.hasTableTest = true;
      }
      continue;
    }

    st.prodFiles++;

    // VGO-06: tamaño máximo de archivo productivo
    if (lines.length > 500) {
      add("VGO-06", "HIGH", rel, `Archivo productivo tiene ${lines.length} líneas (máximo duro 500). Dividir paquete.`);
    } else if (lines.length > 300) {
      add("VGO-06", "WARN", rel, `Archivo productivo tiene ${lines.length} líneas (recomendado <= 300).`);
    }

    // VGO-02: errores descartados con `_ = fn(...)` y fmt.Errorf sin %w cuando se pasa err
    lines.forEach((ln, idx) => {
      const trimmed = ln.trim();
      if (trimmed.startsWith("//")) return;
      // Excluir `var _ Interface = (*Impl)(nil)` que es aserción de interfaz válida en Go
      if (/^var\s+_\s+/.test(trimmed)) return;
      if (/^_\s*=\s*[A-Za-z0-9_.]+\s*\(/.test(trimmed)) {
        add("VGO-02", "HIGH", `${rel}:${idx + 1}`, `Error potencialmente ignorado con '_': '${trimmed}'.`);
      }
      if (/fmt\.Errorf\s*\([^)]*,\s*err\s*\)/.test(trimmed) && !trimmed.includes("%w")) {
        add("VGO-02", "HIGH", `${rel}:${idx + 1}`, `fmt.Errorf recibe 'err' sin envolverlo con '%w'.`);
      }
    });

    // VGO-07: goroutines sin control de context.Context / Done()
    if (/\bgo\s+(?:func\s*\(|[A-Za-z0-9_.]+\s*\()/.test(raw)) {
      const hasCtxCancel = /ctx\.Done\s*\(\)|context\.Context/.test(raw);
      if (!hasCtxCancel) {
        add("VGO-07", "HIGH", rel, "Se lanza goroutine ('go ...') sin propagación visible de context.Context / ctx.Done().");
      }
    }
  }

  // VGO-03: Table-Driven Tests en paquetes domain/ y application/
  for (const [dir, st] of pkgStats.entries()) {
    if (st.isBusinessPkg && st.prodFiles > 0 && !st.hasTableTest) {
      add("VGO-03", "HIGH", dir, "Paquete de negocio sin Table-Driven Tests ('[]struct' + 't.Run') en *_test.go.");
    }
  }

  // VGO-04: revisar si CI o implementation-plan declara `-race` cuando existen dichos archivos
  for (const candidate of ["dds-f2-plan/implementation-plan.yaml", ".github/workflows/ci.yml"]) {
    const p = path.join(repoRoot, candidate);
    if (fs.existsSync(p)) {
      const txt = fs.readFileSync(p, "utf8");
      if (txt.includes("go test") && !txt.includes("-race")) {
        add("VGO-04", "HIGH", candidate, `Archivo '${candidate}' ejecuta 'go test' sin la bandera obligatoria '-race'.`);
      }
    }
  }

  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  const warnCount = findings.filter((f) => f.severity === "WARN").length;
  return {
    pass: highCount === 0,
    status: highCount === 0 ? "PASS" : "FAIL",
    filesScanned: goFiles.length,
    highCount,
    warnCount,
    findings,
  };
}

function runSelfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vibe-go-test-"));
  try {
    // Caso A: válido
    const dirA = path.join(tmp, "caseA");
    fs.mkdirSync(path.join(dirA, "internal/modules/inv/domain"), { recursive: true });
    fs.writeFileSync(path.join(dirA, "go.mod"), "module example.com/app\n\ngo 1.24\n");
    fs.writeFileSync(
      path.join(dirA, "internal/modules/inv/domain/qty.go"),
      `package domain\nimport "fmt"\nfunc ParseQty(v int) (int, error) {\n  if v <= 0 { return 0, fmt.Errorf("invalid: %d", v) }\n  return v, nil\n}\n`
    );
    fs.writeFileSync(
      path.join(dirA, "internal/modules/inv/domain/qty_test.go"),
      `package domain\nimport "testing"\nfunc TestParseQty(t *testing.T) {\n  tests := []struct{ name string; in int; ok bool }{{"valid", 1, true}, {"zero", 0, false}}\n  for _, tc := range tests {\n    t.Run(tc.name, func(t *testing.T) { _, err := ParseQty(tc.in); if (err == nil) != tc.ok { t.Fatal(err) } })\n  }\n}\n`
    );
    const resA = auditGoRepo(dirA);
    if (!resA.pass || resA.warnCount !== 0) {
      throw new Error(`Caso A debía ser PASS limpio: ${JSON.stringify(resA)}`);
    }

    // Caso B: borde (320 líneas <= 500 + goroutine con ctx.Done())
    const dirB = path.join(tmp, "caseB");
    fs.mkdirSync(path.join(dirB, "internal/platform/worker"), { recursive: true });
    fs.writeFileSync(path.join(dirB, "go.mod"), "module example.com/app\n\ngo 1.22\n");
    const pad = Array.from({ length: 310 }, (_, i) => `// linea ${i}`).join("\n");
    fs.writeFileSync(
      path.join(dirB, "internal/platform/worker/run.go"),
      `package worker\nimport "context"\nfunc Run(ctx context.Context) {\n  go func() { <-ctx.Done() }()\n}\n${pad}\n`
    );
    const resB = auditGoRepo(dirB);
    if (!resB.pass || resB.warnCount !== 1) {
      throw new Error(`Caso B debía ser PASS con 1 WARN: ${JSON.stringify(resB)}`);
    }

    // Caso C: inválido (Go 1.20, gin, _ = Save(), fmt.Errorf sin %w, >500 líneas, goroutine sin ctx, sin table-driven test)
    const dirC = path.join(tmp, "caseC");
    fs.mkdirSync(path.join(dirC, "internal/modules/inv/domain"), { recursive: true });
    fs.writeFileSync(path.join(dirC, "go.mod"), "module example.com/bad\n\ngo 1.20\nrequire github.com/gin-gonic/gin v1.9.0\n");
    const bigPad = Array.from({ length: 505 }, (_, i) => `// pad ${i}`).join("\n");
    fs.writeFileSync(
      path.join(dirC, "internal/modules/inv/domain/bad.go"),
      `package domain\nimport "fmt"\nfunc Bad(err error) error {\n  _ = helper()\n  go func() { helper() }()\n  return fmt.Errorf("fallo: %v", err)\n}\nfunc helper() error { return nil }\n${bigPad}\n`
    );
    const resC = auditGoRepo(dirC);
    const codesC = new Set(resC.findings.map((f) => f.code));
    for (const expected of ["VGO-01", "VGO-02", "VGO-03", "VGO-06", "VGO-07"]) {
      if (!codesC.has(expected)) {
        throw new Error(`Caso C no detectó ${expected}: ${JSON.stringify(resC)}`);
      }
    }
    console.log("SELF-TEST audit-vibe-go.mjs: PASS (Casos A, B y C verificados)");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
if (args.includes("--self-test")) {
  runSelfTest();
  process.exit(0);
}

const repoIdx = args.indexOf("--repo");
const repoPath = repoIdx >= 0 ? args[repoIdx + 1] : ".";
const allowIdx = args.indexOf("--allow-deps");
const allowDeps = allowIdx >= 0 && args[allowIdx + 1] ? args[allowIdx + 1].split(",").map((s) => s.trim()) : [];
const asJson = args.includes("--json");

const report = auditGoRepo(path.resolve(repoPath), { allowDeps });
if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`VIBE-GO AUDIT [${report.status}] — archivos: ${report.filesScanned} · HIGH: ${report.highCount} · WARN: ${report.warnCount}`);
  for (const f of report.findings) {
    console.log(`  [${f.severity}] ${f.code} (${f.file}): ${f.msg}`);
  }
}
process.exit(report.pass ? 0 : 1);
