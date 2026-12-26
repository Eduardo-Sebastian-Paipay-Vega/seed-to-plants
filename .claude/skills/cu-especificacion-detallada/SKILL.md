---
name: cu-especificacion-detallada
description: Estándar y procedimiento F1-PRO-06/F1-PRO-07 de DDS para redactar y auditar la especificación detallada de UN Caso de Uso en su propio archivo CU-ID.md (formato fully dressed de Cockburn + BABOK 10.47 + extension points UML 2.5.1), trazado a los RF atómicos, ACC y Fase 0 del FAR04 Lt-V.5. Úsala siempre que haya que especificar, completar, revisar o auditar un caso de uso individual, aunque se pida solo "detallar el CU-004" o "revisar los flujos alternos".
---

# Especificación Detallada de Caso de Uso (un archivo por CU)

**ID:** SKL-F1-CU-003 · **Versión:** 1.0.0 · **Estado:** APROBADO CON OBSERVACIONES (base SUP-005) · **Origen:** IN-00 (REG-039), STD-002, STD-004, STD-005 · **Necesidades:** NEC-003, NEC-004

## Propósito y función

Convierte una entrada del catálogo congelado **F1-ART-04 (Lt-V.5)** en una especificación profesional, autocontenida y verificable de **un solo** CU, para que cada subagente de fases posteriores (diseño, pruebas, implementación) trabaje un CU sin cargar el catálogo completo. La misma skill contiene el checklist con el que F1-PRO-07 audita cada especificación.

## Cuándo usarla / cuándo no

- **Usar:** AGT-REQ-CUSPEC-001 (redactar `CU-ID.md`) y AGT-REQ-CUSPECAUD-001 (auditarlo).
- **No usar:** para decidir qué CU existen o qué RF agrupan (eso está congelado en Lt-V.5; un cambio de agrupación es hallazgo que vuelve a F1-PRO-04).

## Entradas

| Entrada | Origen | Obligatoria |
| :--- | :--- | :--- |
| Fila del CU en `far04-catalogo-cu.csv` y su sección en `FAR04-LTV5-vinculacion-rf-cu.md` | F1-ART-04 congelado | Sí |
| Filas del CU en `far04-matriz-rf-cu.csv` y `far04-relaciones-uml.csv` | F1-ART-04 congelado | Sí |
| `fichas/RF-XXX.md` de cada RF vinculado | Lt-V.4 | Sí |
| `domain-manifest.yaml` (módulo, `db_schema`, glosario) | Lt-V.4 | Sí |
| DOC-001 glosario; DOC-002 / F0-SUB-06 (roles, hot-paths, RL) | Fase 0 | Sí |
| `EXC-wont-have.yaml` | Fase 0 | Sí |
| Especificaciones de CU incluidos / padres (si ya existen) | F1-PRO-06 | No (solo para nombrar pasos y puntos de extensión) |

## Reglas incorporadas

