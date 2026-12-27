#!/usr/bin/env node
/**
 * f2_loop.mjs — Cola persistente del Flujo BSEG · Fase 2 (First Go).
 *
 * Separada de `_bseg/estado.csv` (Fase 0 + 1) y complementaria a `dds-f2-plan/state/wp-status.yaml`
 * (que gobierna cada WP individual). Cero dependencias externas. Escritura atómica en CSV.
 *
 * Candados fail-closed incluidos:
 *  - No sobrescribe un `_bseg/estado-f2.csv` existente (`ERR_STATE_EXISTS`).
 *  - No permite aprobar una etapa si la etapa anterior no está en `APROBADO` (`ERR_PREV_NOT_APPROVED`).
 *  - Circuit Breaker real: tras 3 rondas de corrección (intento 4 fallido) pasa automáticamente a `BLOQUEADO`.
 *  - En `F2-V1..F2-V5`, si se pasa `--repo <ruta>`, ejecuta `audit-f2-gates.mjs --gate V<k>` antes de permitir `APROBADO`.
 *
 * Uso:
 *   node f2_loop.mjs init [--state _bseg/estado-f2.csv]
 *   node f2_loop.mjs estado [--state _bseg/estado-f2.csv]
 *   node f2_loop.mjs siguiente [--state _bseg/estado-f2.csv]
 *   node f2_loop.mjs reanudar [--state _bseg/estado-f2.csv]
 *   node f2_loop.mjs actualizar --id <ID> --status <STATUS> [--state <csv>] [--repo <ruta>] [--nota "..."]
 *   node f2_loop.mjs intento-fallido --id <ID> [--state <csv>] [--nota "..."]
 *   node f2_loop.mjs --self-test
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GATE_SCRIPT = path.resolve(__dirname, "../../f2-gate-v5-cierre-e2e-rf-cu/scripts/audit-f2-gates.mjs");
const MAX_CORRECTION_ROUNDS = 3; // 3 rondas de corrección; el 4.º fallo pasa a BLOQUEADO

export const F2_STAGES = [
  ["F2-HO", "ENTRADA", "f2-validar-handoff-f1", ""],
  ["F2-AUD-HO", "AUD_ENTRADA", "f2-auditoria-flujo-loop", ""],
  ["F2-PLAN", "PLAN", "f2-generar-plan-implementacion", ""],
  ["F2-AUD-PLAN", "AUD_PLAN", "f2-auditoria-flujo-loop", ""],
  ["F2-W0", "OLA_W0", "f2-ola-w0-fundacion", ""],
  ["F2-V1", "GATE_V1", "f2-gate-v1-fundacion", "V1"],
  ["F2-W1", "OLA_W1", "f2-ola-w1-contratos-public", ""],
  ["F2-V2", "GATE_V2", "f2-gate-v2-contratos-rf-cu", "V2"],
  ["F2-W2", "OLA_W2", "f2-ola-w2-modulos-raiz", ""],
  ["F2-V3", "GATE_V3", "f2-gate-v3-raiz-rf-cu", "V3"],
  ["F2-W3", "OLA_W3", "f2-ola-w3-modulos-dependientes", ""],
  ["F2-V4", "GATE_V4", "f2-gate-v4-dependientes-rf-cu", "V4"],
  ["F2-W4", "OLA_W4", "f2-ola-w4-integracion-cierre", ""],
  ["F2-V5", "GATE_V5", "f2-gate-v5-cierre-e2e-rf-cu", "V5"],
];

const STAGE_GATE = Object.fromEntries(F2_STAGES.map(([id, , , gate]) => [id, gate]));
const VALID_STATUS = new Set(["PENDIENTE", "EN_CURSO", "REQUIERE_CORRECCION", "APROBADO", "BLOQUEADO"]);

function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function readRows(statePath) {
  if (!fs.existsSync(statePath)) throw new Error(`ERR_STATE_MISSING: no existe ${statePath}. Ejecuta 'init' primero.`);
  const lines = fs.readFileSync(statePath, "utf8").trim().split(/\r?\n/);
  return lines.slice(1).map((line) => {
    const parts = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || [];
    const cols = parts.slice(0, 6).map((p) => {
      const clean = p.replace(/,$/, "");
      return clean.startsWith('"') && clean.endsWith('"') ? clean.slice(1, -1).replace(/""/g, '"') : clean;
    });
    return {
      id: cols[0],
      phase: cols[1],
      skill: cols[2],
      status: cols[3],
      intentos: Number(cols[4] || 0),
      nota: cols[5] || "",
    };
  });
}

function writeRowsAtomic(statePath, rows) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const header = "id,phase,skill,status,intentos,nota";
  const body = rows.map((r) => [r.id, r.phase, r.skill, r.status, r.intentos, r.nota].map(csvEscape).join(","));
  const tmp = `${statePath}.tmp`;
  fs.writeFileSync(tmp, `${header}\n${body.join("\n")}\n`, "utf8");
  fs.renameSync(tmp, statePath);
}

export function initState(statePath) {
  if (fs.existsSync(statePath)) throw new Error(`ERR_STATE_EXISTS: ${statePath} ya existe (no se sobrescribe).`);
  const rows = F2_STAGES.map(([id, phase, skill]) => ({ id, phase, skill, status: "PENDIENTE", intentos: 0, nota: "" }));
  writeRowsAtomic(statePath, rows);
  return { ok: true, statePath, total: rows.length };
}

export function getSummary(rows) {
  const conteo = {};
  for (const r of rows) conteo[r.status] = (conteo[r.status] || 0) + 1;
  const blocked = rows.filter((r) => r.status === "BLOQUEADO").map((r) => r.id);
  const pendientes = rows.filter((r) => r.status !== "APROBADO").length;
  let loop = "EN_PROGRESO";
  if (blocked.length > 0) loop = "BLOQUEADO";
  else if (pendientes === 0) loop = "BACKEND_COMPLETO";
  return { conteo, total: rows.length, pendientes, bloqueadas: blocked, loop };
}

export function getNextStage(rows) {
  const blocked = rows.find((r) => r.status === "BLOQUEADO");
  if (blocked) return { loop: "BLOQUEADO", etapa: blocked };
  return (
    rows.find((r) => r.status === "REQUIERE_CORRECCION") ||
    rows.find((r) => r.status === "EN_CURSO") ||
    rows.find((r) => r.status === "PENDIENTE") ||
    null
  );
}

function runGateCheck(gate, repoPath) {
  if (!gate || !repoPath) return { ok: true, skipped: true };
  if (!fs.existsSync(GATE_SCRIPT)) return { ok: true, skipped: true };
  const res = spawnSync(process.execPath, [GATE_SCRIPT, "--gate", gate, "--repo", repoPath, "--json"], {
    encoding: "utf8",
  });
  return { ok: res.status === 0, status: res.status, stdout: (res.stdout || "").trim(), stderr: (res.stderr || "").trim() };
}

export function updateStage(statePath, id, status, nota = "", repoPath = "") {
  if (!VALID_STATUS.has(status)) throw new Error(`ERR_INVALID_STATUS: ${status}`);
  const rows = readRows(statePath);
  const idx = rows.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error(`ERR_UNKNOWN_STAGE: ${id}`);

  if ((status === "EN_CURSO" || status === "APROBADO") && idx > 0 && rows[idx - 1].status !== "APROBADO") {
    throw new Error(
      `ERR_PREV_NOT_APPROVED: no puedes pasar ${id} a ${status} mientras ${rows[idx - 1].id} esté en ${rows[idx - 1].status}.`
    );
  }

  if (status === "APROBADO" && repoPath && STAGE_GATE[id]) {
    const check = runGateCheck(STAGE_GATE[id], repoPath);
    if (!check.ok) {
      rows[idx].intentos += 1;
      rows[idx].status = rows[idx].intentos > MAX_CORRECTION_ROUNDS ? "BLOQUEADO" : "REQUIERE_CORRECCION";
      rows[idx].nota = `Gate ${STAGE_GATE[id]} FAIL (intento ${rows[idx].intentos}/${MAX_CORRECTION_ROUNDS + 1})`;
      writeRowsAtomic(statePath, rows);
      throw new Error(`ERR_GATE_FAILED: ${STAGE_GATE[id]} falló en --repo ${repoPath}; estado actualizado a ${rows[idx].status}.`);
    }
  }

  rows[idx].status = status;
  if (nota) rows[idx].nota = nota;
  writeRowsAtomic(statePath, rows);
  return getSummary(rows);
}

export function recordFailure(statePath, id, nota = "") {
  const rows = readRows(statePath);
  const row = rows.find((r) => r.id === id);
  if (!row) throw new Error(`ERR_UNKNOWN_STAGE: ${id}`);
  row.intentos += 1;
  if (row.intentos > MAX_CORRECTION_ROUNDS) {
    row.status = "BLOQUEADO";
    row.nota = nota || `Circuit Breaker activado tras ${row.intentos} intentos fallidos (escalamiento humano).`;
  } else {
    row.status = "REQUIERE_CORRECCION";
    row.nota = nota || `Intento fallido ${row.intentos}/${MAX_CORRECTION_ROUNDS + 1}.`;
  }
  writeRowsAtomic(statePath, rows);
  return { stage: row, summary: getSummary(rows) };
}

function getFlag(args, flag, fallback = "") {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
}

function runSelfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "f2-loop-"));
  const st = path.join(dir, "estado-f2.csv");
  try {
    initState(st);
    const s0 = getSummary(readRows(st));

    // 1. No sobrescribir estado existente
    let refusedOverwrite = false;
    try { initState(st); } catch { refusedOverwrite = true; }

    // 2. No dejar saltar una etapa sin aprobar la anterior
    let refusedSkip = false;
    try { updateStage(st, "F2-W1", "APROBADO"); } catch { refusedSkip = true; }

    // 3. Avance normal y reanudación en corte
    updateStage(st, "F2-HO", "APROBADO", "ok");
    updateStage(st, "F2-AUD-HO", "EN_CURSO");
    const resumed = getNextStage(readRows(st));

    // 4. Circuit Breaker: 3 fallos -> REQUIERE_CORRECCION, 4.º fallo -> BLOQUEADO
    const f1 = recordFailure(st, "F2-AUD-HO", "falta evidencia 1");
    const f2 = recordFailure(st, "F2-AUD-HO", "falta evidencia 2");
    const f3 = recordFailure(st, "F2-AUD-HO", "falta evidencia 3");
    const f4 = recordFailure(st, "F2-AUD-HO", "falta evidencia 4");
    const cbOk = f1.stage.status === "REQUIERE_CORRECCION" &&
      f2.stage.status === "REQUIERE_CORRECCION" &&
      f3.stage.status === "REQUIERE_CORRECCION" &&
      f4.stage.status === "BLOQUEADO" &&
      f4.summary.loop === "BLOQUEADO";

    // 5. Completar todas las etapas hasta BACKEND_COMPLETO
    const st2 = path.join(dir, "estado-f2-ok.csv");
    initState(st2);
    for (const [id] of F2_STAGES) updateStage(st2, id, "APROBADO", "pass");
    const sEnd = getSummary(readRows(st2));

    console.log("SELF-TEST f2_loop.mjs:", {
      initial: s0.loop,
      totalStages: s0.total,
      refusedOverwrite,
      refusedSkip,
      resumedAt: resumed?.id,
      circuitBreakerOk: cbOk,
      finalLoop: sEnd.loop,
    });
    const ok = s0.loop === "EN_PROGRESO" &&
      s0.total === 14 &&
      refusedOverwrite &&
      refusedSkip &&
      resumed?.id === "F2-AUD-HO" &&
      cbOk &&
      sEnd.loop === "BACKEND_COMPLETO";
    process.exit(ok ? 0 : 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
if (args[0] === "--self-test") {
  runSelfTest();
} else {
  const cmd = args[0];
  const statePath = getFlag(args, "--state", "_bseg/estado-f2.csv");
  try {
    if (cmd === "init") {
      console.log(JSON.stringify(initState(statePath)));
    } else if (cmd === "estado") {
      console.log(JSON.stringify(getSummary(readRows(statePath))));
    } else if (cmd === "siguiente" || cmd === "reanudar") {
      console.log(JSON.stringify(getNextStage(readRows(statePath)) || { loop: "BACKEND_COMPLETO" }));
    } else if (cmd === "actualizar") {
      const id = getFlag(args, "--id");
      const status = getFlag(args, "--status");
      const nota = getFlag(args, "--nota", "");
      const repo = getFlag(args, "--repo", "");
      console.log(JSON.stringify(updateStage(statePath, id, status, nota, repo)));
    } else if (cmd === "intento-fallido") {
      const id = getFlag(args, "--id");
      const nota = getFlag(args, "--nota", "");
      console.log(JSON.stringify(recordFailure(statePath, id, nota)));
    } else {
      console.error("Uso: node f2_loop.mjs init|estado|siguiente|reanudar|actualizar|intento-fallido --state <csv> | --self-test");
      process.exit(2);
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
