---
id: "DDS-F2-GEN-MAP"
titulo: "Mapa de capacidades y decisiones — Ecosistema F2-FIRSTGO"
version: "1.0.0"
estado: "APROBADO"
fecha: "2026-12-26"
---

# 03 — Meta, necesidades, capacidades y decisiones (P1–P3)

## 1. Meta del ecosistema (P1)

Transformar, de forma determinista y auditable, el paquete congelado `F1-GATE-EXIT` (F1-ART-05, F1-ART-06, `handoff-first-go.yaml`, `00_INDICE_SUB03.md`) en (a) un **plan de implementación progresivo** `dds-f2-plan/` organizado en olas `W0..W4` y paquetes de trabajo `WP`, y (b) su **ejecución completa** hasta un binario Go de monolito modular hexagonal `L2_EXTRACTION_READY` listo para despliegue, con cada paso verificado por evidencia y un **auditor final del flujo que opera en bucle** hasta `PASS` o bloqueo explícito.

## 2. Necesidades

| NEC | Necesidad | Origen | Quién la requiere | Problema que resuelve |
| --- | --- | --- | --- | --- |
| NEC-001 | Admitir solo una entrada F1 válida | REG-085, 086, 123 | Orquestador, planificador | Planificar sobre un handoff inválido propaga errores a todo F2 |
| NEC-002 | Convertir RF/CU de F1 en blueprints de 11 dimensiones por módulo | REG-047…053, 017…022, 112 | Planificador, implementadores | Sin blueprint no se puede escribir código (REG-050) |
| NEC-003 | Generar el plan W0..W4 con WP trazables | REG-087…119 (plan), 034 | Orquestador, todos los ejecutores | Orden de construcción determinista *bottom-up* |
| NEC-004 | Aplicar FAS-002 de forma uniforme | REG-001…034 | Todos | Divergencias entre agentes degradan el monolito |
| NEC-005 | Gobernar lenguaje y satélites (Go-First) | REG-036…046, 097, 100, 114 | Planificador, implementadores, auditores | Fuga políglota prematura |
| NEC-006 | Construir fundación y guardrails | REG-088, 093, 005, 024, 025, 059, 070 | Ola W0 | Ningún código de negocio sin red de seguridad |
| NEC-007 | Congelar contratos públicos | REG-089, 117, 003, 010, 016, 019, 030, 049, 055, 056, 073 | Ola W1, consumidores | Fronteras estables antes de la lógica interna |
| NEC-008 | Construir cada módulo *Inside-Out* | REG-090, 091, 096, 054, 057…069, 001, 002, 023, 029, 048 | Olas W2/W3 | Implementación hexagonal correcta y trazable |
| NEC-009 | Ensamblar, endurecer y cerrar | REG-092, 024, 067, 118 | Ola W4 | Sistema completo listo para desplegar |
| NEC-010 | Seguridad por diseño en cada capa | REG-070…077, 061, 058, 072, 082 | Todos los implementadores y revisores | OWASP, PoLP, fuga de datos |
| NEC-011 | Verificar con evidencia ejecutada | REG-078…083, 101, 109, 005 | Gates de WP y de ola | "Terminado" sin evidencia |
| NEC-012 | Revisión independiente (arquitectura, seguridad) | REG-005, 081, 082, 083 | Orquestador | El autor no se audita a sí mismo |
| NEC-013 | Auditoría final del flujo en bucle | REG-121, 116, 087, 106 | Usuario (IN-08) | Cierre de ola/fase sin re-verificación |
| NEC-014 | Coordinar, delegar y gestionar estados | REG-106, 087, 099, 111 | Ecosistema | Colisiones, saltos de orden |
| NEC-015 | Gobernar evolución L3 y métricas base | REG-032, 033, 034, 118, 043, 044 | W4 y post-F2 | Extracción o satélites sin justificación medible |

## 3. Capacidades (P2)

