---
name: ers-especificacion-rf
description: Especifica requisitos funcionales con la ficha estándar NDF-F1-02-03 (F1-PRO-02), sintaxis EARS y matriz de rutas "¿qué pasaría si…?", un .md por RF. Úsala siempre que haya que escribir o corregir una especificación de RF desde la Lista V4.
---

# Especificación de RF — F1-PRO-02

**ID:** SKL-ERS-SPEC-001 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** NDF-F1-02-03 §3 · **Necesidades:** NEC-03

## Propósito y función

Convierte un ítem de la Lista V4 en la especificación formal de su RF: `especificaciones/<RF-MOD-SUB-NNN>.md`. La ficha elimina la ambigüedad para que F1-PRO-03 pueda medirla objetivamente. Una ficha que el auditor no puede verificar vuelve al loop, así que cada campo se escribe pensando en cómo se comprobará.

## Cuándo usarla / cuándo no

- **Usar:** para especificar los RF de un lote asignado por el orquestador o para corregir un RF retornado con hallazgos.
- **No usar:** para normalizar la Lista V4 o asignar códigos (`ers-lista-v4-normalizada`); para auditar (`AGT-ERS-AUDIT-001` con `ers-auditoria-f1-03`); para diseñar la solución técnica (fuera de alcance).

## Entradas

| Entrada | Origen | Obligatoria |
| --- | --- | --- |
| Lote (lista de `rf_codigo`, `v4_id`, iteración) | `cola_loop.py siguiente` (orquestador) | Sí |
| Fila del ítem en `entrada/lista-v4.csv` | `AGT-ERS-INVENTORY-001` | Sí |
| Texto del ítem en `/pk-v4/` (`fuente_ruta`) | Baseline | Sí |
| `entrada/catalogo-modulos.yaml` | Inventario | Sí |
| Reglas y límites (`pk-v3/domains/`), actores (DOC-002/POV), glosario canónico | Baseline | Sí |
| Hallazgos abiertos del RF (`auditoria/hallazgos.csv`), si viene retornado | Orquestador | En iteraciones > 0 |
| Ficha de descomposición `dds-f1-rf-descomposicion/fichas/<RF>.md` | Ecosistema previo | Opcional (REG-058) |

## Procedimiento (por RF del lote)

1. **Leer el origen.** Lee el ítem V4 y su contexto. Si falta el origen de negocio o el actor, escribe `PENDIENTE DE VALIDACIÓN` en ese campo. **No inventes reglas de negocio** (REG-003).
2. **Fijar la identidad.** Usa el código asignado en la lista; **nunca** lo cambies ni lo reutilices (REG-004, REG-005, REG-006). Nombre = verbo en infinitivo + objeto (REG-008). Estado `Borrador` o `En Auditoría` (REG-009). Prioridad MoSCoW + nivel (REG-011, AMB-003).
3. **Contexto.** Origen = ID V4 exacto + necesidad (REG-013); pretexto = por qué existe y qué problema resuelve (REG-012); actores por rol o sistema, nunca personas (REG-014, REG-055, REG-056).
4. **Condiciones.** Prerrequisitos (REG-017), disparador exacto (REG-018) y postcondiciones (REG-019).
5. **Descripción Formal en EARS.** Elige **uno** de los 5 patrones (§Reglas, REG-015) y escribe **una sola capacidad** (REG-033). Si necesitas "y" tras `DEBERÁ` para dos comportamientos, el ítem es compuesto: avisa al orquestador para dividirlo (AMB-002); no lo resuelvas por tu cuenta creando códigos.
6. **Entradas y salidas** con tipo, formato y obligatoriedad (REG-020); **reglas de negocio** `RN-[MOD]-NNN` (REG-022).
7. **Rutas.** RP-01 como pasos numerados (REG-024). Matriz con las 5 filas obligatorias (REG-026): RP-01, RA-01, RE-01 (Datos), RE-02 (Seguridad), RE-03 (Técnica). Una fila que no aplique lleva "No aplica: motivo". Cada RE en EARS `SI …, ENTONCES el sistema DEBERÁ …` con su código de error (REG-016). Usa los comportamientos de referencia de REG-027 salvo que la fuente diga otra cosa.
8. **Excepciones obligatorias.** Si el RF altera datos o usa sistemas externos (`altera_datos`/`sistemas_externos` = `si`), al menos una RE debe aplicar; omitirla es un hallazgo **Crítico** (REG-037).
9. **Verificación.** Criterios de aceptación Gherkin `ACC-[MOD]-[SUB]-[NNN]-NN: DADO … CUANDO … ENTONCES …`, con valores concretos: al menos uno para RP-01 y uno por cada RE aplicable (REG-028). Dependencias (REG-023).
10. **Vocabulario.** Revisa toda la ficha contra la lista de términos vagos (REG-021). Cuantifica o reescribe.
11. **Autovalidación.** Ejecuta `ers_check.py validar` (skill `ers-auditoria-f1-03`) y corrige todos los `ERROR` de tus RF antes de entregar.
12. **Si viene retornado,** corrige **solo** lo señalado por los hallazgos abiertos y explica en tu informe qué cambió en cada hallazgo. No toques otros RF.

