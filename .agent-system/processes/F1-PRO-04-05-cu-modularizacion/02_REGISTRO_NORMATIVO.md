# 02 · Registro Normativo — F1-SUB-02 (F1-PRO-04 → F1-PRO-07)

**Generado por:** DDS-GEN-001 v1.0.0 · **Fecha:** 2026-12-26 · **Estado:** APROBADO CON OBSERVACIONES (ver CON/AMB/SUP)

Tipos: `DEBE` · `NO_DEBE` · `DEBERIA` · `PUEDE` · `LIMITE` · `GATE` · `ESTRUCTURA` · `PROCEDIMIENTO` · `FORMATO` · `PRINCIPIO`. Las reglas marcadas `[INF]` son inferencias del generador.

## 1. Reglas de granularidad y cardinalidad (F1-PRO-04)

| REG | Origen | Tipo | Enunciado verificable | Criterio de verificación | Ámbito | Fuerza |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REG-001 | IN-01.02 (EBP-1) | DEBE | Todo CU base (*Sea-Level*) es ejecutado por **un solo** actor principal (persona o sistema externo) en un solo lugar. | `far04-catalogo-cu.csv` → `ebp_actor_unico = SI` y un único `actor_principal`. | CU base | obligatoria |
| REG-002 | IN-01.02 (EBP-2) | DEBE | Todo CU base se ejecuta en **una sola sesión continua**, sin pausas de días. | `ebp_sesion_unica = SI`; el bosquejo de flujo no contiene esperas de días. | CU base | obligatoria |
| REG-003 | IN-01.02 (EBP-3) | DEBE | Todo CU base agrega valor de negocio observable y deja el sistema en estado consistente con **postcondición verificable**. | `ebp_valor_observable = SI` + postcondición de éxito redactada como estado comprobable. | CU base | obligatoria |
| REG-004 | IN-01.02 (anti-patrón CRUD atómico) | NO_DEBE | Un RF aislado sin valor de negocio propio para el actor (validación, formato, cálculo) **no** se convierte en CU independiente; se absorbe en un CU *Sea-Level*. | Ningún CU tiene como único RF uno clasificado `SUBFUNCTION`, salvo CU `INCLUIDO`/`EXTENSION` justificados por REG-009/REG-012. | Catálogo | obligatoria |
| REG-005 | IN-01.03 | DEBE | Patrón **DIRECTO (1 RF : 1 CU)** solo si el RF ya está a nivel *Sea-Level* y cumple EBP por sí solo. | Vínculos con `patron = DIRECTO` ⇒ `nivel_rf = SEA`. | Matriz | obligatoria |
| REG-006 | IN-01.03 | DEBE | Patrón **AGREGACION (N RF : 1 CU)** cuando varios RF atómicos son pasos, flujos alternos o reglas necesarios para **un único objetivo** del mismo actor en la misma sesión. | Todos los RF agregados en un CU comparten actor y objetivo; justificación lo declara. | Matriz | obligatoria |
| REG-007 | IN-01.03 | DEBE | Patrón **FACTORIZACION (1 RF : N CU)** cuando un RF *Kite* agrupa objetivos en momentos distintos o con actores distintos. | `patron = FACTORIZACION` ⇒ `nivel_rf = KITE` y ≥ 2 CU destino. | Matriz | obligatoria |
| REG-008 | IN-01.03 | DEBE | Patrón **TRANSVERSAL (1 RF : N CU vía `<<include>>`)** cuando un RF describe comportamiento obligatorio repetido por objetivos distintos. | `patron = TRANSVERSAL` ⇒ el CU destino es `INCLUIDO` y tiene ≥ 2 relaciones INCLUDE entrantes. | Matriz + relaciones | obligatoria |
| REG-009 | IN-01.04 (1) | DEBE | `<<include>>` solo cuando el comportamiento se repite en **≥ 2** CU base y es **obligatorio** para completarlos. | Cada CU `INCLUIDO` tiene ≥ 2 orígenes INCLUDE. | Relaciones | obligatoria |
| REG-010 | IN-01.04 (1) | ESTRUCTURA | Dirección: `CU Base → <<include>> → CU Incluido`. | En `far04-relaciones-uml.csv`, `origen` = base, `destino` = incluido. | Relaciones | obligatoria |
| REG-011 | IN-01.04 (1) | NO_DEBE | No usar `<<include>>` para descomponer un flujo secuencial que pertenece a un único CU. | Ningún CU `INCLUIDO` con exactamente 1 base (equivale a REG-009). | Relaciones | obligatoria |
| REG-012 | IN-01.04 (2) | DEBE | `<<extend>>` solo para comportamiento **opcional, excepcional o condicional** no necesario para el éxito básico del CU base. | Relación EXTEND con `condicion` no vacía; el CU base cumple su postcondición sin la extensión. | Relaciones | obligatoria |
| REG-013 | IN-01.04 (2) | ESTRUCTURA | Dirección: `CU Extensión → <<extend>> → CU Base`, con **Extension Point** explícito. | `origen` = extensión, `destino` = base, `extension_point` no vacío. | Relaciones | obligatoria |
| REG-014 | IN-01.04 (3) | DEBE | Generalización: el CU hijo hereda flujo y RF del padre y sobrescribe o añade pasos específicos. | Relación GENERALIZATION `origen` = hijo, `destino` = padre; el hijo declara qué pasos cambia. | Relaciones | obligatoria |
| REG-015 | IN-01.05 | PROCEDIMIENTO | Algoritmo F1-PRO-04: (1) normalizar RF (ID, actor, verbo) → (2) clasificar nivel Cockburn → (3) agrupar por cohesión EBP → (4) factorizar UML → (5) agrupar en paquetes → (6) construir matriz bidireccional. | Existen los artefactos intermedios de cada paso en el orden dado. | F1-PRO-04 | obligatoria |
| REG-016 | IN-01.05 (2) | DEBE | Cada RF se etiqueta exactamente como `KITE`, `SEA` o `SUBFUNCTION`. | Columna `nivel_rf` sin vacíos ni otros valores. | Matriz | obligatoria |
| REG-017 | IN-01.05 (3) | PROCEDIMIENTO | `SEA` → CU candidato; `KITE` → dividir en varios CU `SEA`; `SUBFUNCTION` → absorber en el CU al que sirve (paso, flujo alterno o regla). | Coherencia nivel_rf ↔ patron ↔ rol_en_cu. | Matriz | obligatoria |
| REG-018 | IN-01.05 (4) | DEBE | Los RF `SUBFUNCTION` compartidos por ≥ 2 CU se extraen con `<<include>>` (obligatorios) o `<<extend>>` (condicionales). | Ningún RF `SUBFUNCTION` vinculado como paso duplicado en ≥ 2 CU sin CU incluido/extensión. | Matriz + relaciones | obligatoria |
| REG-019 | IN-01.05 (5) | DEBE | Los CU se agrupan en paquetes por dominio de negocio o actor principal (cohesión alta, acoplamiento bajo). | Columna `module_id` asignada a todos los CU (ver REG-040). | Catálogo | obligatoria |
| REG-020 | IN-01.05 (6); IN-01.07 C1 | DEBE | Matriz bidireccional RF ↔ CU: cada CU lista sus RF y cada RF lista sus CU. | `far04-matriz-rf-cu.csv` + vistas por RF y por CU en el `.md` FAR04. | Matriz | obligatoria |

