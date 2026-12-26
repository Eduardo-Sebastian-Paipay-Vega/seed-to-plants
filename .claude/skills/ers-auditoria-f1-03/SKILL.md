---
name: ers-auditoria-f1-03
description: Estándar de auditoría F1-PRO-03 para especificaciones de RF (7 dimensiones, severidades, 6 métricas IC_V4/ICE/TAL/ICRE/IV/DDE y gate) con validador y calculadora de métricas. Úsala para validar, auditar o dictaminar cualquier ERS de F1-PRO-02.
---

# Auditoría de la ERS — F1-PRO-03

**ID:** SKL-ERS-AUD-001 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** NDF-F1-02-03 §4 · **Necesidades:** NEC-05, NEC-06, NEC-07

## Propósito y función

Define con qué se juzga una especificación y cómo se decide el gate. La usan tres actores: el especificador (autovalidación), el auditor (juicio independiente) y el orquestador (métricas y dictamen). Que los tres usen la misma fuente evita que una ficha se escriba con un criterio y se juzgue con otro.

Además confirma que F1-PRO-02 **funciona como especificador**: no basta con que existan archivos. Cada uno debe ser completo, verificable, consistente y trazable a la Lista V4.

## Cuándo usarla / cuándo no

- **Usar:** validación mecánica (cualquier momento), auditoría por lote, auditoría global, cálculo de métricas y dictamen.
- **No usar:** para escribir fichas (`ers-especificacion-rf`) ni para controlar el loop (`ers-loop-y-empaquetado`).

## Entradas

| Entrada | Origen | Obligatoria |
| --- | --- | --- |
| `especificaciones/*.md` | `AGT-ERS-SPEC-001` | Sí |
| `entrada/lista-v4.csv` | Inventario | Sí |
| `auditoria/hallazgos.csv` (`id, ronda, rf_codigo, dimension, severidad, descripcion, evidencia, estado, plan_correccion`) | Orquestador, a partir de los informes del auditor | Sí (para métricas) |
| Fuentes pk-v4 del RF y glosario | Baseline | Para fidelidad y consistencia |

## Procedimiento

### A. Validación mecánica (siempre primero)

```bash
python3 scripts/ers_check.py validar --especificaciones <pk>/especificaciones --lista <pk>/entrada/lista-v4.csv --salida <pk>/auditoria/validacion-estructural.md
```

El script detecta sin juicio: código, secciones y campos, `PENDIENTE` en campos críticos, patrón EARS, términos vagos, RP-01 numerada, 5 tipos de ruta, RE en EARS con código de error, RE obligatoria en RF transaccionales, ACC Gherkin y archivo por RF. Cualquier `ERROR` ⇒ el RF vuelve a F1-PRO-02 sin pasar por el auditor: no tiene sentido gastar juicio humano en lo que una máquina ya rechazó.

### B. Auditoría por lote (auditor, independiente)

Para cada RF validado, evalúa las **7 dimensiones** (REG-032) con evidencia (cita textual y sección):

| # | Dimensión (`dimension` en CSV) | Qué buscar más allá del script |
| --- | --- | --- |
| 1 | Completitud (`completitud`) | Campos llenos pero vacíos de contenido ("ver arriba", "N/A" sin motivo); prerrequisitos que faltan |
| 2 | Atomicidad (`atomicidad`) | Dos capacidades en la Descripción Formal, aunque no haya "y"; avisos del script |
| 3 | No ambigüedad (`no_ambiguedad`) | Voz pasiva, sujetos indefinidos, umbrales sin unidad, términos fuera del glosario |
| 4 | Consistencia (`consistencia`) | Contradicciones entre la descripción, las rutas, las RN y los ACC del mismo RF |
| 5 | Trazabilidad (`trazabilidad`) | El ítem V4 citado dice realmente esto; necesidad correcta; nada inventado (REG-003) |
| 6 | Verificabilidad (`verificabilidad`) | Cada ACC es pasa/falla con valores concretos; cubre RP-01 y cada RE aplicable |
| 7 | Cobertura de excepciones (`cobertura_excepciones`) | ¿Faltan "¿qué pasaría si…?" relevantes (red, timeout, permisos, duplicados)? |

Clasifica cada hallazgo (REG-040):

- **Critico:** contradicción lógica; sin trazabilidad a V4; no verificable; sin ruta de excepción en un proceso transaccional; falla de seguridad.
- **Mayor:** falta un prerrequisito; ambigüedad en un RF de prioridad media; falta una ruta alternativa relevante.
- **Menor:** ortografía, formato, redacción sin cambio de significado.

**Dictamen por RF (AMB-006):** Crítico o Mayor abierto → `RETORNADO` · solo Menores → `APROBADO_OBS` · ninguno → `APROBADO`.

### C. Auditoría global (al terminar el loop)

Revisa la ERS completa: contradicciones entre RF (REG-046), RF duplicados o solapados, reglas `RN` con valores distintos para el mismo concepto, cobertura de todos los ítems V4 (REG-041) y coherencia de códigos de error. Los RF afectados se reabren (`cola_loop.py reabrir`).

### D. Métricas y gate

```bash
python3 scripts/ers_check.py metricas --especificaciones <pk>/especificaciones --lista <pk>/entrada/lista-v4.csv \
  --hallazgos <pk>/auditoria/hallazgos.csv --salida-json <pk>/auditoria/metricas.json --salida-md <pk>/auditoria/metricas.md
```