## Reglas incorporadas

| REG | Regla verificable | Fuerza |
| --- | --- | --- |
| REG-003 | Sin origen o actor → `PENDIENTE DE VALIDACIÓN`; no inventar reglas de negocio. | obligatoria |
| REG-004 | Código `^RF-[A-Z]{3}-[A-Z]{2,3}-\d{3}$` (NNN 001–999); nombre de archivo = código. | obligatoria |
| REG-005, REG-006 | Código único, inmutable, del catálogo congelado; no reutilizar. | obligatoria |
| REG-007 | Cuerpo con **exactamente** las 6 secciones y 17 campos de la ficha; los metadatos van en el frontmatter (CON-001). | obligatoria |
| REG-008 | Nombre: infinitivo + objeto. | obligatoria |
| REG-009 | Estado ∈ {Borrador, En Auditoría, Aprobado, Obsoleto}. | obligatoria |
| REG-010, REG-031 | Todos los campos llenos; `PENDIENTE DE VALIDACIÓN` solo en no críticos. Críticos: Código, Nombre, Descripción Formal, Disparador, Criterios de Aceptación. | obligatoria |
| REG-011 | Prioridad ∈ {Must, Should, Could, Won't}; nivel ∈ {Crítica, Alta, Media, Baja}. | obligatoria |
| REG-012…014, 017…020, 022, 023 | Pretexto, origen V4 + necesidad, actores, prerrequisitos, disparador exacto, postcondiciones, E/S con tipo/formato/obligatoriedad, `RN-XXX`, dependencias. | obligatoria |
| REG-015 | EARS: `El [sistema] DEBERÁ …` · `CUANDO […], el [sistema] DEBERÁ …` · `MIENTRAS […], el [sistema] DEBERÁ …` · `SI […], ENTONCES el [sistema] DEBERÁ …` · `DONDE […], el [sistema] DEBERÁ …`. | obligatoria |
| REG-016 | Toda RE: `SI …, ENTONCES el sistema DEBERÁ …` + código de error. | obligatoria |
| REG-021 | Prohibido sin parámetro cuantitativo: rápido, fácil, amigable, adecuado, "etc.", aproximadamente, generalmente, minimizar, maximizar (y equivalentes: intuitivo, suficiente, flexible, eficiente, óptimo). | obligatoria |
| REG-024…026 | RP-01 numerada; matriz con RP-01, RA-01, RE-01 Datos, RE-02 Seguridad, RE-03 Técnica (o "No aplica: motivo"); 5 columnas. | obligatoria |
| REG-027 | Comportamientos de referencia: Datos → rechaza sin alterar el estado, mensaje por campo, `ERR-VAL-001`; Seguridad → bloquea, log de auditoría, redirige, `ERR-SEC-403`; Técnica → rollback atómico, traza, mensaje seguro, `ERR-SYS-503`. | recomendada |
| REG-028 | ≥ 1 ACC Gherkin con ID `ACC-[MOD]-[SUB]-[NNN]-NN`. | obligatoria |
| REG-033 | Una única capacidad por RF. | obligatoria |
| REG-037 | RF transaccional o con sistemas externos ⇒ ≥ 1 RE aplicable. | obligatoria (Crítico) |
| REG-041 | Un archivo por código asignado del lote. | obligatoria |
| REG-054…056 | Glosario canónico; actores DOC-002/POV; sin datos personales. | obligatoria |
| REG-030 | No declarar conformidad con ISO, INCOSE ni EARS. | obligatoria |

## Artefactos de salida

| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-SPEC-01 | `especificaciones/<RF-MOD-SUB-NNN>.md` | Especificación de RF | `.md` con frontmatter YAML | `ers_check.py`, `AGT-ERS-AUDIT-001`, paquete PK-V5 |

### Plantilla obligatoria

````markdown
---
codigo: "RF-MOD-SUB-NNN"
nombre: "<Verbo infinitivo + objeto>"
version: "v1.0"
estado: "En Auditoría"
prioridad: "<Must|Should|Could|Won't>"
nivel: "<Crítica|Alta|Media|Baja>"
origen_v4: "<V4-XXX>"
altera_datos: "<si|no>"
sistemas_externos: "<si|no>"
lote: "<LOTE-NN>"
iteracion: "<0..3>"
generado_por: "AGT-ERS-SPEC-001"
fecha: "<AAAA-MM-DD>"
paquete: "F1-ART-03-PK-V5"
consumidores: "F1-PRO-03 (auditoría); fase siguiente (línea base de requisitos)"
---

# RF-MOD-SUB-NNN — <Nombre>

## 1. Identificación
| Campo | Valor |
| --- | --- |
| **Código** | RF-MOD-SUB-NNN |
| **Nombre** | … |
| **Versión y Estado** | v1.0 / En Auditoría |
| **Prioridad** | Must (Crítica) |

## 2. Contexto (Pretexto)
| Campo | Valor |
| --- | --- |
| **Origen / Trazabilidad** | V4-XXX — <necesidad de negocio> |
| **Pretexto / Justificación** | … |
| **Actores** | … |

## 3. Condiciones
| Campo | Valor |
| --- | --- |
| **Prerrequisitos (Precondiciones)** | … |
| **Disparador (Trigger)** | … |
| **Postcondiciones** | … |

## 4. Especificación
| Campo | Valor |
| --- | --- |
| **Descripción Formal** | CUANDO …, el sistema DEBERÁ … |
| **Entradas y Salidas** | Entradas: `campo` (tipo, formato, obligatorio). Salidas: … |
| **Reglas de Negocio** | RN-MOD-001: … |

## 5. Rutas (Flujos)

### Ruta Principal (RP-01)
1. …
2. …

### Matriz de rutas ("¿Qué pasaría si…?")
| Código de Ruta | Tipo de Ruta | Escenario | Comportamiento Esperado (EARS) | Código de Error / Salida |
| --- | --- | --- | --- | --- |
| RP-01 | Principal | … | CUANDO …, el sistema DEBERÁ … | 200 OK / Confirmación |
| RA-01 | Alternativa | … o "No aplica: motivo" | … o "No aplica" | … o "—" |
| RE-01 | Excepción (Datos) | ¿Qué pasaría si …? | SI …, ENTONCES el sistema DEBERÁ … | ERR-VAL-001 |
| RE-02 | Excepción (Seguridad) | ¿Qué pasaría si …? | SI …, ENTONCES el sistema DEBERÁ … | ERR-SEC-403 |
| RE-03 | Excepción (Técnica) | ¿Qué pasaría si …? | SI …, ENTONCES el sistema DEBERÁ … | ERR-SYS-503 |

## 6. Verificación
| Campo | Valor |
| --- | --- |
| **Criterios de Aceptación** | Ver lista ACC. |
| **Dependencias** | … |

- **ACC-MOD-SUB-NNN-01:** DADO …, CUANDO …, ENTONCES …
- **ACC-MOD-SUB-NNN-02:** DADO …, CUANDO …, ENTONCES …
````

Ejemplo completo y validado: `examples/F1-ART-03-PK-V5/especificaciones/RF-AUT-USR-001.md` (0 errores en `ers_check.py`).

## Verificación

- [ ] CHK-01 (REG-041): un archivo por RF del lote, con nombre igual al código.
- [ ] CHK-02 (REG-004/007/010/031): `ers_check.py validar` sin `ERROR` en el lote.
- [ ] CHK-03 (REG-015/016/021): EARS en la Descripción Formal y en las RE; sin términos vagos.
- [ ] CHK-04 (REG-026/037): matriz con las 5 filas; RE aplicable si es transaccional.
- [ ] CHK-05 (REG-028): ACC Gherkin para RP-01 y cada RE aplicable.
- [ ] CHK-06 (REG-003): nada inventado; los vacíos están en `PENDIENTE DE VALIDACIÓN`.

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Inventar reglas para "completar" la ficha | REG-003 y auditoría de fidelidad | Fuente ausente → informar `BLOCKED` para ese RF |
| RF compuesto | Una capacidad por EARS; se avisa al orquestador para dividir | — |
| Fatiga en lotes largos (calidad decreciente) | Lotes de 10; validación mecánica por lote | — |

## Trazabilidad

Origen: NDF-F1-02-03 §3 · REG-003…033, 037, 041, 054…058 · Consumidores: `AGT-ERS-SPEC-001` · Dependencias: `ers-auditoria-f1-03` (validador), `entrada/lista-v4.csv`.
> Referencia: [`references/ejemplo-rf-aut-usr-001.md`](references/ejemplo-rf-aut-usr-001.md) — enlace al ejemplo canónico cerrado `RF-AUT-USR-001.md`.

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-ERS-01 (`DEBE`):** emitir 1 archivo `especificaciones/RF-MOD-SUB-NNN.md` por RF con las 6 secciones, EARS, rutas (`RP-01`, `RA-01`, `RE-01..03`) y ACC `DADO / CUANDO / ENTONCES`.
- **R-ERS-02 (`NO DEBE`):** NO DEBE escribir fuera de `rf-specs/` / `especificaciones/` (`R-PAR-02`) ni emitir código productivo (`R-PLAN-ONLY`, `SCOPE_LEAK_VIOLATION`).

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Vacío de negocio en fuente | Inventar regla | Registrar en `PENDIENTE DE VALIDACIÓN` |
| RF compuesto en EARS | Dejarlo unido | Avisar al orquestador para dividirlo |

- **Caso A (Válido):** `RF-AUT-USR-001.md` con 6 secciones, EARS atómico y rutas completas → pasa `ers_check.py validar`.
- **Caso B (Borde):** conjunción legítima (`subtotales e impuestos`) → `AVISO` revisado por `AGT-ERS-AUDIT-001`.
- **Caso C (Inválido):** EARS compuesto o sin `RE-01..03` → `ERROR`, retorna antes de auditar.

**Handoff:** lote `RF-MOD-SUB-NNN.md` → `ers-auditoria-f1-03` (`ers_check.py validar` + `AGT-ERS-AUDIT-001`).
