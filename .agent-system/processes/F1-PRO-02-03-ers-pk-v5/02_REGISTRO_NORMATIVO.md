---
id: "GEN-F1P23-02"
nombre: "Registro normativo — F1-PRO-02/03"
version: "1.0.0"
fase_generador: "E2 + E3"
origen: "01_INVENTARIO_ENTRADAS.md"
consumidor: "03, 04, skills, agents, orchestrator"
---

# 02 · Registro normativo (E2 + E3)

`[INF]` = inferencia del generador.

## 1. Reglas atómicas

### 1.1 Flujo y entrada (IN-01 §1, §3.1)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Fuerza |
| --- | --- | --- | --- | --- | --- |
| REG-001 | IN-01.1 | PROCEDIMIENTO | Lista V4 → F1-PRO-02 (especificaciones + matriz V4) → F1-PRO-03 → NO CONFORME: retorno a F1-PRO-02 con hallazgos · CONFORME: línea base de requisitos. | Orquestador (máquina de estados) | obligatoria |
| REG-002 | IN-01.3 | GATE | La Lista V4 contiene ítems de necesidad, capacidad o requerimiento con identificador único; sin esto, F1-PRO-02 no inicia. | Inventario (IDs únicos) | obligatoria |
| REG-003 | IN-01.3 | DEBE | Un ítem V4 sin origen o actor se etiqueta `PENDIENTE DE VALIDACIÓN`; prohibido inventar reglas de negocio. | Ficha + inventario | obligatoria |

