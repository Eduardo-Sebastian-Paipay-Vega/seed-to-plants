---
name: f0-unificacion-req-v1
description: Consolida N artefactos de evidencia de Fase 0 (`00_resumen_evidencia.md`, `evidencia_consolidada.json` y todos los `01..NN_evidencia_*.md`) en un único documento maestro modular y estandarizado (`docs/fase-0/requisitos/REQ_V1_Maestro_Unificado.md` — `Req. V.1`). Aplica cero pérdida de información, deduplicación semántica (`Bucle R1`), detección de contradicciones sin elegir arbitrariamente (`[CONFLICTO]` / `CONF-XXX`), nomenclatura inmutable (`MOD-XX`, `RF-[MOD]-001`, `CU-[MOD]-001`, `RN-XXX`, `PEND-XXX`), trazabilidad bidireccional al 100% y validación Gate `G1` (`F0-GAT-07`/`F0-GAT-02`). Asignada a `F0-PRO-11` y `F0-PRO-02`.
---

# `/f0-unificacion-req-v1` — Unificación y Consolidación hacia `Req. V.1` (`F0-PRO-11`)

**Decisión arquitectónica:** **`1 skill de escritor único` (no subagentes paralelos).**
- **Por qué skill:** es una operación **`N → 1`** con visibilidad global obligatoria sobre todos los artefactos para deduplicar semánticamente, preservar el **100% de la información**, evitar colisiones de IDs (`MOD-XX`, `RF-[MOD]-001`, `CU-[MOD]-001`, `RN-XXX`, `CONF-XXX`) y escribir un único archivo maestro (`REQ_V1_Maestro_Unificado.md`).

> Referencia (*progressive disclosure*):
> - [`references/plantilla-req-v1.md`](references/plantilla-req-v1.md) — plantilla obligatoria de las 6 secciones y columnas exactas de `REQ_V1_Maestro_Unificado.md`.

---

## 1. Principios Innegociables

1. **Cero pérdida de información:** ningún dato, matiz, excepción o restricción puede descartarse. Si no encaja en una columna principal, se preserva en observaciones/reglas o anexos/pendientes.
2. **Agnóstico al volumen (`N → 1`):** funciona igual con 2, 4, 15 o `N` archivos de evidencia.
3. **Separación consistente mediante tablas:** columnas atómicas y homogéneas; sin bloques ambiguos de texto suelto.
4. **Arquitectura modular:** un único documento largo organizado estrictamente por **Módulos Funcionales** (`MOD-00` transversal … `MOD-NN`).
5. **Trazabilidad bidireccional:** cada `RF` y `CU` declara explícitamente sus fuentes de origen (`EV-*`).
6. **Vocabulario congelado:** respetar términos canónicos de `docs/dds/00-gobernanza/doc-001-glosario-canonico.md` cuando exista.

---

## 2. Contrato de Entrada / Salida (E/S)

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Etapa / Etiquetas** | `F2: Unificación y Consolidación` (`F0-PRO-11`, `F0-PRO-02`, `F0-LOP-01`, `F0-ART-15`, `F0-GAT-07`, `F0-GAT-02`) |
| **Entradas obligatorias** | 1. `docs/fase-0/evidencia/00_resumen_evidencia.md`<br>2. `docs/fase-0/evidencia/evidencia_consolidada.json`<br>*(+ `docs/dds/00-gobernanza/` si existe)* |
| **Entradas dinámicas (`N`)** | Todos los `docs/fase-0/evidencia/01..NN_evidencia_*.md` y anexos referenciados en `evidencia_consolidada.json` |
| **Salida principal** | `docs/fase-0/requisitos/REQ_V1_Maestro_Unificado.md` (con **frontmatter YAML**) |
| **Anexos estructurados (volumen)** | `docs/fase-0/requisitos/req-v1-indice.yaml` (módulos, IDs y estados), `docs/fase-0/requisitos/req-v1-matriz.csv` (trazabilidad 100% sin truncamiento) y `docs/fase-0/requisitos/handoff.yaml` |
| **Convención de estado** | `EN_PROGRESO` → `CONSOLIDADO_CON_OBSERVACIONES` / `REQ_V1_CONSOLIDADO` |