| CAP | Nombre | NEC | REG principales | Entradas → Salidas | Naturaleza | Escritura | Indep. | Contexto | Frec. | Riesgo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAP-001 | Validar sello y pre-flight F1 | 001 | 085, 086, 123 | handoff + índice + ART-05/06 → `HANDOFF_REPORT` | verificación | No | Sí | medio | puntual (+ cada re-auditoría) | alto |
| CAP-002 | Construir blueprint 11D por módulo | 002 | 047…053, 017…022, 112 | ART-05/06 → `blueprints/<mod>.module_blueprint.yaml` + `module_spec` | diseño | Sí (plan) | Sí | alto | recurrente | medio |
| CAP-003 | Calcular orden topológico (Kahn) | 003 | 009, 095, 105, 110, 111 | `f1-index.yaml` → `dag-execution-order.yaml` | operación atómica | — | — | bajo | recurrente | bajo |
| CAP-004 | Generar plan `dds-f2-plan/` | 003 | 087…119 | blueprints + DAG → plan completo | diseño | Sí (plan) | Sí | alto | puntual | alto |
| CAP-005 | Aplicar estándar FAS-002 | 004 | 001…034 | código/diseño → conformidad | procedimiento normativo | — | — | medio | recurrente | alto |
| CAP-006 | Decidir lenguaje / satélite | 005 | 036…046, 097, 100, 114 | propuesta → ADR | diseño (decisión) | ADR | — | bajo | recurrente | medio |
| CAP-007 | Decidir evolución L3 y métricas base | 015 | 032, 033, 034, 118 | métricas → ADR / baseline | diseño (decisión) | ADR | — | bajo | puntual | medio |
| CAP-008 | Construir W0 (fundación) | 006 | 088, 093, 005, 024, 025, 059, 070, 076 | plan W0 → repo base | implementación | Sí | Sí | medio | puntual | alto |
| CAP-009 | Construir W1 (contratos) | 007 | 089, 117, 003, 010, 016, 019, 030, 055, 056, 073 | blueprints → `public/` | implementación | Sí | Sí | medio | 1 por módulo | alto |
| CAP-010 | Capa `domain/` | 008 | 007, 057, 053, 048 | blueprint → dominio | procedimiento | — | — | medio | 1 por módulo | medio |
| CAP-011 | Capa `application/` | 008 | 002, 029, 058, 026 | dominio + ports → CU | procedimiento | — | — | medio | 1 por módulo | alto |
| CAP-012 | Capa `adapters/outbound/` | 008 | 004, 006, 059…063, 068, 070, 031 | app → repos, migraciones, outbox, clientes | procedimiento | — | — | medio | 1 por módulo | alto |
| CAP-013 | Capa `adapters/inbound/` | 008 | 064…066, 071, 072, 065, 030 | app → fachada, HTTP, listeners | procedimiento | — | — | medio | 1 por módulo | alto |
| CAP-014 | Ejecutar WP de módulo (W2/W3) | 008 | 096, 098, 099, 107, 108 | WP → código en rutas del módulo | implementación | Sí | Sí (por módulo) | alto | recurrente | alto |
| CAP-015 | Construir W4 (integración y cierre) | 009 | 092, 024, 067, 118 | todos los módulos → binario | implementación | Sí | No | alto | puntual | alto |
| CAP-016 | Seguridad por diseño | 010 | 070…077, 061, 058, 082 | código → conformidad | procedimiento normativo + revisión | No | Sí | medio | recurrente | alto |
| CAP-017 | Ejecutar verificación (pruebas, cobertura, SAST) | 011 | 078…083, 101, 109, 005 | código → evidencia | verificación | Solo temporales | Sí | medio | recurrente | medio |
| CAP-018 | Revisión arquitectónica por WP | 012 | 001…034 | diff/árbol → hallazgos | verificación | No | Sí | medio | recurrente | alto |
| CAP-019 | Auditoría final del flujo en bucle | 013 | 121, 116, 087, 106, 083, 085 | plan + estado + informes → dictamen | verificación | No | Sí | alto | por gate | alto |
| CAP-020 | Orquestar, delegar, gestionar estados | 014 | 106, 087, 099, 111 | plan + informes → ledger | coordinación | Ledger | No | alto | continuo | alto |
| CAP-021 | Lint del plan (regex, esquema, órdenes) | 003, 013 | 102…104, 107, 108, 110 | plan → resultado PASS/FAIL | operación atómica | — | — | bajo | recurrente | bajo |
| CAP-022 | Pruebas de arquitectura (imports) | 006, 011 | 005, 007, 008, 009, 013 | árbol Go → PASS/FAIL | operación atómica | — | — | bajo | cada CI | bajo |
| CAP-023 | Documentación / índice del plan | 003 | 102 | plan → `00_INDICE_PLAN_F2.md` | procedimiento | — | — | bajo | puntual | bajo |

