---
name: f0-investigacion-evidencia
description: Orquesta la investigación paralela de evidencia real en Fase 0 (`F0-SUB-02`) a partir de la información previa de `/f0-inicial` y `/dds-dag-bootstrap`. Lanza 4 subagentes especializados y aislados (`AGT-F0-USUARIOS`, `AGT-F0-SOFTWARES`, `AGT-F0-ENCUESTAS`, `AGT-F0-PAPERS`) para globalizar información en fuentes abiertas de alta densidad sin caer en SEO spam, aplica la regla estricta de autoridad (`Tier 1`, `Tier 2`, `Tier 3`, `Descartar/Ruido`), exige el contrato de hallazgo (`fuente_url`, `tier`, `fecha`, `tipo_evidencia`, `contradice_a`) y escribe 4 artefactos independientes (`01_evidencia_foros.md` .. `04_evidencia_docs.md`) listos para `F0-PRO-11` (`F2: Unificación`).
---

# `/f0-investigacion-evidencia` — Orquestador de Investigación Paralela por Evidencia (`F0-SUB-02`)

**Decisión arquitectónica:** **`1 skill orquestadora` + `4 subagentes paralelos especializados`** (no 4 skills independientes ni 1 agente monolítico).
- **Por qué subagentes:** ejecutan en paralelo con contexto aislado, evitan que el ruido de una rama contamine a otra, y respetan propiedad única de archivo (`1 subagente = 1 archivo de salida`).
- **Por qué esta skill:** prepara el contexto semilla desde `/f0-inicial` (`docs/discovery/`) y `/dds-dag-bootstrap` (`DOC-000`/`DOC-001`), lanza los 4 subagentes con la regla de Tiers y entrega la consolidación de errores/contradicciones a `F0-PRO-11` (`F2: Unificación`).

> Referencias:
> - [`references/fuentes-y-tiers.md`](references/fuentes-y-tiers.md) — catálogo completo de fuentes por rama, Regla de Tiers (`Tier 1–3` / `Descartar`) y esquema obligatorio de salida.
> - Subagentes portables en `.claude/agents/f0-investigacion/`.

---

## 1. Mapa de Subagentes (`F0-SUB-02`)

| Etiqueta | Subagente | Rama / Enfoque | Archivo único de salida |
| :---: | :--- | :--- | :--- |
| `F0-AGT-01` | `AGT-F0-USUARIOS` | Opiniones de usuarios, dolores y necesidades reales | `docs/fase-0/evidencia/01_evidencia_foros.md` (`F0-ART-11`) |
| `F0-AGT-02` | `AGT-F0-SOFTWARES` | Software existente, docs oficiales, `llms.txt` y specs | `docs/fase-0/evidencia/02_evidencia_softwares.md` (`F0-ART-12`) |
| `F0-AGT-03` | `AGT-F0-ENCUESTAS` | Normativas, estándares técnicos, encuestas y datos públicos | `docs/fase-0/evidencia/03_evidencia_encuestas.md` (`F0-ART-13`) |
| `F0-AGT-04` | `AGT-F0-PAPERS` | Tesis, papers e investigación académica de acceso abierto | `docs/fase-0/evidencia/04_evidencia_docs.md` (`F0-ART-14`) |

---

## 2. Contrato Obligatorio por Hallazgo

Cada subagente DEBE entregar cada hallazgo con estos campos mínimos (prohibido texto suelto sin fuente):

```yaml
- id: EV-USU-001 # prefijo por rama: USU | SW | ENC | PAP
  fuente_url: https://...
  plataforma: Reddit | GitHub Issues | OpenAlex | IETF RFC | ...
  fecha: YYYY-MM-DD # si no tiene fecha verificable -> descartar
  tier: Tier 1 | Tier 2 | Tier 3
  tipo_evidencia: spec_oficial | normativa | dataset | paper_revisado | tesis | bug_real | feature_request | resena_verificada | hilo_tecnico | benchmark
  hallazgo: "Resumen factual conciso y verificable"
  impacto_en_fase0: "Qué confirma, amplía o corrige del levantamiento previo"
  contradice_a: "Ninguno | ID de REQ/hipótesis/afirmación previa que queda en error"
```

