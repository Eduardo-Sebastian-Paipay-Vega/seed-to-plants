#!/usr/bin/env node
/**
 * validate-unicornio.mjs — Validador determinista de FAS-008 (F0-PRO-18 /f0-proceso-unicornio).
 *
 * Uso:
 *   node validate-unicornio.mjs <candidatas.json>
 *   node validate-unicornio.mjs --self-test
 */

import fs from "node:fs";

const OPERADORES = new Set([
  "ELIMINAR_PASO",
  "AUTOMATIZAR_DECISION",
  "ANTICIPAR_ERROR",
  "UNIFICAR_CONTEXTO",
  "AUTOCOMPLETAR_CON_DATOS",
  "INVERTIR_FLUJO",
]);
const KANO = new Set(["MUST_BE", "PERFORMANCE", "ATTRACTIVE", "INDIFFERENT"]);
const ESTADOS = new Set(["BORRADOR", "EN_EVALUACION", "APROBADA", "APLAZADA", "DESCARTADA"]);

export function validateUnicornio(payload, cfg = { umbral_evidencia_minima: 2, max_candidatas_activas: 3, umbral_aprobacion: 35.0 }) {
  const list = Array.isArray(payload) ? payload : payload?.candidatas || [];
  const errors = [];
  let aprobadas = 0;

  for (const c of list) {
    const id = c.id_candidata || "(sin_id)";
    const err = (rule, code, msg) => errors.push({ id, rule, code, msg });

    if (!/^UNI-[0-9]{3}$/.test(id)) err("R-02", "ERR_UNI_ID", `id_candidata inválido: "${id}".`);
    if (!/^DOL-[0-9]{3}$/.test(c.dolor_critico_id || "")) err("R-01", "ERR_SOLUCION_SIN_DOLOR", `dolor_critico_id inválido o vacío.`);
    if (!Array.isArray(c.evidencia_fuente) || c.evidencia_fuente.length < cfg.umbral_evidencia_minima) {
      err("R-01", "ERR_SIN_EVIDENCIA", `evidencia_fuente requiere >= ${cfg.umbral_evidencia_minima} fuentes.`);
    }

    const ops = Array.isArray(c.operador_creacion) ? c.operador_creacion : [c.operador_creacion];
    if (ops.length < 1 || ops.length > 2 || ops.some((o) => !OPERADORES.has(o))) {
      err("R-02", "ERR_OPERADOR", `operador_creacion inválido: ${JSON.stringify(c.operador_creacion)}.`);
    }

    if (!KANO.has(c.clasificacion_kano)) err("R-04", "ERR_MEZCLA_KANO", `clasificacion_kano inválido: ${c.clasificacion_kano}.`);
    if (!ESTADOS.has(c.estado_candidata)) err("R-03", "ERR_ESTADO", `estado_candidata inválido: ${c.estado_candidata}.`);

    const hyp = String(c.hipotesis_valor || "").trim();
    if (hyp.length < 20 || hyp.length > 240) err("R-02", "ERR_HIPOTESIS", `hipotesis_valor longitud=${hyp.length} (20..240).`);

    const imp = c.puntaje_impacto, conf = c.puntaje_confianza, via = c.puntaje_viabilidad;
    if (!Number.isInteger(imp) || imp < 1 || imp > 10 || !Number.isInteger(conf) || conf < 10 || conf > 100 || !Number.isInteger(via) || via < 1 || via > 10) {
      err("R-03", "ERR_PUNTAJE_FUERA_RANGO", `puntajes fuera de rango (impacto=${imp}, confianza=${conf}, viabilidad=${via}).`);
    } else {
      const calc = Number((imp * (conf / 100) * via).toFixed(2));
      if (c.puntaje_compuesto !== undefined && Math.abs(c.puntaje_compuesto - calc) > 0.05) {
        err("R-03", "ERR_PUNTAJE_CALC", `puntaje_compuesto=${c.puntaje_compuesto} != ${calc}.`);
      }
      if (c.estado_candidata === "APROBADA") {
        aprobadas++;
        if (calc < cfg.umbral_aprobacion) err("R-03", "ERR_PUNTAJE_BAJO", `APROBADA requiere puntaje_compuesto >= ${cfg.umbral_aprobacion} (obtenido ${calc}).`);
        if (c.clasificacion_kano !== "ATTRACTIVE") err("R-04", "ERR_MEZCLA_KANO", `APROBADA requiere clasificacion_kano=ATTRACTIVE (obtenido ${c.clasificacion_kano}).`);
      }
    }
  }

  if (aprobadas > cfg.max_candidatas_activas) {
    errors.push({ id: "*", rule: "R-06", code: "ERR_EXCESO_UNICORNIOS", msg: `Aprobadas=${aprobadas} > max_candidatas_activas=${cfg.max_candidatas_activas}.` });
  }

  return { pass: errors.length === 0, aprobadas, errors };
}

if (process.argv[2] === "--self-test") {
  const casoA = {
    id_candidata: "UNI-001", nombre_funcion: "Autocompletado desde acta con deteccion de contradicciones",
    dolor_critico_id: "DOL-004", evidencia_fuente: ["Entrevista-PO-01", "Benchmark-X"],
    operador_creacion: "AUTOMATIZAR_DECISION", clasificacion_kano: "ATTRACTIVE",
    hipotesis_valor: "Si extraemos requisitos y alertamos contradicciones, reduciremos el tiempo en 60% medido por horas/sprint.",
    puntaje_impacto: 9, puntaje_confianza: 80, puntaje_viabilidad: 7, puntaje_compuesto: 50.4, estado_candidata: "APROBADA",
  };
  const casoB = {
    id_candidata: "UNI-002", nombre_funcion: "Pre-validacion offline de formularios criticos",
    dolor_critico_id: "DOL-009", evidencia_fuente: ["Log-Soporte-2026", "Entrevista-Campo-02"],
    operador_creacion: "ANTICIPAR_ERROR", clasificacion_kano: "ATTRACTIVE",
    hipotesis_valor: "Si validamos localmente antes de enviar, reduciremos perdida de datos a <1% medido por logs.",
    puntaje_impacto: 7, puntaje_confianza: 70, puntaje_viabilidad: 8, puntaje_compuesto: 39.2, estado_candidata: "APROBADA",
  };
  const casoC = {
    id_candidata: "UNI-003", nombre_funcion: "Super IA magica con blockchain",
    dolor_critico_id: "", evidencia_fuente: [],
    operador_creacion: "INNOVAR", clasificacion_kano: "MUST_BE",
    hipotesis_valor: "Hara el sistema mejor.",
    puntaje_impacto: 10, puntaje_confianza: 20, puntaje_viabilidad: 2, puntaje_compuesto: 4.0, estado_candidata: "APROBADA",
  };
  const rAB = validateUnicornio([casoA, casoB]);
  const rC = validateUnicornio([casoC]);
  console.log("Casos A+B:", { pass: rAB.pass, aprobadas: rAB.aprobadas, errors: rAB.errors.length });
  console.log("Caso C:", { pass: rC.pass, rules: [...new Set(rC.errors.map((e) => e.rule))], codes: [...new Set(rC.errors.map((e) => e.code))] });
  process.exit(rAB.pass && !rC.pass ? 0 : 1);
} else if (process.argv[2]) {
  const payload = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const res = validateUnicornio(payload);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
} else {
  console.error("Uso: node validate-unicornio.mjs <candidatas.json> | --self-test");
  process.exit(2);
}
