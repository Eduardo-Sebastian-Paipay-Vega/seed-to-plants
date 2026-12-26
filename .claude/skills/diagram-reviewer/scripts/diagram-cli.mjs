#!/usr/bin/env node
/**
 * diagram-reviewer CLI — Auditoría y etiquetado determinista de diagramas Draw.io / JSON.
 *
 * Uso:
 *   node diagram-cli.mjs inspect <archivo.json|.drawio> [--json]
 *   node diagram-cli.mjs tag <archivo.json|.drawio> [--prefix F0] [--out <salida>] [--matrix <matriz.md>]
 */

import fs from "node:fs";
import path from "node:path";

const TAG_RE = /^\[([A-Z0-9]+-[A-Z]{1,3}-\d{2,3})\]\s*/;

const GENERIC_LABELS = [
  /^vertical container$/i,
  /^horizontal container$/i,
  /^container$/i,
  /^swimlane$/i,
  /^bloque\s*\d*$/i,
  /^todo$/i,
  /^tbd$/i,
  /^sin t[ií]tulo$/i,
];

function decodeXml(str = "") {
  return str
    .replace(/&#10;/g, "\n")
    .replace(/&#13;/g, "\r")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

function encodeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "&#10;");
}

function getAttr(tag, name) {
  const m = tag.match(new RegExp(`\\b${name}="([^"]*)"`));
  return m ? decodeXml(m[1]) : "";
}

function setAttr(tag, name, value) {
  const enc = encodeXml(value);
  const re = new RegExp(`(\\b${name}=")([^"]*)(")`);
  if (re.test(tag)) {
    return tag.replace(re, `$1${enc}$3`);
  }
  return tag.replace(/\s*(\/?>)$/, ` ${name}="${enc}"$1`);
}

function parseMxCells(body) {
  const nodes = [];
  const edges = [];
  const cellRe = /<mxCell\b([^>]*?)(\/>|>[\s\S]*?<\/mxCell>)/g;
  let cm;
  while ((cm = cellRe.exec(body)) !== null) {
    const cellAttrs = cm[1];
    const cellId = getAttr(cellAttrs, "id");
    if (cellId === "0" || cellId === "1") continue;
    const parent = getAttr(cellAttrs, "parent") || "1";
    const style = getAttr(cellAttrs, "style");
    const value = getAttr(cellAttrs, "value");
    const isEdge = getAttr(cellAttrs, "edge") === "1";
    const isVertex = getAttr(cellAttrs, "vertex") === "1";

    if (isEdge) {
      edges.push({
        id: cellId,
        parent,
        source: getAttr(cellAttrs, "source"),
        target: getAttr(cellAttrs, "target"),
        label: value,
        style,
      });
    } else if (isVertex) {
      nodes.push({
        id: cellId,
        parent,
        label: value,
        style,
      });
    }
  }
  return { nodes, edges };
}

function parseDiagramFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const isJson = filePath.toLowerCase().endsWith(".json");
  let jsonObj = null;
  let xml = raw;

  if (isJson) {
    jsonObj = JSON.parse(raw);
    xml = jsonObj.data || "";
  }

  const diagrams = [];
  const diagRe = /<diagram\b([^>]*)>([\s\S]*?)<\/diagram>/g;
  let dm;
  while ((dm = diagRe.exec(xml)) !== null) {
    const attrs = dm[1];
    const body = dm[2];
    const id = getAttr(attrs, "id") || `page-${diagrams.length + 1}`;
    const name = getAttr(attrs, "name") || `Página-${diagrams.length + 1}`;
    const { nodes, edges } = parseMxCells(body);
    diagrams.push({ id, name, nodes, edges });
  }

  // Fallback: single-page Draw.io v33 export (<mxGraphModel> directo en data sin <diagram>)
  if (diagrams.length === 0 && /<mxGraphModel\b/.test(xml)) {
    const pageMeta = Array.isArray(jsonObj?.pages) && jsonObj.pages[0] ? jsonObj.pages[0] : {};
    const id = pageMeta.id || "page-1";
    const name = pageMeta.name || "Página-1";
    const { nodes, edges } = parseMxCells(xml);
    diagrams.push({ id, name, nodes, edges, singlePage: true });
  }

  // Fallback: JSON puro Draw.io v33 (solo pages[].cells[], sin string XML `data`)
  if (diagrams.length === 0 && Array.isArray(jsonObj?.pages)) {
    for (const p of jsonObj.pages) {
      const cells = Array.isArray(p.cells) ? p.cells : [];
      const nodes = cells
        .filter((c) => c.type === "node")
        .map((c) => ({ id: c.id, parent: c.parent || "1", label: c.label || "", style: "" }));
      const edges = cells
        .filter((c) => c.type === "edge")
        .map((c) => ({ id: c.id, parent: c.parent || "1", source: c.source || "", target: c.target || "", label: c.label || "", style: "" }));
      diagrams.push({ id: p.id || `page-${diagrams.length + 1}`, name: p.name || `Página-${diagrams.length + 1}`, nodes, edges, jsonOnly: true });
    }
  }

  return { isJson, jsonObj, xml, diagrams };
}

