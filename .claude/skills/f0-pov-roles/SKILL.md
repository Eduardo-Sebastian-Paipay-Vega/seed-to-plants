---
name: f0-pov-roles
description: Ejecuta la subfase `F0-SUB-06` (`POV - roles`, `FAS-006`) como análisis multi-rol aislado con subagentes especialistas y contradicción constructiva sobre `PK_V3_CONGELADO` (`/pk-v3/`) y `DOC001_APROBADO` (`DOC-001-stakeholders`). Para cada rol canónico en `03-rl/RL-actores-roles.yaml`, genera doble capa (`fichas/pov-rol-NNN-slug.yaml` validado por `pov-rol.schema.json` + `.md`) con los 7 bloques `[B1]..[B7]`, ordena `servicios_mas_usados`, filtra `propuestas_ampliacion` contra `EXC-wont-have.yaml`, audita RBAC/RN, consolida `contradicciones-constructivas.md` (`CONF-NNN`), corre `validate-f0sub06.mjs` y emite `handoff.yaml` (`F0SUB06_APROBADO`).
---

# `/f0-pov-roles` — Análisis de Punto de Vista (POV) por Rol (`F0-SUB-06` / `FAS-006`)

Sienta a **cada rol canónico en su propia silla operativa** (pasada/subagente aislado por rol) sobre `/pk-v3/` (`PK_V3_CONGELADO`) y `DOC-001-stakeholders` (`DOC001_APROBADO`), y luego cruza hallazgos en una **Mesa de Contradicción Constructiva** (`CONF-NNN`).

> **Paquete modular:** [`.agent-system/processes/F0-SUB-06-pov-roles/`](../../../.agent-system/processes/F0-SUB-06-pov-roles/README.md) (`MANIFEST.yaml`, `contracts/schemas/pov-rol.schema.json`, `contracts/validation-rules/validate-f0sub06.mjs`, `templates/`).

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Etiquetas en Fase 0** | `F0-SUB-06`, `F0-LOP-04`, `F0-ART-24` *(y alimenta `F0-ART-25`)* · equiv. Flujo Integral: `F0-ART-06`, `F0-PRO-05` |
| **Entradas (solo lectura)** | 1. `/pk-v3/` (`PK_V3_CONGELADO`: `01-rf/RF-inventario.csv`, `02-cu/specs/`, `03-rl/RL-actores-roles.yaml`, `03-rl/RL-rbac-matriz.csv`, `04-limites-contratos/RN-reglas-negocio.yaml`, `fronteras-modulos.md`, `EXC-wont-have.yaml`)<br>2. `.agent-system/processes/DOC-001-stakeholders/outputs/` (`DOC001_APROBADO`: `registro-maestro.yaml`, `fichas/stk-NNN-slug.md`, `handoff.yaml`) |
| **Salidas multi-formato** | Bajo `.agent-system/processes/F0-SUB-06-pov-roles/outputs/`:<br>`pov-maestro.yaml` + `pov-maestro.md` + `contradicciones-constructivas.md` + `fichas/pov-rol-NNN-<slug>.yaml` y `.md` (`[B1]..[B7]`) + `auditorias/informe-auditoria-f0sub06.md` + **`handoff.yaml`** (`F0SUB06_APROBADO`) |
| **Validación ejecutable** | `node .agent-system/processes/F0-SUB-06-pov-roles/contracts/validation-rules/validate-f0sub06.mjs` (`--self-test` o `<ficha.json>`) |
| **Handoff** | Alimenta **`F0-SUB-07` (`Auditoría de necesidades` / `F0-PRO-17` — comparación `PK - POV - RL` vs `PK - V.3`)** |

---

## 2. Flujo de Ejecución (`Mermaid`)