| REG | Regla (forma verificable) | Fuerza |
| :--- | :--- | :--- |
| REG-051 | Usar las 20 secciones de la plantilla; ninguna vacía (`No aplica` + motivo). | obligatoria |
| REG-052 / REG-025 | Escenario principal de **3 a 9** pasos numerados; cada paso = una acción con sujeto explícito `Actor` o `Sistema`. | obligatoria |
| REG-053 | Sin interfaz gráfica (botón, pantalla, campo, clic) ni tecnología (tabla, endpoint, SQL) en los pasos. | obligatoria |
| REG-054 | Extensiones numeradas `Na`, `Nb`… referidas al paso N; cada una con condición, acciones y retorno (`vuelve al paso M`) o fin (`el CU termina con fallo`). | obligatoria |
| REG-055 / REG-033 | Garantía de éxito y garantía mínima redactadas como estados del sistema observables y verificables. | obligatoria |
| REG-056 | Cada `ACC-XXX.N` de los RF vinculados se cubre con ≥ 1 escenario Dado/Cuando/Entonces que cita el ACC. | obligatoria |
| REG-057 / REG-034 | Cada excepción de las fichas RF vinculadas aparece como extensión o flujo de excepción, citando el RF. | obligatoria |
| REG-058 | Prioridad = máxima de sus RF; riesgo = máximo de sus RF (debe coincidir con el catálogo). | obligatoria |
| REG-059 | Si es destino de `<<extend>>`: Extension Points con nombre y paso. Si incluye: el paso nombra el CU incluido (`Sistema ejecuta CU-SYS-01 Autenticar Usuario`). Si es hijo: lista de pasos heredados, sobrescritos y añadidos. | obligatoria |
| REG-060 | Un archivo por CU (`CU-ID.md`); el subagente escribe solo su archivo. | obligatoria |
| REG-061 [INF] | No inventar comportamiento: cada extensión, regla y criterio cita ≥ 1 RF atómico vinculado; un paso sin RF directo es un conector necesario y se marca `(conector)`. | obligatoria |
| REG-041 / REG-050 | Términos del glosario; actores de la lista de roles. | obligatoria |
| REG-042 / REG-043 | `db_schema` del módulo (≠ `public`); `tipo_operacion` del catálogo. | obligatoria |
| REG-046 | Trazabilidad a Fase 0 conservada. | obligatoria |
| REG-048 | Nada de `EXC-wont-have` reaparece. | obligatoria |
| REG-062 [INF] | Identidad con el catálogo: `cu_id`, nombre, módulo, actor principal, tipo y conjunto de RF **idénticos** a Lt-V.5. Cualquier diferencia es hallazgo bloqueante (no se corrige aquí). | obligatoria |

## Procedimiento (AGT-REQ-CUSPEC-001, un CU por ejecución)

1. **Cargar el contexto mínimo del CU:** su fila de catálogo, sus vínculos y relaciones, su sección FAR04 y **solo** las fichas de sus RF. → lista de RF atómicos, ACC, excepciones, prioridades, riesgos.
2. **Comprobar identidad (REG-062)** con el catálogo. Si algo no cuadra → `BLOCKED` con el detalle; no redactar.
3. **Redactar secciones 1–9** (identificación, objetivo, alcance, actores, stakeholders, disparador, pre, garantías) a partir de la ficha y el bosquejo FAR04.
4. **Escenario principal (sección 10):** refinar el bosquejo FAR04 a 3–9 pasos; cada `RF` con rol `OBJETIVO`/`PASO_PRINCIPAL` aparece en algún paso con su ID entre corchetes.
5. **Extensiones y excepciones (11–12):** una por cada `FLUJO_ALTERNO`/`EXCEPCION` de la matriz y por cada excepción de las fichas (REG-057).
6. **Relaciones y puntos de extensión (13–14)** desde `far04-relaciones-uml.csv` (REG-059).
7. **Reglas de negocio, datos y requisitos especiales (15–17):** RF con rol `REGLA_NEGOCIO`, reglas RL de Fase 0, entidades del glosario, hot-paths.
8. **Criterios de aceptación (18):** un escenario Gherkin por ACC como mínimo (REG-056), más uno por cada extensión crítica.
9. **Trazabilidad, cuestiones abiertas, historial (19–20).**
10. **Autoverificar** con el checklist CHK-S01..S16 y entregar con el contrato de salida.

## Plantilla `CU-ID.md` (20 secciones)

~~~markdown
---
cu_id: CU-004
nombre: Registrar Pedido
version: 1.0.0
estado: BORRADOR            # BORRADOR | AUDITADO | CONGELADO
module_id: ventas
db_schema: ventas
tipo_cu: BASE               # BASE | INCLUIDO | EXTENSION | ESPECIALIZADO
tipo_operacion: command     # command | query
nivel: SEA                  # SEA (base/especializado) | SUBFUNCTION (incluido/extensión)
prioridad: MUST
riesgo: ALTO
rf_vinculados: [RF-012.1, RF-012.2, RF-013.1]
paquete_origen: F1-ART-04 Lt-V.5
---

# CU-004 · Registrar Pedido

