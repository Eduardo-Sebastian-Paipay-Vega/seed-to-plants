# Especificación y Auditoría del **Flujo BSEG** — `Fase 0` (`Fase 0.0` + `Fase 0.1`)

> **Alcance de este documento:** únicamente el **flujo DDS de `Fase 0`** (skills operativas, subagentes de evidencia, paquetes modulares, contratos `Entrada → Salida`, numeración `F1–F8`, gates `G0–G4` y validadores ejecutables).  
> **Mantenimiento del repositorio (meta-skills, deuda documental, Git):** separado en [`TECH_DEBT_FASE_0.md`](TECH_DEBT_FASE_0.md).

---

## 1. Registro Canónico de Identificadores (Cero Colisiones)

| ID Canónico | Artefacto / Proceso | Fase | Nota |
| :---: | :--- | :---: | :--- |
| **`DOC-000`** | Índice Maestro y Mapa de Módulos (`doc-000-indice-maestro.md` → `DOC-000-indice.md`) | `Fase 0.0` | Único |
| **`DOC-001`** | Glosario Canónico (`doc-001-glosario-canonico.md` → `DOC-001-glosario.yaml`) | `Fase 0.0` | Reservado exclusivamente al glosario |
| **`DOC-002`** | Mecanismo de Stakeholders y Beneficiarios (`DOC-002-stakeholders`) | `Fase 0.1` | Estado lógico: **`DOC002_APROBADO`**. *(Por compatibilidad física se conservan los slugs heredados `DOC-001-stakeholders/`, `/f0-stakeholders-doc001`, `informe-auditoria-doc001.md`, `validate-doc001.mjs` y el alias `DOC001_APROBADO` en sus scripts; no confundir con el Glosario `DOC-001`.)* |
| **`FAS-001`** | Compuertas de Calidad (`fas-001-compuertas-calidad.md`) | `Fase 0.0` | Reservado exclusivamente a gates |
| **`FAS-006`** | Subfase `F0-SUB-06` (`POV - roles`) | `Fase 0.1` | Único |
| **`FAS-008`** | Mecanismo de Funciones Unicornio (`F0-PRO-18` / `F8`) | `Fase 0.1` | Renombrado desde `FAS-001` para evitar colisión |
| **`FAS-019`** | Pipeline Híbrido de Auditoría de Incoherencias (`F0-PRO-19` / `G4`) | `Fase 0.1` | Identificador propio |

---

## 2. Mapa End-to-End del Flujo DDS (`Mermaid` con Dependencias Completas)

```mermaid
flowchart TD
    IDEA(["IDEA"]) --> F0I["/f0-inicial<br/>(G0 · docs/discovery/ + fuentes-externas/)"]
    F0I -->|"docs/discovery/*"| DAG["/dds-dag-bootstrap<br/>(F1 · SOLO Oleada 0 + Filtro A0)"]
    DAG -->|"docs/dds/00-gobernanza/*"| INV["/f0-investigacion-evidencia<br/>(F0-SUB-02)"]
    INV --> A1["AGT-F0-USUARIOS → 01_evidencia_foros.md"]
    INV --> A2["AGT-F0-SOFTWARES → 02_evidencia_softwares.md"]
    INV --> A3["AGT-F0-ENCUESTAS → 03_evidencia_encuestas.md"]
    INV --> A4["AGT-F0-PAPERS → 04_evidencia_docs.md"]
    A1 & A2 & A3 & A4 --> U["/f0-unificacion-req-v1<br/>(F2 · V.1 / R1 / G1)"]
    U -->|"REQ_V1_* + .yaml + .csv"| B["/f0-benchmark-req-v2<br/>(F3/F4 · V.2 / R2 / G2 → V.3)"]
    B -->|"REQ_V3_Preempaquetado + .yaml + .csv"| N["/f0-normalizacion-pk-v3<br/>(F5 · PK - V.3)"]

    N -->|"/pk-v3/ (PK_V3_CONGELADO)"| STK["/f0-stakeholders-doc001<br/>(F6 · DOC-002 · 8+5+1)"]
    F0I -.->|"fuentes-externas/ (actas, organigrama, padrón)"| STK
    STK -->|"DOC001_APROBADO"| POV["/f0-pov-roles<br/>(F6 · F0-SUB-06 / FAS-006)"]
    N -.->|"solo lectura"| POV

    POV -->|"PK - POV - RL"| AUD["/f0-auditoria-necesidades-pk-v4<br/>(F7 · PK - V.4 / R3 / G3)"]
    N -.->|"solo lectura"| AUD

    AUD -->|"/pk-v4/ (G3_APROBADO)"| UNI["/f0-proceso-unicornio<br/>(F8 · FAS-008 / RD-07)"]
    N -.->|"solo lectura"| UNI
    POV -.->|"solo lectura"| UNI

    UNI -->|"/pk-v4/unicornio/ (F8_UNICORNIO_APROBADO)"| INC["/f0-auditoria-incoherencias<br/>(F0-PRO-19 / FAS-019 / G4)"]
    AUD -.->|"solo lectura"| INC
    N -.->|"fuente_de_verdad"| INC
    STK -.->|"fuente_de_verdad"| INC

    INC -->|"APROBADO / APROBADO_CON_OBS"| FIN["/f0-cierre-documental<br/>(F0-FIN-01)"]
    INC -->|"RECHAZADO (remediación)"| AUD
    FIN --> SDD(["/dds-baseline-f0/ → /pt #plan<br/>+ ISO 29148 + Oleadas 1–4 (carpetas 01..06)"])
```

