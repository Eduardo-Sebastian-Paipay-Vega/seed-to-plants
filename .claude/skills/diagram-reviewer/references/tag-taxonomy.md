# Taxonomía de Etiquetas para Diagramas Draw.io / JSON

Convención estándar usada por `/diagram-reviewer` para identificar cada parte de un diagrama sin ambigüedad.

## Formato

```text
<PREFIJO>-<TIPO>-<NN>
```

- **`<PREFIJO>`:** identificador corto de la fase o vista (ej. `F0`, `F00`, `F01`, `F1`, `ARQ`).
- **`<TIPO>`:** código de 3 letras según el rol del elemento (`SUB`, `INI`, `FIN`, `GAT`, `LOP`, `AGT`, `ART`, `PRO`). Para aristas se usa `E` (`<PREFIJO>-E01`).
- **`<NN>`:** consecutivo de 2 dígitos (`01`, `02`, ...) por tipo dentro del archivo.

## Cómo mapear etiquetas al ecosistema Seed to Plants

| Columna en matriz | Valores sugeridos |
| :--- | :--- |
| **Tipo de asignado** | `skill` (existente en `.claude/skills/`), `subagente` (diseñado con `/subagent-architect`), `gate` (validación CLI / humana), `artefacto` (solo entrada/salida documental) |
| **Estado de mapeo** | `⏳ Pendiente` · `✅ Mapeado` · `🆕 Gap` · `♻️ Refactor` |

## Regla de nomenclatura en el lienzo

- En Draw.io se antepone `[F0-PRO-01] ` al texto visible del nodo (si ya comienza con `[` y sigue el patrón `^[A-Z0-9]+-[A-Z]{1,3}-\d{2,3}`, no se duplica).
- En la matriz Markdown se registra además el **ID interno original de Draw.io**, su **contenedor padre**, y las **aristas entrantes/salientes** para detectar nodos aislados o cuellos de botella.
