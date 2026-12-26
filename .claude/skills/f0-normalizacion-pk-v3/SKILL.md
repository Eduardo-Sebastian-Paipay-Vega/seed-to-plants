---
name: f0-normalizacion-pk-v3
description: Implementa el estándar normativo obligatorio `STD-DDS-F5-001` para ejecutar `F5` (`F0-PRO-15`: Normalización estructural DDS) y congelar `F0-SUB-04` (`PK - V.3`). Transforma sin pérdida el catálogo unificado `V.3` (`REQ_V3_Preempaquetado.md`, `req-v3-catalogo.yaml`, `req-v3-matriz.csv`, `handoff.yaml`) en 4 dominios segregados (`01-rf`, `02-cu`, `03-rl`, `04-limites-contratos`) + capa de gobernanza (`AGENTS.md`, `DOC-000-indice.md`, `DOC-001-glosario.yaml`, `manifest-pk-v3.yaml`, `handoff.yaml`, `adr/`) y trazabilidad (`trazabilidad-v1-v3.csv`, `EXC-wont-have.yaml`). Exige las 6 invariantes (`INV-01..06`), los 5 mecanismos anti-alucinación por ficha, Tabla de Ambigüedad Cero, ejemplos A/B/C y los 12 ítems binarios del Gate `F5` (`CHK-01..CHK-12`).
---

# `/f0-normalizacion-pk-v3` — Estándar de Normalización y Estructuración DDS (`STD-DDS-F5-001`)

Ejecuta **`F5` (`F0-PRO-15`)** y emite el paquete congelado **`F0-SUB-04` (`PK - V.3`)** transformando sin pérdida los 8 bloques canónicos de `V.3` en **4 dominios independientes + capa de gobernanza + trazabilidad**, listos para consumo determinista por agentes de IA y equipos de ingeniería.