---

## 3. Correspondencia Completa `F1–F8` y `G0–G4` (Cero Saltos)

| Código | Nombre | Skill / Proceso | Gate |
| :---: | :--- | :--- | :---: |
| **`F0` / `G0`** | Descubrimiento inicial + recolección de `fuentes-externas/` | `/f0-inicial` | **`G0`** |
| **`F1`** | Gobernanza base (`Oleada 0` + Filtro `A0`) + investigación paralela | `/dds-dag-bootstrap` *(solo Oleada 0 en `Fase 0`)* → `/f0-investigacion-evidencia` (`4` subagentes) | `A0` / `Tier 1–3` |
| **`F2`** | Unificación y consolidación (`Req. V.1`) | `/f0-unificacion-req-v1` (`Bucle R1`) | **`G1`** |
| **`F3` / `F4`** | Benchmarking adversarial + Matriz de síntesis/mitigación (`Req. V.2` → `V.3`) | `/f0-benchmark-req-v2` (`ART-BMK-RF-001`, `Bucle R2`) | **`G2`** |
| **`F5`** | Normalización estructural y segregación (`PK - V.3`) | `/f0-normalizacion-pk-v3` (`STD-DDS-F5-001`) | **`F5`** (`INV-01..06`) |
| **`F6`** | Descomposición de roles + análisis POV multi-rol (`PK - POV - RL`) | `/f0-stakeholders-doc001` (`DOC-002`) → `/f0-pov-roles` (`FAS-006`) | `CHK-01..05` / `CHK-01..06` |
| **`F7`** | Auditoría de necesidades y delta consolidado (`PK - V.4`) | `/f0-auditoria-necesidades-pk-v4` (`Bucle R3`) | **`G3`** |
| **`F8`** | Proceso Unicornio (delta post-V4 + oportunidades + regresión) | `/f0-proceso-unicornio` (`FAS-008` / `RD-07`) | `F8_UNICORNIO_APROBADO` |
| **`Cierre`** | Auditoría de incoherencias (`G4`) + empaquetado final (`DDS_LISTO_SDD`) | `/f0-auditoria-incoherencias` (`FAS-019`) → `/f0-cierre-documental` | **`G4`** |

---

## 4. Contrato Exacto de Entradas y Salidas por Etapa

### 4.1 `Fase 0.0`

