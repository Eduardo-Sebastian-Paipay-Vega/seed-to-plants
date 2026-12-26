---
id: "GEN-F1RF-02"
nombre: "Registro normativo"
version: "1.0.0"
fase_generador: "E2 + E3"
origen: "01_INVENTARIO_ENTRADAS.md"
consumidor: "03_MAPA_CAPACIDADES_Y_DECISIONES.md, 04_MATRIZ_TRAZABILIDAD.md"
---

# 02 · Registro normativo (E2 + E3)

`[INF]` = inferencia del generador, no texto literal de la entrada.

## 1. Reglas atómicas

### 1.1 Metodología de descomposición (IN-01)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Ámbito | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| REG-001 | IN-01.00 | PRINCIPIO | Descomponer hasta unidades atómicas, verificables y trazables a una necesidad real, sin invadir decisiones de diseño técnico ni sobre-especificar. | Revisión G-RF | Toda ficha | obligatoria |
| REG-002 | IN-01.03 | ESTRUCTURA | La trazabilidad sigue la cadena `NEED → OBJ → FUN → RF-H → RF → ACC / TEST`, sin mezclar niveles de abstracción en un mismo elemento. | Sección de trazabilidad de la ficha | Toda ficha | obligatoria |
| REG-003 | IN-01.04 Paso 1 | DEBE | Antes de descomponer, verificar a qué `NEED`, `OBJ` o `STD` responde el RF padre. | Sección 1 de la ficha con IDs de padre | Toda ficha | obligatoria |
| REG-004 | IN-01.04 Paso 1 | DEBE | Si el RF no tiene padre justificado ni es derivado necesario por arquitectura o normativa, marcarlo **candidato a descarte (gold plating)**. | Campo `orfandad` en ficha e inventario | Toda ficha | obligatoria |
| REG-005 | IN-01.04 Paso 2 | DEBE | Identificar explícitamente actor(es): usuario humano, rol, sistema externo o temporizador. | Tabla de actores con tipo | Toda ficha | obligatoria |
| REG-006 | IN-01.04 Paso 2 | DEBE | Identificar el disparador (evento que activa el comportamiento). | Sección 2 | Toda ficha | obligatoria |
| REG-007 | IN-01.04 Paso 2 | DEBE | Identificar entradas y salidas observables. | Sección 2 | Toda ficha | obligatoria |
| REG-008 | IN-01.04 Paso 3 | PROCEDIMIENTO | Aplicar una o más técnicas: (1) flujo de proceso, (2) entidad y ciclo de vida CRUD + estados, (3) reglas de negocio y decisiones, (4) rol o perfil, (5) escenarios alternativos y excepciones, (6) interfaz o canal; registrar cuáles y por qué. | Campo `tecnicas` + sección 3 | Toda ficha | obligatoria |
| REG-009 | IN-01.04 Paso 4 | FORMATO | Sintaxis: `[Condición / Disparador] + [El sistema / Componente] + debe + [Verbo de acción verificable] + [Objeto] + [Restricción o resultado observable]`. | Revisión de cada enunciado | Cada RF atómico | obligatoria |
| REG-010 | IN-01.04 Paso 4 | DEBE | Usar "debe" en RF obligatorios; no usar "podría", "debería" ni "es deseable" en RF comprometidos. | Script (léxico) | Cada RF atómico | obligatoria |
| REG-011 | IN-01.04 Paso 4 | DEBE | Voz activa y redacción afirmativa. | Revisión | Cada RF atómico | obligatoria |
| REG-012 | IN-01.04 Paso 4 | DEBE | Un solo verbo de acción principal; si "y", "además" u "o" unen dos comportamientos distintos, dividir. | Script (aviso) + revisión | Cada RF atómico | obligatoria |
| REG-013 | IN-01.04 Paso 4 | NO_DEBE | Usar palabras ambiguas: rápido, intuitivo, adecuado, suficiente, fácil, flexible (lista abierta: "etc."). | Script (léxico) | Cada RF atómico | obligatoria |
| REG-014 | IN-01.04 Paso 5 | DEBE | Cada RF atómico tiene ≥ 1 criterio de aceptación comprobable (`Dado / Cuando / Entonces` o condición booleana). | Script (presencia `ACC-`) + revisión | Cada RF atómico | obligatoria |
| REG-015 | IN-01.04 Paso 5 | DEBE | Cada RF atómico tiene metadatos mínimos: prioridad, riesgo y método de verificación. | Script (columnas) | Cada RF atómico | obligatoria |
| REG-016 | IN-01.04 Paso 6 | GATE | Detener la descomposición solo cuando se cumplen las tres: (a) una única responsabilidad verificable de forma independiente; (b) estimable, implementable y probable sin ambigüedad; (c) dividir más obligaría a especificar implementación interna (tablas, librerías, botones, algoritmos privados). | Sección 7 | Cada RF atómico | obligatoria |
| REG-017 | IN-01.05 | DEBE | Evaluar cada RF contra los 8 criterios ISO 29148: Necesario, Singular, Sin ambigüedad, Completo, Consistente, Factible, Verificable, Trazable (con sus preguntas de verificación). | Sección 8 | Cada ficha | obligatoria |
| REG-018 | IN-01.05 | LIMITE | Método de verificación ∈ {Prueba, Inspección, Análisis, Demostración} (combinables con "/"). | Script | Cada RF atómico | obligatoria |
| REG-019 | IN-01.06 | NO_DEBE | Requisito compuesto (varios comportamientos en un enunciado). | Revisión + aviso script | Cada RF atómico | obligatoria |
| REG-020 | IN-01.06 | NO_DEBE | Mezclar diseño/UI (colores, posiciones, botones, tablas, librerías); describir comportamiento. | Revisión | Cada RF atómico | obligatoria |
| REG-021 | IN-01.06 + Paso 3.5 | DEBE | Cubrir explícitamente excepciones: datos inválidos o faltantes, duplicados, sin permisos, fallos externos, tiempos de espera y rechazos (o justificar "No aplica"). | Sección 5 | Cada ficha | obligatoria |
| REG-022 | IN-01.06 | NO_DEBE | Sobre-descomponer por campo; agrupar la estructura en un diccionario de datos referenciado desde un único RF. | Sección 6 + revisión | Cada ficha | obligatoria |
| REG-023 | IN-01.06 | DEBE | Un requisito huérfano se registra como hipótesis/`FUN` experimental o se descarta. | Campo `orfandad` | Inventario y ficha | obligatoria |
| REG-024 | IN-01.07 | FORMATO | Encabezado de ficha: ID padre, necesidad asociada, estándares/reglas aplicables, técnica(s) usadas. | Script (frontmatter) | Cada ficha | obligatoria |
| REG-025 | IN-01.07 | FORMATO | Tabla de RF atómicos con columnas: ID RF, Origen, Actor, Enunciado (`debe`), Criterio de aceptación (`ACC`), Método de verificación, Prioridad (Alta / Media / Baja). | Script | Cada ficha | obligatoria |
| REG-026 | IN-01.08 | FORMATO | IDs jerárquicos: `RF-XXX.N` para RF atómicos y `ACC-XXX.N` para criterios. | Script | Cada ficha | recomendada → adoptada como obligatoria por SUP-003 |
| REG-027 | IN-01.09 | GATE | G-RF: Trazabilidad, Atomicidad, Claridad, Cobertura de excepciones, Independencia de diseño, Verificabilidad (6 checks) antes de aprobar. | Sección 10 + subagente QA | Cada ficha | obligatoria |
| REG-028 | IN-01.01 | PRINCIPIO | Mantener trazabilidad bidireccional desde `NEED` hasta `TEST`. | Índice global + trazabilidad | Ecosistema | obligatoria |
| REG-029 | IN-01.02 | NO_DEBE | Declarar conformidad o certificación ISO por usar la guía. | Revisión | Toda salida | obligatoria |

