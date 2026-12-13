# Plantilla Canónica `01-BRS.md` (12 Secciones) y Reglas Anti-Sesgo

## 1. Plantilla Maestra (`docs/requisitos/01-BRS.md`)

```markdown
# BRS-[XXX] — [Nombre del Proyecto / Iniciativa]

## 1. Control de Cambios y Metadatos
| Versión | Fecha | Autor | Descripción del Cambio | Estado |
| :--- | :--- | :--- | :--- | :--- |
| 1.0.0 | YYYY-MM-DD | [Responsable] | Línea base inicial de negocio | Borrador / Aprobado |

## 2. Resumen Ejecutivo
- **Propósito:** [Por qué nace la iniciativa]
- **Valor esperado:** [Impacto financiero, operativo o regulatorio]

## 3. Situación Actual (`As-Is`), Impacto de No Actuar y Visión Futura (`To-Be`)
- **As-Is:** [Proceso actual y cuellos de botella medidos]
- **Impacto de no actuar:** [Costos, multas, pérdidas o riesgos]
- **To-Be:** [Estado futuro esperado desde la perspectiva del negocio]

## 4. Objetivos Estratégicos SMART (`OBJ-XX`)
| ID | Objetivo SMART | Horizonte / Plazo | Sponsor |
| :--- | :--- | :--- | :--- |
| `OBJ-01` | [Específico, Medible, Alcanzable, Relevante, Temporal] | [Q3 YYYY / N meses] | [Cargo] |

## 5. Alcance del Negocio
### Dentro del Alcance (`In-Scope`)
- [Capacidades y procesos de negocio incluidos]

### Fuera del Alcance (`Out-of-Scope`)
- [Elementos explícitamente excluidos para evitar scope creep]

## 6. Indicadores Clave de Desempeño (`KPI-XX`)
| ID | Indicador | Línea Base | Meta | Fuente de Medición | Plazo |
| :--- | :--- | :---: | :---: | :--- | :---: |
| `KPI-01` | [Nombre del indicador] | [Valor actual] | [Valor objetivo] | [Sistema / Reporte] | [Fecha] |

## 7. Requisitos de Negocio (`BR-XX`)
| ID | Descripción en Lenguaje de Negocio | Prioridad (MoSCoW) | Objetivo Trazado |
| :--- | :--- | :---: | :---: |
| `BR-01` | [Regla o capacidad de negocio requerida] | `Must` | `OBJ-01` |

## 8. Restricciones del Negocio
- **Presupuestarias:** [Techo financiero]
- **Legales / Regulatorias:** [Normas, leyes de protección de datos, auditorías]
- **Temporales / Operativas:** [Hitos inamovibles, ventanas de operación]

## 9. Supuestos (`SUP-XX`) y Dependencias (`DEP-XX`)
- `SUP-01`: [Supuesto clave validable]
- `DEP-01`: [Dependencia externa o de área]

## 10. Riesgos de Negocio (`RSK-XX`)
| ID | Riesgo | Probabilidad | Impacto | Plan de Mitigación |
| :--- | :--- | :---: | :---: | :--- |
| `RSK-01` | [Descripción] | Alta/Media/Baja | Alto/Medio/Bajo | [Acción preventiva] |

## 11. Resultados Tangibles e Intangibles Esperados
- **Tangibles:** [Ahorro, reducción de horas, ingresos]
- **Intangibles:** [Satisfacción, trazabilidad, cumplimiento]

## 12. Aprobación Formal y Checklist DoD
- [ ] Sponsor: [Nombre / Fecha] · Product Owner: [Nombre / Fecha]
```

## 2. Anti-Patrones Prohibidos en `BRS`
| Incorrecto (Sesgo Técnico) | Correcto (Lenguaje de Negocio) |
| :--- | :--- |
| "Crear tabla `orders` en PostgreSQL con endpoint `POST /api/orders`" | "`BR-01`: Permitir registrar órdenes de pedido con trazabilidad contable (`OBJ-01`)" |
| "El sistema debe ser rápido y moderno" | "`KPI-01`: Reducir el tiempo promedio de atención de 48h a 4h en 90 días" |
| Omitir `Out-of-Scope` | Listar explícitamente qué procesos o canales NO se automatizarán en esta fase |

## 3. Checklist DoD de 9 Puntos
1. Problema `As-Is` y costo de inacción cuantificados.
2. Todos los `OBJ-XX` cumplen criterio SMART.
3. `In-Scope` y `Out-of-Scope` explícitos.
4. Cada `KPI-XX` tiene línea base, meta, fuente y plazo.
5. Todo `BR-XX` tiene prioridad MoSCoW y traza a un `OBJ-XX`.
6. Cero menciones de tecnologías, BD, APIs o frameworks.
7. Restricciones legales, financieras y operativas documentadas.
8. `SUP-XX`, `DEP-XX` y `RSK-XX` con mitigación asignada.
9. Aprobado con `autopilot ciclo validar-doc brs --strict`.
