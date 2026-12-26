#!/usr/bin/env node
/**
 * audit-fase0-inputs.mjs — Auditor determinista de completitud de Fase 0
 * para F1-INI-01 / F1-GATE-00 (solo lectura).
 *
 * Uso:
 *   node audit-fase0-inputs.mjs --self-test
 *   node audit-fase0-inputs.mjs --project <ruta-proyecto>
 */

import fs from "node:fs";
import path from "node:path";

export const FASE0_STAGES = [
  { id: "G0", files: ["docs/discovery/discovery-state.yaml", "docs/discovery/requisitos-preliminares.csv", "docs/discovery/handoff.yaml"] },
  { id: "F1a", files: ["docs/dds/00-gobernanza/doc-000-indice-maestro.md", "docs/dds/00-gobernanza/doc-001-glosario-canonico.md", "docs/dds/00-gobernanza/fas-001-compuertas-calidad.md"] },
  { id: "F1b", files: ["docs/fase-0/evidencia/00_resumen_evidencia.md", "docs/fase-0/evidencia/evidencia_consolidada.json", "docs/fase-0/evidencia/handoff.yaml"] },
  { id: "F2-G1", files: ["docs/fase-0/requisitos/REQ_V1_Maestro_Unificado.md", "docs/fase-0/requisitos/req-v1-indice.yaml", "docs/fase-0/requisitos/req-v1-matriz.csv", "docs/fase-0/requisitos/handoff.yaml"] },
  { id: "F3-F4-G2", files: ["docs/fase-0/benchmark/competidores.yaml", "docs/fase-0/requisitos/REQ_V3_Preempaquetado.md", "docs/fase-0/requisitos/req-v3-catalogo.yaml", "docs/fase-0/requisitos/req-v3-matriz.csv"] },
  { id: "F5", files: ["pk-v3/AGENTS.md", "pk-v3/DOC-000-indice.md", "pk-v3/DOC-001-glosario.yaml", "pk-v3/manifest-pk-v3.yaml", "pk-v3/traceability/EXC-wont-have.yaml", "pk-v3/traceability/trazabilidad-v1-v3.csv", "pk-v3/handoff.yaml"] },
  { id: "F6a-DOC002", files: [".agent-system/processes/DOC-001-stakeholders/outputs/registro-maestro.yaml", ".agent-system/processes/DOC-001-stakeholders/outputs/handoff.yaml"] },
  { id: "F6b-FAS006", files: [".agent-system/processes/F0-SUB-06-pov-roles/outputs/pov-maestro.yaml", ".agent-system/processes/F0-SUB-06-pov-roles/outputs/contradicciones-constructivas.md", ".agent-system/processes/F0-SUB-06-pov-roles/outputs/handoff.yaml"] },
  { id: "F7-G3", files: ["pk-v4/PK_V4_Resumen_Auditoria.md", "pk-v4/decisiones-agregacion.csv", "pk-v4/pk-v4-delta.yaml", "pk-v4/conflictos-resueltos.yaml", "pk-v4/manifest-pk-v4.yaml", "pk-v4/handoff.yaml"] },
  { id: "F8-FAS008", files: ["pk-v4/unicornio/matriz-cobertura.csv", "pk-v4/unicornio/evaluacion-propuestas.csv", "pk-v4/unicornio/analisis-impacto-v4.md", "pk-v4/unicornio/handoff.yaml"] },
  { id: "G4-FAS019", files: ["pk-v4/auditoria-final/reporte-incoherencias.yaml", "pk-v4/auditoria-final/hallazgos-incoherencias.csv", "pk-v4/auditoria-final/handoff.yaml"] },
  { id: "FIN-SDD", files: ["dds-baseline-f0/DDS_FINAL_RESUMEN.md", "dds-baseline-f0/baseline-fase-0.yaml", "dds-baseline-f0/indice-entregables-fase-0.csv", "dds-baseline-f0/handoff-sdd.yaml"] },
];

