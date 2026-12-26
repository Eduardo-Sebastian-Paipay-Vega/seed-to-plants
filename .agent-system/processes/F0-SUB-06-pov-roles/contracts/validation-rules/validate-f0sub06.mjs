#!/usr/bin/env node
/**
 * validate-f0sub06.mjs — Validador determinista de FAS-006 (F0-SUB-06 POV - roles).
 *
 * Uso:
 *   node validate-f0sub06.mjs <ficha-pov.json>
 *   node validate-f0sub06.mjs --self-test
 */

import fs from "node:fs";

const ENUMS = {
  canal_principal: new Set(["web", "movil", "api", "presencial_asistido", "hibrido"]),
  frecuencia: new Set(["diaria_intensiva", "diaria", "semanal", "mensual", "eventual"]),
  dispositivo_predominante: new Set(["desktop", "mobile", "tablet", "mixto"]),
  tipo_nec: new Set(["explicita", "implicita", "regulatoria"]),
  estado_cobertura: new Set(["cubierta", "parcial", "brecha"]),
  evidencia_etiqueta: new Set(["[VERIFICADO]", "[ESTANDAR]", "[INFERIDO]", "[POR VERIFICAR]"]),
  criticidad: new Set(["alta", "media", "baja"]),
  impacto_esperado: new Set(["alto", "medio", "bajo"]),
  chequeo_wont_have: new Set(["limpio", "colision_exc"]),
  veredicto: new Set(["candidata_v4", "diferida_backlog", "rechazada_wont_have"]),
  severidad: new Set(["bloqueante", "alta", "media", "baja"]),
};

const VALID_REF_RE = /^(RF|CU)-[A-Z0-9]+-[0-9]{3}$/;

