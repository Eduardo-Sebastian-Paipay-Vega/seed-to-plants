#!/usr/bin/env node
/**
 * validate-doc001.mjs — Validador determinista de DOC-001 (Secciones 4.5, 5.1, 5.2, 5.3, 7.2, 7.3).
 *
 * Uso:
 *   node validate-doc001.mjs <registro-maestro.json>
 *   node validate-doc001.mjs --self-test
 */

import fs from "node:fs";

const ENUMS = {
  tipo_entidad: new Set(["persona_fisica", "grupo_homogeneo", "organizacion"]),
  ambito: new Set(["interno", "externo"]),
  rol_proyecto: new Set(["patrocinador", "cliente", "usuario_final", "regulador", "proveedor", "operador", "afectado"]),
  metodo_verificacion: new Set(["acta_firmada", "organigrama_oficial", "padron_censo", "entrevista_validada", "contrato_convenio", "norma_legal"]),
  estado_verificacion: new Set(["candidato", "verificado", "rechazado", "inactivo"]),
  cuadrante_mendelow: new Set(["gestionar_de_cerca", "mantener_satisfecho", "mantener_informado", "monitorear"]),
  categoria_beneficiario: new Set(["beneficiario_directo", "beneficiario_indirecto", "no_beneficiario"]),
};

const EXPECTED_MENDELOW = (p, i) =>
  p >= 3 && i >= 3 ? "gestionar_de_cerca" :
  p >= 3 && i < 3 ? "mantener_satisfecho" :
  p < 3 && i >= 3 ? "mantener_informado" : "monitorear";

