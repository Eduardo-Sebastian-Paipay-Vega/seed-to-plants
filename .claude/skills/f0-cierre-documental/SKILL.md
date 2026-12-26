---
name: f0-cierre-documental
description: Cierra **`Fase 0` (`F0-FIN-01`: Creación documentaria / `F0-PRO-09`: DDS endurecido listo para Spec-Driven Development)** verificando en modo solo lectura que `G4` (`/f0-auditoria-incoherencias`) esté en `APROBADO` o `APROBADO_CON_OBSERVACIONES`. Ensambla el manifiesto final de línea base (`baseline-fase-0.yaml`, `handoff-sdd.yaml`, `indice-entregables-fase-0.csv` y `DDS_FINAL_RESUMEN.md` con **frontmatter YAML**) y conecta directamente con la cadena SDD del toolkit (`/spec-brs`, `/spec-conops`, `/spec-opscon`, `/spec-strs`, `/spec-srs`, `/generador-requerimientos-csv`, `/spec-deliverables-docx` y `/pt #plan`).
---

# `/f0-cierre-documental` — Cierre `Fase 0` y Handoff hacia SDD (`F0-FIN-01` / `F0-PRO-09`)

Empaqueta y congela el **Baseline DDS de `Fase 0`** solo tras aprobar **`Gate G4` (`F0-GAT-10`)**, dejando un paquete único, trazable y consumible por **Spec Kit / OpenSpec (`/pt #plan`)** y por la cadena normativa **ISO 29148** del repositorio.

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Etiquetas cubiertas** | `F0-FIN-01` *(equiv. Flujo Integral: `F0-PRO-09`)* |
| **Entradas (solo lectura)** | `/pk-v4/auditoria-final/handoff.yaml` (`veredicto_auditoria` ∈ `{APROBADO, APROBADO_CON_OBSERVACIONES}`), `/pk-v4/`, `/pk-v4/unicornio/`, `/pk-v3/` y `DOC-001-stakeholders/outputs/` |
| **Salidas finales (`/dds-baseline-f0/`)** | 1. `DDS_FINAL_RESUMEN.md` *(frontmatter YAML + resumen ejecutivo + mapa Mermaid `F0 → SDD`)*<br>2. `baseline-fase-0.yaml` *(estado de gates `G0..G4`, conteos y versiones)*<br>3. `indice-entregables-fase-0.csv` *(inventario completo de artefactos sin truncamiento)*<br>4. `handoff-sdd.yaml` *(contrato exacto de arranque para `/pt #plan`, `/spec-srs`, `/spec-deliverables-docx`)* |
| **Handoff downstream** | `/spec-brs` · `/spec-conops` · `/spec-opscon` · `/spec-strs` · `/spec-srs` · `/generador-requerimientos-csv` · `/spec-deliverables-docx` · `/pt #plan` |

---

## 2. Flujo de Cierre (`Mermaid`)

```mermaid
flowchart LR
    G4["Gate G4<br/>(F0-PRO-19)"] --> CHK{"¿APROBADO o<br/>APROBADO_CON_OBS?"}
    CHK -->|"RECHAZADO"| BLK["BLOQUEADO (volver a remediación)"]
    CHK -->|"OK"| BASE["Congelar baseline-fase-0.yaml<br/>+ indice-entregables-fase-0.csv"]
    BASE --> DOC["Emitir DDS_FINAL_RESUMEN.md<br/>+ handoff-sdd.yaml"]
    DOC --> SDD["Listo para /pt #plan,<br/>ISO 29148 y .docx"]
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-01 DEBE:** bloquear el cierre si `G4` está en `RECHAZADO` o falta `/pk-v4/auditoria-final/handoff.yaml`.
- **R-02 DEBE:** mantener intactos todos los paquetes upstream (`docs/discovery/`, `docs/fase-0/`, `/pk-v3/`, `DOC-001`, `F0-SUB-06`, `/pk-v4/`).
- **R-03 DEBE:** enlazar en `indice-entregables-fase-0.csv` el 100% de los artefactos finales con su gate de origen.
- **R-04 NO DEBE:** declarar `DDS_LISTO_SDD` si quedan hallazgos `BLOQUEANTE` abiertos o `EXC-wont-have.yaml` ausente.

| Dato faltante | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Falta `handoff.yaml` de `G4` | Asumir aprobado | **DETENER** y ejecutar `/f0-auditoria-incoherencias` |
| Veredicto `APROBADO_CON_OBSERVACIONES` | Ocultar observaciones | Registrarlas explícitamente en `baseline-fase-0.yaml` |

- **Caso A (Válido):** `G4 = APROBADO` → emite `baseline-fase-0.yaml` (`DDS_LISTO_SDD`), `indice-entregables-fase-0.csv`, `DDS_FINAL_RESUMEN.md` y `handoff-sdd.yaml`.
- **Caso B (Borde):** `G4 = APROBADO_CON_OBSERVACIONES` (`MEDIA`/`BAJA`) → emite el cierre dejando trazadas las observaciones pendientes en `baseline-fase-0.yaml`.
- **Caso C (Inválido):** `G4 = RECHAZADO` (`2 BLOQUEANTE`) → rompe **`R-01`**, cierre bloqueado.

---

## 4. Checklist Binario (`CHK-01..05`)

- [ ] `CHK-01`: `G0`, `G1`, `G2`, `F5`, `G3`, `F8` y `G4` verificados en `baseline-fase-0.yaml`.
- [ ] `CHK-02`: `0` hallazgos `BLOQUEANTE` abiertos.
- [ ] `CHK-03`: `indice-entregables-fase-0.csv` lista el 100% de artefactos de `Fase 0`.
- [ ] `CHK-04`: `DDS_FINAL_RESUMEN.md` incluye **frontmatter YAML** y enlace a `EXC-wont-have.yaml`.
- [ ] `CHK-05`: `handoff-sdd.yaml` listo para consumo por `/pt #plan` y la cadena ISO 29148 / `.docx`.