## 2. Parámetros de auditoría (F1-PRO-05)

| REG | Origen | Tipo | Enunciado verificable (umbral exacto) | Severidad | Fuerza |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REG-021 | PAR-01 | LIMITE | Cobertura de RF = RF mapeados a ≥ 1 CU / total RF aprobados × 100 = **100 %**. | **Bloqueante** | obligatoria |
| REG-022 | PAR-02 | LIMITE | RF huérfanos (sin CU) = **0**. | **Bloqueante** | obligatoria |
| REG-023 | PAR-03 | LIMITE | CU sin respaldo (*gold plating*: sin RF ni requisito de negocio) = **0**. | **Bloqueante** | obligatoria |
| REG-024 | PAR-04 | LIMITE | Profundidad de anidamiento `<<include>>` (cadena A→B→C) **≤ 2 niveles**. | Advertencia / refactorizar | obligatoria |
| REG-025 | PAR-05 | LIMITE | Pasos del escenario principal de éxito: **3 a 9**. | Advertencia (revisar granularidad) | obligatoria |
| REG-026 | PAR-06 | LIMITE | Densidad RF/CU *Sea-Level*: **1 a 5** (referencial); revisar si **> 8** (posible monolito). | Informativo | recomendada |
| REG-027 | PAR-07 | LIMITE | Relaciones include/extend que cruzan módulos: **minimizar**; idealmente solo hacia el módulo *Core/Transversal*. | Advertencia arquitectónica | recomendada |
| REG-028 | IN-01.07 A2 | FORMATO | Nombre de CU = `Verbo en infinitivo (activo) + Sustantivo/objeto de negocio` (ej. *Registrar Venta*; prohibido *Módulo de Ventas*, *Pantalla de Registro*). | Bloqueante [INF: se trata como No Cumple de checklist] | obligatoria |
| REG-029 | IN-01.07 A3 | DEBE | El límite del sistema es claro: qué ejecuta el actor y qué el sistema. | No Cumple de checklist | obligatoria |
| REG-030 | IN-01.07 A4 | NO_DEBE | No crear CU para pasos técnicos internos (*Validar campo*, *Conectar BD*). | No Cumple de checklist | obligatoria |
| REG-031 | IN-01.07 B1 | DEBE | Todo CU base tiene ≥ 1 actor principal que lo inicia (excepto CU puramente incluidos/extendidos). | No Cumple de checklist | obligatoria |
| REG-032 | IN-01.07 B3 | NO_DEBE | El grafo include/extend no contiene ciclos. | No Cumple (bloqueante [INF]) | obligatoria |
| REG-033 | IN-01.07 C2 | DEBE | Precondiciones y postcondiciones (éxito **y** fallo) son observables y verificables. | No Cumple de checklist | obligatoria |
| REG-034 | IN-01.07 C3 | DEBE | Los RF de validación o error asignados a un CU aparecen en flujos alternativos o de excepción. | No Cumple de checklist | obligatoria |
| REG-035 | IN-01.07 (encabezado) | FORMATO | Cada verificación del checklist es binaria: `Cumple` / `No Cumple`. | Formato del informe | obligatoria |