export function validateRegistro(data, weights = { poder_influencia: 0.35, interes_impacto: 0.30, legitimidad: 0.20, urgencia: 0.15 }) {
  const errors = [];
  const warnings = [];
  const rm = data?.registro_maestro;
  if (!rm) return { pass: false, errors: [{ code: "ERR_MISSING_META", msg: "Falta objeto registro_maestro." }], warnings };

  for (const k of ["proyecto_id", "nombre_proyecto", "estandar_base", "fecha_corte"]) {
    if (!rm[k]) errors.push({ code: "ERR_MISSING_META", msg: `Falta campo obligatorio ${k}.` });
  }

  const wSum = Number((weights.poder_influencia + weights.interes_impacto + weights.legitimidad + weights.urgencia).toFixed(2));
  if (wSum !== 1.00) {
    errors.push({ code: "ERR_WEIGHTS_SUM", msg: `Suma de pesos de indice_prioridad = ${wSum} (DEBE ser 1.00).` });
  }

  const fichas = Array.isArray(rm.fichas_stakeholders) ? rm.fichas_stakeholders : [];
  const seenIds = new Set();
  let stkTot = 0, reachTot = 0, dirTot = 0, indTot = 0, activeCount = 0;

  for (const f of fichas) {
    const id = f.stakeholder_id || "(sin_id)";
    if (!/^STK-[0-9]{3,5}$/.test(id)) errors.push({ code: "ERR_DUP_ID", id, msg: `Formato stakeholder_id inválido: ${id}` });
    if (seenIds.has(id)) errors.push({ code: "ERR_DUP_ID", id, msg: `stakeholder_id duplicado: ${id}` });
    seenIds.add(id);

    const ide = f.identificacion || {};
    const ver = f.verificacion || {};
    const par = f.parametrizacion || {};
    const ben = f.beneficiario || {};
    const doc = f.documentacion || {};

    for (const k of ["tipo_entidad", "ambito", "rol_proyecto"]) {
      if (!ENUMS[k].has(ide[k])) errors.push({ code: "ERR_ENUM", id, msg: `${k} inválido: ${ide[k]}` });
    }
    if (!ENUMS.metodo_verificacion.has(ver.metodo_verificacion)) errors.push({ code: "ERR_ENUM", id, msg: `metodo_verificacion inválido` });
    if (!ENUMS.estado_verificacion.has(ver.estado_verificacion)) errors.push({ code: "ERR_ENUM", id, msg: `estado_verificacion inválido` });

    // R-01: verificado exige evidencia_ref no vacia
    if (ver.estado_verificacion === "verificado" && !String(ver.evidencia_ref || "").trim()) {
      errors.push({ code: "ERR_NO_EVIDENCE", id, rule: "R-01", msg: `estado_verificacion=verificado sin evidencia_ref.` });
    }

    // Likert 1..5
    const likerts = ["poder_influencia", "interes_impacto", "legitimidad", "urgencia"];
    let allLikertOk = true;
    for (const lk of likerts) {
      const v = par[lk];
      if (!Number.isInteger(v) || v < 1 || v > 5) {
        allLikertOk = false;
        errors.push({ code: "ERR_OUT_OF_RANGE", id, rule: "5.1", msg: `${lk}=${v} fuera de [1, 5].` });
      }
    }

    // R-04: Mendelow determinista
    if (Number.isInteger(par.poder_influencia) && Number.isInteger(par.interes_impacto)) {
      const expQ = EXPECTED_MENDELOW(par.poder_influencia, par.interes_impacto);
      if (par.cuadrante_mendelow !== expQ) {
        errors.push({ code: "ERR_MENDELOW", id, rule: "R-04", msg: `cuadrante_mendelow="${par.cuadrante_mendelow}" != esperado "${expQ}".` });
      }
    }

    // indice_prioridad
    if (allLikertOk && par.indice_prioridad !== undefined) {
      const expP = Number((
        weights.poder_influencia * par.poder_influencia +
        weights.interes_impacto * par.interes_impacto +
        weights.legitimidad * par.legitimidad +
        weights.urgencia * par.urgencia
      ).toFixed(2));
      if (Math.abs(par.indice_prioridad - expP) > 0.01) {
        errors.push({ code: "ERR_PRIORITY_CALC", id, msg: `indice_prioridad=${par.indice_prioridad} != esperado ${expP}.` });
      }
    }

    // Beneficiario y deduplicacion (R-02, R-03)
    if (!ENUMS.categoria_beneficiario.has(ben.categoria_beneficiario)) {
      errors.push({ code: "ERR_ENUM", id, msg: `categoria_beneficiario inválido: ${ben.categoria_beneficiario}` });
    }
    const solap = ben.factor_solapamiento_pct;
    if (typeof solap !== "number" || solap < 0 || solap > 100) {
      errors.push({ code: "ERR_OUT_OF_RANGE", id, rule: "5.1", msg: `factor_solapamiento_pct=${solap} fuera de [0, 100].` });
    } else if (Number.isInteger(ben.cantidad_personas_bruta) && ben.cantidad_personas_bruta >= 1) {
      const expNet = Math.round(ben.cantidad_personas_bruta * (1 - solap / 100));
      if (ben.cantidad_personas_neta !== expNet) {
        errors.push({ code: "ERR_OVERLAP_UNCHECKED", id, rule: "R-02", msg: `cantidad_personas_neta=${ben.cantidad_personas_neta} != ${expNet}.` });
      }
    }

    // R-07: documentacion minima y limite expectativas <= 10
    const expArr = Array.isArray(doc.expectativas_clave) ? doc.expectativas_clave : [];
    const criArr = Array.isArray(doc.criterios_exito) ? doc.criterios_exito : [];
    if (expArr.length < 1 || criArr.length < 1) {
      errors.push({ code: "ERR_INCOMPLETE_DOC", id, rule: "R-07", msg: `expectativas_clave o criterios_exito vacíos.` });
    }
    if (expArr.length > 10) {
      warnings.push({ code: "WARN_EXPECTATIVAS_MAX", id, rule: "5.1", msg: `expectativas_clave=${expArr.length} > 10 (consolidar).` });
    }

    // R-08: grupo_homogeneo > 500
    if (ide.tipo_entidad === "grupo_homogeneo" && ben.cantidad_personas_bruta > 500) {
      warnings.push({ code: "WARN_R08_REP", id, rule: "R-08", msg: `Grupo > 500 personas: designar representante verificado.` });
    }

    // Acumulacion solo para estado != inactivo / == verificado
    if (ver.estado_verificacion !== "inactivo") activeCount++;
    if (ver.estado_verificacion === "verificado") {
      stkTot++;
      const neta = Number.isInteger(ben.cantidad_personas_neta) ? ben.cantidad_personas_neta : 0;
      reachTot += neta;
      if (ben.categoria_beneficiario === "beneficiario_directo") dirTot += neta;
      if (ben.categoria_beneficiario === "beneficiario_indirecto") indTot += neta;
    }
  }

  const mc = rm.metricas_calculadas;
  if (mc) {
    const expBenTot = dirTot + indTot;
    const expRate = activeCount > 0 ? Number(((stkTot / activeCount) * 100).toFixed(2)) : 0;
    if (mc.stakeholders_totales !== stkTot) errors.push({ code: "ERR_UNVERIFIED_SUM", msg: `stakeholders_totales=${mc.stakeholders_totales} != ${stkTot}` });
    if (mc.personas_totales_alcance !== reachTot) errors.push({ code: "ERR_UNVERIFIED_SUM", msg: `personas_totales_alcance=${mc.personas_totales_alcance} != ${reachTot}` });
    if (mc.beneficiarios_directos !== dirTot) errors.push({ code: "ERR_UNVERIFIED_SUM", msg: `beneficiarios_directos=${mc.beneficiarios_directos} != ${dirTot}` });
    if (mc.beneficiarios_indirectos !== indTot) errors.push({ code: "ERR_UNVERIFIED_SUM", msg: `beneficiarios_indirectos=${mc.beneficiarios_indirectos} != ${indTot}` });
    if (mc.beneficiarios_totales !== expBenTot) errors.push({ code: "ERR_UNVERIFIED_SUM", msg: `beneficiarios_totales=${mc.beneficiarios_totales} != ${expBenTot}` });
    if (mc.tasa_verificacion_pct !== expRate) errors.push({ code: "ERR_UNVERIFIED_SUM", msg: `tasa_verificacion_pct=${mc.tasa_verificacion_pct} != ${expRate}` });
    if (expRate < 80.0 && activeCount > 0) warnings.push({ code: "WARN_PV02_RATE", msg: `tasa_verificacion_pct=${expRate}% < 80% (requiere aprobación del sponsor).` });
  }

  return { pass: errors.length === 0, errors, warnings, computed: { stkTot, reachTot, dirTot, indTot, benTot: dirTot + indTot } };
}