## 4. Decisiones (P3)

Puntuación: **S** = suma a Skill, **A** = suma a Subagente (criterios §P3 de DDS-GEN-001).

| DEC | CAP | Filtro | S | A | Decisión | Artefacto(s) |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | CAP-001 | — | 4 (reutilizable por planificador y auditor +2, normativo +2) | 5 (revisión independiente +2, solo lectura estricta +2, informe autocontenido +1) | **Subagente + Skill** | `f2-validar-handoff-f1` + `AGT-F2-HANDOFF-VALIDATOR-001` (`read_only`) |
| DEC-002 | CAP-002 | — | 5 (+2 procedimiento, +2 normativo, +1 recurrente) | 1 (entregable +1) | **Skill** | `f2-blueprint-modulo-11d` (la usa el planificador) |
| DEC-003 | CAP-003 | F2 | — | — | **Herramienta** | `tools/dds-f2-plan-lint dag` referenciada por `f2-generar-plan-implementacion` |
| DEC-004 | CAP-004 | — | 4 | 5 (contexto grande +2, escritura acotada a `dds-f2-plan/**` +2, entregable +1) | **Subagente + Skill** | `f2-generar-plan-implementacion` + `AGT-F2-PLANNER-001` (`write_scoped`) |
| DEC-005 | CAP-005 | — | 5 | 0 | **Skill de estándar** | `f2-estandar-monolito-hexagonal-go` |
| DEC-006 | CAP-006 | — | 4 | 0 | **Skill de decisión** (salida ADR) | `f2-gobernanza-poliglota` |
| DEC-007 | CAP-007 | — | 3 | 1 | **Skill de decisión** (salida ADR + baseline) | `f2-decision-evolucion-l3` |
| DEC-008 | CAP-008 | — | 4 | 5 (escritura acotada +2, riesgo alto +1, contexto +1, entregable +1) | **Subagente + Skill** | `f2-ola-w0-fundacion` + `AGT-F2-IMPL-PLATFORM-001` (`write_scoped`) |
| DEC-009 | CAP-009 | — | 4 | 4 (paralelo por módulo +2, escritura acotada +2) | **Subagente + Skill** | `f2-ola-w1-contratos-public` + `AGT-F2-IMPL-CONTRACTS-001` (`write_scoped`) |
| DEC-010 | CAP-010 | — | 5 | 0 | **Skill** | `f2-capa-domain` |
| DEC-011 | CAP-011 | — | 5 | 0 | **Skill** | `f2-capa-application` |
| DEC-012 | CAP-012 | — | 5 | 0 | **Skill** | `f2-capa-outbound` |
| DEC-013 | CAP-013 | — | 5 | 0 | **Skill** | `f2-capa-inbound` |
| DEC-014 | CAP-014 | — | 2 | 6 (paralelo por módulo +2, escritura acotada +2, contexto +1, riesgo +1) | **Subagente** que usa DEC-010…013 | `AGT-F2-IMPL-MODULE-001` (`write_scoped`, una instancia por módulo) |
| DEC-015 | CAP-015 | — | 4 | 4 (escritura acotada a `cmd/`, `tests/e2e/` +2, riesgo +1, entregable +1) | **Subagente + Skill** | `f2-ola-w4-integracion-cierre` + `AGT-F2-IMPL-INTEGRATOR-001` (`write_scoped`) |
| DEC-016 | CAP-016 | — | 4 | 5 (revisión independiente +2, solo lectura +2, riesgo +1) | **Subagente + Skill** | `f2-seguridad-por-diseno` + `AGT-F2-SECURITY-REVIEW-001` (`review_only`) |
| DEC-017 | CAP-017 | — | 3 | 5 (permisos propios de prueba +2, paralelo +2, evidencia +1) | **Subagente + Skill** | `f2-validacion-y-dod` + `AGT-F2-QA-001` (`test_only`) |
| DEC-018 | CAP-018 | — | 1 | 5 (revisión independiente +2, solo lectura +2, entregable +1) | **Subagente** que usa DEC-005 | `AGT-F2-ARCH-REVIEW-001` (`review_only`) |
| DEC-019 | CAP-019 | — | 4 | 7 (revisión independiente +2, solo lectura +2, contexto grande +2, entregable +1) | **Subagente + Skill** | `f2-auditoria-flujo-loop` + `AGT-F2-FLOW-AUDITOR-001` (`review_only`) |
| DEC-020 | CAP-020 | F1 | — | — | **Orquestador** | `orchestrator/ORQUESTADOR.md` |
| DEC-021 | CAP-021 | F2 | — | — | **Herramienta** | `tools/dds-f2-plan-lint lint` |
| DEC-022 | CAP-022 | F2 | — | — | **Herramienta** (código de producto, referencia) | `tools/reference/tests_arch/` (usada por `f2-ola-w0-fundacion`) |
| DEC-023 | CAP-023 | F4 | — | — | **No crear**: es un paso (paso 7) de `f2-generar-plan-implementacion` | — |