`CHK-A1` (EBP) se vincula a REG-001..003; `CHK-B2` (dirección de flechas) a REG-010/REG-013; `CHK-C1` (trazabilidad) a REG-020.

## 3. Reglas de la instrucción del usuario (precedencia 1)

| REG | Origen | Tipo | Enunciado verificable | Fuerza |
| :--- | :--- | :--- | :--- | :--- |
| REG-036 | IN-00 | ESTRUCTURA | F1-PRO-04 parte de la **lista completa** de RF y produce el entregable **F1-ART-04 · Lt-V.5**: lista enlazada RF ↔ CU con **justificación por cada vínculo** basada en estándar, parámetro, buena práctica o mecanismo (cita del REG/STD aplicado). | obligatoria |
| REG-037 | IN-00 | DEBE | La cardinalidad es libre (1:1, 1:N, N:1), pero **todo RF alcanza ≥ 1 CU y todo CU alcanza ≥ 1 RF**. | obligatoria |
| REG-038 | IN-00 | GATE | F1-PRO-05 audita el resultado de F1-PRO-04 **en ciclo**: si hay hallazgos bloqueantes, vuelve a F1-PRO-04; termina cuando no hay bloqueantes. | obligatoria |
| REG-039 | IN-00 | ESTRUCTURA | Proceso adicional: **un archivo `.md` de especificación por cada CU** generado (50 CU ⇒ 50 archivos), elaborado por un subagente dedicado por CU, con nivel profesional y detallado según estándar. | obligatoria |