### 1.2 Instrucción del usuario (IN-04)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Ámbito | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| REG-030 | IN-04 | DEBE | Generar **exactamente un archivo `.md` por cada RF** de la lista de entrada vigente (N RF → N archivos). | Script: conteo inventario vs. archivos | Salida | obligatoria |
| REG-031 | IN-04 | NO_DEBE | Producir artefactos de fases posteriores (diseño técnico, CU detallados, casos de prueba `TEST` desarrollados, código, arquitectura). | Revisión QA | Salida | obligatoria |
| REG-032 | IN-04 + IN-05 §3.4 | DEBE | Cada ficha queda preparada como insumo de fases siguientes: indica qué contiene, origen, para qué sirve y quién la consume. | Frontmatter `consumidores` + sección 11 | Salida | obligatoria |

### 1.3 Paquete de entrada (IN-02 / IN-03)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Ámbito | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| REG-033 | IN-02.2, IN-03.8 | GATE | Arranque (F1-GATE-00): gates G0..G4 en `APROBADO` o `APROBADO_CON_OBSERVACIONES` y auditoría final G4 con 0 hallazgos BLOQUEANTE abiertos; si no, todo el proceso queda `BLOQUEADO`. | Orquestador T0 | Ecosistema | obligatoria |
| REG-034 | IN-03.6 | DEBE | La lista de RF y su contenido vigente se toman de `/pk-v4/` (línea base consolidada); `/pk-v3/` aporta estructura y trazabilidad histórica. | Inventario (columna `fuente`) | Inventario | obligatoria |
| REG-035 | IN-03.3 | DEBE | Excluir del conjunto a descomponer todo elemento listado en `EXC-wont-have.yaml` ("exclusiones obligatorias") y registrarlo como excluido. | Inventario (`estado=excluido_wont_have`) | Inventario | obligatoria |
| REG-036 | IN-03.6 | DEBE | Aplicar `conflictos-resueltos.yaml` y `decisiones-agregacion.csv`: usar la versión resuelta/agregada del RF, nunca una versión superada. | Inventario (`decision_ref`) | Inventario | obligatoria |
| REG-037 | IN-03.2, IN-03.3 | DEBE | Usar exclusivamente términos del glosario canónico (`doc-001-glosario-canonico.md` / `DOC-001-glosario.yaml`) para entidades, roles y estados. | Revisión QA | Cada ficha | obligatoria |
| REG-038 | IN-03.4, IN-03.5 | DEBE | Los actores provienen de DOC-002 (registro maestro de stakeholders) y de las fichas de rol POV; un actor no registrado se marca `[INF]`. | Tabla de actores con fuente | Cada ficha | obligatoria |
| REG-039 | IN-03.5 | DEBE | La `NEED` de origen se enlaza a necesidades por rol de `pov-maestro` cuando exista. | Sección 1 | Cada ficha | obligatoria |
| REG-040 | IN-03.7 | DEBE | Un RF procedente de `/pk-v4/unicornio/` solo se incluye si figura como aprobado en `evaluacion-propuestas.csv`. `[INF]` sobre el nombre exacto de la columna de estado. | Inventario | Inventario | obligatoria |
| REG-041 | IN-03.3 | DEBE | Las reglas (`RL`) y límites/contratos de `pk-v3/domains/` aplicables a un RF se citan como `STD` de la ficha. | Frontmatter `std` | Cada ficha | obligatoria |
| REG-042 | IN-02.2 | DEBERIA | Las observaciones de gates `APROBADO_CON_OBSERVACIONES` que afecten a un RF se arrastran a su sección 9. | Sección 9 | Cada ficha | recomendada |
| REG-043 | IN-02.3 | DEBE | Procesar el 100 % de los RF del inventario sin truncar (conteo de entrada = conteo procesado + excluidos). | Script | Inventario | obligatoria |
| REG-044 | IN-03.1 | NO_DEBE | Copiar datos personales de `fuentes-externas/` (padrón, actas): actores por rol, nunca por persona. | Revisión QA | Toda salida | obligatoria |

