---
name: rf-calidad-g-rf
description: Estándar de calidad para RF atómicos (ISO 29148, antipatrones, gate G-RF) y validador determinista de fichas. Úsala siempre que redactes, revises o apruebes una descomposición de RF.
---

# Estándar de calidad de RF y gate G-RF

**ID:** SKL-RF-QUAL-001 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-01 §4–§6, §9 · **Necesidades:** NEC-04, NEC-05

## Propósito y función

Esta skill reúne en un solo sitio los criterios con que se escribe y se juzga un RF atómico. La usan **dos actores con roles opuestos**: el descomponedor (para escribir bien) y el auditor (para juzgar con independencia). Mantenerla separada evita que cada uno tenga su propia versión de las reglas y que las fichas se evalúen con criterios distintos de los usados para escribirlas.

## Cuándo usarla / cuándo no

- **Usar:** al redactar RF atómicos, al revisar una ficha de descomposición, antes de aprobar el gate G-RF y para validar mecánicamente un lote de fichas.
- **No usar:** para construir el inventario de RF (`rf-inventario-canonico`) ni para el procedimiento de descomposición paso a paso (`rf-descomposicion-atomica`).

## Entradas

| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| Fichas `fichas/<RF>.md` | `.md` | `AGT-REQ-DECOMP-001` | Sí |
| `inventario/rf-inventario.csv` | `.csv` | `AGT-REQ-INVENTORY-001` | Sí (para el conteo N → N) |
| Glosario canónico | `.md` / `.yaml` | `docs/dds/00-gobernanza/doc-001-glosario-canonico.md`, `/pk-v3/DOC-001-glosario.yaml` | Sí (revisión de términos) |

## Procedimiento

1. **Validación mecánica.** Ejecuta:
   ```bash
   python3 scripts/validar_fichas.py --fichas <ruta>/fichas --inventario <ruta>/inventario/rf-inventario.csv --salida <ruta>/reports/validacion-fichas.md
   ```
   Produce un informe con `ERROR` (bloqueante) y `AVISO` (revisión humana). El script sale con código 1 si hay errores. Lo que el script puede verificar sin juicio no se revisa a mano: así el revisor dedica su atención a lo que sí requiere criterio.
2. **Revisión de criterio** de cada RF atómico contra §Reglas (los 8 criterios y los 5 antipatrones). Revisa también cada `AVISO` del script: puede ser un falso positivo ("subtotales e impuestos" no son dos comportamientos) o un requisito compuesto real.
3. **Cobertura de excepciones.** Comprueba que la sección 5 de la ficha cubre cada categoría o justifica "No aplica".
4. **Gate G-RF** (§Verificación): marca cada check con evidencia.
5. **Dictamen** por ficha: `APROBADO`, `APROBADO CON OBSERVACIONES`, `REQUIERE CORRECCIÓN` o `BLOQUEADO`.

## Reglas incorporadas

### Redacción

| REG | Regla verificable | Fuerza | Verificación |
| --- | --- | --- | --- |
| REG-009 | Sintaxis `[Condición / Disparador] + [El sistema / Componente] + debe + [Verbo de acción verificable] + [Objeto] + [Restricción o resultado observable]`. | obligatoria | Revisión |
| REG-010 | Usar "debe". Prohibido en RF comprometidos: "podría", "debería", "es deseable". | obligatoria | Script |
| REG-011 | Voz activa y redacción afirmativa. | obligatoria | Revisión |
| REG-012 | Un solo verbo de acción principal; "y", "además" u "o" uniendo comportamientos distintos obligan a dividir. | obligatoria | Script (aviso) + revisión |
| REG-013 | Prohibidas palabras ambiguas: rápido, intuitivo, adecuado, suficiente, fácil, flexible y equivalentes (amigable, eficiente, óptimo, ágil, robusto, "etc."). | obligatoria | Script |
| REG-014 | ≥ 1 criterio de aceptación `ACC` por RF, en formato `Dado / Cuando / Entonces` o condición booleana comprobable. | obligatoria | Script + revisión |
| REG-015 | Metadatos mínimos por RF: prioridad, riesgo, método de verificación. | obligatoria | Script |
| REG-018 | Método ∈ {Prueba, Inspección, Análisis, Demostración}; combinables con "/". | obligatoria | Script |
| REG-025 | Prioridad ∈ {Alta, Media, Baja}. Riesgo ∈ {Alto, Medio, Bajo} (SUP-005). | obligatoria | Script |
| REG-026 | IDs `RF-XXX.N` y `ACC-XXX.N`, donde `RF-XXX` es el padre. | obligatoria | Script |