## 4. Reglas derivadas de las entradas congeladas (IN-02..IN-08)

| REG | Origen | Tipo | Enunciado verificable | Fuerza |
| :--- | :--- | :--- | :--- | :--- |
| REG-040 | IN-05 (R-LTV4-01..02) | NO_DEBE | Todo CU se asigna a un `module_id` de la **lista cerrada** de `domain-manifest.yaml`; no se crean módulos nuevos. | obligatoria |
| REG-041 | IN-05, IN-07 | DEBE | Nombres de CU, actores y objetos de negocio usan términos del `ubiquitous_glossary` / DOC-001; un término nuevo es hallazgo. | obligatoria |
| REG-042 | IN-05 | DEBE | El esquema de datos de cada CU es el `db_schema` de su módulo y **≠ `public`**. | obligatoria |
| REG-043 | IN-05 | DEBE | Cada CU declara `tipo_operacion` = `command` o `query`, coherente con el `tipo` de sus RF en el manifiesto; un CU que mezcla ambos declara `command` [INF: un comando puede devolver datos de confirmación; una consulta no altera estado]. | obligatoria |
| REG-044 | IN-05 `dependencias_rf` | DEBERIA | Las relaciones include/extend no contradicen `dependencias_rf`; si RF-A depende de RF-B y están en CU distintos, la relación entre CU se justifica. [INF] | recomendada |
| REG-045 | IN-00 ("paquete congelado") | NO_DEBE | Ningún proceso modifica Lt-V.4, fichas RF, inventario, manifiesto ni artefactos de Fase 0 (solo lectura). | obligatoria |
| REG-046 | IN-04, IN-05 | DEBE | La trazabilidad a Fase 0 (`trazabilidad_fase0`) se conserva en el catálogo y en cada especificación de CU. | obligatoria |
| REG-047 | IN-05 | GATE | Precondición de arranque: `dag_validated: true`. Si es `false` o falta, F1-PRO-04 se detiene en estado `BLOCKED`. | obligatoria |
| REG-048 | IN-06 | NO_DEBE | Ningún CU, paso o extensión reintroduce un elemento listado en `EXC-wont-have.yaml`. | obligatoria |
| REG-049 | IN-03 | DEBE | El universo de RF a cubrir es la lista **incluida** del inventario canónico; RF excluidos o huérfanos no se vinculan (ver AMB-002). | obligatoria |
| REG-050 | IN-08 | DEBE | Los actores principales corresponden a roles de DOC-002/F0-SUB-06; los hot-paths y reglas RL se referencian por ID en la especificación del CU afectado. | obligatoria |

## 5. Reglas de especificación detallada de CU (F1-PRO-06 / F1-PRO-07) — base SUP-005

