#!/usr/bin/env node
/**
 * dds-skill-auditor CLI — Audita skills del repositorio bajo la rúbrica DDS
 * (7 tipos de artefactos formales + 5 mecanismos anti-alucinación + E/S natural).
 *
 * Uso:
 *   node audit-skills.mjs <skill1> [skill2...] [--json]
 *   node audit-skills.mjs --all [--json]
 */

import fs from "node:fs";
import path from "node:path";

const SKILLS_DIR = path.resolve(".claude", "skills");

function readTreeText(dir) {
  const parts = [];
  if (!fs.existsSync(dir)) return "";
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      parts.push(readTreeText(full));
    } else if (/\.(md|yaml|yml|json|mjs|js)$/i.test(entry.name)) {
      parts.push(fs.readFileSync(full, "utf8"));
    }
  }
  return parts.join("\n");
}

function auditSkill(skillName) {
  const dir = path.join(SKILLS_DIR, skillName);
  const skillFile = path.join(dir, "SKILL.md");
  if (!fs.existsSync(skillFile)) {
    return { skill: skillName, score: 0, verdict: "MISSING", findings: [{ code: "DDS-AUD-01", severity: "HIGH", msg: "Falta SKILL.md" }] };
  }

  const raw = fs.readFileSync(skillFile, "utf8");
  const fullText = readTreeText(dir);
  const lines = raw.split(/\r?\n/).length;
  const findings = [];
  let score = 100;

  const pen = (code, severity, pts, msg) => {
    score = Math.max(0, score - pts);
    findings.push({ code, severity, msg });
  };

  // DDS-AUD-01: Frontmatter válido (compatible con verify-toolkit.mjs)
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = fmMatch ? fmMatch[1] : "";
  const nameVal = (fm.match(/^name:\s*(.+)$/m) || [])[1]?.trim() || "";
  const descVal = (fm.match(/^description:\s*(.+)$/m) || [])[1]?.trim() || "";
  if (nameVal !== skillName || descVal.length < 20 || descVal === ">-" || descVal === "|") {
    pen("DDS-AUD-01", "HIGH", 25, `Frontmatter inválido (name="${nameVal}", descLen=${descVal.length}; usar description en 1 línea).`);
  }

  // DDS-AUD-02: Contrato Entrada -> Salida explícito
  const hasIO = /(entrada|insumo|input)/i.test(raw) && /(salida|output|entregable|genera)/i.test(raw);
  const hasPaths = /(docs\/|`[a-z0-9_./-]+\.(md|yaml|yml|json|csv|feature|sql|ts)`)/i.test(raw);
  if (!hasIO || !hasPaths) {
    pen("DDS-AUD-02", "HIGH", 20, "Falta contrato explícito de rutas de Entrada → Salida.");
  }

  // DDS-AUD-03: Formatos formales vs solo .md narrativo
  const hasFormal = /(yaml|json schema|openapi|graphql|sql ddl|prisma|typescript|zod|gherkin|\.feature|mermaid|plantuml|\.csv|\.json)/i.test(fullText);
  if (!hasFormal) {
    pen("DDS-AUD-03", "HIGH", 20, "Solo menciona prosa .md; falta formato formal legible por máquina (YAML/JSON Schema/OpenAPI/SQL/TS/.feature/CSV/Mermaid).");
  }

  // DDS-AUD-04: 5 mecanismos anti-alucinación
  const mechanisms = [
    ["frontmatter YAML", /frontmatter|dependencias/i.test(fullText)],
    ["RFC 2119 (DEBE/NO DEBE)", /\b(DEBE|NO DEBE|DEBERÍA)\b/.test(fullText)],
    ["Tabla de Ambigüedad Cero", /ambig[üu]edad cero/i.test(fullText)],
    ["Trío de ejemplos (válido/borde/inválido)", /v[áa]lido/i.test(fullText) && /borde/i.test(fullText) && /inv[áa]lido/i.test(fullText)],
    ["Checklist binario (CHK-XX o [ ])", /(CHK-\d+|-\s*\[\s*\])/.test(fullText)],
  ];
  const missingMech = mechanisms.filter(([, ok]) => !ok).map(([label]) => label);
  if (missingMech.length >= 2) {
    pen("DDS-AUD-04", "MEDIUM", 12, `Faltan mecanismos anti-alucinación: ${missingMech.join(", ")}.`);
  } else if (missingMech.length === 1) {
    pen("DDS-AUD-04", "LOW", 5, `Falta 1 mecanismo anti-alucinación: ${missingMech[0]}.`);
  }

  // DDS-AUD-05: Memoria / continuidad multi-sesión
  const hasMemory = /(handoff\.yaml|agents\.md|claude\.md|adr|estado|madurez|decisiones|loop-state\.json)/i.test(fullText);
  if (!hasMemory) {
    pen("DDS-AUD-05", "MEDIUM", 8, "No declara mecanismo de memoria o continuidad multi-sesión (handoff.yaml, ADR o archivo de estado).");
  }

  // DDS-AUD-06: Progressive disclosure
  const hasRefs = fs.existsSync(path.join(dir, "references")) || fs.existsSync(path.join(dir, "scripts"));
  if (lines > 180 && !hasRefs) {
    pen("DDS-AUD-06", "LOW", 5, `SKILL.md tiene ${lines} líneas sin references/ ni scripts/.`);
  }

  // DDS-AUD-07: Handoff / encadenamiento
  const hasHandoff = /(handoff|siguiente paso|alimenta|puente|equivalente|conectad)/i.test(raw);
  if (!hasHandoff) {
    pen("DDS-AUD-07", "MEDIUM", 8, "No declara explícitamente hacia qué skill/etapa entrega su salida.");
  }

  // DDS-AUD-08: Matrices estructuradas para volumen
  const handlesVolume = /(50\+|requisitos|inventario|matriz|glosario|trazabilidad|evidencia)/i.test(raw);
  const usesStructuredMatrix = /(\.csv|\.yaml|\.yml|\.json)/i.test(fullText);
  if (handlesVolume && !usesStructuredMatrix) {
    pen("DDS-AUD-08", "MEDIUM", 10, "Maneja volumen/matrices sin anexo estructurado (.csv / .yaml / .json).");
  }

  const hasHigh = findings.some((f) => f.severity === "HIGH");
  const verdict = score >= 85 && !hasHigh ? "✅ APTO DDS" : score >= 60 ? "🟡 MEJORAR ARTEFACTOS" : "🔴 REDISEÑAR CONTRATO";

  return {
    skill: skillName,
    lines,
    score,
    verdict,
    artifactsDetected: [...new Set((fullText.match(/\b(YAML|JSON Schema|OpenAPI|SQL DDL|Prisma|TypeScript|Zod|Gherkin|Mermaid|PlantUML|CSV|handoff\.yaml|ADR)\b/gi) || []).map((x) => x.toLowerCase()))],
    findings,
  };
}

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const targets = args.includes("--all")
  ? fs.readdirSync(SKILLS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
  : args.filter((a) => !a.startsWith("--"));

if (targets.length === 0) {
  console.error("Uso: node audit-skills.mjs <skill1> [skill2...] [--json] | --all [--json]");
  process.exit(1);
}

const results = targets.map(auditSkill);
if (asJson) {
  console.log(JSON.stringify(results, null, 2));
} else {
  for (const r of results) {
    console.log(`\n${r.verdict}  ${r.skill}  (score: ${r.score}/100 · ${r.lines} líneas)`);
    console.log(`  Artefactos detectados: ${r.artifactsDetected.join(", ") || "ninguno"}`);
    for (const f of r.findings) {
      console.log(`  - [${f.severity}] ${f.code}: ${f.msg}`);
    }
  }
}
