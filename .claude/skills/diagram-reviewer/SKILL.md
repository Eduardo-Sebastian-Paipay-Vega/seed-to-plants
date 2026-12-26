---
name: diagram-reviewer
description: Revisa, audita y etiqueta archivos de diagramas Draw.io (`.json` exportado con wrapper `version`/`data`/`pages` o `.drawio` XML `<mxfile>`). Detecta aristas sueltas, nodos huérfanos, notas sin etiqueta, placeholders, nombres duplicados o genéricos y pestañas vacías; asigna etiquetas deterministas (`<PREFIJO>-<TIPO>-<NN>`) a cada parte del diagrama y genera una matriz de trazabilidad Markdown lista para mapear cada elemento a skills existentes del toolkit o a subagentes diseñados con `/subagent-architect`. Úsala siempre que el usuario entregue un `.json` o `.drawio` para revisar, mejorar, etiquetar o relacionar con skills o subagentes.
---

# `/diagram-reviewer` — Auditoría, Etiquetado y Mapeo de Diagramas Draw.io / JSON

Convierte cualquier diagrama `.json` o `.drawio` en un **artefacto auditable y trazable**, asignando una **etiqueta única a cada parte** para poder detectar huecos, incoherencias y **relacionar cada bloque con skills existentes o subagentes nuevos** (`/subagent-architect`).

> [!IMPORTANT]
> **Reglas operativas:**
> - **Solo lectura al auditar:** `inspect` nunca modifica el archivo original.
> - **Preservación de estructura:** `tag` mantiene intactas posiciones, estilos, contenedores padre y formato `version`/`data`/`pages` de Draw.io.
> - **Idempotencia:** si un nodo ya tiene un prefijo `[TAG]` al inicio de su etiqueta, `tag` lo respeta y evita duplicarlo.
> - **Sin inventar mapeos:** en la matriz generada, toda skill o subagente sugerido se marca como `⏳ Pendiente` hasta que el usuario confirme la relación.

---

## 1. Taxonomía de Etiquetas (`<PREFIJO>-<TIPO>-<NN>`)

Ver detalle completo en [references/tag-taxonomy.md](references/tag-taxonomy.md).

| Código | Significado | Detección automática en Draw.io |
| :---: | :--- | :--- |
| `SUB` | Contenedor / swimlane / subproceso agrupador | `style` incluye `swimlane` |
| `INI` | Nodo de inicio / entrada | `ellipse` con estilo verde o etiqueta `IDEA` / `INICIO` |
| `FIN` | Nodo de cierre / salida final | `ellipse` con estilo rojo o etiqueta `FIN` / `CIERRE` |
| `GAT` | Gate / puerta de calidad / decisión | `style` incluye `rhombus` o prefijo `G0`–`G9` |
| `LOP` | Bucle / iteración / resolución | `dashed=1` o etiqueta con `loop` / `bucle` |
| `AGT` | Subagente / rama paralela / actor | `shape=cloud` o etiqueta con `subagente` / `op -` |
| `ART` | Artefacto / documento / nota | `shape=note` o salida con `.md`/`.csv`/`.json`/`V.`/`PK` |
| `PRO` | Proceso / actividad | Resto de nodos de flujo |
| `E` | Arista / transición | `edge="1"` (`<PREFIJO>-E01`…) |

---

## 2. CLI Integrado (`scripts/diagram-cli.mjs`)

Cero dependencias externas (Node.js puro).

```bash
# 1. Auditar sin modificar el archivo original
node .claude/skills/diagram-reviewer/scripts/diagram-cli.mjs inspect ruta/al/diagrama.json

# 2. Auditar con salida JSON para automatización
node .claude/skills/diagram-reviewer/scripts/diagram-cli.mjs inspect ruta/al/diagrama.json --json

# 3. Etiquetar cada parte del diagrama y generar matriz de trazabilidad Markdown
node .claude/skills/diagram-reviewer/scripts/diagram-cli.mjs tag ruta/al/diagrama.json \
  --prefix F0 \
  --out docs/plan-de-sistema/fase-0.drawio.json \
  --matrix docs/plan-de-sistema/fase-0-etiquetas.md
```

---

## 3. Flujo de Revisión de un Diagrama Nuevo

1. **Inspeccionar (`inspect`):** reportar páginas, nodos, aristas, aristas sueltas, nodos huérfanos, notas sin texto, contenedores genéricos (`Vertical Container`), placeholders (`BLOQUE`), etiquetas duplicadas y pestañas vacías.
2. **Proponer mejoras:** separar hallazgos críticos (flujo roto / aristas faltantes) de mejoras de claridad, versionado y ortografía.
3. **Etiquetar (`tag`):** aplicar etiquetas `[<PREFIJO>-<TIPO>-<NN>]` a cada nodo/contenedor (y registrar IDs `<PREFIJO>-E<NN>` en la matriz de aristas).
4. **Mapear a skills / subagentes:** completar la columna `Skill(s) / Subagente` en la matriz generada:
   - Si ya existe una skill en `.claude/skills/`, enlazarla (`/pt`, `/spec-srs`, `/db-guardian`, etc.).
   - Si requiere especialización autónoma o paralelismo sin colisión, diseñarlo con **`/subagent-architect`**.
   - Si no hay cobertura en el toolkit, marcar `🆕 Gap detectado`.
5. **Re-validar:** confirmar `0` aristas sueltas y consistencia entre el `.drawio.json`, la matriz de etiquetas y el documento de fase.

---

## 4. Reglas Normativas (RFC 2119), Ambigüedad Cero y Handoff

- **R-01 DEBE:** preservar intactas posiciones, estilos y contenedores originales al etiquetar (`tag`).
- **R-02 NO DEBE:** duplicar prefijos `[TAG]` ni inventar mapeos a skills/subagentes sin confirmación del usuario.

| Dato faltante | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Nodo sin etiqueta (`shape=note` vacío) | Inventar su nombre | Reportar `unlabeled_node` en `inspect` y pedir definición |
| Arista con `source`/`target` inexistente | Ignorarla | Reportar `dangling_edge` (`HIGH`) y detener cierre |

- **Caso A (Válido):** `.drawio.json` limpio → `0` hallazgos y matriz completa con etiquetas únicas.
- **Caso B (Borde):** nodo ya etiquetado `[F0-PRO-01]` → `tag` lo respeta sin duplicarlo (idempotente).
- **Caso C (Inválido):** archivo con `dangling_edge` o placeholder `BLOQUE 2` → rompe **`R-01`/Gate**, reportado por `inspect`.

### Checklist Binario (`CHK-XX`)
- [ ] `CHK-01`: `inspect` ejecutado en modo solo lectura antes de editar.
- [ ] `CHK-02`: `0` aristas sueltas tras el ajuste.
- [ ] `CHK-03`: Matriz Markdown (`*-etiquetas.md`) generada y lista para mapear hacia skills o `/subagent-architect`.

> **Handoff:** la matriz generada alimenta la creación/asignación de skills (`/dds-skill-auditor`) y subagentes (`/subagent-architect`).