```mermaid
flowchart LR
    IN["PK_V3_CONGELADO + DOC001_APROBADO"] --> G1["1. Gatekeeper"]
    G1 -->|"Falta estado"| BLK["BLOQUEADO_ENTRADAS"]
    G1 -->|"Valido"| MAP["2. Mapeo Rol → STK-NNN"]
    MAP --> POV["3. Subagente POV aislado (1/rol)"]
    POV --> CONF["4. Mesa de Contradicción (CONF-NNN)"]
    CONF --> QA["5. Consolidador + validate-f0sub06.mjs"]
    QA -->|"FAIL"| POV
    QA -->|"PASS"| OUT["6. handoff.yaml (F0SUB06_APROBADO)"]
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-01 DEBE:** verificar `PK_V3_CONGELADO` y `DOC001_APROBADO` antes del Paso 2; todo archivo `.md` lleva **frontmatter YAML**.
- **R-02 DEBE:** generar exactamente 1 ficha `POV-ROL-NNN` (`.yaml` + `.md`) por cada rol de `RL-actores-roles.yaml`.
- **R-03 DEBE:** referenciar en `servicios_mas_usados` (`[B4]`) solo IDs reales de `01-rf/` o `02-cu/`.
- **R-04 DEBE:** contrastar toda propuesta `[B5]` contra `EXC-wont-have.yaml`; si colisiona → `chequeo_wont_have: colision_exc` y `veredicto: rechazada_wont_have`.
- **R-05 DEBE:** etiquetar estimaciones sin respaldo como `[INFERIDO]` o `[POR VERIFICAR]`.
- **R-06 NO DEBE:** modificar `/pk-v3/` ni `DOC-001-stakeholders/outputs/`.
- **R-07 NO DEBE:** inventar roles fuera de `RL-actores-roles.yaml`.
- **R-08 NO DEBE:** emitir `F0SUB06_APROBADO` con conflictos `bloqueante` sin propuesta de resolución.

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Rol sin `STK-NNN` en `DOC-001` | Inventar `STK-999` o borrar el rol | Marcar `[POR VERIFICAR]` en `informe-auditoria-f0sub06.md` |
| Sin telemetría de volumen en `[B4]` | Inventar cifras exactas | Escala cualitativa etiquetada `[INFERIDO]` |
| Propuesta choca con `EXC-wont-have.yaml` | Marcar `candidata_v4` | Marcar `colision_exc` + `rechazada_wont_have` (`R-04`) |
| Dos roles chocan en `RN-reglas-negocio.yaml` | Ocultar la postura menor | Registrar ambos en `CONF-NNN` (`contradicciones-constructivas.md`) |

- **Caso A (Válido):** `POV-ROL-001` (`ROL-OPERADOR-CAJA`, `STK-003`, `CU-CAJ-001`, `PROP-001` `limpio → candidata_v4`, `CONF-001` registrado) → `PASS`.
- **Caso B (Borde):** `POV-ROL-009` (`ROL-AUDITOR-EXTERNO`, uso `eventual`, `propuestas_ampliacion: []`, `tensiones_inter_rol: []`) → `PASS`.
- **Caso C (Inválido):** `POV-01` (`ROL-INVENTADO-VIP`, `stk_refs: []`, `declaracion_pov` < 40 chars, `cu_o_rf_ref: pantalla-inicio`, `PROP-099` `colision_exc` + `candidata_v4`) → `REJECTED` (`R-02`, `R-03`, `R-04`, `R-05`, `R-07`).

---

## 4. Checklist Binario (`CHK-01..06`)

- [ ] `CHK-01`: `PK_V3_CONGELADO` y `DOC001_APROBADO` verificados; cero cambios upstream.
- [ ] `CHK-02`: 100% de roles en `RL-actores-roles.yaml` con ficha `POV-ROL-NNN` (`.yaml` + `.md`) y cero roles inventados.
- [ ] `CHK-03`: 100% de fichas validan contra `pov-rol.schema.json` y `cu_o_rf_ref` existen en `PK_V3`.
- [ ] `CHK-04`: Toda propuesta `[B5]` contrastada con `EXC-wont-have.yaml`; colisiones en `rechazada_wont_have`.
- [ ] `CHK-05`: `contradicciones-constructivas.md` cubre todas las tensiones `[B7]`; `0` conflictos `bloqueante` sin ruta de resolución.
- [ ] `CHK-06`: Todas las estimaciones llevan `[INFERIDO]` / `[POR VERIFICAR]` y `handoff.yaml` refleja `F0SUB06_APROBADO`.