## 1. Identificación
| Campo | Valor |
| Módulo / esquema | ventas / ventas |
| Tipo / operación / nivel | BASE / command / SEA |
| Prioridad / riesgo (heredados, REG-058) | MUST (RF-012) / ALTO (RF-013) |
| Frecuencia / hot-path (F0-SUB-06) | … / HP-… o No aplica |

## 2. Objetivo en contexto
Una o dos frases: qué logra el actor principal y qué valor de negocio queda (EBP).

## 3. Alcance y límite del sistema
Sistema bajo diseño (caja negra) · responsabilidades del actor · responsabilidades del sistema · fuera de alcance (incluye exclusiones EXC aplicables).

## 4. Actores
| Rol | Actor | Tipo (principal / apoyo / sistema externo) | Origen (DOC-002) |

## 5. Stakeholders e intereses
| Stakeholder | Interés que el CU debe proteger |

## 6. Disparador
Evento que inicia el CU.

## 7. Precondiciones
- PRE-1: estado verificable del sistema antes de iniciar.

## 8. Garantías mínimas (postcondición de fallo)
- GM-1: estado verificable si el CU termina sin éxito (qué se garantiza que NO cambia o queda registrado).

## 9. Garantías de éxito (postcondición de éxito)
- GE-1: estado verificable al terminar con éxito.

## 10. Escenario principal de éxito (3–9 pasos)
1. Actor … [RF-012.1]
2. Sistema … [RF-012.1]
3. Sistema ejecuta **CU-SYS-01 Autenticar Usuario** (<<include>>).
4. Sistema … **(EP-1 Aplicar promoción)**
5. …

## 11. Extensiones (flujos alternos)
- **2a.** <condición> [RF-012.2]
  1. Sistema …
  2. Vuelve al paso 2.

## 12. Flujos de excepción
- **4a.** <error o fallo> [RF-013.1 · excepción E-2 de la ficha]
  1. Sistema …
  2. El CU termina con fallo (se cumple GM-1).

## 13. Puntos de extensión
| EP | Nombre | Paso | CU que extiende | Condición |

## 14. Relaciones UML
| Tipo | CU relacionado | Dirección | Justificación (de Lt-V.5) |
Si es ESPECIALIZADO: pasos heredados / sobrescritos / añadidos.

## 15. Reglas de negocio
| ID | Regla | Origen (RF / RL) | Paso donde aplica |

## 16. Información de negocio manejada
| Término del glosario | Entrada / salida / consulta | Paso | Observación |
(Sin tipos de dato ni tablas: eso es diseño.)

## 17. Requisitos especiales y no funcionales vinculados
Solo los declarados en las fichas RF o Fase 0 (rendimiento de hot-path, seguridad, auditoría). Si no hay: "No aplica: las fichas vinculadas no declaran requisitos especiales".

## 18. Criterios de aceptación
**AC-01 (ACC-012.1)**
- Dado …
- Cuando …
- Entonces …

## 19. Trazabilidad
| RF atómico | Vínculo FAR04 | Rol en el CU | Sección / paso | ACC cubiertos | Trazabilidad Fase 0 |

## 20. Cuestiones abiertas, supuestos e historial
| ID | Tipo (cuestión / supuesto [INF]) | Descripción | Impacto |
| Versión | Fecha | Autor (agente) | Cambio |
~~~

## Checklist de verificación (F1-PRO-07, binario Cumple / No Cumple)

