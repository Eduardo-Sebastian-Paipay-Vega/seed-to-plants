# **Flujo BSEG** · Fase 0 — PLAN DE SISTEMA (Seed to Plants)

> **Estado:** ✅ **Cerrada (75/75 etiquetas mapeadas · `Fase 0.0` + `Fase 0.1` completas)**  
> **Índice:** [README — PLAN DE SISTEMA](README.md)  
> **Diagrama editable (Draw.io etiquetado):** [fase-0.drawio.json](fase-0.drawio.json) (v33.0.9 — 75 nodos etiquetados + 72 aristas)  
> **Matriz de etiquetas y mapeo (skills / subagentes):** [fase-0-etiquetas.md](fase-0-etiquetas.md)  
> **Skill de revisión/etiquetado:** [`/diagram-reviewer`](../../.claude/skills/diagram-reviewer/SKILL.md)

---

## 1. Mapa Ajustado de la Fase (`Fase 0.0` y `Fase 0.1`)

### 1.1 Fase 0.0 — Descubrimiento, Refinamiento y Empaquetado Base (`PK - V.3`)

```mermaid
flowchart LR
    IDEA(("IDEA")) --> G0{"G0: Alcance,<br/>semillas y reglas"}
    G0 --> BUSQ["F1: Búsqueda de<br/>requerimientos"]
    BUSQ --> SUB

    subgraph SUB["SUBAGENTES (paralelo)"]
        direction TB
        OPU(["op - usuarios"]) --> DOC_U[/"01_evidencia_foros.md"/]
        OPS(["op - softwares"]) --> DOC_S[/"02_evidencia_softwares.md"/]
        OPE(["op - encuestas"]) --> DOC_E[/"03_evidencia_encuestas.md"/]
        OPP(["op - papers"]) --> DOC_P[/"04_evidencia_docs.md"/]
    end

    SUB --> UNIF["F2: Unificación y<br/>consolidación"]
    UNIF --> V1[/"Req. V.1"/]
    V1 --> G1{"G1: V.1 atómicos<br/>y trazables"}
    G1 --> REF

    subgraph REF["Refinamiento y Extracción (V.2 → V.3)"]
        direction TB
        NORM1["Normalización inicial<br/>(deduplicación y evidencia)"] --> BENCH["F3/F4: Benchmarking adversarial<br/>y Matriz de síntesis"]
        BENCH --> EXT["Extracción real<br/>de información"]
    end

    BENCH <-->|"Bucle R2 (cierre de brechas)"| V2[/"Req. V.2"/]
    EXT --> G2{"G2: Mitigaciones con<br/>métrica / criterio de cierre"}
    G2 --> V3[/"V.3 (pre-empaquetado)"/]
    V3 --> NORM2["F5: Normalización estructural<br/>(esquema DDS)"]
    NORM2 --> SEG

    subgraph SEG["Segregación de Artefactos Base"]
        direction TB
        RF[/"RF (Requisitos)"/]
        CU[/"CU (Casos de uso)"/]
        RL[/"RL (Roles / RBAC)"/]
        LC[/"Límites y contratos"/]
    end

    SEG --> PKV3[/"PK - V.3<br/>(Paquete base DDS)"/]
```

### 1.2 Fase 0.1 — Roles, Auditoría de Necesidades y Cierre Documental

```mermaid
flowchart LR
    PKV3_IN[/"PK - V.3<br/>(Paquete base DDS)"/] --> DESC["F6: Descomposición<br/>de roles"]
    DESC --> POV

    subgraph POV["POV - roles"]
        direction LR
        LOOP["Loop: necesidades y puntos<br/>de vista por rol × artefacto"] --> PKPOV[/"PK - POV - RL<br/>(rol_nombre_necesidades.md)"/]
    end

    POV --> AUD
    PKV3_IN -->|"Trazabilidad directa"| AUD

    subgraph AUD["Auditoría de necesidades"]
        direction LR
        AUD_POV[/"PK - POV - RL"/] --> COMP["Comparación,<br/>agregación y<br/>Mesa de contradicción"]
        AUD_V3[/"PK - V.3"/] --> COMP
        COMP <-->|"Bucle R3: CONF-###"| RES["Endurecimiento,<br/>partición o compensación"]
        COMP --> PKV4[/"PK - V.4"/]
    end

    AUD --> G3{"G3: Conflictos resueltos<br/>sin empates vacíos"}
    G3 --> UNI["F8: Proceso Unicornio<br/>(delta post-V4)"]
    UNI --> NORM_INC["Normalización e<br/>incoherencias"]
    NORM_INC --> G4{"G4: Aprobación<br/>baseline DDS"}
    G4 --> DOC_END(("Creación<br/>documentaria<br/>(DDS listo SDD)"))
```

