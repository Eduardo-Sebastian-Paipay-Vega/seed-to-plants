import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export function readZipArchive(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) {
    throw new Error('Archivo demasiado pequeño para ser un paquete ZIP/OOXML válido.');
  }

  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('No se encontró End of Central Directory (EOCD) en el paquete .docx.');
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  const entries = new Map();

  let ptr = cdOffset;
  for (let idx = 0; idx < totalEntries; idx++) {
    if (ptr + 46 > buffer.length || buffer.readUInt32LE(ptr) !== 0x02014b50) {
      throw new Error(`Central Directory corrupto en entrada ${idx}.`);
    }
    const compressionMethod = buffer.readUInt16LE(ptr + 10);
    const compressedSize = buffer.readUInt32LE(ptr + 20);
    const nameLen = buffer.readUInt16LE(ptr + 28);
    const extraLen = buffer.readUInt16LE(ptr + 30);
    const commentLen = buffer.readUInt16LE(ptr + 32);
    const localHeaderOffset = buffer.readUInt32LE(ptr + 42);
    const entryName = buffer.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');
    ptr += 46 + nameLen + extraLen + commentLen;

    if (localHeaderOffset + 30 > buffer.length || buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error(`Local File Header inválido para "${entryName}".`);
    }
    const lhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const lhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
    const compressedSlice = buffer.subarray(dataStart, dataStart + compressedSize);

    let data;
    if (compressionMethod === 0) {
      data = Buffer.from(compressedSlice);
    } else if (compressionMethod === 8) {
      data = zlib.inflateRawSync(compressedSlice);
    } else {
      throw new Error(`Método de compresión ZIP no soportado (${compressionMethod}) en "${entryName}".`);
    }
    entries.set(entryName, data);
  }

  return entries;
}

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractParagraphTexts(xmlStr) {
  const paragraphs = [];
  const pRe = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
  let pm;
  while ((pm = pRe.exec(xmlStr)) !== null) {
    const inner = pm[1];
    let text = '';
    const tRe = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
    let tm;
    while ((tm = tRe.exec(inner)) !== null) {
      text += decodeXmlEntities(tm[1]);
    }
    if (text.length > 0) paragraphs.push(text);
  }
  return paragraphs;
}

function isPngValid(buf) {
  if (!buf || buf.length < 24) return false;
  return (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  );
}