| Etapa | Skill | Entradas exactas | Salidas exactas | Gate / Estado |
| :--- | :--- | :--- | :--- | :--- |
| **`G0`** | [`/f0-inicial`](../../.claude/skills/f0-inicial/SKILL.md) | Idea libre del usuario | `docs/discovery/00..14-*.md`, `discovery-state.yaml`, `requisitos-preliminares.csv`, **`fuentes-externas/`** *(actas, organigrama, padrón o `P-XXX`)*, `handoff.yaml` | `CONFIRMADO` · `HIPÓTESIS` · `RECOMENDACIÓN` · `P-XXX` |
| **`F1a`** | [`/dds-dag-bootstrap`](../../.claude/skills/dds-dag-bootstrap/SKILL.md) | `docs/discovery/` | **Solo Oleada 0 en `Fase 0`:** `docs/dds/00-gobernanza/` (`doc-000-indice-maestro.md`, `doc-001-glosario-canonico.md`, `fas-001-compuertas-calidad.md`). *(Las **Oleadas 1–4**, materializadas en las carpetas `docs/dds/01..06/`, pasan a **`Fase 1`**.)* | Filtro `A0` (`[VERIFICADO]` / `[POR VERIFICAR]`) |
| **`F1b`** | [`/f0-investigacion-evidencia`](../../.claude/skills/f0-investigacion-evidencia/SKILL.md) | `docs/discovery/` + `docs/dds/00-gobernanza/` | `docs/fase-0/evidencia/01..04_evidencia_*.md`, `00_resumen_evidencia.md`, `evidencia_consolidada.json`, `handoff.yaml` | `Tier 1–3` / Descartar ruido |
| **`F2`** | [`/f0-unificacion-req-v1`](../../.claude/skills/f0-unificacion-req-v1/SKILL.md) | `00_resumen_evidencia.md`, `evidencia_consolidada.json`, `01..NN_evidencia_*.md`, `docs/dds/00-gobernanza/` | `docs/fase-0/requisitos/REQ_V1_Maestro_Unificado.md`, `req-v1-indice.yaml`, `req-v1-matriz.csv`, `handoff.yaml` | **`G1`** (`REQ_V1_CONSOLIDADO`) |
| **`F3/F4`** | [`/f0-benchmark-req-v2`](../../.claude/skills/f0-benchmark-req-v2/SKILL.md) | `Req. V.1` (`G1`) + `01..04_evidencia_*.md` | `docs/fase-0/benchmark/` (`competidores.yaml`, `bench_software.md/.csv`) + `REQ_V2_*` → *(tras `G2_APROBADO`)* `REQ_V3_Preempaquetado.md`, `req-v3-catalogo.yaml`, `req-v3-matriz.csv`, `handoff.yaml` | **`G2`** (`G2_APROBADO`) → `V3_PREEMPAQUETADO` |
| **`F5`** | [`/f0-normalizacion-pk-v3`](../../.claude/skills/f0-normalizacion-pk-v3/SKILL.md) | `V.3` (`G1`, `G2`) + `docs/dds/00-gobernanza/` | `/pk-v3/`: `AGENTS.md`, `DOC-000-indice.md`, `DOC-001-glosario.yaml`, `manifest-pk-v3.yaml`, `handoff.yaml`, `adr/`, `domains/01-rf..04-limites-contratos/`, `traceability/` (`trazabilidad-v1-v3.csv`, `EXC-wont-have.yaml`) | **`F5`** (`PK_V3_CONGELADO`) |

### 4.2 `Fase 0.1`