---

## 2. Flujo Integral Unificado (`F1–F8` · `G0–G4` · `R1–R3`)

Versión completa y **100% conectada** de la vista vertical (`Página-1` del archivo fuente), con todas las aristas faltantes incorporadas.

```mermaid
flowchart TD
    IDEA(["IDEA"]) --> G0{"G0: Alcance, semillas<br/>y reglas de repo"}
    G0 --> F1["F1: Descubrimiento paralelo<br/>por subagentes"]

    F1 --> R_FOROS["Rama Foros / Usuarios<br/>01_evidencia_foros.md"]
    F1 --> R_SOFT["Rama Softwares<br/>02_evidencia_softwares.md"]
    F1 --> R_ENC["Rama Encuestas<br/>03_evidencia_encuestas.md"]
    F1 --> R_DOC["Rama Documentos / Papers<br/>04_evidencia_docs.md"]

    R_FOROS --> F2["F2: Consolidación y limpieza<br/>(Req. V1)"]
    R_SOFT --> F2
    R_ENC --> F2
    R_DOC --> F2

    F2 <--> R1["Bucle R1: deduplicación,<br/>ambigüedad, evidencia"]
    F2 --> G1{"G1: Req. V1 atómicos<br/>y trazables"}

    G1 --> F3["F3: Benchmarking adversarial<br/>bench_software.md + CSV"]
    F3 --> F4["F4: Matriz de síntesis y<br/>plan de mitigación (Req. V2)"]
    F4 <--> R2["Bucle R2: ventajas y<br/>cierre de desventajas"]
    F4 --> G2{"G2: Mitigaciones con métrica<br/>o criterio de cierre"}

    G2 --> F5["F5: Consolidación pre-entrega (V3)<br/>Paquete base DDS + manifiesto"]
    F5 --> F6["F6: Multiplicación por roles<br/>y tensión dialéctica"]

    F6 --> ROL["Subagentes por rol × artefacto<br/>rol_nombre_necesidades.md"]
    F6 --> MESA["Mesa de contradicción"]
    ROL --> MESA
    MESA <--> R3["Bucle R3: CONF-### →<br/>endurecimiento, partición o compensación"]

    MESA --> G3{"G3: Conflictos resueltos<br/>sin empates vacíos"}
    G3 --> F7["F7: Segregación arquitectónica (V4)"]

    F7 --> O_REQ["Requisitos<br/>.md + .csv"]
    F7 --> O_CU["Casos de uso<br/>.md + .feature"]
    F7 --> O_RBAC["Roles / RBAC<br/>.md + .yaml/.csv"]
    F7 --> O_LIM["Límites y contratos<br/>.md + OpenAPI/JSON Schema/SQL/TS/.mmd"]

    O_REQ --> F8["F8: Proceso Unicornio<br/>(delta post-V4 + incoherencias)"]
    O_CU --> F8
    O_RBAC --> F8
    O_LIM --> F8

    F8 --> G4{"G4: Aprobación de baseline DDS"}
    G4 --> END_NODE(["DDS endurecido / listo para<br/>Spec-Driven Development"])
```

---

## 3. Registro de Mejoras y Correcciones Aplicadas