function classifyNode(node) {
  const s = (node.style || "").toLowerCase();
  const l = (node.label || "").replace(TAG_RE, "").trim().toLowerCase();

  if (s.includes("swimlane")) return "SUB";
  if (s.includes("rhombus") || /^g\d+\s*:/.test(l)) return "GAT";
  if (s.includes("shape=cloud") || /\bsubagente\b/.test(l) || /^op\s*-/.test(l)) return "AGT";
  if (s.includes("dashed=1") || /\b(bucle|loop)\b/.test(l)) return "LOP";
  if (s.includes("ellipse") && (s.includes("#82b366") || s.includes("#d5e8d4") || l === "idea" || l === "inicio")) return "INI";
  if (s.includes("ellipse") && (s.includes("#b85450") || s.includes("#f8cecc") || l.includes("creación") || l === "fin" || l === "cierre")) return "FIN";
  if (s.includes("shape=note") || /\.(md|csv|json|yaml|feature|sql|ts|mmd)\b/.test(l) || /^(pk\s*-|v\.\d|req\.\s*v)/.test(l)) return "ART";
  return "PRO";
}

function cleanOneLine(s = "") {
  return s.replace(/\s+/g, " ").trim();
}

function inspectDiagram(parsed) {
  const report = {
    pages: [],
    summary: { pages: parsed.diagrams.length, nodes: 0, edges: 0, findings: 0 },
  };

  for (const d of parsed.diagrams) {
    const nodeIds = new Set(d.nodes.map((n) => n.id));
    const touched = new Set();
    const labelCounts = new Map();
    const findings = [];

    if (d.nodes.length === 0 && d.edges.length === 0) {
      findings.push({ severity: "LOW", type: "empty_page", message: `La página "${d.name}" está vacía.` });
    }

    for (const e of d.edges) {
      if (!nodeIds.has(e.source) || !nodeIds.has(e.target)) {
        findings.push({
          severity: "HIGH",
          type: "dangling_edge",
          id: e.id,
          message: `Arista "${e.id}" tiene origen/destino inexistente (${e.source} → ${e.target}).`,
        });
      }
      if (e.source) touched.add(e.source);
      if (e.target) touched.add(e.target);
    }

    for (const n of d.nodes) {
      const bare = cleanOneLine(n.label.replace(TAG_RE, ""));
      const type = classifyNode(n);

      if (!bare) {
        findings.push({
          severity: "MEDIUM",
          type: "unlabeled_node",
          id: n.id,
          message: `Nodo "${n.id}" (${type}) no tiene etiqueta.`,
        });
      } else {
        if (GENERIC_LABELS.some((re) => re.test(bare))) {
          findings.push({
            severity: "MEDIUM",
            type: "generic_or_placeholder",
            id: n.id,
            message: `Nodo "${n.id}" usa nombre genérico o placeholder: "${bare}".`,
          });
        }
        const key = bare.toLowerCase();
        labelCounts.set(key, (labelCounts.get(key) || 0) + 1);
      }

      const isContainer = type === "SUB";
      const hasParentEdge = d.edges.some((e) => e.source === n.id || e.target === n.id);
      if (!isContainer && !hasParentEdge && d.nodes.length > 1) {
        findings.push({
          severity: "HIGH",
          type: "orphan_node",
          id: n.id,
          message: `Nodo "${n.id}" ("${bare || "sin etiqueta"}") no tiene aristas conectadas.`,
        });
      }
    }

    for (const [label, count] of labelCounts.entries()) {
      if (count > 1) {
        findings.push({
          severity: "LOW",
          type: "duplicate_label",
          message: `Etiqueta repetida ${count} veces en "${d.name}": "${label}".`,
        });
      }
    }

    report.summary.nodes += d.nodes.length;
    report.summary.edges += d.edges.length;
    report.summary.findings += findings.length;
    report.pages.push({
      id: d.id,
      name: d.name,
      nodes: d.nodes.length,
      edges: d.edges.length,
      findings,
    });
  }

  return report;
}