---

## 3. Protocolo Secuencial (`Bucle R1`)

1. **Inventario e ingesta total:** leer `00_resumen_evidencia.md` y `evidencia_consolidada.json`, descubrir todos los `01..NN_evidencia_*.md` e indexar cada ítem crudo con su `ID_Fuente` (`EV-01`, `EV-JSON`, etc.).
2. **Agrupación por módulos:** clasificar en módulos cohesivos (`MOD-01..MOD-NN`) y enviar ítems transversales a `MOD-00: Transversal / Núcleo del Sistema`.
3. **Deduplicación semántica y conflictos:**
   - **Fusión sin pérdida:** combinar detalles únicos de cada fuente y listar todas en `Trazabilidad (Fuente)`.
   - **Contradicciones:** **NO elegir arbitrariamente**. Marcar `[CONFLICTO]`, documentar la discrepancia y registrarla como `CONF-XXX` en la Sección 6.
4. **Nomenclatura inmutable:**
   - Módulos: `MOD-00`, `MOD-01`, …
   - Requisitos Funcionales: `RF-[MOD]-001`
   - Casos de Uso: `CU-[MOD]-001`
   - Reglas de Negocio: `RN-001`, …
   - Conflictos / Pendientes: `CONF-001`, `PEND-001`, …
5. **Emitir `REQ_V1_Maestro_Unificado.md`** siguiendo exactamente [`references/plantilla-req-v1.md`](references/plantilla-req-v1.md) (usar `N/A` si no aplica; `[POR DEFINIR]` si falta evidencia).

---

## 4. Gate `G1` — Checklist de Cierre (`F0-GAT-07` / `F0-GAT-02`)

- [ ] **Ingesta completa:** todos los archivos de `docs/fase-0/evidencia/` aparecen en la tabla `1.1`.
- [ ] **Cero huérfanos:** cada `RF` tiene al menos un `CU` asociado (o justificación explícita) y viceversa.
- [ ] **Trazabilidad total:** ninguna fila de `RF` o `CU` tiene `Trazabilidad (Fuente)` vacía.
- [ ] **Integridad de tablas:** sin columnas rotas ni párrafos sueltos fuera de la estructura modular.
- [ ] **Transparencia de vacíos:** toda contradicción o dato faltante está marcado `[CONFLICTO]` o `[POR DEFINIR]` y registrado en la Sección 6.
- [ ] **Anexos estructurados:** `req-v1-indice.yaml`, `req-v1-matriz.csv` y `handoff.yaml` sincronizados con el `.md`.

### Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)
- **R-01 DEBE:** preservar el 100% de la información de los `N` artefactos y reflejarla en `req-v1-matriz.csv`.
- **R-02 NO DEBE:** resolver contradicciones arbitrariamente; siempre marcar `[CONFLICTO]` / `CONF-XXX`.

| Dato faltante | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Campo de `RF`/`CU` ausente en evidencia | Inventarlo | Colocar `[POR DEFINIR]` y registrar `PEND-XXX` |
| Dos fuentes con reglas opuestas | Elegir una sin sustento | Marcar `[CONFLICTO]` y crear `CONF-XXX` |

- **Caso A (Válido):** 2 fuentes describen el mismo requisito → se fusionan en 1 `RF` citando ambas en `Trazabilidad`.
- **Caso B (Borde):** `N = 15` archivos de evidencia con ítems transversales → se agrupan en `MOD-00` sin omitir ninguno.
- **Caso C (Inválido):** `RF` sin `CU` ni fuente → rompe **`R-01`**, no pasa Gate `G1`.

> **Handoff:** al cerrar `G1`, `REQ_V1_Maestro_Unificado.md` (+ anexos `.yaml`/`.csv`) alimenta **`F3/F4` (`F0-SUB-03` — Refinamiento y Extracción `V.2 → V.3`)** y habilita el avance a **Oleadas 1–4** de `/dds-dag-bootstrap`.