---

## 3. Reglas de Ejecución

1. **Insumo mínimo:** leer primero `docs/discovery/` (salida de `/f0-inicial`) y, si existe, `docs/dds/00-gobernanza/` (`DOC-000`, `DOC-001`).
2. **Despliegue paralelo:** invocar los 4 subagentes en paralelo (`read_only` sobre fuentes externas; `write_scoped` únicamente sobre su archivo `0X_evidencia_*.md`).
3. **Búsqueda exhaustiva por subnivel:** cada subagente debe cubrir **todas** las fuentes asignadas en [`references/fuentes-y-tiers.md`](references/fuentes-y-tiers.md) (o documentar explícitamente por qué una fuente no arrojó datos o estuvo inaccesible).
4. **Cero SEO spam:** descartar blogs genéricos ("Los 10 mejores..."), contenido sin autor ni fecha y foros sin evidencia verificable.
5. **Detección activa de errores:** si un hallazgo **`Tier 1` o `Tier 2`** contradice lo dicho en la Fase 0 previa, registrarlo obligatoriamente en `contradice_a` para que **`F0-PRO-11` (`F2: Unificación`)** lo resuelva.
6. **Cierre y artefactos fijos hacia `F2` (`F0-PRO-11` / `/f0-unificacion-req-v1`):** al terminar los 4 subagentes, la orquestadora DEBE generar tres artefactos de consolidación bajo `docs/fase-0/evidencia/`:
   - `00_resumen_evidencia.md` — resumen ejecutivo legible con **frontmatter YAML**: conteo por `Tier 1/2/3`, matriz de cobertura de fuentes (cubierta / sin datos / inaccesible) y tabla de contradicciones (`contradice_a != "Ninguno"`) ordenadas por severidad.
   - `evidencia_consolidada.json` — índice legible por máquina con la unión de `EV-USU-*`, `EV-SW-*`, `EV-ENC-*` y `EV-PAP-*` listo para consumo directo en `/f0-unificacion-req-v1` (`F0-PRO-11` → `Req. V.1`) y actualización de `[POR VERIFICAR]` → `[VERIFICADO]` en `/dds-dag-bootstrap`.
   - `handoff.yaml` — estado de ejecución de las 4 ramas y lista de contradicciones bloqueantes para continuidad multi-sesión.

---

## 4. Tabla de Ambigüedad Cero y Ejemplos (A/B/C)

| Dato faltante | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Fuente sin fecha o autor | Citarla como `Tier 2` | Descartar como ruido (no almacenar) |
| Fuente bloqueada o sin datos | Omitirla en silencio | Registrar `inaccesible` / `sin datos` en `00_resumen_evidencia.md` |
| Hallazgo que contradice Fase 0 | Ignorarlo o sobrescribirlo | Llenar `contradice_a` con el ID afectado para `F2` |

- **Caso A (Válido):** hallazgo con `fuente_url`, `fecha`, `tier: Tier 1` y `contradice_a: Ninguno`.
- **Caso B (Borde):** API devuelve 0 resultados para una fuente → se deja constancia en cobertura sin inventar hallazgos.
- **Caso C (Inválido):** blog SEO "Los 10 mejores…" sin fecha ni evidencia → descartar obligatoriamente.

### Checklist Binario (`CHK-XX`)
- [ ] `CHK-01`: Los 4 subagentes escribieron únicamente su archivo asignado (`01..04_evidencia_*.md`).
- [ ] `CHK-02`: `00_resumen_evidencia.md`, `evidencia_consolidada.json` y `handoff.yaml` generados sin campos obligatorios vacíos.
- [ ] `CHK-03`: Ningún hallazgo `Tier 1`/`Tier 2` contradictorio quedó sin registrar en `contradice_a`.
