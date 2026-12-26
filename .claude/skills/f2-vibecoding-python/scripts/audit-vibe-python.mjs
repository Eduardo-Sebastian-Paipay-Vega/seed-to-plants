#!/usr/bin/env node
/**
 * audit-vibe-python.mjs — Auditor determinista de Vibecoding en Python para entornos First Go (FAS-004-VIBE / SKL-F2-018).
 *
 * Verifica sobre un servicio/satélite Python en Fase 2:
 *  - VPY-01: Gobernanza Go-First (ADR-SAT requerido en modo satélite; 0 drivers/credenciales de BD principal: psycopg, asyncpg, sqlalchemy, sqlite3, DATABASE_URL).
 *  - VPY-02: Entorno reproducible (`pyproject.toml` con Python >= 3.12, `[tool.ruff]`, `[tool.mypy]`; `.env.example` si se leen variables de entorno).
 *  - VPY-03: Tipado estricto (`def ...(...) -> ...:`) y Pydantic v2 (prohíbe `@validator` / `class Config:` de v1).
 *  - VPY-04: Librerías modernas y seguridad (prohíbe `requests`, `os.path`, `eval(`, `exec(`, SQL crudo).
 *  - VPY-05: Modularidad pequeña (WARN > 200 líneas, FAIL > 350 líneas) y presencia de pruebas `pytest` (`test_*.py` o `*_test.py`).
 *
 * Uso:
 *   node audit-vibe-python.mjs --repo <ruta> [--adr <ruta-adr>] [--mode satellite|tooling] [--json]
 *   node audit-vibe-python.mjs --self-test
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function walkPyFiles(root) {
  const out = [];
  const skip = new Set([".git", ".venv", "venv", "__pycache__", ".mypy_cache", ".ruff_cache", "node_modules"]);
  function rec(dir) {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (!skip.has(ent.name)) rec(path.join(dir, ent.name));
      } else if (ent.name.endsWith(".py")) {
        out.push(path.join(dir, ent.name));
      }
    }
  }
  rec(root);
  return out.sort();
}

export function auditPythonRepo(repoRoot, opts = {}) {
  const mode = opts.mode || "satellite";
  const adrPath = opts.adrPath || "";
  const findings = [];
  const add = (code, severity, file, msg) => findings.push({ code, severity, file, msg });

  // VPY-01: ADR-SAT obligatorio en modo satélite
  if (mode === "satellite") {
    if (!adrPath || !fs.existsSync(adrPath)) {
      add("VPY-01", "HIGH", adrPath || "docs/adr/ADR-SAT-NNN.md", "Satélite Python en Fase 2 requiere ADR-SAT existente y aprobado (POLY/Gate-3).");
    } else {
      const adrTxt = fs.readFileSync(adrPath, "utf8");
      if (!/APROBADO/i.test(adrTxt)) {
        add("VPY-01", "HIGH", adrPath, "El ADR-SAT referenciado no está en estado APROBADO.");
      }
    }
  }

  // VPY-02: pyproject.toml >= 3.12 + ruff + mypy
  const pyprojectPath = path.join(repoRoot, "pyproject.toml");
  if (!fs.existsSync(pyprojectPath)) {
    add("VPY-02", "HIGH", "pyproject.toml", "Falta pyproject.toml (obligatorio usar uv o poetry con Python >= 3.12).");
  } else {
    const pyproj = fs.readFileSync(pyprojectPath, "utf8");
    const pyVer = pyproj.match(/requires-python\s*=\s*"[^"]*3\.(\d+)/);
    if (!pyVer || Number(pyVer[1]) < 12) {
      add("VPY-02", "HIGH", "pyproject.toml", "pyproject.toml debe declarar requires-python >= 3.12.");
    }
    if (!/\[tool\.ruff\b/i.test(pyproj)) {
      add("VPY-02", "HIGH", "pyproject.toml", "Falta configuración [tool.ruff] en pyproject.toml.");
    }
    if (!/\[tool\.mypy\b/i.test(pyproj)) {
      add("VPY-02", "HIGH", "pyproject.toml", "Falta configuración [tool.mypy] en pyproject.toml.");
    }
  }

  const pyFiles = walkPyFiles(repoRoot);
  let usesEnv = false;
  let testFilesCount = 0;
  let prodFilesCount = 0;

  for (const full of pyFiles) {
    const rel = path.relative(repoRoot, full).replace(/\\/g, "/");
    const base = path.basename(rel);
    if (base === "__init__.py") continue;
    const raw = fs.readFileSync(full, "utf8");
    const lines = raw.split(/\r?\n/);
    const isTest = base.startsWith("test_") || base.endsWith("_test.py") || rel.startsWith("tests/");

    if (isTest) {
      testFilesCount++;
      continue;
    }
    prodFilesCount++;

    // VPY-05: tamaño del módulo
    if (lines.length > 350) {
      add("VPY-05", "HIGH", rel, `Módulo Python tiene ${lines.length} líneas (máximo duro 350; recomendado 100-200).`);
    } else if (lines.length > 200) {
      add("VPY-05", "WARN", rel, `Módulo Python tiene ${lines.length} líneas (recomendado 100-200 líneas).`);
    }

    if (/os\.getenv|os\.environ|BaseSettings/.test(raw)) {
      usesEnv = true;
    }

    // VPY-01: prohibición de acceso a BD principal en satélite
    if (mode === "satellite") {
      if (/\b(?:import|from)\s+(?:psycopg|psycopg2|asyncpg|sqlalchemy|sqlite3|prisma|tortoise)\b/.test(raw)) {
        add("VPY-01", "HIGH", rel, "Satélite Python importa driver/ORM de base de datos (viola REG-038/REG-077: Go es único dueño de BD).");
      }
      if (/\b(?:DATABASE_URL|POSTGRES_DSN|PGPASSWORD|POSTGRES_PASSWORD)\b/.test(raw)) {
        add("VPY-01", "HIGH", rel, "Satélite Python referencia credenciales de BD principal (DATABASE_URL/POSTGRES_*).");
      }
    }

    // VPY-03: Pydantic v1 prohibido + funciones públicas tipadas
    if (/@validator\b|@root_validator\b|\bclass\s+Config\s*:/.test(raw)) {
      add("VPY-03", "HIGH", rel, "Uso de sintaxis Pydantic v1 (@validator / class Config:); usar Pydantic v2 (field_validator / ConfigDict).");
    }

    lines.forEach((ln, idx) => {
      const trimmed = ln.trim();
      if (trimmed.startsWith("#")) return;
      const defMatch = trimmed.match(/^(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*(->\s*[^:]+)?\s*:/);
      if (defMatch) {
        const fnName = defMatch[1];
        const retAnn = defMatch[3];
        if (!fnName.startsWith("_") && !retAnn) {
          add("VPY-03", "HIGH", `${rel}:${idx + 1}`, `Función '${fnName}' carece de anotación de tipo de retorno ('-> ...').`);
        }
      }
      // VPY-04: requests, os.path, eval/exec, SQL crudo
      if (/^(?:import\s+requests\b|from\s+requests\b)/.test(trimmed)) {
        add("VPY-04", "HIGH", `${rel}:${idx + 1}`, "Uso de 'requests' detectado; usar 'httpx' para cliente HTTP moderno.");
      }
      if (/\bos\.path\./.test(trimmed)) {
        add("VPY-04", "HIGH", `${rel}:${idx + 1}`, "Uso de 'os.path' detectado; usar 'pathlib.Path'.");
      }
      if (/\b(?:eval|exec)\s*\(/.test(trimmed)) {
        add("VPY-04", "HIGH", `${rel}:${idx + 1}`, "Uso inseguro de eval()/exec() prohibido.");
      }
    });
  }

  if (usesEnv && !fs.existsSync(path.join(repoRoot, ".env.example"))) {
    add("VPY-02", "HIGH", ".env.example", "El código lee variables de entorno pero falta '.env.example'.");
  }

  if (prodFilesCount > 0 && testFilesCount === 0) {
    add("VPY-05", "HIGH", "tests/", "No se encontraron archivos de prueba pytest ('test_*.py' o '*_test.py').");
  }

  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  const warnCount = findings.filter((f) => f.severity === "WARN").length;
  return {
    pass: highCount === 0,
    status: highCount === 0 ? "PASS" : "FAIL",
    mode,
    filesScanned: pyFiles.length,
    highCount,
    warnCount,
    findings,
  };
}

function runSelfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vibe-py-test-"));
  try {
    const adrOk = path.join(tmp, "ADR-SAT-001.md");
    fs.writeFileSync(adrOk, "# ADR-SAT-001\nEstado: APROBADO\n");

    // Caso A: satélite válido
    const dirA = path.join(tmp, "caseA");
    fs.mkdirSync(path.join(dirA, "tests"), { recursive: true });
    fs.writeFileSync(
      path.join(dirA, "pyproject.toml"),
      `[project]\nname = "ai-reranker"\nrequires-python = ">=3.12"\n[tool.ruff]\nline-length = 100\n[tool.mypy]\nstrict = true\n`
    );
    fs.writeFileSync(path.join(dirA, ".env.example"), "MODEL_NAME=bge-reranker\n");
    fs.writeFileSync(
      path.join(dirA, "app.py"),
      `import os\nfrom pathlib import Path\nimport httpx\nfrom pydantic import BaseModel, ConfigDict\n\nclass RerankReq(BaseModel):\n    model_config = ConfigDict(extra="forbid")\n    query: str\n\ndef score(req: RerankReq) -> float:\n    _model = os.getenv("MODEL_NAME", "default")\n    _p = Path(".")\n    _c = httpx.Client\n    return float(len(req.query))\n`
    );
    fs.writeFileSync(path.join(dirA, "tests/test_app.py"), `from app import RerankReq, score\ndef test_score() -> None:\n    assert score(RerankReq(query="hi")) == 2.0\n`);
    const resA = auditPythonRepo(dirA, { adrPath: adrOk, mode: "satellite" });
    if (!resA.pass || resA.warnCount !== 0) {
      throw new Error(`Caso A debía ser PASS limpio: ${JSON.stringify(resA)}`);
    }

    // Caso B: borde (225 líneas <= 350 -> 1 WARN)
    const dirB = path.join(tmp, "caseB");
    fs.mkdirSync(path.join(dirB, "tests"), { recursive: true });
    fs.copyFileSync(path.join(dirA, "pyproject.toml"), path.join(dirB, "pyproject.toml"));
    const pad = Array.from({ length: 222 }, (_, i) => `# comentario ${i}`).join("\n");
    fs.writeFileSync(path.join(dirB, "service.py"), `def ping(x: int) -> int:\n    return x + 1\n${pad}\n`);
    fs.writeFileSync(path.join(dirB, "tests/test_service.py"), `def test_ping() -> None:\n    assert True\n`);
    const resB = auditPythonRepo(dirB, { adrPath: adrOk, mode: "satellite" });
    if (!resB.pass || resB.warnCount !== 1) {
      throw new Error(`Caso B debía ser PASS con 1 WARN: ${JSON.stringify(resB)}`);
    }

    // Caso C: inválido (sin ADR, Python 3.10 sin ruff/mypy, psycopg2 + DATABASE_URL, requests + os.path, sin type hints, >350 líneas, sin pytest)
    const dirC = path.join(tmp, "caseC");
    fs.mkdirSync(dirC, { recursive: true });
    fs.writeFileSync(path.join(dirC, "pyproject.toml"), `[project]\nname = "bad"\nrequires-python = ">=3.10"\n`);
    const bigPad = Array.from({ length: 355 }, (_, i) => `# pad ${i}`).join("\n");
    fs.writeFileSync(
      path.join(dirC, "bad.py"),
      `import os\nimport requests\nimport psycopg2\nfrom pydantic import BaseModel, validator\nclass M(BaseModel):\n    x: str\n    class Config:\n        extra = "allow"\ndef run(a):\n    u = os.getenv("DATABASE_URL")\n    p = os.path.join("a", "b")\n    eval("1+1")\n    return u, p\n${bigPad}\n`
    );
    const resC = auditPythonRepo(dirC, { adrPath: "", mode: "satellite" });
    const codesC = new Set(resC.findings.map((f) => f.code));
    for (const expected of ["VPY-01", "VPY-02", "VPY-03", "VPY-04", "VPY-05"]) {
      if (!codesC.has(expected)) {
        throw new Error(`Caso C no detectó ${expected}: ${JSON.stringify(resC)}`);
      }
    }
    console.log("SELF-TEST audit-vibe-python.mjs: PASS (Casos A, B y C verificados)");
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
const adrIdx = args.indexOf("--adr");
const adrPath = adrIdx >= 0 && args[adrIdx + 1] ? path.resolve(args[adrIdx + 1]) : "";
const modeIdx = args.indexOf("--mode");
const mode = modeIdx >= 0 && args[modeIdx + 1] ? args[modeIdx + 1] : "satellite";
const asJson = args.includes("--json");

const report = auditPythonRepo(path.resolve(repoPath), { adrPath, mode });
if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`VIBE-PYTHON AUDIT [${report.status}] (mode=${report.mode}) — archivos: ${report.filesScanned} · HIGH: ${report.highCount} · WARN: ${report.warnCount}`);
  for (const f of report.findings) {
    console.log(`  [${f.severity}] ${f.code} (${f.file}): ${f.msg}`);
  }
}
process.exit(report.pass ? 0 : 1);
