#!/usr/bin/env node
/**
 * validate-f1.mjs — Validador determinista de Fase 1:
 *   - Go-First + ADRs + DAG sin ciclos (R-01..R-05)
 *   - Inyección de planeación robusta FAS-001-PLAN-INJ (R-PLAN-ONLY, F1-GATE-00,
 *     Lt-V.4 / domain-manifest.yaml, bucles máx. 2 ciclos, rigor F1-SUB-03, F1-GATE-EXIT)
 *
 * Uso:
 *   node validate-f1.mjs <paquete-f1.json>
 *   node validate-f1.mjs --self-test
 */

import fs from "node:fs";

const LANGS = new Set(["Go", "Python", "Rust"]);
const FORBIDDEN_EXTS = new Set([".go", ".rs", ".py", ".sql", ".sh", ".dockerfile"]);
const REQUIRED_LT_V4_FIELDS = ["rf_id", "module_id", "db_schema", "tipo", "dependencias_rf", "trazabilidad_fase0"];
const FORBIDDEN_SCHEMAS = new Set(["public", "shared", "common"]);

export function validateFase1(pkg) {
  const errors = [];
  const err = (rule, code, msg) => errors.push({ rule, code, msg });

  // ── Bloque Go-First + Satélites + DAG (existente, intacto) ─────────────────
  const funciones = Array.isArray(pkg?.funciones) ? pkg.funciones : [];
  const fnMap = new Map(funciones.map((f) => [f.id, f]));

  for (const f of funciones) {
    if (!LANGS.has(f.lenguaje)) {
      err("R-01", "ERR_INVALID_LANG", `${f.id}: lenguaje inválido "${f.lenguaje}".`);
      continue;
    }
    if (f.lenguaje === "Python" || f.lenguaje === "Rust") {
      if (!String(f.adr_ref || "").trim()) err("R-02", "ERR_SATELLITE_NO_ADR", `${f.id} (${f.lenguaje}) requiere adr_ref.`);
      if (!String(f.contrato_ref || "").trim()) err("R-02", "ERR_SATELLITE_NO_CONTRACT", `${f.id} (${f.lenguaje}) requiere contrato_ref.`);
      if (!String(f.justificacion || "").trim()) err("R-02", "ERR_SATELLITE_NO_REASON", `${f.id} (${f.lenguaje}) requiere justificacion.`);
      if (f.posee_negocio_o_persistencia === true) {
        err("R-03", "ERR_SATELLITE_OWNS_CORE", `${f.id} (${f.lenguaje}) NO DEBE poseer lógica de negocio ni persistencia principal.`);
      }
      if (f.memoria_compartida === true) {
        err("R-03", "ERR_SHARED_MEMORY", `${f.id} (${f.lenguaje}) NO DEBE usar memoria compartida.`);
      }
    }
  }

  const state = new Map();
  const dfs = (id, stack) => {
    const st = state.get(id) || 0;
    if (st === 1) {
      err("R-05", "ERR_DAG_CYCLE", `Ciclo detectado: ${[...stack, id].join(" -> ")}`);
      return;
    }
    if (st === 2) return;
    state.set(id, 1);
    const node = fnMap.get(id);
    for (const dep of node?.dependencias || []) {
      if (!fnMap.has(dep)) err("R-05", "ERR_MISSING_DEP", `${id} depende de "${dep}" inexistente.`);
      else dfs(dep, [...stack, id]);
    }
    state.set(id, 2);
  };
  for (const f of funciones) {
    if ((state.get(f.id) || 0) === 0) dfs(f.id, []);
  }

  // ── Bloque FAS-001-PLAN-INJ (opcional en payloads legacy, obligatorio si viene phase1_plan) ──
  const plan = pkg?.phase1_plan;
  if (plan && typeof plan === "object") {
    // 1. Candado R-PLAN-ONLY (SCOPE_LEAK_VIOLATION)
    const files = Array.isArray(plan.emitted_files) ? plan.emitted_files : [];
    const prodCount = Number.isInteger(plan.production_code_files) ? plan.production_code_files : 0;
    const hasForbiddenFile = files.some((f) => {
      const lower = String(f).toLowerCase();
      return [...FORBIDDEN_EXTS].some((ext) => lower.endsWith(ext));
    });
    if (prodCount > 0 || hasForbiddenFile) {
      err("R-PLAN-ONLY", "SCOPE_LEAK_VIOLATION", "Fase 1 es solo planificación/información; prohibido emitir código productivo.");
    }

    // 2. Compuerta de entrada F1-GATE-00 (PHASE0_INPUT_INCOMPLETE)
    if (plan.phase0_inventory_verified === false || plan.phase0_blocking_contradictions === true) {
      err("F1-GATE-00", "PHASE0_INPUT_INCOMPLETE", "Falta inventario verificado de Fase 0 o existen contradicciones bloqueantes.");
    }

    // 3. Contrato Lt - V.4 + domain-manifest.yaml (LT_V4_SCHEMA_ERROR, GLOSSARY_DRIFT)
    if (Array.isArray(plan.lt_v4_rows)) {
      for (const row of plan.lt_v4_rows) {
        for (const field of REQUIRED_LT_V4_FIELDS) {
          if (row[field] === undefined || row[field] === null || String(row[field]).trim() === "") {
            err("R-LTV4-01", "LT_V4_SCHEMA_ERROR", `Fila Lt-V.4 (${row.rf_id || "?"}): falta campo obligatorio "${field}".`);
          }
        }
        if (FORBIDDEN_SCHEMAS.has(String(row.db_schema || "").toLowerCase())) {
          err("R-LTV4-02", "LT_V4_SCHEMA_ERROR", `Fila Lt-V.4 (${row.rf_id || "?"}): db_schema prohibido "${row.db_schema}".`);
        }
      }
    }
    if (plan.domain_manifest_frozen === false || plan.glossary_drift_detected === true) {
      err("R-LTV4-02", "GLOSSARY_DRIFT", "domain-manifest.yaml no está congelado o existe divergencia semántica entre ramas RF y CU.");
    }

    // 4. Circuit breaker de remediación máx. 2 ciclos (AUDIT_LOOP_EXCEEDED)
    if (typeof plan.audit_cycles_used === "number" && plan.audit_cycles_used > 2) {
      err("R-LOOP-02", "AUDIT_LOOP_EXCEEDED", `Superado el máximo de 2 ciclos (${plan.audit_cycles_used}); escalar a ESCALATE_HUMAN.`);
    }

    // 5. Rigor de planeación F1-SUB-03 (PLAN_UNRESOLVED_RISK)
    if (typeof plan.unresolved_verify_tags === "number" && plan.unresolved_verify_tags > 0) {
      err("R-PLAN-06", "PLAN_UNRESOLVED_RISK", `Quedan ${plan.unresolved_verify_tags} ítems [POR VERIFICAR] sin fallback declarado.`);
    }
    if (plan.challenges_without_mitigation > 0) {
      err("R-PLAN-05", "PLAN_UNRESOLVED_RISK", `Existen ${plan.challenges_without_mitigation} desafíos técnicos sin mitigación ni ADR-XXX.`);
    }

    // 6. Compuerta de salida F1-GATE-EXIT (PHASE1_EXIT_BLOCKED)
    const coverage = plan.traceability_coverage_pct;
    const ready =
      (coverage === undefined || coverage === 100) &&
      (plan.validators?.dds_skill_auditor === undefined || plan.validators.dds_skill_auditor === 100) &&
      (plan.validators?.validate_fas002 === undefined || plan.validators.validate_fas002 === "APROBADO") &&
      (plan.exit_status === undefined || plan.exit_status === "READY_FOR_PHASE_2");
    if (!ready) {
      err("F1-GATE-EXIT", "PHASE1_EXIT_BLOCKED", "No se cumplen los requisitos de salida DoR Fase 2 (trazabilidad 100%, validadores en verde y sello READY_FOR_PHASE_2).");
    }
  }

  return { pass: errors.length === 0, totalFunciones: funciones.length, errors };
}

