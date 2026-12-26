---
id: "DDS-F2-GEN-INV"
titulo: "Inventario de entradas — Ecosistema de Skills y Subagentes Fase 2 (First Go)"
version: "1.0.0"
estado: "APROBADO"
generado_por: "DDS-GEN-001 v1.0.0 (dds-creador-skills-subagentes)"
fecha: "2026-12-26"
---

# 01 — Inventario de entradas (E1)

## 1. Archivos recibidos

| ID | Archivo (nombre visto por el usuario) | ID propio | Versión / estado | Clase principal | Clases secundarias | Fuerza | Tratamiento |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IN-01 | `playbook_de_creación_de_módulos_y_submódulos_hexagonales.md` | SOP-MOD-001 | 1.0.0 · estandar-operativo | MEC | STD, ARQ | Normativa (sustituida) | **Sustituida por IN-04** (misma ID, versión mayor). Su contenido es subconjunto de IN-04; no aporta reglas propias (ver CON-004). |
| IN-02 | `arquitectura_backend_dds_go_rust_y_python (1).md` | DDS-POLY-001 (referenciado así por FAS-003) | sin versión → `1.0.0` (SUP-012) | ARQ | MEC (gates), STD | Normativa | Procesada completa. |
| IN-03 | `arquitectura_monolito_modular_hexagonal_en_go.md` | FAS-002 | 1.0.0 · borrador-especificación | ARQ | STD, PLT, MEC | Normativa | Procesada completa. |
| IN-04 | `playbook_de_creación_de_módulos_y_submódulos_hexagonales (1).md` | SOP-MOD-001 | 2.0.0 · estandar-operativo | MEC | STD, PLT, ARQ | Normativa | Procesada completa (versión vigente). |
| IN-05 | `estándar_de_plan_de_implementación_progresivo_fase_2_first_go.md` | FAS-003 | 1.0.0 · especificacion-normativa | MEC | STD, PLT, MET | Normativa | Procesada completa. |
| IN-06 | `estándar_de_plan_de_implementación_progresivo_fase_2_first_go (1).md` | FAS-003 | 1.0.0 | MEC | — | Duplicado | Contenido idéntico byte a byte a IN-05 → fusionado (orígenes múltiples). |
| IN-07 | `ggvg.md` | FAS-003 | 1.0.0 | MEC | — | Duplicado | Contenido idéntico a IN-05 → fusionado. |
| IN-08 | Mensaje del usuario (entrada F1-GATE-EXIT + función) | — | 2026-12-26 | REQ | CTX | **Máxima precedencia** (§2.3 nivel 1) | Define el contrato de entrada y exige auditor final en loop y entrega `.md` en zip. |
| IN-09 | Imagen adjunta (lista de 11 preguntas) | — | — | REQ | PLT | Normativa | Coincide 1:1 con las 11 dimensiones de IN-04 §2 → fusionada con REG-051. |

No llegó documento de clase `FND` → se aplican los principios mínimos P-01…P-12 (DDS-FND-001 resumidos). No llegó documento `AGT` → se usa la línea base embebida de subagentes (ficha de 25 campos, modos `read_only`/`review_only`/`test_only`/`write_scoped`).

## 2. Secciones relevantes