| REG | Origen | Tipo | Enunciado verificable | Fuerza |
| :--- | :--- | :--- | :--- | :--- |
| REG-051 | STD-005 (formato *fully dressed*), STD-004 | FORMATO | Cada especificación usa la plantilla completa de 20 secciones de la skill `cu-especificacion-detallada` (§Plantilla); ninguna sección vacía (`No aplica` + motivo). | obligatoria |
| REG-052 | STD-005 | DEBE | El escenario principal de éxito tiene 3–9 pasos numerados; cada paso es una sola acción con sujeto explícito (`Actor` o `Sistema`). (Reaplica REG-025.) | obligatoria |
| REG-053 | STD-005 | NO_DEBE | Los pasos no describen interfaz gráfica (botones, pantallas, campos) ni tecnología (tablas, endpoints): el sistema es caja negra. | obligatoria |
| REG-054 | STD-005, STD-002 | ESTRUCTURA | Extensiones numeradas `Na`, `Nb` referidas al paso N donde ocurre la condición, con condición, acciones y punto de retorno o fin. | obligatoria |
| REG-055 | STD-004 | DEBE | Postcondición de éxito (garantía de éxito) y garantía mínima (fallo) declaradas como estados verificables del sistema. (Refuerza REG-033.) | obligatoria |
| REG-056 | IN-02 (ACC-XXX.N) [INF] | DEBE | Cada criterio `ACC-XXX.N` de los RF vinculados al CU se cubre con ≥ 1 escenario de aceptación (Dado/Cuando/Entonces) que cita el ACC. | obligatoria |
| REG-057 | IN-02 (excepciones) [INF] | DEBE | Cada excepción declarada en las fichas de los RF vinculados aparece como extensión o flujo de excepción. (Refuerza REG-034.) | obligatoria |
| REG-058 | IN-02 (prioridad, riesgo) [INF] | DEBE | Prioridad del CU = la más alta de sus RF; riesgo del CU = el más alto de sus RF. | obligatoria |
| REG-059 | STD-002 | DEBE | Si el CU es destino de `<<extend>>`, declara sus Extension Points por nombre y paso; si es origen de `<<include>>`, el paso que invoca nombra al CU incluido. | obligatoria |
| REG-060 | IN-00 [INF] | ESTRUCTURA | Una especificación = un archivo `CU-ID.md`; un subagente escribe solo su archivo (un escritor por archivo). | obligatoria |
| REG-061 | P-03 Trazabilidad (DDS-FND-001) [INF] | NO_DEBE | La especificación no inventa comportamiento: cada extensión, regla y criterio cita ≥ 1 RF atómico vinculado; pasos sin RF directo se marcan `(conector)`. | obligatoria |
| REG-062 | REG-045 + P-05 Coherencia [INF] | GATE | Identidad con Lt-V.5: id, nombre, módulo, actor principal, tipo y conjunto de RF de la especificación son idénticos al catálogo congelado; una diferencia escala a F1-PRO-04. | obligatoria |

> Nota de fuerza: REG-056..062 son inferencias `[INF]`; su fuerza `obligatoria` procede de la instrucción del usuario (REG-039: especificación "estándar, detallada y profesional") y de los principios de DDS-FND-001, no de la inferencia sola.

## 6. Integridad (E3)

### Contradicciones

| ID | Reglas | Descripción | Resolución |
| :--- | :--- | :--- | :--- |
| CON-001 | REG-018 vs REG-012 | El paso 4 del algoritmo permite extraer RF compartidos con `<<extend>>`, pero `<<extend>>` exige comportamiento condicional (no basta con "compartido"). | Gana la regla más restrictiva (REG-012): RF compartido **obligatorio** → `<<include>>`; RF compartido **condicional** → `<<extend>>`. Resuelto. |
| CON-002 | IN-00 ("1 a 1 o 1 a 2") vs REG-006 (N:1) | El usuario menciona 1:1 y 1:2; el estándar añade N:1 y 1:N. | No es conflicto real: el usuario declara libertad de cardinalidad (REG-037). Se permiten los 4 patrones. Resuelto. |

### Vacíos

| ID | Vacío | Resolución |
| :--- | :--- | :--- |
| VAC-001 | IN-01 no define plantilla ni reglas de especificación detallada de CU. | SUP-005. |
| VAC-002 | No se define ID del proceso de especificación ni de su auditoría. | SUP-002. |
| VAC-003 | Columnas exactas de `rf-inventario.csv` y estructura de `EXC-wont-have.yaml` desconocidas. | SUP-003. |
| VAC-004 | Qué `module_id` es "Core/Transversal" (PAR-07). | SUP-004. |
| VAC-005 | Criterios para dar por terminado el ciclo F1-PRO-04 ↔ F1-PRO-05 si los hallazgos persisten. | Máximo 3 iteraciones (DDS-GEN-001 §4.3); luego dictamen `APROBADO CON OBSERVACIONES` solo si no queda ningún bloqueante; si queda bloqueante → `BLOQUEADO`. |