if (process.argv[2] === "--self-test") {
  // Caso A: Válido canónico (Go-First + FAS-001-PLAN-INJ completo)
  const valid = {
    funciones: [
      { id: "F1-FN-001", lenguaje: "Go", dependencias: [] },
      { id: "F1-FN-002", lenguaje: "Python", adr_ref: "ADR-002", contrato_ref: "CTR-004", justificacion: "RAG/NLP", posee_negocio_o_persistencia: false, memoria_compartida: false, dependencias: ["F1-FN-001"] },
      { id: "F1-FN-003", lenguaje: "Rust", adr_ref: "ADR-003", contrato_ref: "CTR-005", justificacion: "Sandbox crítico", posee_negocio_o_persistencia: false, memoria_compartida: false, dependencias: ["F1-FN-001"] },
    ],
    phase1_plan: {
      production_code_files: 0,
      emitted_files: ["domain-manifest.yaml", "f1-art-01-inventario.csv", "ADR-002.md"],
      phase0_inventory_verified: true,
      phase0_blocking_contradictions: false,
      lt_v4_rows: [
        { rf_id: "RF-010", module_id: "inventory", db_schema: "inventory", tipo: "query", dependencias_rf: "[]", trazabilidad_fase0: "PK-V4-010" },
      ],
      domain_manifest_frozen: true,
      glossary_drift_detected: false,
      audit_cycles_used: 1,
      unresolved_verify_tags: 0,
      challenges_without_mitigation: 0,
      traceability_coverage_pct: 100,
      validators: { dds_skill_auditor: 100, validate_fas002: "APROBADO" },
      exit_status: "READY_FOR_PHASE_2",
    },
  };

  // Caso B: Borde (remediación exitosa en ciclo 2 de 2)
  const border = {
    funciones: [{ id: "F1-FN-001", lenguaje: "Go", dependencias: [] }],
    phase1_plan: {
      production_code_files: 0,
      emitted_files: ["PK-V5.md", "Lt-V5.yaml"],
      phase0_inventory_verified: true,
      phase0_blocking_contradictions: false,
      domain_manifest_frozen: true,
      glossary_drift_detected: false,
      audit_cycles_used: 2, // Máximo permitido
      unresolved_verify_tags: 0,
      traceability_coverage_pct: 100,
      validators: { dds_skill_auditor: 100, validate_fas002: "APROBADO" },
      exit_status: "READY_FOR_PHASE_2",
    },
  };

  // Caso C: Inválido (dispara los 6 códigos originales + los 7 códigos nuevos de FAS-001-PLAN-INJ)
  const invalid = {
    funciones: [
      { id: "F1-FN-010", lenguaje: "Python", posee_negocio_o_persistencia: true, memoria_compartida: true, dependencias: ["F1-FN-011"] },
      { id: "F1-FN-011", lenguaje: "Go", dependencias: ["F1-FN-010"] },
    ],
    phase1_plan: {
      production_code_files: 3,
      emitted_files: ["service.go"],
      phase0_inventory_verified: false,
      phase0_blocking_contradictions: true,
      lt_v4_rows: [{ rf_id: "RF-099", db_schema: "public" }],
      domain_manifest_frozen: false,
      glossary_drift_detected: true,
      audit_cycles_used: 3,
      unresolved_verify_tags: 4,
      challenges_without_mitigation: 2,
      traceability_coverage_pct: 84,
      validators: { dds_skill_auditor: 85, validate_fas002: "ARCH_VIOLATION" },
      exit_status: "BLOCKED",
    },
  };

  const rOk = validateFase1(valid);
  const rEdge = validateFase1(border);
  const rBad = validateFase1(invalid);
  console.log("Caso válido:", { pass: rOk.pass, errors: rOk.errors.length });
  console.log("Caso borde (ciclo 2/2):", { pass: rEdge.pass, errors: rEdge.errors.length });
  console.log("Caso inválido:", { pass: rBad.pass, codes: [...new Set(rBad.errors.map((e) => e.code))] });
  process.exit(rOk.pass && rEdge.pass && !rBad.pass ? 0 : 1);
} else if (process.argv[2]) {
  const payload = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const res = validateFase1(payload);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
} else {
  console.error("Uso: node validate-f1.mjs <paquete-f1.json> | --self-test");
  process.exit(2);
}