function tagDiagram(filePath, prefix, outPath, matrixPath) {
  const parsed = parseDiagramFile(filePath);
  const counters = new Map();
  const nextTag = (type) => {
    const n = (counters.get(type) || 0) + 1;
    counters.set(type, n);
    return `${prefix}-${type}-${String(n).padStart(2, "0")}`;
  };

  const tagByPageAndId = new Map(); // `${pageId}::${cellId}` -> tag
  const rowsNodes = [];
  const rowsEdges = [];

  for (const d of parsed.diagrams) {
    const nodeMap = new Map(d.nodes.map((n) => [n.id, n]));

    for (const n of d.nodes) {
      const existing = n.label.match(TAG_RE);
      const type = classifyNode(n);
      const tag = existing ? existing[1] : nextTag(type);
      const bare = cleanOneLine(n.label.replace(TAG_RE, ""));
      const newLabel = existing ? n.label : `[${tag}] ${n.label}`;

      tagByPageAndId.set(`${d.id}::${n.id}`, tag);
      const parentObj = nodeMap.get(n.parent);
      const parentLabel = parentObj ? cleanOneLine(parentObj.label.replace(TAG_RE, "")) : "raíz";
      const inEdges = d.edges.filter((e) => e.target === n.id).length;
      const outEdges = d.edges.filter((e) => e.source === n.id).length;

      rowsNodes.push({
        tag,
        page: d.name,
        id: n.id,
        type,
        parent: parentLabel || n.parent,
        name: bare || "(sin etiqueta)",
        inEdges,
        outEdges,
        newLabel,
      });
    }

    for (const e of d.edges) {
      const tag = nextTag("E");
      const srcTag = tagByPageAndId.get(`${d.id}::${e.source}`) || e.source;
      const tgtTag = tagByPageAndId.get(`${d.id}::${e.target}`) || e.target;
      rowsEdges.push({
        tag,
        page: d.name,
        id: e.id,
        source: srcTag,
        target: tgtTag,
        label: cleanOneLine(e.label) || "—",
      });
    }
  }

  // Rewrite XML cleanly using assigned labels
  const newLabelMap = new Map(rowsNodes.map((r) => [`${r.page}::${r.id}`, r.newLabel]));
  const isSinglePage = parsed.diagrams.length === 1 && parsed.diagrams[0].singlePage;
  const updatedXml = isSinglePage
    ? parsed.xml.replace(/<mxCell\b([^>]*?)(\/>|>)/g, (cellFull, cAttrs, close) => {
        const cellId = getAttr(cAttrs, "id");
        const key = `${parsed.diagrams[0].name}::${cellId}`;
        if (newLabelMap.has(key)) {
          return `<mxCell${setAttr(cAttrs, "value", newLabelMap.get(key))}${close}`;
        }
        return cellFull;
      })
    : parsed.xml.replace(
        /<diagram\b([^>]*)>([\s\S]*?)<\/diagram>/g,
        (full, dAttrs, body) => {
          const pageName = getAttr(dAttrs, "name");
          const updatedBody = body.replace(/<mxCell\b([^>]*?)(\/>|>)/g, (cellFull, cAttrs, close) => {
            const cellId = getAttr(cAttrs, "id");
            const key = `${pageName}::${cellId}`;
            if (newLabelMap.has(key)) {
              return `<mxCell${setAttr(cAttrs, "value", newLabelMap.get(key))}${close}`;
            }
            return cellFull;
          });
          return `<diagram${dAttrs}>${updatedBody}</diagram>`;
        }
      );

  if (outPath) {
    if (parsed.isJson && parsed.jsonObj) {
      const nextJson = structuredClone(parsed.jsonObj);
      if (parsed.xml) nextJson.data = updatedXml;
      if (Array.isArray(nextJson.pages)) {
        for (const p of nextJson.pages) {
          if (!Array.isArray(p.cells)) continue;
          for (const c of p.cells) {
            const key = `${p.name}::${c.id}`;
            if (c.type === "node" && newLabelMap.has(key)) {
              c.label = newLabelMap.get(key);
            }
          }
        }
      }
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, JSON.stringify(nextJson, null, 2) + "\n", "utf8");
    } else {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, updatedXml, "utf8");
    }
  }

  if (matrixPath) {
    const md = [];
    md.push(`# Matriz de Etiquetas y Mapeo — \`${path.basename(filePath)}\``);
    md.push("");
    md.push(`> **Prefijo:** \`${prefix}\` · **Nodos/contenedores etiquetados:** **${rowsNodes.length}** · **Aristas trazadas:** **${rowsEdges.length}**  `);
    md.push(`> Generado con \`/diagram-reviewer\` (\`scripts/diagram-cli.mjs\`). Completa la columna **Skill(s) / Subagente** para vincular cada parte con skills existentes o nuevos subagentes (\`/subagent-architect\`).`);
    md.push("");
    md.push("## 1. Inventario de Nodos y Contenedores");
    md.push("");
    md.push("| Etiqueta | Página | Tipo | Contenedor padre | Nombre | E/S | Skill(s) / Subagente | Estado |");
    md.push("| :--- | :--- | :---: | :--- | :--- | :---: | :--- | :---: |");
    for (const r of rowsNodes) {
      const safeName = r.name.replace(/\|/g, "\\|");
      const safeParent = r.parent.replace(/\|/g, "\\|");
      md.push(
        `| \`${r.tag}\` | ${r.page} | \`${r.type}\` | ${safeParent} | ${safeName} | ${r.inEdges}/${r.outEdges} | *(por asignar)* | ⏳ Pendiente |`
      );
    }
    md.push("");
    md.push("## 2. Inventario de Aristas / Flujo");
    md.push("");
    md.push("| Etiqueta | Página | Origen | Destino | Texto |");
    md.push("| :--- | :--- | :--- | :--- | :--- |");
    for (const e of rowsEdges) {
      md.push(`| \`${e.tag}\` | ${e.page} | \`${e.source}\` | \`${e.target}\` | ${e.label.replace(/\|/g, "\\|")} |`);
    }
    md.push("");
    fs.mkdirSync(path.dirname(matrixPath), { recursive: true });
    fs.writeFileSync(matrixPath, md.join("\n"), "utf8");
  }

  return { prefix, nodesTagged: rowsNodes.length, edgesIndexed: rowsEdges.length, outPath, matrixPath };
}

