#!/usr/bin/env node
/**
 * bseg_loop.mjs — Cola persistente del Flujo BSEG (Fase 0 + Fase 1).
 * Cero dependencias externas. Escritura atómica en CSV.
 *
 * Uso:
 *   node bseg_loop.mjs init --state _bseg/estado.csv
 *   node bseg_loop.mjs estado --state _bseg/estado.csv
 *   node bseg_loop.mjs siguiente --state _bseg/estado.csv
 *   node bseg_loop.mjs reanudar --state _bseg/estado.csv
 *   node bseg_loop.mjs actualizar --state _bseg/estado.csv --id F0-G0 --status APROBADO [--nota "..."]
 *   node bseg_loop.mjs --self-test
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const BSEG_STAGES = [
  ["F0-G0", "FASE_0", "f0-inicial"],
  ["F0-F1a", "FASE_0", "dds-dag-bootstrap"],
  ["F0-F1b", "FASE_0", "f0-investigacion-evidencia"],
  ["F0-G1", "FASE_0", "f0-unificacion-req-v1"],
  ["F0-G2", "FASE_0", "f0-benchmark-req-v2"],
  ["F0-F5", "FASE_0", "f0-normalizacion-pk-v3"],
  ["F0-DOC002", "FASE_0", "f0-stakeholders-doc001"],
  ["F0-FAS006", "FASE_0", "f0-pov-roles"],
  ["F0-G3", "FASE_0", "f0-auditoria-necesidades-pk-v4"],
  ["F0-F8", "FASE_0", "f0-proceso-unicornio"],
  ["F0-G4", "FASE_0", "f0-auditoria-incoherencias"],
  ["F0-FIN", "FASE_0", "f0-cierre-documental"],
  ["F1-GATE00", "FASE_1", "f1-gate0-auditor"],
  ["F1-PRO01", "FASE_1", "rf-descomposicion-atomica"],
  ["F1-SUB02-RF", "FASE_1", "ers-loop-y-empaquetado"],
  ["F1-SUB02-CU", "FASE_1", "cu-modularizacion-rf"],
  ["F1-PRO06", "FASE_1", "f1pro06-estandar-alineacion-rf-cu"],
  ["F1-SUB03-EXIT", "FASE_1", "f1-pro09-arquitectura"],
];

const VALID_STATUS = new Set(["PENDIENTE", "EN_CURSO", "APROBADO", "BLOQUEADO", "ESCALADO"]);
const TERMINAL = new Set(["APROBADO", "ESCALADO"]);

function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function readRows(statePath) {
  const lines = fs.readFileSync(statePath, "utf8").trim().split(/\r?\n/);
  return lines.slice(1).map((line) => {
    const parts = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || [];
    const cols = parts.slice(0, 5).map((p) => {
      const clean = p.replace(/,$/, "");
      return clean.startsWith('"') && clean.endsWith('"') ? clean.slice(1, -1).replace(/""/g, '"') : clean;
    });
    return { id: cols[0], phase: cols[1], skill: cols[2], status: cols[3], nota: cols[4] || "" };
  });
}

function writeRowsAtomic(statePath, rows) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const header = "id,phase,skill,status,nota";
  const body = rows.map((r) => [r.id, r.phase, r.skill, r.status, r.nota].map(csvEscape).join(","));
  const tmp = `${statePath}.tmp`;
  fs.writeFileSync(tmp, `${header}\n${body.join("\n")}\n`, "utf8");
  fs.renameSync(tmp, statePath);
}

export function initState(statePath) {
  if (fs.existsSync(statePath)) throw new Error(`ERR_STATE_EXISTS: ${statePath} ya existe.`);
  const rows = BSEG_STAGES.map(([id, phase, skill]) => ({ id, phase, skill, status: "PENDIENTE", nota: "" }));
  writeRowsAtomic(statePath, rows);
  return { ok: true, statePath, total: rows.length };
}

export function getSummary(rows) {
  const conteo = {};
  for (const r of rows) conteo[r.status] = (conteo[r.status] || 0) + 1;
  const noTerminales = rows.filter((r) => !TERMINAL.has(r.status)).length;
  return { conteo, total: rows.length, no_terminales: noTerminales, loop: noTerminales === 0 ? "TERMINADO" : "EN_PROGRESO" };
}

export function getNextStage(rows) {
  return rows.find((r) => r.status === "EN_CURSO") || rows.find((r) => r.status === "PENDIENTE") || null;
}

export function updateStage(statePath, id, status, nota = "") {
  if (!VALID_STATUS.has(status)) throw new Error(`ERR_INVALID_STATUS: ${status}`);
  const rows = readRows(statePath);
  const row = rows.find((r) => r.id === id);
  if (!row) throw new Error(`ERR_UNKNOWN_STAGE: ${id}`);
  row.status = status;
  if (nota) row.nota = nota;
  writeRowsAtomic(statePath, rows);
  return getSummary(rows);
}

function getFlag(args, flag, fallback = "") {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
}

function runSelfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bseg-loop-"));
  const st = path.join(dir, "estado.csv");
  try {
    initState(st);
    const s0 = getSummary(readRows(st));
    updateStage(st, "F0-G0", "APROBADO", "ok");
    updateStage(st, "F0-F1a", "EN_CURSO");
    const next = getNextStage(readRows(st));
    let refusedOverwrite = false;
    try { initState(st); } catch { refusedOverwrite = true; }
    const rows = readRows(st);
    for (const r of rows) updateStage(st, r.id, "APROBADO");
    const sEnd = getSummary(readRows(st));
    console.log("Self-test bseg_loop:", {
      initial: s0.loop,
      resumedAt: next?.id,
      refusedOverwrite,
      finalLoop: sEnd.loop,
      total: sEnd.total,
    });
    process.exit(s0.loop === "EN_PROGRESO" && next?.id === "F0-F1a" && refusedOverwrite && sEnd.loop === "TERMINADO" ? 0 : 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
if (args[0] === "--self-test") {
  runSelfTest();
} else {
  const cmd = args[0];
  const statePath = getFlag(args, "--state", "_bseg/estado.csv");
  if (cmd === "init") {
    console.log(JSON.stringify(initState(statePath)));
  } else if (cmd === "estado") {
    console.log(JSON.stringify(getSummary(readRows(statePath))));
  } else if (cmd === "siguiente" || cmd === "reanudar") {
    console.log(JSON.stringify(getNextStage(readRows(statePath)) || { loop: "TERMINADO" }));
  } else if (cmd === "actualizar") {
    const id = getFlag(args, "--id");
    const status = getFlag(args, "--status");
    const nota = getFlag(args, "--nota", "");
    console.log(JSON.stringify(updateStage(statePath, id, status, nota)));
  } else {
    console.error("Uso: node bseg_loop.mjs init|estado|siguiente|reanudar|actualizar --state <csv> | --self-test");
    process.exit(2);
  }
}
