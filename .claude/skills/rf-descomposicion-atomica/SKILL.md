---
name: rf-descomposicion-atomica
description: Descompone un RF de la línea base en RF atómicos verificables (guía de descomposición de RF, ISO 29148) y escribe una ficha .md por RF. Úsala para cualquier descomposición de requisitos funcionales.
---

# Descomposición atómica de un RF → una ficha `.md`

**ID:** SKL-RF-DECOMP-001 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-01 §3, §4, §7, §8 · IN-04 · **Necesidades:** NEC-03, NEC-04, NEC-07

## Propósito y función

Convierte **un** RF padre de la línea base pk-v4 en su ficha de descomposición `fichas/<RF>.md`: RF atómicos, criterios de aceptación, método de verificación, cobertura de excepciones y trazabilidad. Se ejecuta una vez por RF (50 RF → 50 fichas).

La ficha es **solo descomposición**. Sirve de insumo para fases posteriores (diseño, CU, pruebas), así que no adelanta ninguna de ellas. Si la ficha decidiera tablas, pantallas o algoritmos, cerraría opciones que corresponden a otra fase y dejaría de ser verificable como requisito.

## Cuándo usarla / cuándo no

- **Usar:** para descomponer un RF (o un lote) a partir de una fila de `inventario/rf-inventario.csv`.
- **No usar:** para decidir qué RF entran (`rf-inventario-canonico`); para juzgar la calidad final (`AGT-REQ-QA-001` con `rf-calidad-g-rf`); para diseñar, escribir CU o casos de prueba (fuera de alcance, REG-031).

## Entradas

| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| Fila del RF en `inventario/rf-inventario.csv` (`rf_id, titulo, fuente_ruta, need_ids, obj_ids, fun_id, std_ids, actores, rl_refs, decision_ref, observaciones, estado, lote`) | `.csv` | `AGT-REQ-INVENTORY-001` | Sí |
| Texto vigente del RF | `.md` / `.yaml` | `/pk-v4/` (ruta en `fuente_ruta`) | Sí |
| Reglas y límites (`RL`, contratos) | `.md` / `.yaml` | `/pk-v3/domains/` (`rl_refs`) | Si existen |
| Necesidades por rol, hot-paths, fricciones | `.yaml` / `.md` | `F0-SUB-06-pov-roles/outputs/` | Si `need_ids` apunta a POV |
| Actores verificados | `.yaml` / `.md` | DOC-002 `registro-maestro` | Sí |
| Glosario canónico | `.md` / `.yaml` | `doc-001-glosario-canonico.md`, `DOC-001-glosario.yaml` | Sí |
| Estándar de calidad | skill | `rf-calidad-g-rf` | Sí |

## Procedimiento

Sigue los pasos en orden. Cada uno llena una sección de la ficha (§Plantilla), de modo que cualquiera puede comprobar qué hiciste en cada paso.

1. **Validar origen (no-orfandad) → sección 1.** Identifica a qué `NEED`, `OBJ`, `FUN` o `STD` responde el RF (REG-003). Enlaza la `NEED` a la necesidad por rol de POV cuando exista (REG-039). Si no hay padre justificado ni es un requisito derivado por arquitectura o normativa, márcalo `orfandad: candidato_descarte` (REG-004, REG-023), descomponlo igual (REG-030 exige su ficha) y deja el dictamen en `APROBADO CON OBSERVACIONES`.
2. **Delimitar actores, disparadores y fronteras → sección 2.** Actor(es) con su tipo (usuario humano, rol, sistema externo, temporizador) y su fuente (DOC-002 o POV; si no está registrado, `[INF]`) (REG-005, REG-038). Disparador (REG-006). Entradas y salidas observables (REG-007). Actores siempre por **rol**, nunca por persona (REG-044).
3. **Elegir técnicas → sección 3.** Aplica una o más técnicas y justifica cada una (REG-008):
   1. Flujo de proceso (capturar → validar → procesar → notificar → registrar auditoría).
   2. Entidad y ciclo de vida (crear, consultar, actualizar, anular/eliminar, cambiar de estado).
   3. Reglas de negocio y decisiones (cada cálculo, bifurcación o validación compleja aparte).
   4. Rol o perfil (comportamiento distinto por actor).
   5. Escenarios alternativos y excepciones.
   6. Interfaz o canal (web, móvil, API) solo si el comportamiento funcional cambia.