function getFlag(args, flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return fallback;
}

const [, , cmd, target, ...rest] = process.argv;

if (!cmd || !target || !["inspect", "tag"].includes(cmd)) {
  console.error("Uso:");
  console.error("  node diagram-cli.mjs inspect <archivo.json|.drawio> [--json]");
  console.error("  node diagram-cli.mjs tag <archivo.json|.drawio> [--prefix F0] [--out <salida>] [--matrix <matriz.md>]");
  process.exit(1);
}

if (!fs.existsSync(target)) {
  console.error(`No existe el archivo: ${target}`);
  process.exit(1);
}

if (cmd === "inspect") {
  const parsed = parseDiagramFile(target);
  const report = inspectDiagram(parsed);
  if (rest.includes("--json")) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Diagrama: ${target}`);
    console.log(`Resumen: ${report.summary.pages} páginas · ${report.summary.nodes} nodos · ${report.summary.edges} aristas · ${report.summary.findings} hallazgos`);
    for (const p of report.pages) {
      console.log(`\n[${p.name}] (${p.nodes} nodos, ${p.edges} aristas, ${p.findings.length} hallazgos)`);
      for (const f of p.findings) {
        console.log(`  - [${f.severity}] ${f.type}: ${f.message}`);
      }
    }
  }
} else if (cmd === "tag") {
  const prefix = (getFlag(rest, "--prefix", "D0") || "D0").toUpperCase();
  const outPath = getFlag(rest, "--out", target);
  const matrixPath = getFlag(rest, "--matrix", null);
  const result = tagDiagram(target, prefix, outPath, matrixPath);
  console.log(JSON.stringify(result, null, 2));
}