### Ambigüedades

| ID | Ambigüedad | Interpretación aplicada (la más restrictiva) |
| :--- | :--- | :--- |
| AMB-001 | Unidad de cobertura: ¿RF padre `RF-XXX` o requisito atómico `RF-XXX.N`? | Cobertura bloqueante a nivel **atómico** `RF-XXX.N` cuando la ficha lo define; se informa también a nivel padre. |
| AMB-002 | "Huérfanos" del inventario de F1-PRO-01: ¿se vinculan? | No forman parte de "RF aprobados" (PAR-01). No se vinculan; si aparecen en la matriz → hallazgo. Se listan en el FAR04 como "fuera de universo". |
| AMB-003 | "FAR04 LTV5" (dictado por voz). | **F1-ART-04 · Lt-V.5** (ver SUP-001). |
| AMB-004 | PAR-04 "≤ 2 niveles" con ejemplo A→B→C. | Se cuenta en arcos `<<include>>` consecutivos: A→B→C = 2 niveles (permitido); A→B→C→D = 3 (advertencia). |
| AMB-005 | PAR-05 se audita en F1-PRO-05, pero el flujo completo solo existe tras la especificación. | F1-PRO-04 entrega un **bosquejo** del escenario principal (formato *casual*, STD-005) y su nº de pasos; F1-PRO-07 re-verifica PAR-05 sobre la especificación final. |

### Supuestos

| ID | Supuesto (conservador) | Verificable por |
| :--- | :--- | :--- |
| SUP-001 | El entregable de F1-PRO-04/05 se identifica **F1-ART-04 (Lt-V.5)** y vive en `dds-f1-cu-modularizacion/`. | Usuario; renombrable sin cambiar contenido. |
| SUP-002 | El proceso de especificación de CU se numera **F1-PRO-06** y su auditoría **F1-PRO-07**; el paquete resultante **F1-ART-05 (Lt-V.6)** en `dds-f1-cu-especificacion/`. Numeración provisional. | Usuario (DDS-FND-001 / plan de Fase 1). |
| SUP-003 | `rf-inventario.csv` tiene columna de ID y de estado; nombres por defecto `rf_id` y `estado` con valor `incluido`; configurables en el script. Las exclusiones se detectan por cualquier token `RF-NNN` o `EXC-*` del YAML. | Primera ejecución del script (falla explícita si no encuentra las columnas). |
| SUP-004 | Si el manifiesto no marca un módulo transversal, se toman como Core/Transversal los `module_id` que contengan `core`, `shared`, `transversal` o `common`; configurable con `--core-modules`. | Revisión del manifiesto. |
| SUP-005 | La especificación detallada usa el formato *fully dressed* de Cockburn (STD-005) con los campos de BABOK 10.47 (STD-004) y la semántica de extension points de UML 2.5.1 (STD-002). | Revisión del usuario de la plantilla. |

### Observación de fuentes (V-10 honestidad)

- **OBS-SRC-01.** La "Prueba EBP" se difundió sobre todo por Craig Larman (*Applying UML and Patterns*) a partir del concepto de proceso de negocio elemental; Cockburn la presenta junto con sus propias pruebas de nivel de objetivo. La regla se conserva tal cual (IN-01 la adopta como criterio del proyecto); solo cambia la atribución bibliográfica sugerida.
- **OBS-SRC-02.** La profundidad máxima de `<<include>>` (PAR-04) es una regla del proyecto: UML 2.5.1 no limita el anidamiento.