| Etapa | Skill / Paquete | Entradas exactas | Salidas exactas | Gate / Estado |
| :--- | :--- | :--- | :--- | :--- |
| **`F6a`** | [`/f0-stakeholders-doc001`](../../.claude/skills/f0-stakeholders-doc001/SKILL.md) (`DOC-002`) | `/pk-v3/domains/03-rl/*`, `/pk-v3/handoff.yaml` + **`docs/discovery/fuentes-externas/`** | `.agent-system/processes/DOC-001-stakeholders/outputs/`: `registro-maestro.yaml/.md`, `fichas/stk-NNN-slug.md`, `auditorias/informe-auditoria-doc001.md`, `handoff.yaml` | `CHK-01..05` (**`DOC002_APROBADO`** · alias `DOC001_APROBADO`) |
| **`F6b`** | [`/f0-pov-roles`](../../.claude/skills/f0-pov-roles/SKILL.md) (`FAS-006`) | `/pk-v3/` + `DOC-002` *(solo lectura)* | `.agent-system/processes/F0-SUB-06-pov-roles/outputs/`: `pov-maestro.yaml/.md`, `contradicciones-constructivas.md`, `fichas/pov-rol-NNN-*.yaml/.md`, `informe-auditoria-f0sub06.md`, `handoff.yaml` | `CHK-01..06` (`F0SUB06_APROBADO`) |
| **`F7`** | [`/f0-auditoria-necesidades-pk-v4`](../../.claude/skills/f0-auditoria-necesidades-pk-v4/SKILL.md) | `PK - POV - RL` + `PK - V.3` *(solo lectura)* | `/pk-v4/`: `PK_V4_Resumen_Auditoria.md`, `decisiones-agregacion.csv`, `pk-v4-delta.yaml`, `conflictos-resueltos.yaml`, `manifest-pk-v4.yaml`, `handoff.yaml` | **`G3`** (`G3_APROBADO`) |
| **`F8`** | [`/f0-proceso-unicornio`](../../.claude/skills/f0-proceso-unicornio/SKILL.md) (`FAS-008`) | `/pk-v4/` + `/pk-v3/` + `PK - POV - RL` *(solo lectura)* | `/pk-v4/unicornio/`: `matriz-cobertura.csv`, `evaluacion-propuestas.csv`, `analisis-impacto-v4.md`, `informe-validacion-v4.md`, `handoff.yaml` | `F8_UNICORNIO_APROBADO` |
| **`G4`** | [`/f0-auditoria-incoherencias`](../../.claude/skills/f0-auditoria-incoherencias/SKILL.md) (`FAS-019`) | `/pk-v4/` + `/pk-v4/unicornio/` + `fuente_de_verdad` (`/pk-v3/` + `DOC-002`) | `/pk-v4/auditoria-final/`: `reporte-incoherencias.yaml/.md`, `hallazgos-incoherencias.csv`, `handoff.yaml` | **`G4`** (`APROBADO` \| `APROBADO_CON_OBSERVACIONES` \| `RECHAZADO → F7`) |
| **`FIN`** | [`/f0-cierre-documental`](../../.claude/skills/f0-cierre-documental/SKILL.md) | `/pk-v4/auditoria-final/handoff.yaml` (`G4`) + paquetes upstream | `/dds-baseline-f0/`: `DDS_FINAL_RESUMEN.md`, `baseline-fase-0.yaml`, `indice-entregables-fase-0.csv`, `handoff-sdd.yaml` | `DDS_LISTO_SDD` → destino explícito abajo |

**Destino downstream explícito tras `F0-FIN-01` (`DDS_LISTO_SDD`):**
- **Planificación SDD (`Fase 1`):** [`.claude/skills/pt/SKILL.md`](../../.claude/skills/pt/SKILL.md) (`/pt #plan`, usando `spec-kit` o `openspec`).
- **Especificación normativa ISO 29148 / `.docx`:** `/spec-brs`, `/spec-conops`, `/spec-opscon`, `/spec-strs`, `/spec-srs`, `/generador-requerimientos-csv`, `/spec-deliverables-docx`.
- **Oleadas `1–4` (carpetas `docs/dds/01..06/`):** continuación de [`/dds-dag-bootstrap`](../../.claude/skills/dds-dag-bootstrap/SKILL.md) ya sobre el Baseline DDS aprobado.

### 4.3 Subagentes de Evidencia (`F0-SUB-02`) y Paquete Modular `DOC-002` (`8 + 5 + 1`)