export function validatePovFicha(f, opts = {}) {
  const errors = [];
  const allowedRoles = opts.allowedRoles ? new Set(opts.allowedRoles) : null;
  const err = (rule, code, msg) => errors.push({ rule, code, msg });

  if (!/^POV-ROL-[0-9]{3}$/.test(f?.pov_id || "")) {
    err("R-02", "ERR_POV_ID", `pov_id inválido: "${f?.pov_id}" (esperado ^POV-ROL-[0-9]{3}$).`);
  }
  if (!f?.rol_id || (allowedRoles && !allowedRoles.has(f.rol_id))) {
    err("R-07", "ERR_UNKNOWN_ROLE", `rol_id "${f?.rol_id}" no existe en RL-actores-roles.yaml.`);
  }
  if (!Array.isArray(f?.stk_refs) || f.stk_refs.length < 1 || f.stk_refs.some((s) => !/^STK-[0-9]{3}$/.test(s))) {
    err("R-01", "ERR_MISSING_B1", "stk_refs debe tener >= 1 ID STK-NNN válido.");
  }
  const povLen = (f?.declaracion_pov || "").trim().length;
  if (povLen < 40 || povLen > 400) {
    err("R-02", "ERR_MISSING_B2", `declaracion_pov longitud=${povLen} (requerido 40..400).`);
  }

  const ctx = f?.contexto_operativo || {};
  if (!ENUMS.canal_principal.has(ctx.canal_principal) || !ENUMS.frecuencia.has(ctx.frecuencia_acceso) || !ENUMS.dispositivo_predominante.has(ctx.dispositivo_predominante)) {
    err("R-02", "ERR_CTX_ENUM", "contexto_operativo contiene enum inválido.");
  }

  if (!Array.isArray(f?.necesidades) || f.necesidades.length < 1 || f.necesidades.length > 20) {
    err("R-02", "ERR_EMPTY_NEEDS", "necesidades debe tener entre 1 y 20 elementos.");
  } else {
    for (const n of f.necesidades) {
      if (!/^NEC-[0-9]{3}$/.test(n.nec_id || "")) err("R-02", "ERR_NEC_ID", `nec_id inválido: ${n.nec_id}`);
      if (!ENUMS.tipo_nec.has(n.tipo) || !ENUMS.estado_cobertura.has(n.estado_cobertura) || !ENUMS.evidencia_etiqueta.has(n.evidencia_etiqueta)) {
        err("R-05", "ERR_NEC_ENUM", `necesidad ${n.nec_id} tiene enum o evidencia_etiqueta inválida.`);
      }
    }
  }

  if (!Array.isArray(f?.servicios_mas_usados) || f.servicios_mas_usados.length < 1 || f.servicios_mas_usados.length > 10) {
    err("R-03", "ERR_SERVICES_RANGE", "servicios_mas_usados debe tener entre 1 y 10 elementos.");
  } else {
    for (const s of f.servicios_mas_usados) {
      if (!VALID_REF_RE.test(s.cu_o_rf_ref || "")) {
        err("R-03", "ERR_INVALID_PKV3_REF", `cu_o_rf_ref inválido: "${s.cu_o_rf_ref}" (esperado RF-XXX-NNN o CU-XXX-NNN).`);
      }
      if (!ENUMS.frecuencia.has(s.frecuencia) || !ENUMS.criticidad.has(s.criticidad)) {
        err("R-03", "ERR_SERVICE_ENUM", `servicio ${s.cu_o_rf_ref} tiene enum inválido.`);
      }
    }
  }

  if (!Array.isArray(f?.propuestas_ampliacion) || f.propuestas_ampliacion.length > 5) {
    err("R-04", "ERR_PROP_RANGE", "propuestas_ampliacion debe tener entre 0 y 5 elementos.");
  } else {
    for (const p of f.propuestas_ampliacion) {
      if (!/^PROP-[0-9]{3}$/.test(p.prop_id || "")) err("R-04", "ERR_PROP_ID", `prop_id inválido: ${p.prop_id}`);
      if (!ENUMS.chequeo_wont_have.has(p.chequeo_wont_have) || !ENUMS.veredicto.has(p.veredicto)) {
        err("R-04", "ERR_PROP_ENUM", `propuesta ${p.prop_id} tiene enum inválido.`);
      }
      if (p.chequeo_wont_have === "colision_exc" && p.veredicto !== "rechazada_wont_have") {
        err("R-04", "ERR_WONT_HAVE_BREACH", `propuesta ${p.prop_id} colisiona con EXC-wont-have.yaml pero veredicto="${p.veredicto}".`);
      }
    }
  }

  const rbac = f?.auditoria_rbac_limites;
  if (!rbac || !Array.isArray(rbac.permisos_faltantes) || !Array.isArray(rbac.permisos_excesivos) || !Array.isArray(rbac.reglas_rn_en_friccion)) {
    err("R-02", "ERR_MISSING_RBAC_AUDIT", "auditoria_rbac_limites incompleto.");
  }

  if (!Array.isArray(f?.tensiones_inter_rol) || f.tensiones_inter_rol.length > 10) {
    err("R-08", "ERR_TENSION_RANGE", "tensiones_inter_rol inválido (>10).");
  } else {
    for (const t of f.tensiones_inter_rol) {
      if (!/^CONF-[0-9]{3}$/.test(t.conf_ref || "")) err("R-08", "ERR_CONF_ID", `conf_ref inválido: ${t.conf_ref}`);
      if (t.rol_contraparte === f.rol_id) err("R-08", "ERR_SELF_CONFLICT", `rol_contraparte no puede ser igual a rol_id (${f.rol_id}).`);
      if (!ENUMS.severidad.has(t.severidad)) err("R-08", "ERR_CONF_SEV", `severidad inválida: ${t.severidad}`);
    }
  }

  return { pass: errors.length === 0, errors };
}