4. **Redactar RF atómicos → sección 4.** Un RF por comportamiento, con la sintaxis y las reglas de redacción de `rf-calidad-g-rf` (REG-009…013). IDs `RF-XXX.N`, donde `RF-XXX` es el ID del padre (REG-026). Si el padre ya es atómico, genera un único `RF-XXX.1` con su enunciado normalizado (AMB-001).
5. **Asociar ACC y metadatos → sección 4.** Para cada RF: `ACC-XXX.N` en formato `Dado / Cuando / Entonces` o booleano, con valores concretos si la fuente los da (REG-014). Método ∈ {Prueba, Inspección, Análisis, Demostración}; prioridad ∈ {Alta, Media, Baja}; riesgo ∈ {Alto, Medio, Bajo} (REG-015, REG-018). Si la fuente no da la prioridad, derívala del impacto sobre la `NEED` y márcala `[INF]` en la sección 9.
6. **Cubrir excepciones → sección 5.** Una fila por categoría: datos inválidos o faltantes, duplicados, sin permisos, fallo de sistema externo, tiempo de espera, rechazo. Cada fila apunta al RF que la cubre o justifica "No aplica" (REG-021).
7. **Diccionario de datos → sección 6.** Si el RF maneja estructuras con varios campos, lista los campos aquí y refiérelos desde **un** RF; no crees un RF por campo (REG-022). Si no aplica, escribe "No aplica" y el motivo.
8. **Criterio de parada → sección 7.** Confirma por RF (o globalmente, con justificación) las tres condiciones de REG-016. Si alguna falla, vuelve al paso 4.
9. **Autoevaluación 29148 → sección 8.** Los 8 criterios con resultado (Cumple / No cumple / Observación) y una línea de evidencia (REG-017). Corrige lo que no cumpla antes de seguir.
10. **Supuestos y observaciones → sección 9.** Supuestos `[INF]`, observaciones heredadas del baseline `APROBADO_CON_OBSERVACIONES` (REG-042), conflictos resueltos aplicados (`decision_ref`), términos del glosario aplicados (REG-037).
11. **Gate G-RF → sección 10.** Marca cada check con evidencia y fija `estado_dictamen` (REG-027, REG-046). Solo marca `APROBADO` si los 6 checks se cumplen.
12. **Trazabilidad → sección 11.** Cadena `NEED → OBJ → FUN → RF-H (padre) → RF → ACC → TEST (pendiente fase posterior)` (REG-002, REG-028; CON-001) y consumidores previstos (REG-032).
13. **Autovalidación mecánica.** Ejecuta `validar_fichas.py` (skill `rf-calidad-g-rf`) sobre tu lote y corrige todos los `ERROR` antes de entregar.

## Reglas incorporadas

| REG | Regla verificable | Fuerza | Verificación |
| --- | --- | --- | --- |
| REG-001 | Descomponer hasta unidades atómicas, verificables y trazables, sin decisiones de diseño ni sobre-especificación. | obligatoria | QA |
| REG-002 | Cadena `NEED → OBJ → FUN → RF-H → RF → ACC / TEST` sin mezclar niveles. | obligatoria | Sección 11 |
| REG-003, REG-004, REG-023 | Validar padre; sin padre → candidato a descarte / `FUN` experimental. | obligatoria | Sección 1 |
| REG-005…007 | Actores con tipo; disparador; entradas y salidas. | obligatoria | Sección 2 |
| REG-008 | ≥ 1 técnica de las 6, justificada. | obligatoria | Sección 3 |
| REG-009…015, REG-018, REG-025, REG-026 | Redacción, ACC y metadatos según `rf-calidad-g-rf`. | obligatoria | Script + QA |
| REG-016 | Criterio de parada de 3 condiciones. | obligatoria | Sección 7 |
| REG-017 | 8 criterios ISO 29148 autoevaluados. | obligatoria | Sección 8 |
| REG-019…022 | Sin requisitos compuestos, sin diseño/UI, con excepciones, sin sobre-descomposición. | obligatoria | QA |
| REG-024, REG-045, REG-046 | Frontmatter completo con dictamen. | obligatoria | Script |
| REG-030 | Exactamente un archivo por RF del lote: `fichas/<RF>.md`. | obligatoria | Script |
| REG-031 | Nada de diseño, CU detallados, casos `TEST` desarrollados ni código. | obligatoria | QA |
| REG-032 | La ficha declara consumidores y sirve de insumo para fases siguientes. | obligatoria | Frontmatter + sección 11 |
| REG-037…039, REG-041, REG-042 | Glosario canónico, actores de DOC-002/POV, NEED por rol, `RL` como STD, observaciones heredadas. | obligatoria / recomendada (042) | QA |
| REG-044 | Sin datos personales. | obligatoria | QA |

