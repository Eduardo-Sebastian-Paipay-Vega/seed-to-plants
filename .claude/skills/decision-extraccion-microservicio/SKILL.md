---
name: decision-extraccion-microservicio
description: Evalúa si un módulo del monolito modular (FAS-002) es candidato a extraerse a microservicio (Nivel 3), con criterios medibles, estado de madurez, mecánica Strangler Fig y plan técnico (datos, comunicación, Sagas, broker, resiliencia, OpenTelemetry). Úsala al redactar desafíos agregados por módulo en F1-PRO-08 y la arquitectura futura y por parte en F1-PRO-09.
---

# Decisión de extracción a microservicio (L2 → L3)

**ID:** SKL-EXTRAC · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-03 §2, §4.3–4.4 · **Necesidades:** NEC-07

## Propósito y función
Convierte los desafíos y datos de un módulo en una **ficha de extracción**: prioridad de candidato, disparadores presentes o ausentes, métricas a vigilar y plan de extracción paso a paso. La distribución física es una decisión evolutiva gobernada por métricas, nunca un requisito inicial.

## Cuándo usarla / cuándo no
- **Usar:** sección 5 de `PLAN-MOD-*.md`; `02_ARQUITECTURA_FUTURA.md`; sección "Plan de evolución" de `ARQ-PARTE-*.md`.
- **No usar:** para satélites Python/Rust (no son extracción de módulos; → `decision-lenguaje-go-first`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| :--- | :--- | :--- | :--- |
| Desafíos del módulo | `.csv` / `.md` | `matriz-desafios-riesgos.csv`, `PLAN-MOD-*` | Sí |
| `module_spec` | `.yaml` | `module-specs/<module_id>.yaml` | Sí |
| Requisitos no funcionales (carga, SLA, equipo) presentes en RF/CU | `.md` | PK / Lt-V6 | Si existen |

## Procedimiento
1. **Evaluar disparadores** (§A) con la evidencia disponible en RF/CU y desafíos; marcar cada uno `presente` / `ausente` / `sin datos`.
2. **Clasificar** el módulo: `CANDIDATO_PRIORITARIO` (≥ 1 disparador presente con evidencia), `CANDIDATO_VIGILADO` (solo `sin datos` relevantes o desafío Alto/Crítico de carga/SLA), `NO_CANDIDATO` (todos ausentes). Ningún módulo se declara L3 en la arquitectura actual.
3. **Definir métricas y umbrales a vigilar** derivadas de los desafíos (p. ej., latencia p95 del CU, picos de CPU). Si el RF no da números, escribir `umbral: [DATO AUSENTE]` — nunca inventar cifras.
4. **Verificar prerrequisitos L2** (§B). Si alguno falla, el plan debe resolverlo antes de extraer.
5. **Redactar el plan** (§C) en orden y la tabla de estados (§D).

### §A. Disparadores (REG-054)
| # | Disparador | Evidencia aceptable |
| :--- | :--- | :--- |
| D1 | Escalado independiente (picos de CPU/memoria distintos al resto) | NFR de carga en RF/CU, desafío de latencia/volumen |
| D2 | Ciclo de despliegue propio por equipo | Stakeholder/equipo distinto declarado |
| D3 | SLA distinto | NFR de disponibilidad específico |
| D4 | Tecnología o infraestructura especializada | Requisito técnico exclusivo |

### §B. Prerrequisitos L2_EXTRACTION_READY
Cero transacciones distribuidas directas · Outbox activo para eventos · contratos `public/` versionados (`v1`) · `db_schema` exclusivo · `tests/arch` en verde · `context.Context` + `timeout_ms` en todas las llamadas.

### §C. Plan de extracción (*Strangler Fig*)
1. **Datos:** migrar `db_schema` a instancia propia; el servicio asume propiedad física.
2. **Comunicación:** cambiar el adaptador `outbound` del consumidor de `in_process` a `grpc`/`http_rest` (síncrono) o `async_event` (broker); `transport_mode` ≠ `in_process` en L3.
3. **Transacciones:** Saga (coreografía u orquestación) donde haya operaciones que crucen módulos.
4. **Eventos:** publicar a broker externo (Kafka, RabbitMQ o NATS; elegir en ADR de la extracción).
5. **Resiliencia:** `timeout_ms` (100..30000), reintentos controlados, idempotencia, *circuit breaker*.
6. **Observabilidad:** OpenTelemetry (trazas), métricas y logs centralizados.
7. **Corte:** *feature flag* en `cmd/server` para rollback instantáneo a `L2_EXTRACTION_READY`.

### §D. Estados
| Estado | Entrada | Transiciones | Salida/recuperación |
| :--- | :--- | :--- | :--- |
| `L1_ENCAPSULATED` | Módulo con 4 carpetas | → L2 | Pasar `tests/arch` |
| `L2_EXTRACTION_READY` | Outbox + contratos versionados | → EXTRACTION_IN_PROGRESS | Cumplir ≥ 1 disparador |
| `EXTRACTION_IN_PROGRESS` | *Strangler Fig* activo | → L3, → L2 (rollback) | *Feature flag* |
| `L3_MICROSERVICE` | 100 % tráfico y BD migrada | Terminal | Operación autónoma |
| `ARCH_VIOLATION` | Falla `tests/arch` | → L1/L2 | Refactorizar hacia `public/` |

## Reglas incorporadas
| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-054 | Extracción solo con disparador medible; plan con 6 aspectos técnicos; estados y rollback. | O | Ficha completa |
| REG-029 | L3 prohíbe `in_process`. | O | §C paso 2 |
| REG-034 | `timeout_ms` 100..30000. | O | §C paso 5 |
| REG-099 | La arquitectura futura parte de los desafíos de F1-PRO-08. | O | Columna "desafío origen" |
| REG-120 | No inventar métricas. | O | `[DATO AUSENTE]` explícito |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-EXT-01 | Ficha de extracción por módulo | Tabla + plan | `.md` (plantilla abajo) | `PLAN-MOD-*` §5, `ARQ-PARTE-*` §8, `02_ARQUITECTURA_FUTURA` |

```markdown
### Ficha de extracción · <module_id>
| Campo | Valor |
| :--- | :--- |
| Clasificación | CANDIDATO_PRIORITARIO / CANDIDATO_VIGILADO / NO_CANDIDATO |
| Disparadores | D1: … · D2: … · D3: … · D4: … (presente/ausente/sin datos + evidencia) |
| Desafíos origen | DES-… |
| Métricas a vigilar | <métrica> · umbral <valor o [DATO AUSENTE]> |
| Prerrequisitos L2 pendientes | … |
| Plan | Pasos §C aplicados al módulo |
| Rollback | Feature flag `<flag>` en cmd/server |
```

## Verificación
- [ ] CHK-E01: los 4 disparadores evaluados con evidencia o `sin datos`.
- [ ] CHK-E02: ninguna cifra inventada.
- [ ] CHK-E03: plan con los 7 pasos de §C, o justificación de "no aplica" para `NO_CANDIDATO`.
- [ ] CHK-E04: ningún módulo figura como L3 en la arquitectura actual.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Extracción prematura | Clasificación por evidencia | Sin disparador ⇒ NO_CANDIDATO |

## Trazabilidad
Origen: IN-03 §2.1–2.3, §4.3–4.4 · Consumidores: `f1-pro08…`, `f1-pro09…` · Dependencias: `fas002-estandar-monolito-hexagonal-go`.

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-EXT-01 (`DEBE`):** todo módulo nace en `L2_EXTRACTION_READY`; `NO DEBE` pasar a `L3_MICROSERVICE` sin `ADR-XXX` respaldado por métricas reales (`> 3x` CPU/mem, autonomía de equipo o SLA incompatible).

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Sin evidencia cuantitativa de carga | Extraer a microservicio | Clasificar como `NO_CANDIDATO` |

- **Caso A (Válido):** módulo `NO_CANDIDATO` en `L2_EXTRACTION_READY` con justificación de "no aplica" → `PASS`.
- **Caso B (Borde):** candidato futuro documentado con plan *Strangler Fig* de 7 pasos y *rollback* → `PASS`.
- **Caso C (Inválido):** módulo marcado `L3_MICROSERVICE` en la arquitectura actual sin métricas → `FAIL`.

**Handoff:** clasificación y hoja de ruta `L2 → L3` → **`f1-pro08-plan-implementacion`** y **`f1-pro09-arquitectura`**.