### 1.4 Fundacional (IN-05) y meta-especificación de agentes (IN-06)

| REG | Origen | Tipo | Enunciado verificable | Verificación | Ámbito | Fuerza |
| --- | --- | --- | --- | --- | --- | --- |
| REG-045 | IN-05 §3.4 | FORMATO | Todo artefacto de salida declara ID, nombre, versión, propósito, origen, necesidades, relaciones, estado de validación y destino. | Frontmatter | Toda salida | obligatoria |
| REG-046 | IN-05 §3.3.F | GATE | Todo artefacto concluye con dictamen: `APROBADO`, `APROBADO CON OBSERVACIONES`, `REQUIERE CORRECCIÓN`, `BLOQUEADO`. | Frontmatter `estado_dictamen` | Toda salida | obligatoria |
| REG-047 | IN-06 §3.4, §6 | DEBE | Subagentes inician `read_only`; escritura solo en rutas asignadas; un único escritor por archivo por fase. | Fichas de agentes | Agentes | obligatoria |
| REG-048 | IN-06 §3.3 | DEBE | Hallazgos con ubicación y evidencia; hechos separados de inferencias. | Contrato de salida | Agentes | obligatoria |
| REG-049 | IN-06 §2.1 | DEBE | El orquestador conserva alcance, asignación de propietarios, resolución de conflictos, integración y aceptación. | ORQUESTADOR.md | Orquestador | obligatoria |
| REG-050 | IN-06 §10 | FORMATO | Informe de subagente con 12 secciones y estado `COMPLETED \| PARTIAL \| BLOCKED \| FAILED`; no usar `COMPLETED` si faltan criterios. | Contrato de salida | Agentes | obligatoria |
| REG-051 | IN-06 §5 | FORMATO | Ficha de subagente con 25 campos; los no aplicables se declaran con motivo. | `agent.yaml` | Agentes | obligatoria |
| REG-052 | IN-06 §15.3 | DEBE | Si dos informes discrepan, el orquestador pide evidencia adicional; no decide por mayoría. | ORQUESTADOR.md | Orquestador | obligatoria |
| REG-053 | IN-06 §3.9 | NO_DEBE | Eliminar, sobrescribir o descartar trabajo preexistente; commit, push o despliegue sin autorización. | Fichas de agentes | Agentes | obligatoria |