### Los 8 criterios ISO/IEC/IEEE 29148 (REG-017)

| Criterio | Pregunta de verificación |
| --- | --- |
| Necesario | ¿Su eliminación impide satisfacer la `NEED` o `STD` de origen? |
| Singular (atómico) | ¿Expresa un único comportamiento sin mezclar funciones? |
| Sin ambigüedad | ¿Dos lectores distintos lo interpretarían exactamente igual? |
| Completo | ¿Contiene condición, acción y resultado, sin referencias rotas? |
| Consistente | ¿Está libre de contradicciones con otros RF, reglas de negocio o RNF? |
| Factible | ¿Es realizable dentro de restricciones técnicas, legales y presupuestarias? |
| Verificable | ¿Existe un método objetivo (Prueba, Inspección, Análisis, Demostración)? |
| Trazable | ¿Tiene ID único y enlace hacia arriba (`FUN`/`NEED`) y hacia abajo (`ACC`/`TEST`)? |

La guía usa estos criterios como referencia metodológica; **no implican conformidad ni certificación ISO** (REG-029). No lo afirmes en ninguna ficha.

### Antipatrones prohibidos

| REG | Antipatrón | Señal | Corrección |
| --- | --- | --- | --- |
| REG-019 | Requisito compuesto | "validar el DNI, guardar el cliente y enviar un correo" | Un RF por comportamiento |
| REG-020 | Mezclar diseño/UI | "botón azul en la esquina superior derecha"; tablas, librerías, algoritmos | Describir el comportamiento: "permitir exportar el reporte en formato XLSX" |
| REG-021 | Solo camino feliz | Sin datos faltantes, duplicados, permisos, fallos externos, timeouts ni rechazos | Añadir RF o justificar "No aplica" por categoría |
| REG-022 | Sobre-descomposición | Un RF por campo de formulario | Diccionario de datos referenciado desde un único RF |
| REG-023 | Requisito huérfano | Sin `NEED`/`STD` | Hipótesis/`FUN` experimental o candidato a descarte |

### Criterio de parada (REG-016)

Un RF es atómico solo si se cumplen **las tres** condiciones:

1. Describe una única responsabilidad verificable de forma independiente.
2. Puede estimarse, implementarse y probarse sin ambigüedad.
3. Dividirlo más obligaría a especificar implementación interna (tablas, librerías, botones, algoritmos privados).

### Alcance y datos

| REG | Regla | Fuerza |
| --- | --- | --- |
| REG-031 | La ficha no contiene diseño técnico, CU detallados, casos `TEST` desarrollados ni código. | obligatoria |
| REG-037 | Términos de entidades, roles y estados según el glosario canónico. | obligatoria |
| REG-044 | Ningún dato personal de `fuentes-externas/`; actores por rol. | obligatoria |

## Artefactos de salida

| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-QUAL-01 | `reports/validacion-fichas.md` | Informe de validación mecánica | `.md` (lo genera el script) | Orquestador, auditor |
| OUT-QUAL-02 | Sección "Gate G-RF" con dictamen | Checklist binario | `.md` dentro de cada ficha o informe QA | Orquestador |

## Verificación — Gate G-RF (REG-027)

- [ ] **Trazabilidad:** todos los RF tienen un padre válido (`FUN` / `NEED` / `STD`).
- [ ] **Atomicidad:** ningún RF combina comportamientos independientes.
- [ ] **Claridad:** todos usan "debe" y están libres de ambigüedad.
- [ ] **Cobertura de excepciones:** validaciones, permisos y flujos de error considerados.
- [ ] **Independencia de diseño:** describen *qué* hace el sistema, no *cómo* programarlo.
- [ ] **Verificabilidad:** cada RF tiene ≥ 1 `ACC` y un método de verificación.