export function auditDocxFile(docxPath) {
  const errors = [];
  const warnings = [];
  const fileName = path.basename(docxPath);

  if (!fs.existsSync(docxPath)) {
    return { file: fileName, passed: false, errors: [`[DOCX-QA-001] No existe ${docxPath}.`], warnings };
  }

  let entries;
  try {
    entries = readZipArchive(fs.readFileSync(docxPath));
  } catch (err) {
    return { file: fileName, passed: false, errors: [`[DOCX-QA-001] Paquete OOXML inválido en ${fileName}: ${err.message}`], warnings };
  }

  const requiredParts = [
    '[Content_Types].xml',
    '_rels/.rels',
    'word/document.xml',
    'word/styles.xml',
    'word/settings.xml',
    'word/header1.xml',
    'word/footer1.xml',
  ];
  for (const part of requiredParts) {
    if (!entries.has(part)) {
      errors.push(`[DOCX-QA-001] Falta parte OOXML obligatoria "${part}" en ${fileName}.`);
    }
  }

  if (!entries.has('word/document.xml')) {
    return { file: fileName, passed: false, errors, warnings };
  }

  const docXml = entries.get('word/document.xml').toString('utf8');
  const stylesXml = entries.has('word/styles.xml') ? entries.get('word/styles.xml').toString('utf8') : '';
  const settingsXml = entries.has('word/settings.xml') ? entries.get('word/settings.xml').toString('utf8') : '';
  const footerXml = entries.has('word/footer1.xml') ? entries.get('word/footer1.xml').toString('utf8') : '';
  const relsXml = entries.has('word/_rels/document.xml.rels') ? entries.get('word/_rels/document.xml.rels').toString('utf8') : '';

  // DOCX-QA-002: Cero residuos de sintaxis cruda Markdown / YAML
  const paragraphs = extractParagraphTexts(docXml);
  const rawChecks = [
    { re: /^---\s*$/, label: 'delimitador YAML "---"' },
    { re: /```/, label: 'bloque triple backtick "```"' },
    { re: /\*\*[^*]+\*\*/, label: 'negrita Markdown cruda "**"' },
    { re: /`[^`]+`/, label: 'backticks inline crudos "`"' },
    { re: /^#{1,6}\s+\S/, label: 'encabezado Markdown crudo "#"' },
    { re: /<<TBD>>|\[TBD-CR[IÍ]TICO\]/i, label: 'marcador TBD crítico abierto' },
  ];

  for (const pText of paragraphs) {
    const trimmed = pText.trim();
    for (const rc of rawChecks) {
      if (rc.re.test(trimmed)) {
        errors.push(`[DOCX-QA-002] Residuo crudo detectado (${rc.label}) en ${fileName}: "${trimmed.slice(0, 80)}"`);
        break;
      }
    }
  }

  // DOCX-QA-003: Imágenes y diagramas incrustados válidos
  const relMap = new Map();
  const relRe = /<Relationship\b[^>]*\bId="([^"]+)"[^>]*\bTarget="([^"]+)"/g;
  let rm;
  while ((rm = relRe.exec(relsXml)) !== null) {
    relMap.set(rm[1], rm[2]);
  }

  const embedRe = /r:embed="([^"]+)"/g;
  let em;
  let validImagesCount = 0;
  while ((em = embedRe.exec(docXml)) !== null) {
    const rid = em[1];
    const target = relMap.get(rid);
    if (!target) {
      errors.push(`[DOCX-QA-003] Relación de imagen "${rid}" no declarada en word/_rels/document.xml.rels (${fileName}).`);
      continue;
    }
    const zipImgPath = target.startsWith('/') ? target.slice(1) : `word/${target}`;
    const imgBuf = entries.get(zipImgPath);
    if (!imgBuf) {
      errors.push(`[DOCX-QA-003] Imagen referenciada "${zipImgPath}" no existe dentro de ${fileName}.`);
    } else if (!isPngValid(imgBuf)) {
      errors.push(`[DOCX-QA-003] Imagen "${zipImgPath}" en ${fileName} no tiene firma PNG válida.`);
    } else {
      validImagesCount++;
    }
  }

  if (/ConOps/i.test(fileName) && validImagesCount === 0) {
    errors.push(`[DOCX-QA-003] ${fileName} debe contener al menos 1 diagrama PNG incrustado en word/media/.`);
  }

  // DOCX-QA-004: Bloques editoriales corporativos (portada, historial, TOC, firmas, keepNext, paginación)
  const fullText = paragraphs.join('\n');
  if (!/CONTROL DOCUMENTAL/i.test(fullText)) {
    errors.push(`[DOCX-QA-004] ${fileName} carece de portada con bloque "CONTROL DOCUMENTAL".`);
  }
  if (!/Historial de Revisiones/i.test(fullText)) {
    errors.push(`[DOCX-QA-004] ${fileName} carece de tabla "Historial de Revisiones".`);
  }
  if (!/TOC\s+\\o/i.test(docXml) && !/Tabla de Contenido/i.test(fullText)) {
    errors.push(`[DOCX-QA-004] ${fileName} carece de Tabla de Contenido (TOC).`);
  }
  if (!/Acta de Revisi[oó]n y Aprobaci[oó]n/i.test(fullText) || !/Firma/i.test(fullText)) {
    errors.push(`[DOCX-QA-004] ${fileName} carece de bloque final de "Acta de Revisión y Aprobación" y Firma.`);
  }
  if (!/<w:keepNext\s*\/>/.test(stylesXml)) {
    errors.push(`[DOCX-QA-004] ${fileName} debe definir <w:keepNext/> en word/styles.xml para evitar títulos huérfanos.`);
  }
  if (!/\bPAGE\b/.test(footerXml) || !/\bNUMPAGES\b/.test(footerXml)) {
    errors.push(`[DOCX-QA-004] ${fileName} debe incluir campos dinámicos PAGE y NUMPAGES en word/footer1.xml.`);
  }
  if (!/<w:updateFields\s+w:val="true"\s*\/>/.test(settingsXml)) {
    errors.push(`[DOCX-QA-004] ${fileName} debe definir <w:updateFields w:val="true"/> en word/settings.xml.`);
  }
  if (/07-RTM/i.test(fileName) && !/w:orient="landscape"/.test(docXml)) {
    errors.push(`[DOCX-QA-004] ${fileName} debe configurarse en orientación horizontal (w:orient="landscape").`);
  }

  return {
    file: fileName,
    passed: errors.length === 0,
    paragraphsCount: paragraphs.length,
    embeddedImagesCount: validImagesCount,
    errors,
    warnings,
  };
}

export function auditDeliverablesDir(deliverablesDir) {
  if (!fs.existsSync(deliverablesDir)) {
    return {
      dir: deliverablesDir,
      passed: false,
      files: [],
      errors: [`[DOCX-QA-000] No existe el directorio ${deliverablesDir}.`],
      warnings: [],
    };
  }

  const docxFiles = fs.readdirSync(deliverablesDir)
    .filter((f) => f.toLowerCase().endsWith('.docx'))
    .sort()
    .map((f) => path.join(deliverablesDir, f));

  if (docxFiles.length === 0) {
    return {
      dir: deliverablesDir,
      passed: false,
      files: [],
      errors: [`[DOCX-QA-000] No hay archivos .docx en ${deliverablesDir}.`],
      warnings: [],
    };
  }

  const results = docxFiles.map((p) => auditDocxFile(p));
  const errors = results.flatMap((r) => r.errors);
  const warnings = results.flatMap((r) => r.warnings);

  return {
    dir: deliverablesDir,
    passed: errors.length === 0,
    files: results,
    errors,
    warnings,
  };
}
