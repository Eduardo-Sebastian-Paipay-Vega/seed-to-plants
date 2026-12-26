---
name: f0-stakeholders-doc001
description: Orquesta el proceso modular `DOC-001` (`8 Skills + 5 Agentes + 1 Orquestador + Contratos Compartidos`) en `.agent-system/processes/DOC-001-stakeholders/` para ejecutar `Fase 0.1` (`F0-PRO-16`: Descomposición de roles y verificación, parametrización y cálculo deduplicado de stakeholders y beneficiarios bajo PMBOK + ISO/IEC/IEEE 29148 + AA1000SES). Aplica carga progresiva (*progressive disclosure*), compuerta de evidencia (`AG-02`), cálculo sin doble conteo (`AG-04`), contratos JSON Schema/YAML/CSV, `Mermaid`, reglas RFC 2119 (`R-01..R-09`), Tabla de Ambigüedad Cero, ejemplos A/B/C y checklist binario `CHK-01..05`.
---

# `/f0-stakeholders-doc001` — Orquestador de `DOC-001` (`F0-PRO-16` · Arquitectura `8 + 5 + 1`)

Punto de entrada único al paquete modular [`.agent-system/processes/DOC-001-stakeholders/`](../../../.agent-system/processes/DOC-001-stakeholders/README.md). **No** carga las 637 líneas de golpe: usa *progressive disclosure* leyendo primero `MANIFEST.yaml` y despachando **únicamente** las skills y contratos que necesita cada agente.

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Etiqueta en Fase 0** | `F0-PRO-16` *(Descomposición de roles — `Fase 0.1`)* |
| **Entradas** | `/pk-v3/domains/03-rl/RL-actores-roles.yaml`, `RL-rbac-matriz.csv`, `/pk-v3/handoff.yaml` *(estado `PK_V3_CONGELADO`)* + actas/organigrama/padrón |
| **Salidas multi-formato** | `outputs/registro-maestro/registro-maestro.yaml` (validado contra `contracts/schemas/registro-maestro.schema.json`), `outputs/registro-maestro/registro-maestro.md`, `outputs/fichas/stk-NNN-slug.md`, `outputs/auditorias/informe-auditoria-doc001.md` y `outputs/handoff.yaml` |
| **Contratos compartidos** | `YAML` enums, fórmulas, códigos de error, reglas RFC 2119 y `JSON Schema` |
| **Handoff** | Alimenta **`F0-SUB-06` (`POV - roles` / `F0-LOP-04`)** con el catálogo de stakeholders verificados y priorizados |

---

## 2. Flujo de Ejecución (`Mermaid`)

```mermaid
flowchart LR
    M["MANIFEST.yaml"] --> A1["AG-01 Identificación"] --> A2["AG-02 Verificación"]
    A2 --> G1{"¿Evidencia válida?"}
    G1 -->|"No"| P["Solicitar pendientes"] --> A2
    G1 -->|"Sí"| A3["AG-03 Parametrización"] --> A4["AG-04 Cálculo"] --> A5["AG-05 Auditoría"]
    A5 --> G2{"¿CHK-01..05?"}
    G2 -->|"No"| D["Registrar desviaciones"] --> A3
    G2 -->|"Sí"| OUT["Registro Maestro + Fichas + handoff.yaml"]
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-01 DEBE:** incluir en `stakeholders_totales`, `beneficiarios_directos` y `beneficiarios_indirectos` **solo** fichas con `estado_verificacion == "verificado"` y `evidencia_ref` no vacío, usando `frontmatter YAML`.
- **R-02 DEBE:** calcular `beneficiarios_totales` exclusivamente con `cantidad_personas_neta` deduplicada (`factor_solapamiento_pct`).
- **R-03 NO DEBE:** inventar cifras de beneficiarios, rellenar puntajes faltantes con `3`, ni eliminar físicamente fichas (usar `inactivo`).

| Dato faltante | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Falta `evidencia_ref` | Asumir `verificado` | Mantener `candidato`, excluir de totales y solicitar evidencia |
| Falta `factor_solapamiento_pct` | Sumar 100% bruto | Marcar `[POR VERIFICAR]` y reportar rango |
| Faltan puntajes `legitimidad`/`urgencia` | Rellenar con `3` | Detener `indice_prioridad` y solicitar escala `1..5` |

- **Caso A (Válido):** `STK-001`..`STK-003` verificados con evidencia, escalas `1..5` y solapamiento `50%` → totales exactos auditables.
- **Caso B (Borde):** `STK-004` con `factor_solapamiento_pct: 100.0` → `cantidad_personas_neta: 0`, sigue contando en `stakeholders_totales`.
- **Caso C (Inválido):** `STK-099` (`verificado` sin `evidencia_ref`, `poder: 6`, `cuadrante: monitorear`, `50000` sin padrón) → rechazo `ERR_NO_EVIDENCE`, `ERR_OUT_OF_RANGE`, `ERR_INCOMPLETE_DOC`.

---

## 4. Checklist Binario (`CHK-01..05`)

- [ ] `CHK-01`: 100% de fichas en totales con `estado_verificacion == "verificado"` y `evidencia_ref` no vacío.
- [ ] `CHK-02`: Beneficiarios suman exclusivamente `cantidad_personas_neta`.
- [ ] `CHK-03`: `cuadrante_mendelow` coincide exactamente con `poder_influencia` e `interes_impacto`.
- [ ] `CHK-04`: Todas las fichas validan contra `contracts/schemas/registro-maestro.schema.json`.
- [ ] `CHK-05`: Cero cifras o verificaciones inventadas; `handoff.yaml` actualizado para `F0-SUB-06` (`POV - roles`).