| ID sección | Origen | Sección | Clase | Contenido clave |
| --- | --- | --- | --- | --- |
| IN-02.01 | DDS-POLY | §1 Principio rector | ARQ | Go-First, especialización bajo demanda |
| IN-02.02 | DDS-POLY | §2.1–2.3 Límites por lenguaje | STD | Dónde sí / dónde no Go, Python, Rust |
| IN-02.03 | DDS-POLY | §3 Contratos de comunicación | MEC | gRPC/HTTP/MCP con Python; CLI stdin/stdout o gRPC con Rust; evitar cgo/FFI |
| IN-02.04 | DDS-POLY | §4 Hoja de ruta (POLI-Fase 1/2/3) | MET | Disparadores medibles |
| IN-02.05 | DDS-POLY | §5 Gates para agentes | STD/GATE | Gate de lenguaje, cero lógica satélite, justificación ADR |
| IN-03.01 | FAS-002 | §1 Identidad y alcance | ARQ | Definición, frontera de alcance |
| IN-03.02 | FAS-002 | §2 Niveles de madurez, árbol de decisión | MEC | L0–L3 |
| IN-03.03 | FAS-002 | §3.1–3.3 Anatomía y cardinalidades | ARQ/ESTRUCTURA | Carpetas, capas, cardinalidades |
| IN-03.04 | FAS-002 | §3.4–3.5 Parámetros y contrato formal | STD/PLT | Regex, rangos, YAML `module_spec`, contrato Go |
| IN-03.05 | FAS-002 | §4 Flujo, estados, extracción | MEC | Flujo inter-módulo de 7 pasos, máquina L1→L3, criterios 4.4 |
| IN-03.06 | FAS-002 | §5 Reglas R-01…R-12, límites, ambigüedad cero | STD | Núcleo normativo |
| IN-03.07 | FAS-002 | §7 Buenas prácticas y anti-patrones | STD | Hacer/Evitar, casos A/B |
| IN-03.08 | FAS-002 | §8 AI Context Pack, plantilla, CHK-01…06 | PLT/STD | Plantilla de instanciación y checklist |
| IN-04.01 | SOP-MOD-001 v2 | §1 Módulo vs submódulo | MEC/GATE | Regla de decisión |
| IN-04.02 | SOP-MOD-001 v2 | §2 Blueprint 11 dimensiones + YAML | STD/PLT | Inputs pre-implementación |
| IN-04.03 | SOP-MOD-001 v2 | §3 Flujo de 8 pasos | PROCEDIMIENTO | Orden topológico interno |
| IN-04.04 | SOP-MOD-001 v2 | §4 Delimitaciones backend/BD | STD | Esquemas, migraciones, CQRS |
| IN-04.05 | SOP-MOD-001 v2 | §5 Seguridad | STD | PoLP, SQLi, OWASP, Zero Trust, logs, secretos, satélites |
| IN-04.06 | SOP-MOD-001 v2 | §6 Trade-offs | CTX | Mitigaciones |
| IN-04.07 | SOP-MOD-001 v2 | §7 Validación y DoD | STD/GATE | Estrategia de pruebas y checklist de término |
| IN-01.* | SOP-MOD-001 v1 | §2 Inputs, §3 Pasos 0–8, §5 Seguridad | MEC | Detalles de paso 1 (`contract.go`, `dto.go`, `errors.go`, `events.go`) y paso 6 (`events/` con tabla de eventos procesados) idénticos en v2 o más detallados en v1 → se toman como orígenes adicionales de REG-056 y REG-066 |
| IN-05.01 | FAS-003 | §1 Contrato de entrada F1-GATE-EXIT | GATE | Pre-flight y bloqueo `BLOCKED_INVALID_HANDOFF` |
| IN-05.02 | FAS-003 | §2 Olas W0–W4 + Inside-Out | MET/ESTRUCTURA | Exit gates |
| IN-05.03 | FAS-003 | §3 Estructura `dds-f2-plan/`, parámetros, esquema | PLT/FORMATO | Regex y esquema YAML |
| IN-05.04 | FAS-003 | §4 Algoritmo de 7 pasos, máquina de estados WP | PROCEDIMIENTO | Kahn, `ERR_CYCLIC_DAG` |
| IN-05.05 | FAS-003 | §5 R-01…R-10, límites, ambigüedad cero | STD | Núcleo normativo del plan |
| IN-05.06 | FAS-003 | §6 Anti-patrones y ejemplos WP | STD/PLT | WP válido/inválido |
| IN-05.07 | FAS-003 | §7 AI Context Pack, CHK-01…07 | STD | Checklist del plan |
| IN-08.01 | Usuario | Contrato de entrada | REQ | F1-ART-05, F1-ART-06, sello `handoff-first-go.yaml` + `00_INDICE_SUB03.md`, `audit-fase1-outputs.mjs` = `6/6 PASS`, `READY_FOR_PHASE_2`, cero código productivo |
| IN-08.02 | Usuario | Función | REQ | Plan de implementación completo y a gran escala W0–W4, skills + agentes de planificación e implementación de inicio a fin, auditor final del flujo en loop, entrega `.md` en zip |

## 3. Dependencias declaradas

```mermaid
flowchart LR
  F1["F1-GATE-EXIT (IN-08)"] --> FAS003["FAS-003 (IN-05)"]
  FAS002["FAS-002 (IN-03)"] --> FAS003
  POLY["DDS-POLY-001 (IN-02)"] --> FAS003
  FAS002 --> SOP["SOP-MOD-001 v2 (IN-04)"]
  POLY --> SOP
  SOPv1["SOP-MOD-001 v1 (IN-01)"] -. sustituida por .-> SOP
  IMG["Imagen 11 preguntas (IN-09)"] -. equivale .-> SOP
```

Referencias externas citadas pero no recibidas (no bloquean; se tratan como contexto): `REQ-001`, `DOC-001`, `API-001`, `MOD-001`, `DOC-000`, `DDS-FND-001`. Los paquetes `F1-ART-05` y `F1-ART-06` **son entradas en tiempo de ejecución** del ecosistema generado (no del proceso de generación): el ecosistema los lee cuando se ejecuta sobre un proyecto concreto.
