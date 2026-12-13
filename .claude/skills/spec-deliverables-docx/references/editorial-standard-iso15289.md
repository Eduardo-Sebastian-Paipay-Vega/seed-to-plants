# Estándar Editorial ISO/IEC/IEEE 15289:2019 y Auditoría OOXML (`DOCX-QA-001..004`)

## 1. Cinco Transformaciones Anti-"Markdown Pegado"
1. **Control Documental Automático:** Portada con código de documento, versión, hash de `00-governance/baseline.json`, tabla `Historial de Revisiones` desde `CHANGELOG-REQ.md`, `Tabla de Contenido (TOC)`, encabezado corporativo (oculto en portada) y paginación dinámica `Página X de Y`.
2. **Fichas Técnicas Tabulares:** El YAML frontmatter de `RF-XXX.md` y `ESC-XXX.md` se renderiza como tabla estructurada (incluyendo `rationale`, origen `BRS`/`OpsCon`, contratos y método de verificación).
3. **Renderizado Visual `.mmd` → PNG `300 DPI`:** `context-map.mmd` se compila vía `mmdc` o renderizador PNG nativo (`11811 px/m`) e incrusta en `word/media/figure1.png` con pie de figura numerado.
4. **Notas Metodológicas Contextuales:** Cada entregable incluye una caja explicativa para lectores no técnicos.
5. **Acta de Revisión y Aprobación Formal:** Tabla de cierre con Cargo, Nombre, Estado, Fecha y Firma.

## 2. Reglas de Inspección Automática (`iso-docx-qa.mjs`)
- **`DOCX-QA-001`:** Paquete PKZIP/OOXML íntegro (`[Content_Types].xml`, `_rels/.rels`, `word/document.xml`, `word/styles.xml`, `word/header1.xml`, `word/footer1.xml`).
- **`DOCX-QA-002`:** Cero residuos crudos en `word/document.xml` (`---`, `` ``` ``, `**...**`, `` `...` ``, `# `, `<<TBD>>`, `[TBD-CRITICO]`).
- **`DOCX-QA-003`:** Toda relación `r:embed` resuelve a un PNG válido en `word/media/` (obligatorio en `ConOps`).
- **`DOCX-QA-004`:** Presencia verificada de `CONTROL DOCUMENTAL`, `Historial de Revisiones`, `TOC`, `Acta de Revisión y Aprobación`, `<w:keepNext/>` y campos `PAGE`/`NUMPAGES`.
