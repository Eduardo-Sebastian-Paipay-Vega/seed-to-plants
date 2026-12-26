# Plantilla de Ficha Atómica DDS (`/dds-dag-bootstrap`)

Toda ficha generada bajo `docs/dds/` DEBE respetar esta estructura mínima:

```markdown
---
id: REQ-001
titulo: Nombre conciso y verificable
categoria: requerimiento # documento | requerimiento | modelo-datos | api-contrato | funcion | layout-ui | activo-visual | ia-modulo | fase-proceso
oleada: 1 # 0 | 1 | 2 | 3 | 4
modulo: core
estado: borrador # borrador | verificado | congelado
fuente_a0: "[VERIFICADO]" # [VERIFICADO] | [POR VERIFICAR]
dependencias: ["DOC-001"]
---

# REQ-001 — Nombre conciso y verificable

## 1. Propósito y Alcance
Descripción breve (actor, disparador, precondiciones, postcondiciones, invariantes).

## 2. Reglas Normativas
- **DEBE:** comportamiento obligatorio verificable.
- **NO DEBE:** restricción o prohibición explícita.

## 3. Tabla de Ambigüedad Cero

| Término / Campo | Definición exacta | Tipo / Unidad | Permitido | Prohibido |
| :--- | :--- | :--- | :--- | :--- |
| `ejemploCampo` | Según `DOC-001` | `string` (máx. 64) | `[a-z0-9_-]` | Vacío o alias no canónicos |

## 4. Ejemplos (Válido / Borde / Inválido)
- **Válido:** caso nominal esperado.
- **Borde:** límite exacto (máximo, mínimo, concurrencia).
- **Inválido:** caso rechazado y código/comportamiento esperado.

## 5. Esquema Formal Legible por Máquina
Incluir el bloque formal correspondiente a la categoría:
- `REQ`: YAML + Gherkin (`Given/When/Then`)
- `MOD`: SQL DDL / Prisma + JSON Schema + Mermaid `erDiagram`
- `API`: OpenAPI 3.x YAML / GraphQL SDL + JSON Schema de errores
- `FN`: Firma tipada (TS/Python/Go) + tabla de decisión + JSON Schema I/O
- `UI`: YAML Layout Spec + props TypeScript + wireframe ASCII
- `VIS`: JSON Asset Manifest
- `IA`: YAML Agent Contract + JSON Schema de salida
- `FAS`: YAML Workflow Spec + Mermaid `flowchart`
```