### 1.2 Codificación y ficha (IN-01 §3.2, §3.3)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Fuerza |
| --- | --- | --- | --- | --- | --- |
| REG-004 | IN-01.4 | FORMATO | Código `RF-[MOD]-[SUB]-[NNN]`: MOD = 3 mayúsculas, SUB = 2–3 mayúsculas, NNN = 001–999. Regex `^RF-[A-Z]{3}-[A-Z]{2,3}-\d{3}$`. | `ers_check.py` | obligatoria |
| REG-005 | IN-01.4 | DEBE | El código es único, inmutable y trazable; un código eliminado no se reutiliza. | `cola_loop.py init` (duplicados) + catálogo | obligatoria |
| REG-006 | IN-01.4, IN-01.12 QST-003 | DEBE | Los códigos MOD/SUB salen de un catálogo oficial congelado antes de codificar. | `catalogo-modulos.yaml` | obligatoria (catálogo por SUP-003) |
| REG-007 | IN-01.5 | ESTRUCTURA | Cada RF se documenta con **exactamente** los campos de la ficha estándar: 1. Identificación (Código, Nombre, Versión y Estado, Prioridad) · 2. Contexto (Origen / Trazabilidad, Pretexto / Justificación, Actores) · 3. Condiciones (Prerrequisitos, Disparador, Postcondiciones) · 4. Especificación (Descripción Formal, Entradas y Salidas, Reglas de Negocio) · 5. Rutas (Principal, Alternativas, Excepción) · 6. Verificación (Criterios de Aceptación, Dependencias). | `ers_check.py` | obligatoria |
| REG-008 | IN-01.5 | FORMATO | Nombre = verbo en infinitivo + objeto. | Script (aviso) + auditor | obligatoria |
| REG-009 | IN-01.5 | LIMITE | Estado ∈ {Borrador, En Auditoría, Aprobado, Obsoleto}. | Auditor | obligatoria |
| REG-010 | IN-01.5, IN-01.8 | DEBE | Todos los campos de la ficha están llenos. | Script → ICE | obligatoria |
| REG-011 | IN-01.5 | LIMITE | Prioridad MoSCoW (Must, Should, Could, Won't) o Crítica/Alta/Media/Baja. | Script | obligatoria |
| REG-012 | IN-01.5 | DEBE | El pretexto explica por qué existe el RF y qué problema operativo o normativo resuelve. | Auditor | obligatoria |
| REG-013 | IN-01.5 | DEBE | Origen / Trazabilidad = ID exacto de la Lista V4 + necesidad de negocio que lo justifica. | Script (ID V4) + auditor | obligatoria |
| REG-014 | IN-01.5 | DEBE | Actores: usuario, rol o sistema externo que inicia o interactúa. | Script (campo) | obligatoria |
| REG-017 | IN-01.5 | DEBE | Prerrequisitos: estado, datos o permisos que deben cumplirse antes. | Script (campo) | obligatoria |
| REG-018 | IN-01.5 | DEBE | Disparador: evento exacto (acción de usuario, evento de sistema, temporizador). | Script (campo crítico) | obligatoria |
| REG-019 | IN-01.5 | DEBE | Postcondiciones: estado garantizado tras finalizar con éxito. | Script (campo) | obligatoria |
| REG-020 | IN-01.5 | DEBE | Entradas y salidas con tipo, formato y obligatoriedad. | Auditor | obligatoria |
| REG-022 | IN-01.5 | DEBE | Reglas de negocio codificadas `RN-XXX`. | Auditor | obligatoria |
| REG-023 | IN-01.5 | DEBE | Dependencias: otros RF, APIs o componentes. | Script (campo) | obligatoria |

### 1.3 Redacción EARS y rutas (IN-01 §3.4, §3.5)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Fuerza |
| --- | --- | --- | --- | --- | --- |
| REG-015 | IN-01.6 | FORMATO | La Descripción Formal usa uno de los 5 patrones EARS: Ubicuo `El [sistema] DEBERÁ …` · Evento `CUANDO […], el [sistema] DEBERÁ …` · Estado `MIENTRAS […], el [sistema] DEBERÁ …` · No deseado `SI […], ENTONCES el [sistema] DEBERÁ …` · Opcional `DONDE […], el [sistema] DEBERÁ …`. | Script (regex) | obligatoria |
| REG-016 | IN-01.6 | FORMATO | Toda ruta de excepción se redacta `SI [condición], ENTONCES el [sistema] DEBERÁ [respuesta]`. | Script | obligatoria |
| REG-021 | IN-01.6 | NO_DEBE | Términos vagos sin parámetro cuantitativo: rápido, fácil, amigable, adecuado, "etc.", aproximadamente, generalmente, minimizar, maximizar. | Script (léxico) → TAL | obligatoria |
| REG-024 | IN-01.5, IN-01.7 | DEBE | Ruta Principal `RP-01` como secuencia numerada paso a paso. | Script | obligatoria |
| REG-025 | IN-01.5 | DEBE | Rutas alternativas declaradas (fila `RA-NN`), o "No aplica: motivo" `[INF]`. | Script | obligatoria |
| REG-026 | IN-01.7 | ESTRUCTURA | Matriz de rutas con columnas Código, Tipo, Escenario ("¿Qué pasaría si…?"), Comportamiento esperado, Código de error/salida, y una fila por tipo: Principal (RP-01), Alternativa (RA-01), Excepción (Datos) (RE-01), Excepción (Seguridad) (RE-02), Excepción (Técnica) (RE-03). Una fila no aplicable se declara "No aplica: motivo". | Script | obligatoria |
| REG-027 | IN-01.7 | DEBERIA | Comportamiento de referencia: Datos → rechaza, no altera el estado, mensaje por campo (`ERR-VAL-001`); Seguridad → bloquea, registra en el log de auditoría, redirige a autenticación (`ERR-SEC-403`); Técnica → rollback atómico, traza técnica, mensaje seguro (`ERR-SYS-503`). | Auditor | recomendada |
| REG-022b | IN-01.5 | DEBE | Rutas de excepción para fallos, datos inválidos, caídas de red, timeouts y accesos no autorizados. | Auditor (cobertura) | obligatoria (fusionada en REG-026/037) |
| REG-028 | IN-01.5 | DEBE | ≥ 1 criterio de aceptación en formato Gherkin `DADO / CUANDO / ENTONCES`, con ID `ACC-[MOD]-[SUB]-[NNN]-NN` (SUP-005). | Script → IV | obligatoria |
| REG-029 | IN-01.1 | DEBE | F1-PRO-02 entrega además una matriz de trazabilidad hacia la Lista V4. | `empaquetar_pk_v5.py` | obligatoria |
| REG-030 | IN-01.2 | NO_DEBE | Declarar conformidad o certificación por usar los estándares de referencia. | Auditor | obligatoria |

### 1.4 Auditoría F1-PRO-03 (IN-01 §4)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Fuerza |
| --- | --- | --- | --- | --- | --- |
| REG-031 | IN-01.9 | LIMITE | Solo campos **no críticos** pueden quedar `PENDIENTE DE VALIDACIÓN`. Campos críticos (SUP-006): Código, Nombre, Descripción Formal, Disparador, Criterios de Aceptación. | Script | obligatoria |
| REG-032 | IN-01.8 | PROCEDIMIENTO | Auditar 7 dimensiones: Completitud, Unicidad/Atomicidad, No ambigüedad, Consistencia, Trazabilidad, Verificabilidad, Cobertura de excepciones. | Auditor | obligatoria |
| REG-033 | IN-01.8 | DEBE | Cada RF expresa una única capacidad; sin requisitos compuestos ocultos. | Script (aviso) + auditor | obligatoria |
| REG-034 | IN-01.9 | LIMITE | `IC_V4 = N_V4_cubiertos / N_V4_totales × 100 = 100 %` (bloqueante). Cubierto = transformado en RF o descartado formalmente con justificación. | `ers_check.py metricas` | obligatoria |
| REG-035 | IN-01.9 | LIMITE | `ICE = N_RF_ficha_completa / N_RF × 100 ≥ 98 %`. | Script | obligatoria |
| REG-036 | IN-01.9 | LIMITE | `TAL = N_RF_con_términos_ambiguos / N_RF × 100`: = 0 % en Crítica/Alta; ≤ 2 % global. | Script + hallazgos | obligatoria |
| REG-037 | IN-01.9, IN-01.10 | LIMITE | `ICRE = N_RF_con_RE / N_RF × 100 = 100 %` en RF que alteran datos o interactúan con sistemas externos; omitir una ruta de excepción en un proceso transaccional es **Crítico**. | Script | obligatoria |
| REG-038 | IN-01.9 | LIMITE | `IV = N_RF_verificables / N_RF × 100 = 100 %` (bloqueante). | Script | obligatoria |
| REG-039 | IN-01.9 | LIMITE | `DDE = Σ hallazgos / N_RF ≤ 0.10` y 0 hallazgos Críticos. | Script | obligatoria |
| REG-040 | IN-01.10 | ESTRUCTURA | Severidades: **Crítico** (contradicción lógica, sin trazabilidad a V4, no verificable, sin ruta de excepción en proceso transaccional, falla de seguridad) · **Mayor** (falta un prerrequisito, ambigüedad en prioridad media, falta una ruta alternativa relevante) · **Menor** (ortografía, formato, redacción sin cambio de significado). | Auditor | obligatoria |
| REG-041 | IN-01.8 + IN-04 | DEBE | Cada código RF asignado tiene su especificación `especificaciones/<código>.md` (N → N) y cada ítem V4 está cubierto. | Script | obligatoria |
| REG-042 | IN-01.10 | GATE | APROBADO: 0 Críticos, 0 Mayores, todas las métricas en umbral · APROBADO CON OBSERVACIONES: 0 Críticos, ≤ 2 Mayores con plan de corrección, métricas bloqueantes al 100 % · RECHAZADO: ≥ 1 Crítico o IC_V4 < 100 % o IV < 100 %. | `ers_check.py metricas` | obligatoria |
| REG-043 | IN-01.10 | DEBE | Cada Mayor admitido en APROBADO CON OBSERVACIONES tiene un plan de corrección < 24 h. | Columna `plan_correccion` | obligatoria |
| REG-044 | IN-01.1, IN-01.10 | DEBE | NO CONFORME ⇒ retorno a F1-PRO-02 con los hallazgos. | `cola_loop.py` (RETORNADO) | obligatoria |
| REG-045 | IN-01.2 STD-005, QST-002 | DEBE | La auditoría es independiente del autor y se basa en evidencia objetiva. | Agente auditor separado, `review_only` | obligatoria |
| REG-046 | IN-01.8 | DEBE | Sin contradicciones entre requisitos, reglas de negocio o rutas (verificación transversal). | Auditoría global | obligatoria |
| REG-047 | IN-01.8 | DEBE | Trazabilidad bidireccional Lista V4 ↔ RF ↔ ACC. | `matriz-v4-rf-acc.csv` | obligatoria |

### 1.5 Instrucción del usuario (IN-04)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Fuerza |
| --- | --- | --- | --- | --- | --- |
| REG-048 | IN-04 | DEBE | El proceso corre en loop y **no termina** mientras exista un RF en estado no terminal; es reanudable tras un corte. | `cola_loop.py estado` = TERMINADO | obligatoria |
| REG-049 | IN-04 | DEBE | F1-PRO-03 confirma que cada artefacto declarado existe y está íntegro (archivo por RF + hash). | `empaquetar_pk_v5.py` + validación | obligatoria |
| REG-050 | IN-04 | DEBE | La salida final es el paquete **F1-ART-03 PK-V5**: N especificaciones, matriz V4 ↔ RF ↔ ACC, auditoría con métricas y dictamen, manifiesto e índice. | `manifest-pk-v5.yaml` | obligatoria |

### 1.6 Baseline y upstream (IN-02, IN-03, IN-07)

| REG | Origen | Tipo | Enunciado verificable | Fuerza |
| --- | --- | --- | --- | --- |
| REG-051 | IN-02, IN-03 | GATE | F1-GATE-00: G0..G4 ∈ {APROBADO, APROBADO_CON_OBSERVACIONES} y 0 BLOQUEANTE abiertos en `auditoria-final/`; si falla, todo queda BLOQUEADO. | obligatoria |
| REG-052 | IN-03 | DEBE | La Lista V4 es la línea base consolidada de `/pk-v4/` con `decisiones-agregacion.csv` y `conflictos-resueltos.yaml` aplicados. | obligatoria |
| REG-053 | IN-03 | DEBE | Los ítems de `EXC-wont-have.yaml` se descartan formalmente con justificación (cuentan como cubiertos en IC_V4). | obligatoria |
| REG-054 | IN-03 | DEBE | Términos según el glosario canónico. | obligatoria |
| REG-055 | IN-03 | DEBE | Actores desde DOC-002/POV; los no registrados van `PENDIENTE DE VALIDACIÓN`. | obligatoria |
| REG-056 | IN-03 | NO_DEBE | Copiar datos personales de `fuentes-externas/`. | obligatoria |
| REG-057 | IN-03 | DEBE | Diferenciadores de `unicornio/` solo si están aprobados. | obligatoria |
| REG-058 | IN-07 | PUEDE | Si existen fichas de descomposición `dds-f1-rf-descomposicion/fichas/`, se usan como insumo para rutas y ACC; no generan códigos ni archivos nuevos. | opcional |

### 1.7 Fundacional y agentes (IN-05, IN-06)

| REG | Origen | Tipo | Enunciado verificable | Fuerza |
| --- | --- | --- | --- | --- |
| REG-059 | IN-05 §3.4 | FORMATO | Todo artefacto declara ID, versión, origen, estado y destino (frontmatter). | obligatoria |
| REG-060 | IN-05 §3.3.F | GATE | Todo artefacto concluye con un dictamen verificable. | obligatoria |
| REG-061 | IN-06 §3.4, §6 | DEBE | Subagentes `read_only` por defecto; escritura solo en rutas asignadas; un escritor por archivo. | obligatoria |
| REG-062 | IN-06 §3.3 | DEBE | Hallazgos con ubicación y evidencia; hechos separados de inferencias. | obligatoria |
| REG-063 | IN-06 §2.1 | DEBE | El orquestador conserva alcance, propietarios, conflictos, integración y aceptación. | obligatoria |
| REG-064 | IN-06 §10 | FORMATO | Informe de subagente con 12 secciones y estado `COMPLETED \| PARTIAL \| BLOCKED \| FAILED`. | obligatoria |
| REG-065 | IN-06 §5 | FORMATO | Ficha de subagente con 25 campos. | obligatoria |
| REG-066 | IN-06 §15.3 | DEBE | Discrepancias resueltas con evidencia adicional, no por mayoría. | obligatoria |
| REG-067 | IN-06 §3.9 | NO_DEBE | Destruir o sobrescribir trabajo ajeno; commit, push o deploy sin autorización. | obligatoria |

> REG-022b se fusionó en REG-026 y REG-037 (duplicado) y no cuenta. Total: 67 reglas efectivas (REG-001…REG-067).

## 2. Evaluación de integridad (E3)

### 2.1 Ambigüedades

| ID | Descripción | Resolución |
| --- | --- | --- |
| AMB-001 | Estructura interna de la Lista V4 sin definir (QST-001). | El inventariador la construye desde `/pk-v4/` como `entrada/lista-v4.csv` con columnas fijas (`v4_id, titulo, estado, rf_codigos, mod, sub, fuente_ruta, need_ids, actores, pendiente_validacion, justificacion_descarte, id_original`). `v4_id` = ID nativo de pk-v4 si es único; si no, `V4-NNN` con el original en `id_original`. |
| AMB-002 | ¿Un ítem V4 = un RF? El usuario dice "50 RF → 50 .md"; el estándar exige atomicidad. | Por defecto, 1 ítem V4 → 1 RF → 1 `.md`. Solo si el ítem es compuesto (dimensión Atomicidad) se divide en ≥ 2 RF, cada uno con su `.md`, todos con el mismo `origen_v4`. La relación queda en la matriz. Así se cumple N → N por RF y no se fuerzan divisiones. |
| AMB-003 | Prioridad: MoSCoW **o** nivel; TAL exige conocer Crítica/Alta. | Se registran ambos: `prioridad` (MoSCoW) y `nivel` (Crítica/Alta/Media/Baja), como en el ejemplo §5 "Must (Crítica)". |
| AMB-004 | El gate no cubre todos los casos (p. ej. 0 Críticos y 3 Mayores; ICE < 98 % sin Críticos). | (a) Cada métrica no bloqueante fuera de umbral cuenta como un Mayor adicional. (b) Si los Mayores efectivos son > 2, el resultado es RECHAZADO. (c) TAL en Crítica/Alta > 0 % e ICRE transaccional < 100 % son bloqueantes (el §4.3 clasifica la segunda como Crítico; la primera se trata igual por ser un umbral "= 0 %"). (d) Un error estructural residual del script ⇒ RECHAZADO. |
| AMB-005 | DDE: ¿hallazgos detectados en total o abiertos al cierre? | El gate usa los hallazgos **abiertos al cierre** (densidad residual); el total histórico se informa aparte. Con el total histórico, una ERS ya corregida nunca podría aprobar. |
| AMB-006 | El gate es del documento, pero el loop trabaja por RF. | Dictamen por RF en el loop: Crítico o Mayor abierto → RETORNADO; solo Menores → APROBADO_OBS; ninguno → APROBADO. El gate global (REG-042) se calcula al final con las métricas. |
| AMB-007 | "Documento ERS v1.0" frente a "un .md por RF". | La ERS es el conjunto de especificaciones por RF más `00_INDICE_PK_V5.md` (índice) y la matriz V4. Precedencia 1 (usuario). |
| AMB-008 | "PK". | Paquete; PK-V5 continúa la serie pk-v3 → pk-v4. |

### 2.2 Vacíos y supuestos

| ID | Supuesto |
| --- | --- |
| SUP-001 | La carpeta de trabajo es el propio paquete: `F1-ART-03-PK-V5/` (`entrada/`, `_estado/`, `especificaciones/`, `auditoria/`, `trazabilidad/`). |
| SUP-002 | Lotes de 10 RF por iteración del loop. |
| SUP-003 | QST-003 (catálogo MOD): el inventariador deriva MOD de los dominios de `pk-v3/domains/` y SUB de entidades del glosario; congela `entrada/catalogo-modulos.yaml` antes del loop. |
| SUP-004 | QST-002 (roles): F1-PRO-02 = `AGT-ERS-SPEC-001` (rol Analista Funcional); F1-PRO-03 = `AGT-ERS-AUDIT-001` (rol QA Lead / Auditor), agentes distintos. |
| SUP-005 | ID de ACC: `ACC-[MOD]-[SUB]-[NNN]-NN`. |
| SUP-006 | Campos críticos: Código, Nombre, Descripción Formal, Disparador, Criterios de Aceptación. |
| SUP-007 | Máximo 3 retornos por RF; al cuarto → `ESCALADO` (terminal, con hallazgos abiertos que pesan en el gate). Garantiza que el loop termina. |
| SUP-008 | `altera_datos` y `sistemas_externos` (sí/no) se declaran en el frontmatter para calcular ICRE. |

### 2.3 Contradicciones

| ID | Reglas | Resolución |
| --- | --- | --- |
| CON-001 | REG-007 ("exactamente los campos") frente a la necesidad de metadatos de loop y paquete | Los metadatos van en el frontmatter YAML, fuera de la ficha; el cuerpo tiene exactamente las 6 secciones. Resuelto. |
| CON-002 | Ejemplo §5: Descripción Formal "validar … y otorgar acceso" frente a REG-033 (atomicidad) | El ejemplo es orientativo (precedencia 7) frente a una regla (precedencia 3): el ejemplo de esta generación lo corrige. Resuelto. |
