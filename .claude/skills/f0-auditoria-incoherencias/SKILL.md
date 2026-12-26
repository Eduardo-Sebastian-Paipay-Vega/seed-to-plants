---
name: f0-auditoria-incoherencias
description: Ejecuta **`F0-PRO-19` (`Normalización e incoherencias`)** como Pipeline Híbrido de Auditoría en modo solo lectura sobre `/pk-v4/` + `/pk-v4/unicornio/` (`corpus_entrada`) contrastados contra `/pk-v3/` y `DOC-001-glosario.yaml` (`fuente_de_verdad`). Opera en cascada estricta: Capa 1 Estructural → Capa 2 Integridad y Lógica (`tolerancia_numerica: 0.01`) → Capa 3 Semántica y Cruce → Compuerta de Veredicto (`APROBADO | APROBADO_CON_OBSERVACIONES | RECHAZADO`). Exige citas verificables (`evidencia_a`, `evidencia_b`), enums cerrados (`tipo_incoherencia`, `severidad`), reglas RFC 2119 (`R-01..R-10`), `CHK-01..06`, e incluye `scripts/validate-incoherencias.mjs` habilitando **`F0-GAT-10` (`G4: Baseline DDS`)**.
---

# `/f0-auditoria-incoherencias` — Auditoría Híbrida de Incoherencias (`F0-PRO-19` → `G4`)

Embudo de calidad **solo lectura** que bloquea contradicciones, errores numéricos, IDs huérfanos y omisiones críticas **antes** de aprobar el **`Baseline DDS` (`F0-GAT-10` / `G4`)** y pasar a **`F0-FIN-01` (`Creación documentaria`)**.

> **Script ejecutable:** [`scripts/validate-incoherencias.mjs`](scripts/validate-incoherencias.mjs) (`--self-test` o `<reporte.json>`).

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Etiquetas cubiertas** | `F0-PRO-19`, `F0-GAT-10` *(equiv. Flujo Integral: `F0-GAT-05`)* |
| **Entradas (solo lectura)** | **`corpus_entrada`:** `/pk-v4/` + `/pk-v4/unicornio/` (`F8_UNICORNIO_APROBADO`)<br>**`fuente_de_verdad`:** `/pk-v3/DOC-001-glosario.yaml`, `RN-reglas-negocio.yaml`, `EXC-wont-have.yaml` y `DOC-001-stakeholders` |
| **Salidas multi-formato** | `/pk-v4/auditoria-final/reporte-incoherencias.yaml` *(frontmatter YAML + `registro_hallazgos` + `veredicto_auditoria`)*, `reporte-incoherencias.md`, `hallazgos-incoherencias.csv` y **`handoff.yaml`** (`G4_APROBADO` \| `G4_RECHAZADO`) |
| **Modos soportados** | `COMPLETO` *(defecto)* · `ESTRICTO_ESTRUCTURAL` · `SOLO_INTERNO` |
| **Handoff** | Si `APROBADO` o `APROBADO_CON_OBSERVACIONES` → habilita **`F0-FIN-01` (`Creación documentaria` / DDS listo SDD)** |

---

## 2. Cascada de 3 Capas + Compuerta de Veredicto (`Mermaid`)

```mermaid
flowchart LR
    IN["corpus_entrada +<br/>fuente_de_verdad"] --> C1["Capa 1: Estructural<br/>(sintaxis, tipos, obligatorios)"]
    C1 -->|"Parseo fatal"| REJ["RECHAZADO"]
    C1 -->|"OK"| C2["Capa 2: Integridad y Lógica<br/>(IDs, duplicados, fechas, sumas)"]
    C2 --> C3["Capa 3: Semántica y Cruce<br/>(contradicciones, glosario, omisiones)"]
    C3 --> G["Compuerta Veredicto"]
    G -->|"0 Bloqueantes y 0 Altas"| OK["APROBADO (G4)"]
    G -->|"Solo Medias / Bajas"| OBS["APROBADO_CON_OBSERVACIONES"]
    G -->|"1+ Bloqueantes / Altas > umbral"| REJ
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-01 DEBE:** operar en **solo lectura** sobre `corpus_entrada` (cero correcciones silenciosas).
- **R-02 DEBE:** todo hallazgo incluye `evidencia_a` verificable (y `evidencia_b` si es contradicción).
- **R-03 DEBE:** ejecutar en orden estricto **Capa 1 → Capa 2 → Capa 3 → Compuerta**.
- **R-04 DEBE:** emitir `RECHAZADO` si `BLOQUEANTE >= 1` o `ALTA > max_altas_para_observacion` (`0` por defecto).
- **R-05 DEBE:** usar solo los enums cerrados de `tipo_incoherencia` (`ESTRUCTURAL`, `REFERENCIAL`, `LOGICA_TEMPORAL`, `NUMERICA`, `SEMANTICA`, `TERMINOLOGICA`, `OMISION_CRITICA`) y `severidad` (`BLOQUEANTE`, `ALTA`, `MEDIA`, `BAJA`).
- **R-06 / R-07 / R-08 NO DEBE:** inventar incoherencias de estilo, resolver contradicciones silenciosamente ni omitir hallazgos `BLOQUEANTE`/`ALTA` al truncar.

| Dato faltante / ambiguo | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Sin `fuente_de_verdad` | Inventar reglas externas | Correr `SOLO_INTERNO` y dejar advertencia |
| Dos secciones chocan sin prioridad | Asumir que la última manda | Reportar `SEMANTICA` (`ALTA`/`BLOQUEANTE`) y pedir decisión |
| Falta `tolerancia_numerica` | Tolerar cualquier desvío | Aplicar fallback **`0.01`** y marcar `NUMERICA` |
| Acrónimo sin definición | Adivinar significado | Reportar `TERMINOLOGICA` (`MEDIA`) |
| Campo obligatorio vacío / "por definir" | Rellenar con ejemplo | Reportar `OMISION_CRITICA` (`BLOQUEANTE`) |

- **Caso A (Válido):** `0` bloqueantes, `0` altas, `0` medias/bajas → **`APROBADO`**.
- **Caso B (Borde):** `1` hallazgo `TERMINOLOGICA` (`MEDIA`: `cliente` vs `comprador`) → **`APROBADO_CON_OBSERVACIONES`**.
- **Caso C (Inválido):** `1` `NUMERICA` (`10+5 != 18`) + `1` `SEMANTICA` (Operador elimina vs NO puede eliminar) = `2 BLOQUEANTE` → **`RECHAZADO`**.

---

## 4. Checklist Binario (`CHK-01..06` — Gate `G4`)

- [ ] `CHK-01`: `corpus_entrada` intacto (solo lectura).
- [ ] `CHK-02`: 100% de hallazgos con `evidencia_a` (y `evidencia_b` en contradicciones).
- [ ] `CHK-03`: Capas ejecutadas en orden `1 → 2 → 3`.
- [ ] `CHK-04`: `veredicto_auditoria == RECHAZADO` si `BLOQUEANTE >= 1`.
- [ ] `CHK-05`: Solo enums cerrados de `tipo_incoherencia` y `severidad`.
- [ ] `CHK-06`: Ninguna contradicción resuelta silenciosamente; `handoff.yaml` actualizado para **`F0-FIN-01`**.