if (process.argv[2] === "--self-test") {
  const casoA = {
    registro_maestro: {
      proyecto_id: "PRJ-2026-EDU", nombre_proyecto: "Tramites", estandar_base: "PMBOK", fecha_corte: "2026-12-25",
      metricas_calculadas: { stakeholders_totales: 3, personas_totales_alcance: 1251, beneficiarios_directos: 1000, beneficiarios_indirectos: 250, beneficiarios_totales: 1250, tasa_verificacion_pct: 100 },
      fichas_stakeholders: [
        { stakeholder_id: "STK-001", identificacion: { nombre_canonico: "Dir", tipo_entidad: "persona_fisica", ambito: "interno", rol_proyecto: "patrocinador" }, verificacion: { metodo_verificacion: "acta_firmada", evidencia_ref: "ACTA-1", estado_verificacion: "verificado" }, parametrizacion: { poder_influencia: 5, interes_impacto: 5, legitimidad: 5, urgencia: 4, indice_prioridad: 4.85, cuadrante_mendelow: "gestionar_de_cerca" }, beneficiario: { categoria_beneficiario: "no_beneficiario", cantidad_personas_bruta: 1, factor_solapamiento_pct: 0, cantidad_personas_neta: 1 }, documentacion: { expectativas_clave: ["A"], criterios_exito: ["B"] } },
        { stakeholder_id: "STK-002", identificacion: { nombre_canonico: "Est", tipo_entidad: "grupo_homogeneo", ambito: "externo", rol_proyecto: "usuario_final" }, verificacion: { metodo_verificacion: "padron_censo", evidencia_ref: "PAD-1", estado_verificacion: "verificado" }, parametrizacion: { poder_influencia: 2, interes_impacto: 5, legitimidad: 5, urgencia: 4, indice_prioridad: 3.8, cuadrante_mendelow: "mantener_informado" }, beneficiario: { categoria_beneficiario: "beneficiario_directo", cantidad_personas_bruta: 1000, factor_solapamiento_pct: 0, cantidad_personas_neta: 1000 }, documentacion: { expectativas_clave: ["A"], criterios_exito: ["B"] } },
        { stakeholder_id: "STK-003", identificacion: { nombre_canonico: "Pad", tipo_entidad: "grupo_homogeneo", ambito: "externo", rol_proyecto: "afectado" }, verificacion: { metodo_verificacion: "padron_censo", evidencia_ref: "PAD-2", estado_verificacion: "verificado" }, parametrizacion: { poder_influencia: 2, interes_impacto: 3, legitimidad: 3, urgencia: 2, indice_prioridad: 2.5, cuadrante_mendelow: "mantener_informado" }, beneficiario: { categoria_beneficiario: "beneficiario_indirecto", cantidad_personas_bruta: 500, factor_solapamiento_pct: 50, cantidad_personas_neta: 250 }, documentacion: { expectativas_clave: ["A"], criterios_exito: ["B"] } },
      ],
    },
  };
  const casoC = {
    registro_maestro: {
      proyecto_id: "PRJ-BAD", nombre_proyecto: "Bad", estandar_base: "PMBOK", fecha_corte: "2026-12-25",
      metricas_calculadas: { stakeholders_totales: 1, personas_totales_alcance: 50000, beneficiarios_directos: 50000, beneficiarios_indirectos: 0, beneficiarios_totales: 50000, tasa_verificacion_pct: 100 },
      fichas_stakeholders: [
        { stakeholder_id: "STK-099", identificacion: { nombre_canonico: "Comunidad", tipo_entidad: "grupo_homogeneo", ambito: "externo", rol_proyecto: "afectado" }, verificacion: { metodo_verificacion: "entrevista_validada", evidencia_ref: "", estado_verificacion: "verificado" }, parametrizacion: { poder_influencia: 6, interes_impacto: 4, legitimidad: 3, urgencia: 2, cuadrante_mendelow: "monitorear" }, beneficiario: { categoria_beneficiario: "beneficiario_directo", cantidad_personas_bruta: 50000, factor_solapamiento_pct: 0, cantidad_personas_neta: 50000 }, documentacion: { expectativas_clave: [], criterios_exito: [] } },
      ],
    },
  };
  const resA = validateRegistro(casoA);
  const resC = validateRegistro(casoC);
  console.log("Caso A (debe pasar):", { pass: resA.pass, errors: resA.errors.length, warnings: resA.warnings.length });
  console.log("Caso C (debe rechazar):", { pass: resC.pass, codes: [...new Set(resC.errors.map((e) => e.code))] });
  process.exit(resA.pass && !resC.pass ? 0 : 1);
} else if (process.argv[2]) {
  const payload = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const res = validateRegistro(payload);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
} else {
  console.error("Uso: node validate-doc001.mjs <registro-maestro.json> | --self-test");
  process.exit(2);
}