## 2. Evaluación de integridad (E3)

### 2.1 Ambigüedades

| ID | Descripción | Resolución adoptada |
| --- | --- | --- |
| AMB-001 | "RF" en la lista de entrada (pk-v4) puede ser de alto nivel (`RF-H`) o ya atómico. | Cada RF de la lista se trata como **RF padre** (nivel `RF-H` en REG-002). Si ya es atómico (cumple REG-016), la ficha lo declara: un único RF atómico `RF-XXX.1` equivalente al padre normalizado, con su ACC. Así se cumple REG-030 sin forzar divisiones artificiales (REG-022). |
| AMB-002 | "Solo la descomposición" (IN-04) frente a la guía, que exige ACC y método de verificación (REG-014/015/018). | El ACC y el método forman parte de la plantilla de descomposición (IN-01.07), no de otra fase. **Se incluyen.** Se excluyen casos de prueba `TEST` desarrollados, CU, diseño y código (REG-031). En la trazabilidad, `TEST` queda como enlace pendiente `TEST-XXX.N (pendiente fase posterior)`. |
| AMB-003 | Significado de `RL` en `pk-v3/domains/01-rf..04-limites-contratos/`. | Se interpreta como reglas de negocio o límite asociadas a un RF; se citan como `STD` (REG-041). Si el contenido real lo contradice, prevalece el glosario canónico (REG-037). |
| AMB-004 | La guía habla de NDF Fases 8 y 9; el paquete de entrada es Fase 0 → Fase 1 (F1-INI-01). | Numeraciones de marcos distintos. En todos los artefactos se prefija: `NDF/F8-F9` (marco metodológico) y `DDS/F1` (fase del proyecto). |
| AMB-005 | En la guía, `FUN` es el padre directo de `RF-H`; en pk-v4 puede no existir `FUN` explícito. | Si no existe `FUN`, se registra `fun: "No identificado en fuente"` y la trazabilidad sube de `RF-H` a `NEED`/`OBJ` directamente; la ficha queda `APROBADO CON OBSERVACIONES`. |

### 2.2 Vacíos y supuestos

| ID | Vacío | Supuesto (conservador) |
| --- | --- | --- |
| VAC-001 / SUP-001 | No se define carpeta de salida en tiempo de ejecución. | `dds-f1-rf-descomposicion/` en la raíz del proyecto, con `fichas/`, `inventario/`, `reports/`. |
| VAC-002 / SUP-002 | No se define el paralelismo. | Lotes de **≤ 10 RF** por instancia del subagente descomponedor; cada instancia escribe solo las fichas de su lote. |
| VAC-003 / SUP-003 | El formato de ID jerárquico solo aparece en un ejemplo. | Se adopta `RF-XXX.N` / `ACC-XXX.N` como obligatorio, donde `RF-XXX` es el ID original del RF padre en pk-v4. |
| VAC-004 / SUP-004 | Nombre de archivo por RF no definido. | `<ID-RF-padre>.md` (ej. `RF-010.md`), sin espacios ni caracteres especiales. |
| VAC-005 / SUP-005 | Escala de riesgo no definida en la guía. | `Alto / Medio / Bajo`, por impacto de falla en la `NEED`. |
| VAC-006 / SUP-006 | Plataforma de ejecución no confirmada. | Ficha portable + adaptador Claude Code con aviso "verificar contra versión instalada". |

### 2.3 Contradicciones

| ID | Reglas | Resolución |
| --- | --- | --- |
| CON-001 | REG-031 (usuario: solo descomposición) vs. REG-002/REG-028 (cadena hasta `TEST`) | Precedencia 1 (usuario) para el **contenido**; REG-028 se cumple dejando el enlace `TEST` como pendiente. Resuelto. |
| CON-002 | FAS-002 y la arquitectura políglota (diseño) vs. REG-020/REG-031 | Esos documentos no se aplican en esta generación (ver 01 §3). Resuelto. |

Sin contradicciones no resueltas.
