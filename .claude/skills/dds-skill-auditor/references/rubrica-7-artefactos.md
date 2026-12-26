# Rúbrica DDS: 7 Tipos de Artefactos + 5 Mecanismos Anti-Alucinación

## 1. Los 7 Tipos de Artefactos Clave para DDS

| # | Tipo de artefacto | Formatos correctos | Problema de la IA que resuelve |
| :---: | :--- | :--- | :--- |
| **1** | **Fichas técnicas atómicas** | `.md` (GFM) + Frontmatter `YAML` | Evita pérdida de contexto (1 artefacto = 1 archivo enlazable por `id` y `dependencias`) |
| **2** | **Contratos rígidos (Esquemas)** | `OpenAPI 3.x`, `JSON Schema`, `SQL DDL / Prisma`, `TypeScript / Zod` | Elimina alucinación estructural (nombres de campos, tipos, rutas) |
| **3** | **Especificaciones ejecutables** | `Gherkin (.feature)` (`Given/When/Then`) | Elimina ambigüedad funcional y acelera código + tests |
| **4** | **Diagramas como código** | `Mermaid`, `PlantUML` | Evita saltos lógicos (estados, errores, transiciones) |
| **5** | **Specs de interfaz y diseño** | `YAML Layout Spec`, `Design Tokens (JSON/CSS)`, `JSON Asset Manifest` | Impide improvisación visual (colores, breakpoints, pesos) |
| **6** | **Matrices estructuradas** | `CSV`, `YAML` | Cero omisiones en volumen (listas de 50+ ítems) |
| **7** | **Memoria y gobernanza** | `AGENTS.md` / `CLAUDE.md`, `SKILL.md`, `ADR` (`.md`), `handoff.yaml` | Evita olvido entre sesiones |

---

## 2. Los 5 Mecanismos Obligatorios dentro de un `.md` para DDS

1. **Frontmatter YAML estructurado:** `id`, `slug`, `categoria`, `version`, `dependencias`, `relacionados`.
2. **Lenguaje normativo (RFC 2119):** reglas numeradas (`R-01`, `R-02`) con `DEBE`, `NO DEBE`, `DEBERÍA` y umbrales medibles (ej. `<= 200 KB`, `p95 <= 300 ms`).
3. **Tabla de Ambigüedad Cero:** *Dato faltante → Suposición prohibida → Fallback exacto o detenerse y preguntar*.
4. **Trío de ejemplos (Caso A, B y C):**
   - **Caso A:** válido canónico.
   - **Caso B:** borde / límite.
   - **Caso C:** inválido / rechazado (regla `R-XX` rota + error exacto).
5. **Checklist binario (`CHK-01`, `CHK-02`):** verificación Pasa/Falla antes de entregar.

---

## 3. Estructura Mínima Recomendada en el Repositorio

```text
/docs
├── AGENTS.md                 # Reglas globales, stack, convenciones y prohibiciones
├── DOC-000-indice.md         # Mapa maestro de todos los artefactos y sus IDs
├── DOC-001-glosario.yaml     # Vocabulario canónico (1 solo nombre por concepto)
├── adr/                      # Decisiones de arquitectura (por qué X y no Y)
├── specs/                    # Fichas atómicas .md (REQ-*, MOD-*, API-*, UI-*, FN-*)
├── contracts/                # OpenAPI, JSON Schema, SQL DDL, Design Tokens
├── features/                 # Escenarios Gherkin (.feature)
└── handoff.yaml              # Estado actual, tareas completadas y siguiente paso
```
