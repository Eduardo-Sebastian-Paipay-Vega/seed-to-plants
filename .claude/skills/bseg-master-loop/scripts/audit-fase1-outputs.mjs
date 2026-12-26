#!/usr/bin/env node
/**
 * audit-fase1-outputs.mjs — Escáner físico de completitud de Fase 1 (Flujo BSEG).
 * Simétrico a audit-fase0-inputs.mjs: verifica en disco que las 6 macro-etapas de Fase 1
 * existan antes de otorgar el sello READY_FOR_PHASE_2. Solo lectura.
 *
 * Uso:
 *   node audit-fase1-outputs.mjs --self-test
 *   node audit-fase1-outputs.mjs --project <ruta-proyecto>
 */

import fs from "node:fs";
import path from "node:path";

// Cada slot acepta ruta canónica o rutas alternativas equivalentes reales
export const FASE1_BLOCKS = [
  { id: "F1-GATE00", files: [["audit-f1-gate0.yaml", "dds-f1-rf-descomposicion/audit-f1-gate0.yaml", "_bseg/audit-f1-gate0.yaml"]] },
  {
    id: "F1-PRO01",
    files: [
      ["dds-f1-rf-descomposicion/inventario/rf-inventario.csv", "rf-inventario.csv"],
      ["dds-f1-rf-descomposicion/00_INDICE_DESCOMPOSICION.md"],
      ["dds-f1-rf-descomposicion/trazabilidad-rf.csv"],
      ["domain-manifest.yaml", "dds-f1-rf-descomposicion/domain-manifest.yaml"],
    ],
  },
  {
    id: "F1-SUB02-RF",
    files: [
      ["F1-ART-03-PK-V5/manifest-pk-v5.yaml", "pk-v5/manifest-pk-v5.yaml"],
      ["F1-ART-03-PK-V5/00_INDICE_PK_V5.md", "pk-v5/00_INDICE_PK_V5.md"],
      ["F1-ART-03-PK-V5/auditoria/DICTAMEN-F1-03.md", "pk-v5/auditoria/DICTAMEN-F1-03.md"],
      ["F1-ART-03-PK-V5/_estado/cola.csv", "pk-v5/_estado/cola.csv"],
    ],
  },
  { id: "F1-SUB02-CU", files: [["dds-f1-cu-modularizacion/00_INDICE.md"], ["dds-f1-cu-especificacion/00_INDICE.md"]] },
  { id: "F1-PRO06", files: [["F1-ART-05-ALINEACION/DICTAMEN-F1-06.md", "alineacion-rf-cu/DICTAMEN-F1-06.md"]] },
  { id: "F1-SUB03-EXIT", files: [["dds-f1-sub03/00_INDICE_SUB03.md"], ["dds-f1-sub03/handoff-first-go.yaml"]] },
];

export function auditFase1Snapshot({ existingFiles, f106Verdict = "PASS", exitSeal = "READY_FOR_PHASE_2" }) {
  const fileSet = new Set(existingFiles);
  const errors = [];
  const missingBlocks = [];

  for (const b of FASE1_BLOCKS) {
    const missing = b.files
      .filter((candidates) => !candidates.some((c) => fileSet.has(c)))
      .map((candidates) => candidates[0]);
    if (missing.length > 0) {
      missingBlocks.push({ block: b.id, missing });
      errors.push({ code: "PHASE1_EXIT_BLOCKED", block: b.id, msg: `Faltan artefactos: ${missing.join(", ")}` });
    }
  }
  if (!["PASS", "WARN"].includes(f106Verdict)) {
    errors.push({ code: "PHASE1_EXIT_BLOCKED", block: "F1-PRO06", msg: `DICTAMEN-F1-06 inválido o bloqueante: "${f106Verdict}"` });
  }
  if (exitSeal !== "READY_FOR_PHASE_2") {
    errors.push({ code: "PHASE1_EXIT_BLOCKED", block: "F1-SUB03-EXIT", msg: `Falta sello READY_FOR_PHASE_2 (actual: "${exitSeal}")` });
  }

  return {
    pass: errors.length === 0,
    status: errors.length === 0 ? "READY_FOR_PHASE_2" : "PHASE1_EXIT_BLOCKED",
    blocksTotal: FASE1_BLOCKS.length,
    blocksComplete: FASE1_BLOCKS.length - missingBlocks.length,
    errors,
  };
}

function scanProject(rootDir) {
  const existingFiles = [];
  for (const b of FASE1_BLOCKS) {
    for (const candidates of b.files) {
      for (const rel of candidates) {
        if (fs.existsSync(path.join(rootDir, rel))) existingFiles.push(rel);
      }
    }
  }
  let f106Verdict = "";
  const d106 = ["F1-ART-05-ALINEACION/DICTAMEN-F1-06.md", "alineacion-rf-cu/DICTAMEN-F1-06.md"]
    .map((p) => path.join(rootDir, p))
    .find((p) => fs.existsSync(p));
  if (d106) {
    const m = fs.readFileSync(d106, "utf8").match(/\b(PASS|WARN|FAIL)\b/);
    if (m) f106Verdict = m[1];
  }
  let exitSeal = "";
  const hfg = path.join(rootDir, "dds-f1-sub03/handoff-first-go.yaml");
  if (fs.existsSync(hfg)) {
    const m = fs.readFileSync(hfg, "utf8").match(/(?:exit_status|state|status):\s*["']?([A-Z0-9_]+)["']?/);
    if (m) exitSeal = m[1];
  }
  return auditFase1Snapshot({ existingFiles, f106Verdict, exitSeal });
}

function runSelfTest() {
  const allFiles = FASE1_BLOCKS.flatMap((b) => b.files.map((c) => c[0]));
  const altFiles = FASE1_BLOCKS.flatMap((b) => b.files.map((c) => c[c.length - 1]));
  const rA = auditFase1Snapshot({ existingFiles: allFiles, f106Verdict: "PASS", exitSeal: "READY_FOR_PHASE_2" });
  const rB = auditFase1Snapshot({ existingFiles: altFiles, f106Verdict: "WARN", exitSeal: "READY_FOR_PHASE_2" });
  const rC = auditFase1Snapshot({
    existingFiles: allFiles.filter((f) => f !== "domain-manifest.yaml" && f !== "F1-ART-05-ALINEACION/DICTAMEN-F1-06.md"),
    f106Verdict: "FAIL",
    exitSeal: "BLOCKED",
  });
  console.log("Caso A (6/6 PASS):", { pass: rA.pass, status: rA.status, blocks: `${rA.blocksComplete}/${rA.blocksTotal}` });
  console.log("Caso B (6/6 WARN):", { pass: rB.pass, status: rB.status, errors: rB.errors.length });
  console.log("Caso C (Incompleto/FAIL):", { pass: rC.pass, status: rC.status, blocks: `${rC.blocksComplete}/${rC.blocksTotal}`, errors: rC.errors.length });
  process.exit(rA.pass && rB.pass && !rC.pass ? 0 : 1);
}

const args = process.argv.slice(2);
if (args[0] === "--self-test") {
  runSelfTest();
} else if (args[0] === "--project" && args[1]) {
  const res = scanProject(args[1]);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
} else {
  console.error("Uso: node audit-fase1-outputs.mjs --self-test | --project <ruta-proyecto>");
  process.exit(2);
}