| Métrica | Fórmula | Umbral | Bloqueante |
| --- | --- | --- | --- |
| IC_V4 | N_V4_cubiertos / N_V4_totales × 100 (cubierto = RF especificado o descarte justificado) | = 100 % | Sí |
| ICE | N_RF_ficha_completa / N_RF × 100 | ≥ 98 % | No |
| TAL | N_RF_con_términos_ambiguos / N_RF × 100 | = 0 % en Crítica/Alta; ≤ 2 % global | Crítica/Alta: Sí (AMB-004) · global: No |
| ICRE | N_RF_con_RE / N_RF × 100 | = 100 % en RF que alteran datos o usan sistemas externos | Sí (omisión = Crítico) |
| IV | N_RF_verificables / N_RF × 100 | = 100 % | Sí |
| DDE | Σ hallazgos abiertos / N_RF (AMB-005) | ≤ 0.10 y 0 Críticos | No (los Críticos sí bloquean) |

**Decisión del gate (REG-042, AMB-004):**

1. **RECHAZADO** si queda algún error estructural, ≥ 1 Crítico abierto o falla una métrica bloqueante.
2. **APROBADO** si hay 0 Mayores y todas las métricas cumplen.
3. **APROBADO CON OBSERVACIONES** si los Mayores efectivos (Mayores abiertos + métricas no bloqueantes fuera de umbral) son ≤ 2 y cada Mayor tiene un plan de corrección < 24 h (REG-043).
4. En cualquier otro caso, **RECHAZADO** ⇒ retorno a F1-PRO-02 (REG-044).

## Reglas incorporadas

REG-021, REG-031…047 (detalladas arriba), REG-030 (no declarar conformidad), REG-045 (independencia y evidencia), REG-049 (existencia), REG-062 (hechos frente a inferencias).

## Artefactos de salida

| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-AUD-01 | `auditoria/validacion-estructural.md` | Informe mecánico | `.md` | Orquestador |
| OUT-AUD-02 | `auditoria/informes/AUD-LOTE-NN.md` | Informe de auditoría por lote | `.md` (contrato de 12 secciones + tabla de hallazgos) | Orquestador |
| OUT-AUD-03 | `auditoria/informes/AUD-GLOBAL.md` | Informe transversal | `.md` | Orquestador |
| OUT-AUD-04 | `auditoria/hallazgos.csv` | Registro de hallazgos | `.csv` | `ers_check.py metricas`, PK-V5 |
| OUT-AUD-05 | `auditoria/metricas.json` / `metricas.md` | Métricas y decisión | `.json` / `.md` | `empaquetar_pk_v5.py`, dictamen |
| OUT-AUD-06 | `auditoria/DICTAMEN-F1-03.md` | Dictamen del gate | `.md` | Línea base / retorno |

### Plantilla `DICTAMEN-F1-03.md`

Frontmatter (`id: DICT-F1-03`, fecha, decisión, auditor `AGT-ERS-AUDIT-001`) · 1. Alcance (N V4, N RF, rondas) · 2. Tabla de métricas con umbral y cumplimiento (copiada de `metricas.md`) · 3. Hallazgos abiertos por severidad · 4. RF escalados (más de 3 retornos) · 5. Decisión y fundamento (regla aplicada) · 6. Plan de corrección de los Mayores (< 24 h) · 7. Declaración de independencia del auditor.

## Verificación

- [ ] CHK-01: `validar` con código 0 antes de auditar.
- [ ] CHK-02: cada hallazgo con dimensión, severidad, evidencia y estado.
- [ ] CHK-03: `metricas.json` generado con los hallazgos finales.
- [ ] CHK-04: la decisión del dictamen coincide con `decision_gate_F1_03`.

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Auditor complaciente con su propio trabajo | Agente distinto, `review_only`, sin escritura | — |
| Falsos positivos léxicos | Las conjunciones son AVISO; los vagos con número (minimizar/maximizar) se aceptan | — |
| Métricas infladas al cerrar hallazgos sin corregir | Un hallazgo solo se cierra tras revalidar el RF corregido | — |

## Trazabilidad

Origen: NDF-F1-02-03 §4 · REG-021, 030…047, 049, 062 · Consumidores: `AGT-ERS-SPEC-001` (validación), `AGT-ERS-AUDIT-001`, orquestador · Dependencias: ninguna.

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-AUD-01 (`DEBE`):** ejecutar `scripts/ers_check.py validar` antes del dictamen independiente (`AGT-ERS-AUDIT-001`, `review_only`) y `metricas` al cierre global.
- **R-AUD-02 (`DEBE`):** devolver a `F1-PRO-02` ante cualquier hallazgo `Crítico` o `Mayor` (`RETORNADO`); solo `Menores` permite `APROBADO_OBS`.

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Métrica no bloqueante fuera de umbral | Ignorarla | Sumar como `Mayor` adicional; `> 2` Mayores ⇒ `RECHAZADO` |
| Hallazgo cerrado sin revalidar | Inflar `DDE` | Mantener abierto hasta re-ejecutar `ers_check.py validar` |

- **Caso A (Válido):** `0` Críticos, `0` Mayores, métricas en umbral → `APROBADO`.
- **Caso B (Borde):** solo hallazgos `Menores` → `APROBADO_OBS` (no reabre).
- **Caso C (Inválido):** `1` Crítico o `> 2` Mayores efectivos → `RETORNADO` / `RECHAZADO`.

**Handoff:** `hallazgos.csv` + `metricas.json` + `DICTAMEN-F1-03.md` → `ers-loop-y-empaquetado` (`empaquetar_pk_v5.py`) y `F1-ART-03 (PK - V5)`.
