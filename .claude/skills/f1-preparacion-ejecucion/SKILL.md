---
name: f1-preparacion-ejecucion
description: Ejecuta la **`Fase 1` (Preparación de la Ejecución del Dominio)** bajo metodología DDS y arquitectura **`Go-First` con especialización políglota** (`Go` default, `Python` IA/ML/RAG/NLP, `Rust` seguridad/aislamiento/rendimiento crítico). A partir de `/dds-baseline-f0/` (`Fase 0`), produce de forma controlada (`F1-G0`..`F1-G5`) los 10 artefactos obligatorios (`F1-ART-01`..`F1-ART-10`: inventario, descomposición de funciones/subfunciones, matriz de lenguajes, mapa de módulos, flujos de ejecución en 10 pasos, contratos, modelo de datos/estados, ADRs, plan DAG `First Go` y matriz de pruebas/aceptación) sin escribir código de producción. Incluye `scripts/validate-f1.mjs`.
---

# `/f1-preparacion-ejecucion` — Mapa Maestro de Ejecución (`Fase 1` · `Go-First`)

Transforma el Baseline DDS de **`Fase 0`** (`/dds-baseline-f0/`) en los **10 artefactos contractuales (`F1-ART-01` .. `F1-ART-10`)** que permiten ejecutar posteriormente el núcleo **`First Go`** sin reinterpretar requisitos ni improvisar arquitectura.

> Referencias (*progressive disclosure*):
> - [`references/catalogo-f1-art-01-10.md`](references/catalogo-f1-art-01-10.md) — esquemas, columnas y plantillas de `F1-ART-01` .. `F1-ART-10`.
> - [`scripts/validate-f1.mjs`](scripts/validate-f1.mjs) — validador ejecutable de invariantes `Go-First`, DAG sin ciclos y blindaje `FAS-001-PLAN-INJ` (`--self-test` o `<paquete-f1.json>`).
> - **Regla obligatoria [`FAS-002`](../../../docs/plan-de-sistema/regla-arquitectura-fas-002.md) + [`FAS-001-PLAN-INJ`](../../../docs/plan-de-sistema/regla-planeacion-fas-001-plan-inj.md) + auditor [`/go-hexagonal-auditor`](../go-hexagonal-auditor/SKILL.md)** — aplicadas automáticamente sobre `F1-SUB-01` / `F1-SUB-04`, `F1-ART-01..10` y los gates `F1-GATE-00`, `F1-G3`, `F1-G5` y `F1-GATE-EXIT`.

---

## 1. Contrato Entrada → Salida

| Dimensión | Especificación Exacta |
| :--- | :--- |
| **Entrada obligatoria** | `/dds-baseline-f0/` (`DDS_LISTO_SDD`: `baseline-fase-0.yaml`, `indice-entregables-fase-0.csv`, `handoff-sdd.yaml`), `/pk-v4/` y `/pk-v3/` (solo lectura) |
| **Salidas (`docs/fase-1/`)** | `F1-ART-01`..`F1-ART-10` en formatos formales (`CSV`, `YAML`, `JSON Schema`, `OpenAPI`, `SQL DDL`, `Gherkin`, `Mermaid`, `ADR .md`) + **`handoff-first-go.yaml`** |
| **Gates** | `F1-G0` → `F1-G1` → `F1-G2` → `F1-G3` → `F1-G4` → `F1-G5` (`F1_LISTO_FIRST_GO`) |
| **Handoff** | Autoriza inicio de implementación controlada **`First Go`** (núcleo Go + satélites con ADR/contrato) |

---

## 2. Flujo de Etapas (`Mermaid`)

```mermaid
flowchart LR
    F0["/dds-baseline-f0/"] --> G0["F1-G0: Auditoría + ART-01"]
    G0 --> G1["F1-G1: Funciones/Subfunciones<br/>ART-02"]
    G1 --> G2["F1-G2: Go/Python/Rust + ADRs<br/>ART-03, ART-08"]
    G2 --> G3["F1-G3: Módulos, Contratos, Datos<br/>ART-04, ART-06, ART-07"]
    G3 --> G4["F1-G4: Flujos + Plan First Go DAG<br/>ART-05, ART-09"]
    G4 --> G5["F1-G5: Pruebas y Aceptación<br/>ART-10 + validate-f1.mjs"]
    G5 --> OUT["handoff-first-go.yaml"]
```

---