## Artefactos de salida

| ID | Nombre | Tipo | Formato | Destino / consumidor |
| --- | --- | --- | --- | --- |
| OUT-DECOMP-01 | `fichas/<RF>.md` | Ficha de descomposición | `.md` con frontmatter YAML | `AGT-REQ-QA-001`, orquestador, fases siguientes (diseño, CU, pruebas) |

### Plantilla obligatoria de la ficha

````markdown
---
id: "DESC-<RF>"
rf_padre: "<RF>"
titulo: "<título del RF en pk-v4>"
version: "1.0.0"
estado_dictamen: "<APROBADO | APROBADO CON OBSERVACIONES | REQUIERE CORRECCIÓN | BLOQUEADO>"
fuente: "<ruta en /pk-v4/ (+ decision_ref si aplica)>"
need: "<NEED-…[, NEED-…]>"
obj: "<OBJ-… | No identificado en fuente>"
fun: "<FUN-… | No identificado en fuente>"
std: "<STD-/RL-… | No aplica>"
tecnicas: "<flujo, crud_estados, reglas, rol, excepciones, canal>"
orfandad: "<con_padre | candidato_descarte>"
n_rf_atomicos: "<número>"
lote: "<LOTE-NN>"
generado_por: "AGT-REQ-DECOMP-001"
fecha: "<AAAA-MM-DD>"
consumidores: "Fase de diseño, especificación de CU, plan de pruebas"
marco: "NDF/F8-F9 aplicado en DDS/F1"
---

# Descomposición de <RF> — <título>

## 1. Origen y validación de no-orfandad
| Elemento | ID | Fuente | Evidencia |
| --- | --- | --- | --- |
| Necesidad | NEED-… | pov-maestro / pk-v4 | <cita breve o ubicación> |
| Objetivo | OBJ-… | … | … |
| Funcionalidad | FUN-… | … | … |
| Estándares / reglas | STD-/RL-… | pk-v3/domains/… | … |

**Resultado:** <con padre válido | candidato a descarte (motivo)>

## 2. Actores, disparadores y fronteras
| Actor | Tipo | Fuente |
| --- | --- | --- |

- **Disparador(es):** …
- **Entradas:** …
- **Salidas observables:** …

## 3. Técnicas de descomposición aplicadas
| Técnica | Por qué aplica |
| --- | --- |

## 4. Requisitos funcionales atómicos
| ID RF | Origen | Actor | Enunciado (debe) | Criterio de aceptación (ACC) | Método | Prioridad | Riesgo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <RF>.1 | <RF> | … | Cuando …, el sistema debe … | ACC-<XXX>.1: Dado …, cuando …, entonces … | Prueba | Alta | Medio |

## 5. Cobertura de excepciones
| Categoría | Cubierta por | Justificación si "No aplica" |
| --- | --- | --- |
| Datos inválidos o faltantes | <RF>.N | |
| Duplicados | | |
| Sin permisos | | |
| Fallo de sistema externo | | |
| Tiempo de espera | | |
| Rechazo | | |

## 6. Diccionario de datos referenciado
<Campos y su RF de referencia, o "No aplica: motivo".>

## 7. Criterio de parada
| RF | Única responsabilidad | Estimable/implementable/probable | Dividir más = implementación interna |
| --- | --- | --- | --- |

## 8. Evaluación de calidad (ISO/IEC/IEEE 29148, orientativa)
| Criterio | Resultado | Evidencia |
| --- | --- | --- |
| Necesario | | |
| Singular | | |
| Sin ambigüedad | | |
| Completo | | |
| Consistente | | |
| Factible | | |
| Verificable | | |
| Trazable | | |

## 9. Supuestos, inferencias y observaciones heredadas
- …

## 10. Gate G-RF
- [ ] Trazabilidad
- [ ] Atomicidad
- [ ] Claridad
- [ ] Cobertura de excepciones
- [ ] Independencia de diseño
- [ ] Verificabilidad

**Dictamen:** …

## 11. Trazabilidad
```text
NEED-… → OBJ-… → FUN-… → <RF> (RF-H)
  ├── <RF>.1 → ACC-<XXX>.1 → TEST-<XXX>.1 (pendiente fase posterior)
  └── …
```
**Consumidores:** …
````

### Ejemplo canónico (de la guía, §8)