> [!IMPORTANT]
> **Frontera arquitectónica:**
> - **`V.3` (entrada):** catálogo maestro unificado (`Must`/`Should`/`Could` + `Won't have`) con `G1_APROBADO` y `G2_APROBADO`.
> - **`PK - V.3` (salida):** paquete DDS normalizado y segregado en **`01-rf/`**, **`02-cu/`**, **`03-rl/`**, **`04-limites-contratos/`** + gobernanza + `traceability/`.
> - **Referencia completa:** [`references/estandar-pk-v3.md`](references/estandar-pk-v3.md) (topología `/pk-v3`, campos mínimos por entidad, DO/DON'T y ejemplos `Caso A/B/C`).

---

## 1. Contrato Entrada → Salida (`STD-DDS-F5-001`)

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Etiquetas cubiertas** | `F0-PRO-15`, `F0-SUB-04`, `F0-ART-18..22` *(equiv. Flujo Integral: `F0-PRO-04`)* |
| **Entradas canónicas (`V.3`)** | `docs/fase-0/requisitos/REQ_V3_Preempaquetado.md`, `req-v3-catalogo.yaml`, `req-v3-matriz.csv`, `handoff.yaml` + gobernanza desde `docs/dds/00-gobernanza/` (`doc-000-indice-maestro.md` → `DOC-000-indice.md`, `doc-001-glosario-canonico.md` → `DOC-001-glosario.yaml`) |
| **Salidas obligatorias (`/pk-v3`)** | **Gobernanza:** `AGENTS.md`, `DOC-000-indice.md`, `DOC-001-glosario.yaml`, `manifest-pk-v3.yaml`, `handoff.yaml`, `adr/ADR-XXX.md`<br>**`01-rf/`:** `RF-inventario.csv`, `rf/RF-[MOD]-XXX.md`, `rnf/RNF-XXX.md`<br>**`02-cu/`:** `specs/CU-[MOD]-XXX.md` *(Mermaid)*, `features/CU-[MOD]-XXX.feature` *(Gherkin)*<br>**`03-rl/`:** `RL-actores-roles.yaml`, `RL-rbac-matriz.csv`<br>**`04-limites-contratos/`:** `RN-reglas-negocio.yaml`, `fronteras-modulos.md`, `estados-validos.yaml`, `schemas/` *(JSON Schema / Zod / OpenAPI stub)*<br>**`traceability/`:** `trazabilidad-v1-v3.csv`, `EXC-wont-have.yaml` |
| **Estado de salida** | `PK_V3_CONGELADO` *(habilita **`Fase 0.1`**: `F0-SUB-05` / `F0-PRO-16`)* |

---

## 2. Las 6 Invariantes Obligatorias (`RFC 2119`)

- **R-01 (`INV-01` Atomicidad) DEBE:** `1 ID = 1 responsabilidad`. Ningún `RF` ni `CU` **DEBE** mezclar dos operaciones independientes.
- **R-02 (`INV-02` Vocabulario Único) DEBE:** usar exactamente los términos de `DOC-001-glosario.yaml`. Prohibidos sinónimos en prosa.
- **R-03 (`INV-03` Integridad Referencial) DEBE:** vincular todo `RF` a `MOD-XX`, `ACT-XX`/`ROL-XX` y al menos un `CU`; todo `RNF` con métrica cuantitativa medible. Cero IDs huérfanos.
- **R-04 (`INV-04` Cero Contradicciones Abiertas) NO DEBE:** admitir `CONF-XXX` bloqueantes sin `RESUELTO` o `[RIESGO_ACEPTADO]` respaldado por `ADR-XXX`.
- **R-05 (`INV-05` Separación Estricta de Dominios) NO DEBE:** repetir flujos paso a paso en `01-rf/`, ni matrices de permisos fuera de `03-rl/`, ni invariantes globales duplicadas fuera de `04-limites-contratos/`.
- **R-06 (`INV-06` Congelamiento con Trazabilidad 100%) DEBE:** conservar el 100% de los IDs originales, incluidos `EXC-XXX` (`Won't have`) en `EXC-wont-have.yaml` y `AGENTS.md`.

Además, **toda ficha `.md` interna DEBE incluir los 5 mecanismos anti-alucinación**: (1) **frontmatter YAML** (`id`, `slug`, `categoria`, `version`, `dependencias[]`, `relacionados[]`), (2) reglas `R-XX` RFC 2119 con umbrales numéricos, (3) Tabla de Ambigüedad Cero, (4) Trío de ejemplos `A/B/C`, y (5) Checklist binario `CHK-XX`.

---

## 3. Tabla de Ambigüedad Cero (`F5`)

| Dato faltante / anomalía en `V.3` | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| `RNF` sin métrica numérica | Inventar SLA (ej. `99.9%`) | **DETENER**, marcar `[BLOQUEO_RNF_SIN_METRICA]` en `handoff.yaml` y pedir umbral |
| `RF` sin `CU` asociado | Omitir o inventar flujo complejo | Crear stub trazado `PENDIENTE_REFINAMIENTO` o **DETENER** si es `Must` |
| Término fuera de `DOC-001-glosario.yaml` | Propagarlo como sinónimo | Mapear al término canónico o registrar alta formal en `DOC-001-glosario.yaml` |
| Conflicto `CONF-XXX` abierto | Elegir la opción más simple | **RECHAZAR** (`ERR-INV-04`) hasta resolución firmada o `ADR` con `[RIESGO_ACEPTADO]` |
| Rol en `CU` ausente en `RL-rbac-matriz.csv` | Dar lectura por defecto | **BLOQUEAR** ficha (`ERR-INV-03`) y exigir alta explícita en `03-rl/` |

---

## 4. Checklist Binario de Aprobación — `Gate F5` (`PK_V3_CONGELADO`)

- [ ] `CHK-01`: `manifest-pk-v3.yaml` confirma `G1_APROBADO`, `G2_APROBADO` y hash de origen de `V.3`.
- [ ] `CHK-02`: Conteo 1:1 de `RF`, `RNF`, `CU`, `RN`, `ROL` y `EXC` respecto a `req-v3-catalogo.yaml`.
- [ ] `CHK-03`: Atomicidad verificada (`INV-01`).
- [ ] `CHK-04`: 100% de entidades, roles y estados existen en `DOC-001-glosario.yaml` (`INV-02`).
- [ ] `CHK-05`: Cero IDs huérfanos entre `RF ↔ MOD ↔ ROL ↔ CU ↔ RN ↔ RNF` (`INV-03`).
- [ ] `CHK-06`: 100% de `RNF` con métrica numérica + unidad + criterio de verificación.
- [ ] `CHK-07`: Cero `CONF-XXX` abiertos sin resolución o `[RIESGO_ACEPTADO]` + `ADR` (`INV-04`).
- [ ] `CHK-08`: Los 4 dominios (`01-rf`, `02-cu`, `03-rl`, `04-limites-contratos`) sin solapamiento (`INV-05`).
- [ ] `CHK-09`: Toda ficha `.md` contiene Frontmatter YAML, `R-XX`, Ambigüedad Cero, ejemplos A/B/C y checklist.
- [ ] `CHK-10`: Todo `CU` tiene `.feature` (Gherkin) y diagrama `Mermaid`.
- [ ] `CHK-11`: 100% de `EXC-XXX` (`Won't have`) en `EXC-wont-have.yaml` y prohibiciones de `AGENTS.md` (`INV-06`).
- [ ] `CHK-12`: `DOC-000-indice.md` y `handoff.yaml` reflejan `PK_V3_CONGELADO` y siguiente paso.

> **Handoff:** al cerrar `Gate F5`, `/pk-v3` (`PK_V3_CONGELADO`) entra directamente a **`Fase 0.1` (`F0-SUB-05` — `F0-PRO-16`: Descomposición de roles y `POV - roles`)** y también por trazabilidad directa a **`Auditoría de necesidades`**.