Validación con la tabla situacional: todas coinciden (estándar → skill; checklist sin haber hecho el trabajo → `review_only`; implementación sobre rutas → `write_scoped` + skill; pruebas → `test_only`; gates de decisión → skill con ADR; validación determinista → herramienta; coordinación → orquestador). Excepción justificada: el validador de handoff es `read_only` (no `review_only`) porque inspecciona entradas externas, no un entregable de otro agente del ecosistema.

## 5. Diagrama del ecosistema

```mermaid
flowchart TB
  ORQ["ORQUESTADOR (no delegable)"]
  subgraph S["Skills"]
    s1[f2-validar-handoff-f1]; s2[f2-blueprint-modulo-11d]; s3[f2-generar-plan-implementacion]
    s4[f2-estandar-monolito-hexagonal-go]; s5[f2-gobernanza-poliglota]; s6[f2-decision-evolucion-l3]
    s7[f2-ola-w0-fundacion]; s8[f2-ola-w1-contratos-public]; s9[f2-capa-domain]; s10[f2-capa-application]
    s11[f2-capa-outbound]; s12[f2-capa-inbound]; s13[f2-ola-w4-integracion-cierre]
    s14[f2-seguridad-por-diseno]; s15[f2-validacion-y-dod]; s16[f2-auditoria-flujo-loop]
  end
  subgraph A["Subagentes"]
    a1[HANDOFF-VALIDATOR read_only]; a2[PLANNER write_scoped]; a3[IMPL-PLATFORM write_scoped]
    a4[IMPL-CONTRACTS write_scoped]; a5[IMPL-MODULE write_scoped]; a6[IMPL-INTEGRATOR write_scoped]
    a7[QA test_only]; a8[ARCH-REVIEW review_only]; a9[SECURITY-REVIEW review_only]; a10[FLOW-AUDITOR review_only]
  end
  T1[[dds-f2-plan-lint]]; T2[[tests/arch referencia]]
  ORQ --> a1 & a2 & a3 & a4 & a5 & a6 & a7 & a8 & a9 & a10
  a1 -.usa.-> s1; a2 -.usa.-> s2 & s3 & s5; a3 -.usa.-> s7; a4 -.usa.-> s8
  a5 -.usa.-> s9 & s10 & s11 & s12; a6 -.usa.-> s13 & s6; a7 -.usa.-> s15
  a8 -.usa.-> s4; a9 -.usa.-> s14; a10 -.usa.-> s16 & s1 & s15
  s3 --> T1; s16 --> T1; s7 --> T2
```