El RF `RF-010` "Control presupuestal y aprobación de solicitudes de compra" (`NEED-010`) se descompone con las técnicas flujo + reglas + excepciones en `RF-010.1` (calcular el total), `RF-010.2` (comparar con el saldo), `RF-010.3` (bloquear la aprobación automática si lo excede), `RF-010.4` (notificar al Gerente de Área) y `RF-010.5` (aprobar o rechazar con motivo obligatorio), cada uno con su `ACC-010.N`. La ficha completa está en `examples/fichas/RF-010.md`, en la carpeta de esta generación. Pasa `validar_fichas.py` sin errores y con 3 avisos revisados. Añade `RF-010.6` como inferencia para cubrir datos faltantes; por eso su dictamen es `APROBADO CON OBSERVACIONES`.

## Verificación

- [ ] CHK-01 (REG-030): existe `fichas/<RF>.md` para cada RF del lote, y ninguno más.
- [ ] CHK-02 (REG-024/045/046): frontmatter completo y dictamen válido.
- [ ] CHK-03 (REG-009…015, 018, 025, 026): `validar_fichas.py` sin `ERROR` en el lote.
- [ ] CHK-04 (REG-016/017): secciones 7 y 8 completas, sin "No cumple" pendiente.
- [ ] CHK-05 (REG-021): sección 5 con las 6 categorías.
- [ ] CHK-06 (REG-031/044): sin diseño, CU, casos de prueba, código ni datos personales.

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Inventar comportamientos que la fuente no dice | Todo RF atómico se apoya en el texto pk-v4, reglas `RL` o necesidades POV; si no, va como `[INF]` en la sección 9 | Fuente del RF ilegible o ausente → ficha `BLOQUEADO` con la pregunta exacta |
| Divisiones artificiales para "parecer atómico" | Criterio de parada y REG-022 | — |
| Fugas de diseño | Antipatrón REG-020 y revisión QA independiente | — |
| Datos personales desde `fuentes-externas/` | Actores por rol | Detectar datos personales → no copiarlos y escalar |

## Trazabilidad

Origen: IN-01 §3, §4, §7, §8 · IN-04 · REG-001…032, REG-037…039, REG-041, REG-042, REG-044…046 · Consumidores: `AGT-REQ-DECOMP-001` · Dependencias: `rf-calidad-g-rf`, inventario de `AGT-REQ-INVENTORY-001`.
> Referencia (*progressive disclosure*): [`references/reglas-y-puente-lt-v4.md`](references/reglas-y-puente-lt-v4.md) — resolución explícita de `CON-002` y puente hacia `domain-manifest.yaml`.

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-DEC-01 (`DEBE`):** emitir exactamente `1` archivo `fichas/<RF>.md` por cada RF del lote en estado `incluido` o `huerfano`, con `RF-XXX.N` y `ACC-XXX.N`.
- **R-DEC-02 (`NO DEBE`):** NO DEBE incluir código (`.go`/`.py`/`.rs`/SQL), endpoints HTTP, diseño UI ni casos `TEST` desarrollados (`R-PLAN-ONLY`, `SCOPE_LEAK_VIOLATION`).
- **R-DEC-03 (`DEBE`):** todo comportamiento no explícito en `pk-v4/`/`RL`/`POV` DEBE marcarse `[INF]` en §9 y reflejarse en `APROBADO CON OBSERVACIONES`.

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Un RF ya es atómico | Partirlo artificialmente | Emitir un único `RF-XXX.1` en su ficha |
| Fuente del RF ilegible o ausente | Inventar requisitos | Marcar ficha `BLOQUEADO` con la pregunta exacta |
| Tensión `CON-002` (pura vs `FAS-002`) | Mezclar SQL/Go en la ficha `RF` | Mantener ficha pura y mapear `module_id`/`db_schema` en `domain-manifest.yaml` (`F1-E-02`) |

- **Caso A (Válido):** `RF-010` → `RF-010.1..5` + `ACC-010.1..5`, `0` errores → `APTO PARA REVISIÓN QA`.
- **Caso B (Borde):** RF atómico único → `RF-XXX.1`, `1` inferencia `[INF]` documentada → `APROBADO CON OBSERVACIONES`.
- **Caso C (Inválido):** ficha incluye DDL SQL o inventa reglas sin `[INF]` → rompe **`R-DEC-02`/`R-DEC-03`**, `RECHAZADO` (`SCOPE_LEAK_VIOLATION`).

**Handoff:** lote `fichas/RF-XXX.md` → `rf-calidad-g-rf` (`validar_fichas.py` + `AGT-REQ-QA-001`) → `F1-ART-01` (`Lt - V.4` + `domain-manifest.yaml`) → `F1-SUB-02`.
