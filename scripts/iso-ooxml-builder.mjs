import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { parseYamlFrontmatter } from './iso-referential-validator.mjs';

const CRC_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    tbl[n] = c >>> 0;
  }
  return tbl;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBuffer(fileMap) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const [name, rawVal] of Object.entries(fileMap)) {
    const data = Buffer.isBuffer(rawVal) ? rawVal : Buffer.from(String(rawVal), 'utf8');
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const compressed = zlib.deflateRawSync(data, { level: 6 });

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(8, 8);
    lh.writeUInt16LE(0, 10);
    lh.writeUInt16LE(0, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(compressed.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);

    localChunks.push(lh, nameBuf, compressed);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(8, 10);
    ch.writeUInt16LE(0, 12);
    ch.writeUInt16LE(0, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(compressed.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(offset, 42);

    centralChunks.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  const count = Object.keys(fileMap).length;
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(count, 8);
  eocd.writeUInt16LE(count, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralBuf, eocd]);
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

// Fuente bitmap compacta 5x7 para renderizador PNG nativo (sin dependencias)
const FONT_5X7 = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1c, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1c],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x12, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  0: [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  1: [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  2: [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  3: [0x1e, 0x01, 0x01, 0x0e, 0x01, 0x01, 0x1e],
  4: [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  5: [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  6: [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  7: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  8: [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  9: [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  '-': [0x00, 0x00, 0x00, 0x1f, 0x00, 0x00, 0x00],
  ' ': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
  ':': [0x00, 0x04, 0x04, 0x00, 0x04, 0x04, 0x00],
  '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
};

function parseMermaidNodes(mmdText) {
  const nodes = [];
  const labelRe = /\b([A-Za-z0-9_]+)\s*(?:\(\["?([^"\]]+)"?\]\)|\["?([^"\]]+)"?\])/g;
  const seen = new Set();
  let m;
  while ((m = labelRe.exec(mmdText)) !== null) {
    const id = m[1];
    const label = (m[2] || m[3] || id).replace(/<br\s*\/?>/gi, ' ').trim();
    if (!seen.has(id)) {
      seen.add(id);
      nodes.push({ id, label });
    }
  }
  if (nodes.length === 0) {
    return [
      { id: 'STK', label: 'Actores Externos' },
      { id: 'SOI', label: 'Sistema de Interes (Caja Negra)' },
      { id: 'EXT', label: 'Servicios Externos' },
    ];
  }
  return nodes.slice(0, 4);
}

export function renderMermaidPng(mmdText, tmpDir) {
  // Intentar mmdc si está disponible en PATH
  if (tmpDir) {
    try {
      fs.mkdirSync(tmpDir, { recursive: true });
      const inMmd = path.join(tmpDir, 'diagram.mmd');
      const outPng = path.join(tmpDir, 'diagram.png');
      fs.writeFileSync(inMmd, mmdText, 'utf8');
      execFileSync(process.platform === 'win32' ? 'mmdc.cmd' : 'mmdc', ['-i', inMmd, '-o', outPng, '-s', '3'], {
        stdio: 'ignore',
        timeout: 8000,
      });
      if (fs.existsSync(outPng)) return fs.readFileSync(outPng);
    } catch { /* fallback al renderizador PNG nativo 300 DPI */ }
  }

  const width = 1200;
  const height = 340;
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);

  const setPx = (x, y, r, g, b) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * stride + 1 + x * 4;
    raw[idx] = r;
    raw[idx + 1] = g;
    raw[idx + 2] = b;
    raw[idx + 3] = 255;
  };
  const fillRect = (x0, y0, w, h, r, g, b) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) setPx(x, y, r, g, b);
    }
  };
  const strokeRect = (x0, y0, w, h, t, r, g, b) => {
    fillRect(x0, y0, w, t, r, g, b);
    fillRect(x0, y0 + h - t, w, t, r, g, b);
    fillRect(x0, y0, t, h, r, g, b);
    fillRect(x0 + w - t, y0, t, h, r, g, b);
  };
  const drawText = (text, xStart, yStart, scale, r, g, b) => {
    const clean = text
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .slice(0, 24);
    let cx = xStart;
    for (const ch of clean) {
      const glyph = FONT_5X7[ch] || FONT_5X7[' '];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row] & (1 << (4 - col))) {
            fillRect(cx + col * scale, yStart + row * scale, scale, scale, r, g, b);
          }
        }
      }
      cx += 6 * scale;
    }
  };

  // Fondo blanco con marco sutil
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    for (let x = 0; x < width; x++) {
      const idx = y * stride + 1 + x * 4;
      raw[idx] = 248;
      raw[idx + 1] = 250;
      raw[idx + 2] = 252;
      raw[idx + 3] = 255;
    }
  }
  strokeRect(6, 6, width - 12, height - 12, 2, 203, 213, 225);
  drawText('DIAGRAMA DE CONTEXTO OPERACIONAL (C4 NIVEL 1)', 40, 26, 2, 30, 58, 138);

  const nodes = parseMermaidNodes(mmdText);
  const count = nodes.length;
  const gap = 70;
  const marginX = 50;
  const boxW = Math.floor((width - marginX * 2 - gap * (count - 1)) / count);
  const boxH = 130;
  const boxY = 120;

  nodes.forEach((nd, i) => {
    const bx = marginX + i * (boxW + gap);
    const isCenter = i === Math.floor(count / 2);
    if (isCenter) {
      fillRect(bx, boxY, boxW, boxH, 30, 58, 138);
      strokeRect(bx, boxY, boxW, boxH, 3, 15, 23, 42);
      drawText(nd.id, bx + 18, boxY + 26, 2, 191, 219, 254);
      drawText(nd.label, bx + 18, boxY + 66, 2, 255, 255, 255);
    } else {
      fillRect(bx, boxY, boxW, boxH, 255, 255, 255);
      strokeRect(bx, boxY, boxW, boxH, 3, 37, 99, 235);
      drawText(nd.id, bx + 18, boxY + 26, 2, 37, 99, 235);
      drawText(nd.label, bx + 18, boxY + 66, 2, 30, 41, 59);
    }

    if (i < count - 1) {
      const ax0 = bx + boxW + 6;
      const ax1 = bx + boxW + gap - 10;
      const ay = boxY + Math.floor(boxH / 2);
      fillRect(ax0, ay - 2, ax1 - ax0, 4, 71, 85, 105);
      fillRect(ax1 - 10, ay - 8, 6, 16, 71, 85, 105);
      fillRect(ax1 - 4, ay - 4, 6, 8, 71, 85, 105);
    }
  });

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // 300 DPI = 11811 px/metro
  const phys = Buffer.alloc(9);
  phys.writeUInt32BE(11811, 0);
  phys.writeUInt32BE(11811, 4);
  phys[8] = 1;

  const idat = zlib.deflateSync(raw);
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('pHYs', phys),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizePlainText(text) {
  return String(text ?? '')
    .replace(/```/g, '')
    .replace(/^#{1,6}\s+/, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*|`|^---\s*$/g, '')
    .trim();
}