| Tipo | Antes | Después |
| :--- | :--- | :--- |
| **Aristas faltantes** | `Página-1` tenía desconectados `ROL`, `MESA`, `G3`, `F7`, sus 4 salidas, `F8`, `G4` y el cierre | Flujo conectado de extremo a extremo (`IDEA → G0 → F1..F8 → G4 → DDS endurecido`) |
| **Placeholder** | `BLOQUE 2` sin definir | `F3/F4: Benchmarking adversarial y Matriz de síntesis` |
| **Contenedores genéricos** | Dos `Vertical Container` sin nombre | `Refinamiento y Extracción (V.2 → V.3)` y `Segregación de Artefactos Base` |
| **Normalización duplicada** | Dos nodos idénticos `Normalización` | `Normalización inicial (deduplicación y evidencia)` y `Normalización estructural (esquema DDS)` |
| **Ramas y artefactos** | 3 ramas con notas vacías en `Fase 0.0` vs 4 ramas en `Página-1` | 4 ramas alineadas con nombres de archivo (`01_evidencia_foros.md` .. `04_evidencia_docs.md`) |
| **Ciclo `V.2`** | Aristas genéricas al contenedor sin salida | Bucle `R2` anclado a `F3/F4` con gate explícito `G2` |
| **Trazabilidad `PK - V.3`** | `PK - V.3` nacía bifurcado desde `POV - roles` | Arista directa `PK - V.3 → Auditoría de necesidades` |
| **Salida segregada** | Solo `RF`, `CU`, `RL` en `Fase 0.0` | Se incorpora `Límites y contratos` (alineado con `F7`) |
| **Gates de calidad** | Sin gates en `Fase 0.0 / 0.1` | Gates `G0`, `G1`, `G2`, `G3`, `G4` integrados en las tres vistas |
| **Tensión dialéctica** | Sin resolución de conflictos explícita en `Fase 0.1` | `Mesa de contradicción` + `Bucle R3: CONF-###` integrados |
| **Ortografía** | `SUBGENTES`, `op - ususarios`, `Auditoria`, `Compracón`, `Creación documenaria` | `SUBAGENTES`, `op - usuarios`, `Auditoría`, `Comparación`, `Creación documentaria` |
| **Pestaña vacía** | `Página-3` vacía en el JSON | Omitida en la documentación consolidada |

---

## 4. Contrato Coherente de Flujo de Información (Cadena Mapeada hasta `F2`)

Verifica que la **salida exacta** de cada paso sea la **entrada exacta** del siguiente, sin saltos de ruta ni contradicciones de estado:

| Etapa / Etiqueta | Skill / Subagentes | Entrada exacta | Salida exacta | Convención de estado |
| :--- | :--- | :--- | :--- | :--- |
| **`F0-INI-02` → `F0-GAT-06`** | `/f0-inicial` | Idea libre del usuario | `docs/discovery/00-madurez-y-decisiones.md` + `01..14-*.md` | `CONFIRMADO` · `HIPÓTESIS` · `RECOMENDACIÓN` · `P-XXX` |
| **`F0-PRO-10`** *(pre-investigación)* | `/dds-dag-bootstrap` *(Oleada 0 + A0)* | `docs/discovery/` | `docs/dds/00-gobernanza/` (`DOC-000`, `DOC-001`, `FAS-001`) | `[VERIFICADO]` *(desde `CONFIRMADO`)* · `[POR VERIFICAR]` *(desde `HIPÓTESIS`/`RECOMENDACIÓN`/`P-XXX`)* |
| **`F0-SUB-02`** (`F0-AGT-01..04`) | `/f0-investigacion-evidencia` + 4 subagentes | `docs/discovery/` + `docs/dds/00-gobernanza/` | `docs/fase-0/evidencia/01..04_evidencia_*.md` + **`00_resumen_evidencia.md`** + **`evidencia_consolidada.json`** | `Tier 1` · `Tier 2` · `Tier 3` + campo `contradice_a` |
| **`F0-PRO-11` → `F0-GAT-07`** | `/f0-unificacion-req-v1` | `00_resumen_evidencia.md` + `evidencia_consolidada.json` + `01..NN_evidencia_*.md` + `docs/dds/00-gobernanza/` | `docs/fase-0/requisitos/REQ_V1_Maestro_Unificado.md` (`Req. V.1`) + `req-v1-indice.yaml` + `req-v1-matriz.csv` + `handoff.yaml` | `EN_PROGRESO` → `CONSOLIDADO_CON_OBSERVACIONES` / `REQ_V1_CONSOLIDADO` (`[OK]` · `[CONFLICTO]` · `[POR DEFINIR]`) |
| **`F0-PRO-12` → `F0-PRO-13` → `F0-GAT-08`** | `/f0-benchmark-req-v2` *(Ciclo `V.2` · `ART-BMK-RF-001`)* | `Req. V.1` completo (Gate `G1` aprobado) + `01..04_evidencia_*.md` | `competidores.yaml` + `bench_software.md` + `.csv` + `REQ_V2_Sintesis_Mitigacion.md` + `req-v2-mitigaciones.yaml` + `req-v2-trazabilidad.csv` + `handoff.yaml` | `G1_APROBADO` → `G2_PENDIENTE` / `G2_APROBADO` (`Bucle R2`, máx. 3 iter., `MoSCoW`, 4 Bolsas) |
| **`F0-PRO-14` → `F0-ART-17`** | `/f0-benchmark-req-v2` *(Ciclo `V.3` tras `G2_APROBADO`)* | `Req. V.2` (`G2_APROBADO`) + `req-v2-mitigaciones.yaml` + `req-v2-trazabilidad.csv` | `REQ_V3_Preempaquetado.md` + `req-v3-catalogo.yaml` + `req-v3-matriz.csv` + `handoff.yaml` | `V3_PREEMPAQUETADO` *(bloquea `PK - V.3` hasta `F0-PRO-15`)* |
| **`F0-PRO-15` → `F0-SUB-04` → `F0-ART-22`** | `/f0-normalizacion-pk-v3` *(`STD-DDS-F5-001`)* | `V.3` completo (`G1_APROBADO`, `G2_APROBADO`) + `DOC-000` + `DOC-001` | `/pk-v3/` (`AGENTS.md`, `DOC-000`, `DOC-001`, `manifest-pk-v3.yaml`, `handoff.yaml`, `domains/01-rf..04-limites-contratos/`, `traceability/`) | `PK_V3_CONGELADO` *(`INV-01..06` + Gate `F5` `CHK-01..12`)* |
| **`F0-PRO-16`** *(Fase 0.1)* | `/f0-stakeholders-doc001` + `DOC-001-stakeholders` (`8+5+1`) | `/pk-v3/domains/03-rl/*` + `/pk-v3/handoff.yaml` + actas/organigrama/padrón | `outputs/registro-maestro/*` + `outputs/fichas/stk-NNN-slug.md` + `outputs/auditorias/*` + `outputs/handoff.yaml` | `candidato` → `verificado` / `rechazado` / `inactivo` (`CHK-01..05`) |
| **`F0-SUB-06` → `F0-ART-24`** *(Fase 0.1)* | `/f0-pov-roles` *(`FAS-006`)* | `/pk-v3/` (`PK_V3_CONGELADO`) + `DOC-001` (`DOC001_APROBADO`) | `pov-maestro.yaml` + `.md` + `contradicciones-constructivas.md` + `fichas/pov-rol-NNN.*` + `informe-auditoria-f0sub06.md` + `handoff.yaml` | `BLOQUEADO_ENTRADAS` → `EN_PROGRESO` → `EN_REVISION_CONFLICTOS` → `F0SUB06_APROBADO` (`CHK-01..06`) |
| **`F0-SUB-07` → `F0-ART-27` → `F0-GAT-09`** *(Fase 0.1)* | `/f0-auditoria-necesidades-pk-v4` | `PK - POV - RL` (`F0SUB06_APROBADO`) + `PK - V.3` (`PK_V3_CONGELADO`) | `/pk-v4/`: `PK_V4_Resumen_Auditoria.md` + `decisiones-agregacion.csv` + `pk-v4-delta.yaml` + `conflictos-resueltos.yaml` + `manifest-pk-v4.yaml` + `handoff.yaml` | `G3_PENDIENTE` → `G3_APROBADO` (`PK_V4_CONGELADO` · `Bucle R3`) |
| **`F0-PRO-18`** *(Fase 0.1)* | `/f0-proceso-unicornio` *(`F8` · `RD-07`)* | `/pk-v4/` (`G3_APROBADO`) + `/pk-v3/` + `PK - POV - RL` (solo lectura) | `/pk-v4/unicornio/`: `matriz-cobertura.csv` + `evaluacion-propuestas.csv` + `analisis-impacto-v4.md` + `informe-validacion-v4.md` + `handoff.yaml` | `F8_UNICORNIO_APROBADO` *(12 criterios · 7 decisiones · 5 controles)* |
| **`F0-PRO-19` → `F0-GAT-10`** *(Fase 0.1)* | `/f0-auditoria-incoherencias` | `/pk-v4/` + `/pk-v4/unicornio/` + `fuente_de_verdad` (solo lectura) | `/pk-v4/auditoria-final/`: `reporte-incoherencias.yaml` + `.md` + `hallazgos-incoherencias.csv` + `handoff.yaml` | `APROBADO` / `APROBADO_CON_OBSERVACIONES` / `RECHAZADO` (`G4`) |
| **`F0-FIN-01` / `F0-PRO-09`** *(Cierre)* | `/f0-cierre-documental` | `/pk-v4/auditoria-final/handoff.yaml` (`G4` aprobado) + paquetes upstream | `/dds-baseline-f0/`: `DDS_FINAL_RESUMEN.md` + `baseline-fase-0.yaml` + `indice-entregables-fase-0.csv` + `handoff-sdd.yaml` | `DDS_LISTO_SDD` *(conecta a `/pt #plan`, ISO 29148 y `.docx`)* |
