---
name: f2-decision-evolucion-l3
description: "Decide la evolución de madurez de un módulo (L1→L2→EXTRACTION_IN_PROGRESS→L3) y registra las métricas base de W4 para futuros disparadores L3/Python/Rust, con salida ADR. Úsala al cerrar W4, cuando alguien proponga \"pasar a microservicios\", \"extraer un módulo\" o pregunte qué medir para decidirlo."
---

# Decisión de evolución L3 y métricas base

**ID:** SKL-F2-003 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-03 §2.3, §4.3–4.4; IN-05 W4; IN-02 §4; IN-04 §6 · **Necesidades:** NEC-015

## Propósito y función
Evita la extracción prematura: un módulo solo sale del monolito con un criterio medible y con los seis aspectos técnicos resueltos. En F2-FIRSTGO su uso normal es **registrar la línea base** (W4) y dejar los módulos en `L2_EXTRACTION_READY`.

## Cuándo usarla / cuándo no
- **Usar:** WP de W4 "métricas base"; propuestas de extracción; revisión post-F2.
- **No usar:** para elegir lenguaje (→ `f2-gobernanza-poliglota`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| Métricas por módulo (p95 latencia, CPU, memoria, error rate, frecuencia de despliegue) | datos | observabilidad W4 | Sí |
| `module_spec` (nivel actual, `transport_mode`) | YAML | blueprint | Sí |
| Propuesta de extracción | texto | equipo | Solo para decidir |

## Procedimiento
1. **Confirmar nivel objetivo** con el árbol (REG-034): F2-FIRSTGO = Nivel 2.
2. **Registrar línea base** por módulo (REG-118) en `docs/metrics-baseline.md`.
3. **Ante propuesta de extracción**, verificar ≥1 criterio medible de REG-033; si ninguno → rechazar y mantener L2.
4. **Verificar prerrequisitos L2** (Outbox activo, contratos versionados, `tests/arch` verde, cero transacciones distribuidas directas) antes de `EXTRACTION_IN_PROGRESS` (REG-032).
5. **Planificar los 6 aspectos** (datos, comunicación, Saga, broker, resiliencia, observabilidad) y la reversión por *feature flag*.
6. **Emitir ADR** y actualizar `maturity_level`/`transport_mode` (REG-021: en L3 prohibido `in_process`).

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-032 | `L1 → L2 → EXTRACTION_IN_PROGRESS → L3`; rollback a L2 por *feature flag* en `cmd/server` si fallan latencia/errores; `ARCH_VIOLATION` bloquea merge. | OBL | Registro de estado |
| REG-033 | Extraer solo con ≥1 de: escalado independiente, ciclo de despliegue de equipo propio, SLA distinto, tecnología especializada; resolver datos (instancia propia), comunicación (HTTP/gRPC/mensajería), transacciones (Saga), eventos (broker externo Kafka/RabbitMQ/NATS), resiliencia (timeouts, reintentos, idempotencia, circuit breaker) y observabilidad (OpenTelemetry, métricas, logs centralizados). | OBL | ADR |
| REG-034 | Árbol: ≤10 RF y un dominio → N0; necesidad medible de escalado/despliegue independiente → N3; extracción futura sin reescribir → **N2**; si no → N1. | OBL | ADR / plan |
| REG-021 | `L3_MICROSERVICE` prohíbe `transport_mode: in_process`. | OBL | Spec |
| REG-043 / REG-044 | Disparadores POLI-FASE2 (Python) y POLI-FASE3 (Rust) se miden con la línea base. | OBL | Baseline |
| REG-084 | No aplicar Nivel 2+ a utilidades triviales (Nivel 0). | REC | Revisión |
| REG-118 | W4 revisa todos los ADR y registra métricas base para futuros disparadores L3/Python/Rust. | OBL | `metrics-baseline.md` |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-EVO-01 | `docs/metrics-baseline.md` | Registro de métricas | `.md` | Orquestador, post-F2 |
| OUT-EVO-02 | `docs/adr/ADR-NNN-evolucion-<modulo>.md` | ADR | `.md` | Orquestador |

```markdown
# Línea base de métricas — <fecha> — commit <sha>
| Módulo | p95 ms | CPU % | RAM MB | Error % | Despliegues/sem | Nivel | Disparador candidato (L3/Python/Rust) | Umbral |
```

## Verificación
- [ ] CHK-01 (REG-118): baseline con todas las columnas para el 100 % de módulos.
- [ ] CHK-02 (REG-033): toda propuesta de extracción cita ≥1 criterio medible y los 6 aspectos.
- [ ] CHK-03 (REG-021, REG-032): transiciones válidas y `transport_mode` coherente.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Microservicio prematuro | Criterios REG-033 | Sin criterio medible → rechazar |
| Baseline sin datos reales | Medir con carga representativa de E2E | Datos ausentes → `BLOCKED` del WP |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/inputs/f1-index.yaml` y telemetría de `W4` (con frontmatter/dependencias `maturity_level`) → Salida `docs/metrics-baseline.md`, anexo estructurado `dds-f2-plan/metrics-baseline.yaml` y `docs/adr/ADR-002-evolucion.md`.
- **Reglas RFC 2119:** En `F2-FIRSTGO` todo módulo de negocio DEBE permanecer en `L2_EXTRACTION_READY` (`transport_mode: in_process`) y registrar su línea base en `docs/metrics-baseline.md`. Ningún módulo NO DEBE extraerse a `L3_MICROSERVICE` sin criterio medible (`REG-033`) ni mantener `in_process` en `L3`.
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Se pide extraer a microservicio sin métricas p95/CPU/SLA | Iniciar `L3` por intuición | Rechazar extracción, mantener `L2_EXTRACTION_READY` y definir umbral en `docs/metrics-baseline.md` |
  | Faltan mediciones E2E al cerrar `W4` | Inventar cifras de latencia/RAM | Marcar el WP como `BLOCKED` hasta medir sobre `tests/e2e/` |
- **Trío de ejemplos:**
  - *Caso válido:* Al cerrar `W4`, `AGT-F2-IMPL-INTEGRATOR-001` mide p95, CPU, RAM y error rate por módulo y sella `docs/metrics-baseline.md` en `L2_EXTRACTION_READY`.
  - *Caso borde:* Módulo con pico medido de CPU > 85 % y SLA aislado pasa a `EXTRACTION_IN_PROGRESS` con *feature flag* de rollback inmediato a `L2` en `cmd/server/main.go`.
  - *Caso inválido:* Módulo declarado `L3_MICROSERVICE` con `transport_mode: in_process` o sin Outbox/Saga → rechazado (`REG-021`/`REG-032`).

## Trazabilidad
Origen: IN-03, IN-05, IN-02 · REG-021, 032, 033, 034, 043, 044, 084, 118 · **Handoff y siguiente paso:** alimenta el cierre `W4` (`f2-ola-w4-integracion-cierre`) y el dictamen final `AUD-FINAL` (`f2-auditoria-flujo-loop`).