| ID / Etiqueta | Archivo único de salida | Enfoque / Fuentes principales |
| :--- | :--- | :--- |
| `AGT-F0-USUARIOS` (`F0-AGT-01`) | `01_evidencia_foros.md` (`EV-USU-*`) | Reddit, G2/Capterra/TrustRadius, GitHub Issues, App Store/Play (2–3★), Stack Overflow, Hacker News, Product Hunt (`Tier 2/3`) |
| `AGT-F0-SOFTWARES` (`F0-AGT-02`) | `02_evidencia_softwares.md` (`EV-SW-*`) | Docs oficiales, Changelogs, `llms.txt`/`llms-full.txt`, repos (`openapi.yaml`, schemas), AlternativeTo/SaaSHub, Status Pages (`Tier 1/2`) |
| `AGT-F0-ENCUESTAS` (`F0-AGT-03`) | `03_evidencia_encuestas.md` (`EV-ENC-*`) | W3C, IETF RFCs, OWASP, NIST, Kaggle, HF Datasets, SO Dev Survey, `datosabiertos.gob.pe`, `data.gov`, Banco Mundial, CEPAL, `.gob`/`.gov` (`Tier 1/2`) |
| `AGT-F0-PAPERS` (`F0-AGT-04`) | `04_evidencia_docs.md` (`EV-PAP-*`) | Semantic Scholar, OpenAlex, arXiv/bioRxiv/medRxiv, CORE, BASE, ALICIA, RENATI, LA Referencia, SciELO, Google Scholar *(descubrimiento)* (`Tier 1/2`) |

**Paquete `DOC-002` (`8 + 5 + 1` en [`.agent-system/processes/DOC-001-stakeholders/`](../../.agent-system/processes/DOC-001-stakeholders/README.md)):** `1` Orquestador (`AG-00`) · `8` Skills (`SK-01..SK-08`: fundamentos, taxonomía, esquemas, verificación, cálculo, flujos, guardrails, auditoría) · `5` Agentes (`AG-01` identificación, `AG-02` verificación, `AG-03` parametrización, `AG-04` cálculo, `AG-05` auditoría) · contratos compartidos (`enums`, `calculos.yaml`, `errors.yaml`, `rules-rfc2119.yaml`, `limites-cuantitativos.yaml`, `catalogo-parametros.csv` 19×9, `registro-maestro.schema.json`).

---

## 5. Cobertura de Validadores Ejecutables (Estado Real y Brechas)

| Fase | Gate / Artefacto | Validador ejecutable | Estado actual |
| :--- | :--- | :--- | :---: |
| **`Fase 0.0`** | `G0`, `A0`, `G1`, `G2`, `F5` | *(sin script JS dedicado todavía — solo checklists binarios `CHK-XX` en cada `SKILL.md`)* | 🟡 **Brecha conocida** |
| **`Fase 0.1`** | `F6a` (`DOC-002`) | `validate-doc001.mjs` (`--self-test` OK) | ✅ Ejecutable |
| **`Fase 0.1`** | `F6b` (`FAS-006`) | `validate-f0sub06.mjs` (`--self-test` OK) | ✅ Ejecutable |
| **`Fase 0.1`** | `F7` (`G3` / `PK - V.4`) | *(sin script JS dedicado todavía — solo checklist `CHK-01..05` en `SKILL.md`)* | 🟡 **Brecha conocida** |
| **`Fase 0.1`** | `F8` (`FAS-008`) | `validate-unicornio.mjs` (`--self-test` OK) | ✅ Ejecutable |
| **`Fase 0.1`** | `G4` (`FAS-019`) | `validate-incoherencias.mjs` (`--self-test` OK) | ✅ Ejecutable |

---

## 6. Checklist de Arquitectura del Flujo (`Fase 0`)

- [ ] Confirmar si se prioriza crear validadores JS para **`Fase 0.0` (`G1`/`G2`/`F5`)** y **`G3` (`pk-v4`)** para cerrar la simetría con `Fase 0.1`.
- [ ] Validar los umbrales `[INFERIDO]` (`PV-01..03` de `DOC-002`, `FAS-006`, `FAS-008` y `tolerancia_numerica: 0.01` de `FAS-019`).
- [ ] Ejecutar un **caso piloto E2E real** (*vertical slice*) recorriendo `G0 → G4 → DDS_LISTO_SDD`.
- [ ] Evaluar un meta-orquestador `/f0` (*Express / Full*) para proyectos pequeños o medianos.