| CHK | REG | Verificación | Severidad si No Cumple |
| :--- | :--- | :--- | :--- |
| CHK-S01 | REG-062 | Identidad con Lt-V.5 (id, nombre, módulo, actor, tipo, RF) | **Bloqueante** (escalar a F1-PRO-04) |
| CHK-S02 | REG-051 | 20 secciones presentes y sin vacíos | Bloqueante |
| CHK-S03 | REG-052, REG-025 | Escenario principal 3–9 pasos, sujeto explícito por paso | Advertencia (PAR-05) |
| CHK-S04 | REG-053 | Sin UI ni tecnología en los pasos | Bloqueante |
| CHK-S05 | REG-054 | Extensiones `Na` bien referidas, con retorno o fin | Bloqueante |
| CHK-S06 | REG-055, REG-033 | Pre, GM y GE verificables | Bloqueante |
| CHK-S07 | REG-056 | 100 % de ACC con escenario | Bloqueante |
| CHK-S08 | REG-057, REG-034 | 100 % de excepciones de fichas reflejadas | Bloqueante |
| CHK-S09 | REG-058 | Prioridad y riesgo = máximos heredados | Bloqueante |
| CHK-S10 | REG-059 | EP, include, generalización coherentes con relaciones | Bloqueante |
| CHK-S11 | REG-061 | Ninguna extensión/regla/criterio sin RF citado | Bloqueante |
| CHK-S12 | REG-041, REG-050 | Términos del glosario y roles válidos | Advertencia |
| CHK-S13 | REG-042, REG-043 | `db_schema` ≠ public; operación correcta | Bloqueante |
| CHK-S14 | REG-048 | Ninguna exclusión reintroducida | Bloqueante |
| CHK-S15 | REG-046 | Trazabilidad Fase 0 presente | Bloqueante |
| CHK-S16 | REG-060 | Archivo único `CU-ID.md`, frontmatter válido | Bloqueante |

## Artefactos de salida — F1-ART-05 (Lt-V.6, SUP-002)

| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-SPEC-01 | `dds-f1-cu-especificacion/casos-uso/CU-ID.md` | Especificación formal | `.md` con frontmatter YAML | Fases de diseño / pruebas; AGT-REQ-CUSPECAUD-001 |
| OUT-SPEC-02 | Contrato de salida del subagente | Informe | `.md` | Orquestador |

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| El redactor "mejora" la agrupación del CU | REG-062: identidad obligatoria | Diferencia con Lt-V.5 → `BLOCKED`, escalar a F1-PRO-04 |
| Comportamiento inventado | REG-061 | — |
| Plantilla incompleta en lotes grandes | Autoverificación CHK-S01..S16 antes de entregar | — |

## Trazabilidad

Origen: IN-00, STD-002/004/005 vía SUP-005 · REG-025, 033, 034, 041–043, 046, 048, 050–062 · Consumidores: AGT-REQ-CUSPEC-001, AGT-REQ-CUSPECAUD-001 · Dependencia: F1-ART-04 congelado.
> Referencia: [`references/mapeo-sin-colisiones-sup002.md`](references/mapeo-sin-colisiones-sup002.md) — mapeo `SUP-002` sin colisionar con `F1-PRO-06/07` ni `F1-ART-05`.

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-CUS-01 (`DEBE`):** emitir 1 `.md` por CU con las 20 secciones y autoverificación `CHK-S01..S16` (identidad exacta con `Lt - V5`).
- **R-CUS-02 (`NO DEBE`):** NO DEBE reagrupar RF, inventar comportamiento ni emitir código productivo (`R-PLAN-ONLY`, `SCOPE_LEAK_VIOLATION`).

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Diferencia con `Lt - V5` congelada | Ajustar el CU por cuenta propia | `BLOCKED` y escalar a `F1-PRO-04` |
| Dato funcional ausente | Inventar regla | Registrar en sección de pendientes/supuestos |

- **Caso A (Válido):** 20 secciones completas, `CHK-S01..S16` marcados `[x]`, identidad 1:1 con `Lt - V5` → `APROBADO`.
- **Caso B (Borde):** `CU` sin extensiones condicionales → sección de *extension points* declarada como `N/A (verificado)`.
- **Caso C (Inválido):** `CU` fusionado/dividido respecto a `Lt - V5` o sin flujos alternos → `BLOCKED` / `RETORNADO`.

- [ ] `CHK-S16`: archivo congelado y listo para handoff.

**Handoff:** especificaciones `dds-f1-cu-especificacion/` (`Lt-V.6`) → barrera *join* **`F1-PRO-06`** (`PK - V5 ↔ Lt - V5`).
