# Referencia Normativa Completa — `STD-DDS-F5-001` (`V.3 → PK - V.3`)

## 1. Matriz de Transformación (8 Bloques Canónicos de `V.3`)

| Bloque en `V.3` | IDs Origen | Dominio Destino (`PK - V.3`) | Artefactos Obligatorios |
| :--- | :--- | :--- | :--- |
| **1. Control y Gates** | `VER`, `G1`, `G2` | Gobernanza / Manifiesto | `handoff.yaml` + `manifest-pk-v3.yaml` |
| **2. Mapa de Módulos** | `MOD-00..NN` | Índice Maestro DDS | `DOC-000-indice.md` + `specs/mod/MOD-XX.md` |
| **3. Actores y Roles Base** | `ACT-XX`, `ROL-XX` | `03-rl/` | `RL-rbac-matriz.csv` + `RL-actores-roles.yaml` |
| **4. Requisitos Funcionales** | `RF-[MOD]-XXX` | `01-rf/` | `rf/RF-[MOD]-XXX.md` + `RF-inventario.csv` |
| **5. Requisitos No Funcionales** | `RNF-XXX` | `01-rf/` + `04-limites-contratos/` | `rnf/RNF-XXX.md` + `contracts/sla-umbrales.yaml` |
| **6. Casos de Uso** | `CU-[MOD]-XXX` | `02-cu/` | `specs/CU-[MOD]-XXX.md` (`Mermaid`) + `features/CU-[MOD]-XXX.feature` (`Gherkin`) |
| **7. Reglas de Negocio** | `RN-XXX` | `04-limites-contratos/` | `RN-reglas-negocio.yaml` + `specs/rn/RN-XXX.md` |
| **8. Exclusiones y Trazabilidad** | `EXC-XXX`, `GAP-XXX`, `MIT-XXX` | `traceability/` | `trazabilidad-v1-v3.csv` + `EXC-wont-have.yaml` |

## 2. Topología Exacta de `/pk-v3`

```text
/pk-v3
├── AGENTS.md
├── DOC-000-indice.md
├── DOC-001-glosario.yaml
├── manifest-pk-v3.yaml
├── handoff.yaml
├── adr/
│   └── ADR-XXX-titulo.md
├── domains/
│   ├── 01-rf/
│   │   ├── RF-inventario.csv
│   │   ├── rf/RF-[MOD]-XXX.md
│   │   └── rnf/RNF-XXX.md
│   ├── 02-cu/
│   │   ├── specs/CU-[MOD]-XXX.md
│   │   └── features/CU-[MOD]-XXX.feature
│   ├── 03-rl/
│   │   ├── RL-actores-roles.yaml
│   │   └── RL-rbac-matriz.csv
│   └── 04-limites-contratos/
│       ├── RN-reglas-negocio.yaml
│       ├── fronteras-modulos.md
│       ├── estados-validos.yaml
│       └── schemas/
└── traceability/
    ├── trazabilidad-v1-v3.csv
    └── EXC-wont-have.yaml
```

## 3. Campos Mínimos por Entidad
- **`RF-[MOD]-XXX`:** `id`, `modulo`, `nombre`, `descripcion`, `actor`, `reglas_rn[]`, `criterios_aceptacion[]`, `moscow`, `bolsa_origen`, `mitigaciones[]`, `cu_asociados[]`, `fuentes[]`, `estado`.
- **`RNF-XXX`:** `id`, `categoria` *(ISO 25010)*, `metrica_objetivo` *(número + unidad)*, `rf_afectados[]`, `origen_mitigacion`, `criterio_verificacion`.
- **`CU-[MOD]-XXX`:** `id`, `modulo`, `rf_asociados[]`, `actor_principal`, `actores_secundarios[]`, `precondiciones[]`, `flujo_principal[]`, `alternos_excepciones[]`, `postcondiciones[]`, `datos_clave[]`.
- **`RN-XXX`:** `id`, `nombre`, `enunciado_normativo` *(DEBE/NO DEBE)*, `aplica_a[]`, `normativa_o_evidencia`.

## 4. Trío de Ejemplos (`Caso A / B / C`)
- **Caso A (Válido):** `RF-INV-001` atómico vinculado a `MOD-02`, `ROL-03`, `CU-INV-001` (`.feature`), `RN-014` y `RNF-003` (`p95 <= 250 ms`) → `APROBADO`.
- **Caso B (Borde):** `EXC-008` (`Won't have`) va solo a `EXC-wont-have.yaml` + `AGENTS.md`; `CONF-012` (`[RIESGO_ACEPTADO]`) apunta a `adr/ADR-004` → `APROBADO`.
- **Caso C (Inválido):** `RF-VEN-010` ("emitir factura, anularla y ver reporte de forma rápida y segura") → `REJECTED [ERR-F5-ATOMICITY-01, ERR-F5-VAGUE-NFR-02, ERR-F5-UNMAPPED-ROLE-03]`.

## 5. Buenas Prácticas vs. Anti-Patrones
| Dimensión | DO | DON'T |
| :--- | :--- | :--- |
| **Volumen** | `.csv` / `.yaml` para listas `≥ 15` ítems | 50 requisitos en prosa Markdown |
| **Datos** | `JSON Schema` / `YAML` / `Zod` | Describir campos en párrafos |
| **Flujos** | `Gherkin (.feature)` + `Mermaid` | Narrativa sin manejo de fallos |
| **Contexto** | Fichas atómicas `≤ 250` líneas | Monolito de 4,000 líneas |
| **Continuidad** | Actualizar `handoff.yaml` y `DOC-000` | Depender del historial del chat |
| **Anti-drift** | Referenciar `RN-XXX` y `DOC-001` por ID | Duplicar reglas en 5 archivos |
