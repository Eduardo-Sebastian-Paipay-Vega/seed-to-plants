#!/usr/bin/env node
/**
 * validate-incoherencias.mjs — Validador determinista de compuerta F0-PRO-19 (G4).
 *
 * Uso:
 *   node validate-incoherencias.mjs <reporte.json>
 *   node validate-incoherencias.mjs --self-test
 */

import fs from "node:fs";

const TIPOS = new Set([
  "ESTRUCTURAL",
  "REFERENCIAL",
  "LOGICA_TEMPORAL",
  "NUMERICA",
  "SEMANTICA",
  "TERMINOLOGICA",
  "OMISION_CRITICA",
]);
const SEVERIDADES = new Set(["BLOQUEANTE", "ALTA", "MEDIA", "BAJA"]);
const VEREDICTOS = new Set(["APROBADO", "APROBADO_CON_OBSERVACIONES", "RECHAZADO"]);

export function validateAuditReport(report, cfg = { max_bloqueantes: 0, max_altas_obs: 0 }) {
  const errors = [];
  const findings = Array.isArray(report?.registro_hallazgos) ? report.registro_hallazgos : [];
  const counts = { BLOQUEANTE: 0, ALTA: 0, MEDIA: 0, BAJA: 0 };

  for (const h of findings) {
    const id = h.id_hallazgo || "(sin_id)";
    if (!TIPOS.has(h.tipo_incoherencia)) errors.push({ id, rule: "R-05", msg: `tipo_incoherencia inválido: ${h.tipo_incoherencia}` });
    if (!SEVERIDADES.has(h.severidad)) errors.push({ id, rule: "R-05", msg: `severidad inválida: ${h.severidad}` });
    else counts[h.severidad]++;

    if (!String(h.evidencia_a || "").trim()) errors.push({ id, rule: "R-02", msg: "Falta evidencia_a verificable." });
    if (["SEMANTICA", "NUMERICA", "TERMINOLOGICA"].includes(h.tipo_incoherencia) && !String(h.evidencia_b || "").trim()) {
      errors.push({ id, rule: "R-02", msg: `Hallazgo ${h.tipo_incoherencia} requiere evidencia_b.` });
    }
    if (!String(h.explicacion || "").trim() || !String(h.accion_sugerida || "").trim()) {
      errors.push({ id, rule: "R-02", msg: "Falta explicacion o accion_sugerida." });
    }
  }

  const expected =
    counts.BLOQUEANTE > cfg.max_bloqueantes || counts.ALTA > cfg.max_altas_obs
      ? "RECHAZADO"
      : counts.MEDIA > 0 || counts.BAJA > 0
      ? "APROBADO_CON_OBSERVACIONES"
      : "APROBADO";

  if (!VEREDICTOS.has(report?.veredicto_auditoria)) {
    errors.push({ id: "*", rule: "R-04", msg: `veredicto_auditoria inválido: ${report?.veredicto_auditoria}` });
  } else if (report.veredicto_auditoria !== expected) {
    errors.push({ id: "*", rule: "R-04", msg: `veredicto_auditoria="${report.veredicto_auditoria}" != esperado "${expected}".` });
  }

  return { pass: errors.length === 0, expected, counts, errors };
}

if (process.argv[2] === "--self-test") {
  const casoA = { veredicto_auditoria: "APROBADO", registro_hallazgos: [] };
  const casoB = {
    veredicto_auditoria: "APROBADO_CON_OBSERVACIONES",
    registro_hallazgos: [{
      id_hallazgo: "INC-001", tipo_incoherencia: "TERMINOLOGICA", severidad: "MEDIA",
      evidencia_a: "DOC-REQ-02: cliente", evidencia_b: "DOC-REQ-02: comprador",
      explicacion: "Dos términos para el mismo actor.", accion_sugerida: "Unificar a 'cliente'.",
    }],
  };
  const casoC = {
    veredicto_auditoria: "RECHAZADO",
    registro_hallazgos: [
      { id_hallazgo: "INC-001", tipo_incoherencia: "NUMERICA", severidad: "BLOQUEANTE", evidencia_a: "10+5", evidencia_b: "Total: 18", explicacion: "Diferencia 3 > 0.01", accion_sugerida: "Corregir total." },
      { id_hallazgo: "INC-002", tipo_incoherencia: "SEMANTICA", severidad: "BLOQUEANTE", evidencia_a: "NO puede eliminar", evidencia_b: "elimina registro", explicacion: "Permiso opuesto", accion_sugerida: "Confirmar soft-delete." },
    ],
  };
  const badVerdict = { veredicto_auditoria: "APROBADO", registro_hallazgos: casoC.registro_hallazgos };

  const rA = validateAuditReport(casoA);
  const rB = validateAuditReport(casoB);
  const rC = validateAuditReport(casoC);
  const rBad = validateAuditReport(badVerdict);
  console.log("Caso A:", { pass: rA.pass, expected: rA.expected });
  console.log("Caso B:", { pass: rB.pass, expected: rB.expected });
  console.log("Caso C:", { pass: rC.pass, expected: rC.expected });
  console.log("Veredicto falso (debe fallar):", { pass: rBad.pass, rule: rBad.errors[0]?.rule });
  process.exit(rA.pass && rB.pass && rC.pass && !rBad.pass ? 0 : 1);
} else if (process.argv[2]) {
  const payload = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const res = validateAuditReport(payload);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
} else {
  console.error("Uso: node validate-incoherencias.mjs <reporte.json> | --self-test");
  process.exit(2);
}