export function auditFase0Snapshot({ existingFiles, g4Verdict, blockingCount = 0, expectedBaseline = "", actualBaseline = "", siblingRepoImpact = "" }) {
  const fileSet = new Set(existingFiles);
  const missingByStage = [];
  const warnings = [];
  const errors = [];

  for (const st of FASE0_STAGES) {
    const missing = st.files.filter((f) => !fileSet.has(f));
    if (missing.length > 0) {
      missingByStage.push({ stage: st.id, missing });
      errors.push({ code: "PHASE0_INPUT_INCOMPLETE", stage: st.id, msg: `Faltan ${missing.length} artefacto(s): ${missing.join(", ")}` });
    }
  }

  if (expectedBaseline && actualBaseline && expectedBaseline !== actualBaseline) {
    errors.push({ code: "PHASE0_STALE_BASELINE", stage: "G0", msg: `Baseline desfasado: esperado "${expectedBaseline}", encontrado "${actualBaseline}".` });
  }
  if (siblingRepoImpact === "UNCHECKED") {
    warnings.push({ code: "SIBLING_CODE_UNCHECKED", msg: "Verificar en solo lectura impacto de ADRs que eliminan capacidades sobre repo de código hermano." });
  }

  if (g4Verdict === "APROBADO_CON_OBSERVACIONES") {
    warnings.push({ code: "G4_OBSERVATIONS_PRESENT", msg: "G4 en APROBADO_CON_OBSERVACIONES; registrar en audit-f1-gate0.yaml." });
  } else if (g4Verdict !== "APROBADO") {
    errors.push({ code: "PHASE0_INPUT_INCOMPLETE", stage: "G4-FAS019", msg: `Veredicto G4 inválido o rechazado: "${g4Verdict}".` });
  }

  if (blockingCount > 0) {
    errors.push({ code: "PHASE0_INPUT_INCOMPLETE", stage: "G4-FAS019", msg: `Existen ${blockingCount} hallazgo(s) BLOQUEANTE abiertos.` });
  }

  const pass = errors.length === 0;
  const status = !pass ? "PHASE0_INPUT_INCOMPLETE" : warnings.length > 0 ? "PASS_WITH_WARNINGS" : "PASS";
  return {
    pass,
    status,
    stagesTotal: FASE0_STAGES.length,
    stagesComplete: FASE0_STAGES.length - missingByStage.length,
    errors,
    warnings,
  };
}

function scanProject(rootDir) {
  const existingFiles = [];
  for (const st of FASE0_STAGES) {
    for (const rel of st.files) {
      if (fs.existsSync(path.join(rootDir, rel))) existingFiles.push(rel);
    }
  }
  let g4Verdict = "";
  let blockingCount = 0;
  const g4Handoff = path.join(rootDir, "pk-v4/auditoria-final/handoff.yaml");
  if (fs.existsSync(g4Handoff)) {
    const txt = fs.readFileSync(g4Handoff, "utf8");
    const m = txt.match(/veredicto_auditoria:\s*["']?([A-Z_]+)["']?/);
    if (m) g4Verdict = m[1];
    const b = txt.match(/bloqueantes:\s*(\d+)/i);
    if (b) blockingCount = Number(b[1]);
  }
  return auditFase0Snapshot({ existingFiles, g4Verdict, blockingCount });
}

function runSelfTest() {
  const allFiles = FASE0_STAGES.flatMap((s) => s.files);
  const rA = auditFase0Snapshot({ existingFiles: allFiles, g4Verdict: "APROBADO", blockingCount: 0 });
  const rB = auditFase0Snapshot({ existingFiles: allFiles, g4Verdict: "APROBADO_CON_OBSERVACIONES", blockingCount: 0 });
  const rC = auditFase0Snapshot({
    existingFiles: allFiles.filter((f) => f !== "pk-v4/decisiones-agregacion.csv" && f !== "pk-v3/traceability/EXC-wont-have.yaml"),
    g4Verdict: "RECHAZADO",
    blockingCount: 2,
    expectedBaseline: "0.1.18",
    actualBaseline: "0.1.5",
  });

  console.log("Caso A (12/12 APROBADO):", { pass: rA.pass, status: rA.status, stages: `${rA.stagesComplete}/${rA.stagesTotal}` });
  console.log("Caso B (12/12 CON_OBS):", { pass: rB.pass, status: rB.status, warnings: rB.warnings.length });
  console.log("Caso C (Incompleto/RECHAZADO):", { pass: rC.pass, status: rC.status, stages: `${rC.stagesComplete}/${rC.stagesTotal}`, errors: rC.errors.length });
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
  console.error("Uso: node audit-fase0-inputs.mjs --self-test | --project <ruta-proyecto>");
  process.exit(2);
}