## Herramienta: `scripts/validar_fichas.py`

Comprobaciones (solo biblioteca estándar de Python 3):

| Check | Regla | Severidad |
| --- | --- | --- |
| Frontmatter con `id, rf_padre, titulo, version, estado_dictamen, fuente, need, tecnicas, n_rf_atomicos, generado_por, consumidores` | REG-024, REG-045 | ERROR |
| Las 11 secciones obligatorias presentes | REG-024, REG-032 | ERROR |
| ≥ 1 RF atómico; IDs `<rf_padre>.N`; `n_rf_atomicos` igual al número de filas | REG-026 | ERROR |
| Enunciado contiene "debe" y no contiene modales prohibidos | REG-010 | ERROR |
| Palabras ambiguas | REG-013 | ERROR |
| Conjunciones tras "debe" (posible requisito compuesto) | REG-012, REG-019 | AVISO |
| `ACC-` presente; método y prioridad en sus listas; riesgo en su lista | REG-014, REG-015, REG-018, REG-025 | ERROR |
| Sección 5 con al menos una fila | REG-021 | ERROR |
| Si el dictamen es `APROBADO`, sin checks `- [ ]` en la sección 10 | REG-027 | ERROR |
| Un archivo por RF en estado `incluido` o `huerfano` del inventario; sin archivos sobrantes | REG-030, REG-043 | ERROR |

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Falsos positivos léxicos (p. ej. "o" dentro de un objeto) | Las conjunciones solo generan AVISO; el auditor decide | — |
| Validar un lote incompleto como si fuera el total | El script siempre cruza con el inventario completo | Inventario ausente → el script falla |
| Aprobar por puntuación sin leer | El script no emite dictamen; el dictamen es del auditor | — |

## Trazabilidad

Origen: IN-01 §4–§6, §9 · REG-009…027, REG-029…031, REG-037, REG-044 · Consumidores: `AGT-REQ-DECOMP-001`, `AGT-REQ-QA-001`, orquestador · Dependencias: ninguna.

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-GRF-01 (`DEBE`):** toda ficha `RF-XXX.md` DEBE pasar `scripts/validar_fichas.py` con `0` `ERROR` antes de entrar a dictamen QA.
- **R-GRF-02 (`DEBE`):** el dictamen final DEBE emitirlo `AGT-REQ-QA-001` (nunca el script solo); si falla, aplica `FAIL -> REMEDIATE` (máx. `2` ciclos → `AUDIT_LOOP_EXCEEDED`).
- **R-GRF-03 (`NO DEBE`):** NO DEBE aprobarse una ficha con palabras ambiguas (`REG-013`), modales prohibidos (`REG-010`), checks `- [ ]` pendientes en §10, referencias `RF-XX-YYY.Z` rotas ni `need_ids`/`obj_ids` vacíos en `trazabilidad-rf.csv` (usar `--trazabilidad` y `--roles-obsoletos` en `validar_fichas.py`).

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Conjunción (`y`/`e`/`o`) tras `debe` | Rechazar automáticamente o ignorarla | Emitir `AVISO` y que `AGT-REQ-QA-001` confirme si es atómico |
| Falta `rf-inventario.csv` completo | Validar lote parcial como total | **DETENER**; el script falla si falta el inventario completo |
| Ficha con `[INF]` sin fuente | Ocultar la inferencia | Permitir solo `APROBADO CON OBSERVACIONES` con registro en §9 |

- **Caso A (Válido):** `RF-010.md` con 11 secciones, `ACC-010.N`, `0` errores → `APTO PARA REVISIÓN QA`.
- **Caso B (Borde):** `RF-010.md` con `3` avisos de conjunción legítima (`subtotales e impuestos`) y `1` `[INF]` documentado → `APROBADO CON OBSERVACIONES`.
- **Caso C (Inválido):** falta sección obligatoria, usa `"rápido"`/`"podría"` o `n_rf_atomicos` no coincide → rompe **`R-GRF-01`/`R-GRF-03`**, `ERROR` bloqueante.

**Handoff:** fichas aprobadas + informe QA → `F1-ART-01` (`Lt - V.4`) y `F1-SUB-02` (`F1-PRO-02`/`F1-PRO-03`).