## 3. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-01 (`Go-First`) DEBE:** asignar `Go` por defecto a toda función de negocio, orquestación, estado o persistencia; todo `.md` generado lleva **frontmatter YAML**.
- **R-02 (Satélites) DEBE:** exigir **`adr_ref`**, **`contrato_ref`** y **`justificacion_tecnica`** verificable para cualquier función asignada a `Python` o `Rust`.
- **R-03 (Propiedad) NO DEBE:** delegar persistencia principal, estados maestros ni reglas de negocio a `Python` o `Rust`, ni usar memoria compartida entre lenguajes.
- **R-04 (Alcance) NO DEBE:** escribir código de producción, inicializar repositorios, inventar funcionalidades ni crear microservicios prematuros.
- **R-05 (DAG) DEBE:** garantizar que `F1-ART-09` (plan `First Go`) forme un grafo acíclico dirigido (cero dependencias circulares).
- **R-06 (`FAS-002` transversal documental — `R-DOC-FAS002`) DEBE:** alinear **todos los artefactos (`F1-ART-01..F1-ART-10`)**, no solo `F1-ART-04`/`F1-ART-06`, al enfoque de **Monolito Modular Hexagonal Nivel 2 Extraction-Ready** (`module_id`, `command`/`query`, `public/`, `domain/`, `application/{commands,queries,ports}`, `adapters/{inbound,outbound}`, `db_schema != "public"`, `context.Context`, Outbox, `tests/arch/`, sin `shared/domain`) y superar `go-hexagonal-auditor` (`validate-fas002.mjs`) en `F1-G3` y `F1-G5`.
- **R-07 (`FAS-001-PLAN-INJ` *fail-closed*) DEBE:** operar en modo solo planificación (`SCOPE_LEAK_VIOLATION`), validar `F1-GATE-00` (`PHASE0_INPUT_INCOMPLETE`), congelar `domain-manifest.yaml` en `F1-E-02` (`LT_V4_SCHEMA_ERROR`, `GLOSSARY_DRIFT`), limitar remediaciones a `2` ciclos (`AUDIT_LOOP_EXCEEDED` → `ESCALATE_HUMAN`), eliminar `[POR VERIFICAR]` bloqueantes (`PLAN_UNRESOLVED_RISK`) y exigir `F1-GATE-EXIT` → `READY_FOR_PHASE_2` (`PHASE1_EXIT_BLOCKED`).

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Falta `/dds-baseline-f0/` real | Inventar funcionalidades de ejemplo | **DETENER** en `F1-G0` y solicitar paquete `Fase 0` |
| Propuesta de usar Python/Rust sin métrica/motivo | Aceptarla por preferencia | Asignar **`Go`** por defecto o abrir `DEC-F1-XXX` |
| Ciclo de dependencias en `F1-ART-09` | Ignorarlo al planificar | Bloquear `F1-G4` (`ERR_DAG_CYCLE`) y extraer interfaz/contrato |

- **Caso A (Válido):** función de orquestación en `Go`; inferencia RAG en `Python` con `ADR-002` y contrato gRPC/HTTP explícito; orden DAG limpio → `PASS`.
- **Caso B (Borde):** función candidata a `Rust` sin benchmark aún → permanece en **`Go`** con `DEC-F1-003` pendiente de profiling real.
- **Caso C (Inválido):** `Python` mutando BD principal sin `ADR` ni contrato → rompe **`R-02`/`R-03`**, `REJECTED` por `validate-f1.mjs`.

---

## 4. Checklist Binario (`CHK-01..06` — `F1-G5`)

- [ ] `CHK-01`: Los 10 artefactos (`F1-ART-01`..`F1-ART-10`) existen y trazan al 100% con `Fase 0`.
- [ ] `CHK-02`: Cero funcionalidades inventadas y cero suposición `1 RF = 1 endpoint`.
- [ ] `CHK-03`: 100% de funciones `Python`/`Rust` tienen `adr_ref`, `contrato_ref` y justificación (`validate-f1.mjs` OK).
- [ ] `CHK-04`: Cero memoria compartida ni lógica de negocio/persistencia en satélites.
- [ ] `CHK-05`: `F1-ART-09` es un DAG sin ciclos (`validate-f1.mjs` OK).
- [ ] `CHK-06`: `handoff-first-go.yaml` emitido (`F1_LISTO_FIRST_GO`) con incertidumbres `DEC-F1-XXX` visibles.