if (process.argv[2] === "--self-test") {
  const allowedRoles = ["ROL-OPERADOR-CAJA", "ROL-AUDITOR-EXTERNO", "ROL-SUPERVISOR-FINANZAS"];
  const casoA = {
    pov_id: "POV-ROL-001", rol_id: "ROL-OPERADOR-CAJA", stk_refs: ["STK-003"],
    declaracion_pov: "Como Operador de Caja, busco registrar cobros y emitir comprobantes en menos de 3 pasos para evitar colas en ventanilla.",
    contexto_operativo: { canal_principal: "web", frecuencia_acceso: "diaria_intensiva", dispositivo_predominante: "desktop" },
    necesidades: [
      { nec_id: "NEC-001", descripcion: "Emitir comprobante electronico rapido por DNI/RUC.", tipo: "explicita", estado_cobertura: "cubierta", refs_pk_v3: ["RF-CAJ-001"], evidencia_etiqueta: "[VERIFICADO]" },
    ],
    servicios_mas_usados: [{ cu_o_rf_ref: "CU-CAJ-001", nombre_servicio: "Registrar cobro", frecuencia: "diaria_intensiva", criticidad: "alta", volumen_estimado: "80-150/dia [INFERIDO]", friccion_actual: "2 pantallas" }],
    propuestas_ampliacion: [{ prop_id: "PROP-001", titulo: "Cuadre parcial", problema_que_resuelve: "Evita desbalances", impacto_esperado: "alto", modulo_afectado: "MOD-CAJA", chequeo_wont_have: "limpio", veredicto: "candidata_v4" }],
    auditoria_rbac_limites: { permisos_faltantes: ["PERM-CAJ-VER-CUADRE-PARCIAL"], permisos_excesivos: [], reglas_rn_en_friccion: ["RN-CAJ-004"] },
    tensiones_inter_rol: [{ conf_ref: "CONF-001", rol_contraparte: "ROL-SUPERVISOR-FINANZAS", descripcion_choque: "Anular en 1 clic vs aprobacion", severidad: "alta" }],
  };
  const casoB = {
    pov_id: "POV-ROL-009", rol_id: "ROL-AUDITOR-EXTERNO", stk_refs: ["STK-014"],
    declaracion_pov: "Como Auditor Externo, busco descargar bitacoras inmutables de solo lectura para verificar cumplimiento normativo sin depender de TI.",
    contexto_operativo: { canal_principal: "web", frecuencia_acceso: "eventual", dispositivo_predominante: "desktop" },
    necesidades: [{ nec_id: "NEC-001", descripcion: "Exportar trazas de auditoria por fechas.", tipo: "regulatoria", estado_cobertura: "cubierta", refs_pk_v3: ["RF-AUD-002"], evidencia_etiqueta: "[VERIFICADO]" }],
    servicios_mas_usados: [{ cu_o_rf_ref: "RF-AUD-002", nombre_servicio: "Exportacion bitacora", frecuencia: "eventual", criticidad: "alta", volumen_estimado: "1-2/trimestre [INFERIDO]", friccion_actual: "Ninguna" }],
    propuestas_ampliacion: [],
    auditoria_rbac_limites: { permisos_faltantes: [], permisos_excesivos: [], reglas_rn_en_friccion: [] },
    tensiones_inter_rol: [],
  };
  const casoC = {
    pov_id: "POV-01", rol_id: "ROL-INVENTADO-VIP", stk_refs: [],
    declaracion_pov: "Quiere todo rapido.",
    contexto_operativo: { canal_principal: "web", frecuencia_acceso: "diaria", dispositivo_predominante: "mobile" },
    necesidades: [],
    servicios_mas_usados: [{ cu_o_rf_ref: "pantalla-inicio", nombre_servicio: "Ver inicio", frecuencia: "diaria", criticidad: "media", volumen_estimado: "mucho", friccion_actual: "lento" }],
    propuestas_ampliacion: [{ prop_id: "PROP-099", titulo: "Cripto", problema_que_resuelve: "Innovacion", impacto_esperado: "alto", modulo_afectado: "MOD-PAGOS", chequeo_wont_have: "colision_exc", veredicto: "candidata_v4" }],
    auditoria_rbac_limites: { permisos_faltantes: [], permisos_excesivos: [], reglas_rn_en_friccion: [] },
    tensiones_inter_rol: [],
  };
  const rA = validatePovFicha(casoA, { allowedRoles });
  const rB = validatePovFicha(casoB, { allowedRoles });
  const rC = validatePovFicha(casoC, { allowedRoles });
  console.log("Caso A:", { pass: rA.pass, errors: rA.errors.length });
  console.log("Caso B:", { pass: rB.pass, errors: rB.errors.length });
  console.log("Caso C:", { pass: rC.pass, rules: [...new Set(rC.errors.map((e) => e.rule))], codes: [...new Set(rC.errors.map((e) => e.code))] });
  process.exit(rA.pass && rB.pass && !rC.pass ? 0 : 1);
} else if (process.argv[2]) {
  const payload = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const res = validatePovFicha(payload);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.pass ? 0 : 1);
} else {
  console.error("Uso: node validate-f0sub06.mjs <ficha-pov.json> | --self-test");
  process.exit(2);
}