function parseInlineRuns(text, baseProps = {}) {
  const input = String(text ?? '').replace(/```/g, '');
  const tokens = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let last = 0;
  let m;
  while ((m = re.exec(input)) !== null) {
    if (m.index > last) {
      tokens.push({ text: input.slice(last, m.index), bold: false, italic: false, code: false });
    }
    const raw = m[1];
    if (raw.startsWith('**')) tokens.push({ text: raw.slice(2, -2), bold: true, italic: false, code: false });
    else if (raw.startsWith('`')) tokens.push({ text: raw.slice(1, -1), bold: false, italic: false, code: true });
    else tokens.push({ text: raw.slice(1, -1), bold: false, italic: true, code: false });
    last = m.index + raw.length;
  }
  if (last < input.length) {
    tokens.push({ text: input.slice(last), bold: false, italic: false, code: false });
  }

  return tokens
    .filter((t) => t.text.length > 0)
    .map((t) => {
      const clean = t.text.replace(/\*\*|`/g, '');
      const rPr = [];
      if (t.bold || baseProps.bold) rPr.push('<w:b/>');
      if (t.italic || baseProps.italic) rPr.push('<w:i/>');
      if (t.code) {
        rPr.push('<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>');
        rPr.push('<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>');
      }
      if (baseProps.color) rPr.push(`<w:color w:val="${baseProps.color}"/>`);
      if (baseProps.sizeHalfPts) rPr.push(`<w:sz w:val="${baseProps.sizeHalfPts}"/><w:szCs w:val="${baseProps.sizeHalfPts}"/>`);
      const rPrXml = rPr.length ? `<w:rPr>${rPr.join('')}</w:rPr>` : '';
      return `<w:r>${rPrXml}<w:t xml:space="preserve">${escapeXml(clean)}</w:t></w:r>`;
    })
    .join('');
}

export class DocxDocumentBuilder {
  constructor({ title, docCode, version, org, author, date, orientation = 'portrait' }) {
    this.title = title;
    this.docCode = docCode;
    this.version = version || '1.0.0';
    this.org = org || 'Organización';
    this.author = author || 'Arquitectura de Requisitos';
    this.date = date || new Date().toISOString().slice(0, 10);
    this.orientation = orientation === 'landscape' ? 'landscape' : 'portrait';
    this.contentWidth = this.orientation === 'landscape' ? 12960 : 9360;
    this.trackToc = false;
    this.tocEntries = [];
    this.blocks = [];
    this.mediaFiles = {};
    this.imageRels = [];
  }

  addParagraph(text, opts = {}) {
    const pPr = [];
    if (opts.style) pPr.push(`<w:pStyle w:val="${opts.style}"/>`);
    if (opts.keepNext) pPr.push('<w:keepNext/>');
    if (opts.align) pPr.push(`<w:jc w:val="${opts.align}"/>`);
    if (opts.indentLeft) pPr.push(`<w:ind w:left="${opts.indentLeft}"/>`);
    if (opts.spacingBefore !== undefined || opts.spacingAfter !== undefined) {
      pPr.push(`<w:spacing w:before="${opts.spacingBefore ?? 60}" w:after="${opts.spacingAfter ?? 100}"/>`);
    }
    if (opts.pageBreakBefore) pPr.push('<w:pageBreakBefore/>');
    const pPrXml = pPr.length ? `<w:pPr>${pPr.join('')}</w:pPr>` : '';
    this.blocks.push(`<w:p>${pPrXml}${parseInlineRuns(text, opts)}</w:p>`);
  }

  addHeading(level, text, opts = {}) {
    const clean = sanitizePlainText(text);
    const style = level === 1 ? 'Heading1' : level === 2 ? 'Heading2' : 'Heading3';
    if (this.trackToc && clean) {
      this.tocEntries.push({ level, text: clean });
    }
    this.addParagraph(clean, { style, keepNext: true, pageBreakBefore: opts.pageBreakBefore });
  }

  addCallout(title, bodyText) {
    const rows = [
      `<w:tr><w:tc><w:tcPr><w:tcW w:w="${this.contentWidth}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="EFF6FF"/><w:tcBorders><w:left w:val="single" w:sz="24" w:space="0" w:color="2563EB"/><w:top w:val="none"/><w:right w:val="none"/><w:bottom w:val="none"/></w:tcBorders><w:tcMar><w:top w:w="120" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:left w:w="180" w:type="dxa"/><w:right w:w="160" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="40"/></w:pPr>${parseInlineRuns(title, { bold: true, color: '1E3A8A' })}</w:p><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr>${parseInlineRuns(bodyText, { color: '1E293B' })}</w:p></w:tc></w:tr>`,
    ];
    this.blocks.push(`<w:tbl><w:tblPr><w:tblW w:w="${this.contentWidth}" w:type="dxa"/></w:tblPr>${rows.join('')}</w:tbl>`);
    this.addParagraph('', { spacingBefore: 40, spacingAfter: 60 });
  }

  addTable(headers, rows, colWidths = null) {
    const totalW = colWidths ? colWidths.reduce((a, b) => a + b, 0) : this.contentWidth;
    const widths = colWidths || headers.map(() => Math.floor(this.contentWidth / Math.max(1, headers.length)));
    const grid = `<w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
    const borders = '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/><w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/></w:tblBorders>';

    const headerCells = headers.map((h, i) =>
      `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="1E293B"/><w:tcMar><w:top w:w="90" w:type="dxa"/><w:bottom w:w="90" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr>${parseInlineRuns(sanitizePlainText(h), { bold: true, color: 'FFFFFF', sizeHalfPts: 19 })}</w:p></w:tc>`,
    ).join('');
    const headerRow = `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${headerCells}</w:tr>`;

    const bodyRows = rows.map((row, rIdx) => {
      const fill = rIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
      const cells = headers.map((_, cIdx) => {
        const val = row[cIdx] !== undefined ? row[cIdx] : '';
        return `<w:tc><w:tcPr><w:tcW w:w="${widths[cIdx]}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${fill}"/><w:tcMar><w:top w:w="75" w:type="dxa"/><w:bottom w:w="75" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr>${parseInlineRuns(String(val), { sizeHalfPts: 19, color: '1E293B' })}</w:p></w:tc>`;
      }).join('');
      return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr>`;
    }).join('');

    this.blocks.push(`<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/>${borders}</w:tblPr>${grid}${headerRow}${bodyRows}</w:tbl>`);
    this.addParagraph('', { spacingBefore: 40, spacingAfter: 60 });
  }

  addMarkdownBody(mdText) {
    const parsed = parseYamlFrontmatter(mdText);
    const lines = parsed.body.split(/\r?\n/);
    let inCode = false;
    let tableHeaders = null;
    let tableRows = [];

    const flushTable = () => {
      if (tableHeaders) {
        this.addTable(tableHeaders, tableRows);
        tableHeaders = null;
        tableRows = [];
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (line.startsWith('```')) {
        flushTable();
        inCode = !inCode;
        continue;
      }
      if (inCode) {
        if (line) this.addParagraph(sanitizePlainText(line), { indentLeft: 360, color: '334155' });
        continue;
      }
      if (!line || /^---+$/.test(line)) {
        flushTable();
        continue;
      }
      if (line.startsWith('|')) {
        const cols = line.split('|').slice(1, -1).map((c) => c.trim());
        if (cols.every((c) => /^:?-+:?$/.test(c))) continue;
        if (!tableHeaders) tableHeaders = cols;
        else tableRows.push(cols);
        continue;
      }
      flushTable();

      const hMatch = line.match(/^(#{1,4})\s+(.*)$/);
      if (hMatch) {
        const lvl = Math.min(3, Math.max(1, hMatch[1].length));
        this.addHeading(lvl, hMatch[2]);
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        this.addParagraph(`• ${line.replace(/^[-*]\s+/, '')}`, { indentLeft: 360, spacingBefore: 30, spacingAfter: 60 });
        continue;
      }
      if (/^\d+\.\s+/.test(line)) {
        this.addParagraph(line, { indentLeft: 360, spacingBefore: 30, spacingAfter: 60 });
        continue;
      }
      this.addParagraph(line);
    }
    flushTable();
  }

  addImageFigure(pngBuffer, caption) {
    const idx = this.imageRels.length + 1;
    const rid = `rIdImg${idx}`;
    const mediaRel = `media/figure${idx}.png`;
    this.mediaFiles[`word/${mediaRel}`] = pngBuffer;
    this.imageRels.push({ id: rid, target: mediaRel });

    const cx = 5486400; // 6 pulgadas en EMUs
    const cy = 1554480; // proporción 1200x340
    this.blocks.push(
      `<w:p><w:pPr><w:jc w:val="center"/><w:keepNext/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${idx}" name="Diagrama ${idx}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${idx}" name="figure${idx}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`,
    );
    this.addParagraph(caption, { align: 'center', italic: true, color: '475569', sizeHalfPts: 18 });
  }

  addCoverAndControl({ project, baselineVersion, baselineHash, changelogRows }) {
    this.addParagraph(this.org.toUpperCase(), { bold: true, color: '1E3A8A', sizeHalfPts: 24, spacingBefore: 300, spacingAfter: 120 });
    this.addParagraph(this.title, { bold: true, color: '0F172A', sizeHalfPts: 40, spacingBefore: 120, spacingAfter: 160 });
    this.addParagraph(`Código de Entregable: ${this.docCode}  |  Versión: ${this.version}`, { color: '475569', sizeHalfPts: 22, spacingBefore: 0, spacingAfter: 240 });

    this.addHeading(2, 'CONTROL DOCUMENTAL');
    const ctrlWidths = this.orientation === 'landscape' ? [3600, this.contentWidth - 3600] : [3000, this.contentWidth - 3000];
    this.addTable(
      ['Campo', 'Valor'],
      [
        ['Proyecto', project],
        ['Código de Documento', this.docCode],
        ['Versión Editorial', this.version],
        ['Línea Base Fase 1', `${baselineVersion} (${baselineHash || 'Vigente'})`],
        ['Autor / Responsable', this.author],
        ['Fecha de Emisión', this.date],
        ['Normas Aplicables', 'ISO/IEC/IEEE 29148:2018 · ISO/IEC/IEEE 15289:2019 · ISO/IEC 25010:2023'],
      ],
      ctrlWidths,
    );

    this.addHeading(2, 'Historial de Revisiones');
    const histRows = changelogRows.length > 0
      ? changelogRows
      : [[this.version, this.date, this.author, 'Emisión inicial consolidada desde Fase 1.', 'Product Owner']];
    const histWidths = this.orientation === 'landscape'
      ? [1300, 1500, 2100, this.contentWidth - 6500, 1600]
      : [1200, 1400, 1800, 3460, 1500];
    this.addTable(['Versión', 'Fecha', 'Autor / Agente', 'Descripción del Cambio', 'Aprobador'], histRows, histWidths);

    this.addHeading(2, 'Tabla de Contenido', { pageBreakBefore: true });
    this.blocks.push('__DOCX_TOC_PLACEHOLDER__');
    this.addParagraph('', { pageBreakBefore: true });
    this.trackToc = true;
  }

  addSignOffSection(reviewers) {
    this.addHeading(1, 'Acta de Revisión y Aprobación Formal', { pageBreakBefore: true });
    this.addParagraph('Los abajo firmantes declaran haber revisado este entregable consolidado, confirmando su alineamiento con los objetivos de negocio y criterios de aceptación vigentes.');
    const rows = reviewers.map((r) => [r.role, '_______________________', 'Pendiente / Aprobado', '____/____/202_', '___________________']);
    const signWidths = this.orientation === 'landscape'
      ? [2900, 3000, 2400, 2060, 2600]
      : [2100, 2100, 1800, 1460, 1900];
    this.addTable(['Cargo / Rol', 'Nombre Completo', 'Estado', 'Fecha', 'Firma'], rows, signWidths);
  }

  buildDocxBuffer() {
    const contentTypes = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Default Extension="png" ContentType="image/png"/>',
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>',
      '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>',
      '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>',
      '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>',
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>',
      '</Types>',
    ].join('');

    const rootRels = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>',
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>',
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>',
      '</Relationships>',
    ].join('');

    const docRelsList = [
      '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
      '<Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>',
      '<Relationship Id="rIdHeader" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>',
      '<Relationship Id="rIdFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>',
      ...this.imageRels.map((r) => `<Relationship Id="${r.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${r.target}"/>`),
    ];
    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${docRelsList.join('')}</Relationships>`;

    const stylesXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Segoe UI" w:hAnsi="Segoe UI" w:cs="Segoe UI"/><w:color w:val="1E293B"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>',
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>',
      '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="280" w:after="120"/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="1E3A8A"/></w:pBdr><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="0F172A"/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="1E3A8A"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:color w:val="334155"/><w:sz w:val="23"/><w:szCs w:val="23"/></w:rPr></w:style>',
      '</w:styles>',
    ].join('');

    const settingsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:updateFields w:val="true"/></w:settings>';
    const headerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="18"/></w:rPr><w:t>${escapeXml(`${this.org} · ${this.docCode} v${this.version}`)}</w:t></w:r></w:p></w:hdr>`;
    const footerXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">Página </w:t></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve"> de </w:t></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> NUMPAGES </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>';

    const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${escapeXml(this.title)}</dc:title><dc:creator>${escapeXml(this.author)}</dc:creator></cp:coreProperties>`;
    const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Developer Autopilot Skills ISO Exporter</Application><Company>${escapeXml(this.org)}</Company></Properties>`;

    const tocEntriesList = this.tocEntries.length > 0
      ? this.tocEntries.map((e, idx) => {
          const indent = Math.max(0, e.level - 1) * 360;
          const boldXml = e.level === 1 ? '<w:b/>' : '';
          const colorXml = e.level === 1 ? '<w:color w:val="0F172A"/>' : '<w:color w:val="334155"/>';
          const sepBegin = idx === 0 ? '<w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' : '';
          const sepEnd = idx === this.tocEntries.length - 1 ? '<w:r><w:fldChar w:fldCharType="end"/></w:r>' : '';
          return `<w:p><w:pPr><w:ind w:left="${indent}"/><w:spacing w:before="30" w:after="50"/></w:pPr>${sepBegin}<w:r><w:rPr>${boldXml}${colorXml}<w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr><w:t xml:space="preserve">${escapeXml(e.text)}</w:t></w:r>${sepEnd}</w:p>`;
        }).join('')
      : '<w:p><w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t xml:space="preserve">Actualiza campos en Word para regenerar la tabla de contenido.</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>';

    const renderedBlocks = this.blocks.map((blk) => (blk === '__DOCX_TOC_PLACEHOLDER__' ? tocEntriesList : blk));
    const pgSzXml = this.orientation === 'landscape'
      ? '<w:pgSz w:w="15840" w:h="12240" w:orient="landscape"/>'
      : '<w:pgSz w:w="12240" w:h="15840"/>';

    const documentXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">',
      '<w:body>',
      ...renderedBlocks,
      `<w:sectPr><w:headerReference w:type="default" r:id="rIdHeader"/><w:footerReference w:type="default" r:id="rIdFooter"/><w:titlePg/>${pgSzXml}<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>`,
      '</w:body></w:document>',
    ].join('');

    const zipEntries = {
      '[Content_Types].xml': contentTypes,
      '_rels/.rels': rootRels,
      'docProps/core.xml': coreXml,
      'docProps/app.xml': appXml,
      'word/_rels/document.xml.rels': docRels,
      'word/styles.xml': stylesXml,
      'word/settings.xml': settingsXml,
      'word/header1.xml': headerXml,
      'word/footer1.xml': footerXml,
      'word/document.xml': documentXml,
      ...this.mediaFiles,
    };

    return buildZipBuffer(zipEntries);
  }
}
