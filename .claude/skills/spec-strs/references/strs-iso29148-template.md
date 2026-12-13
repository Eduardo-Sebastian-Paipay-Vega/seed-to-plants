# Plantilla ISO 29148 Cláusula 9.3 `02-StRS.md` (7 Bloques + `MoE`)

```markdown
# 02. Especificación de Requisitos de los Interesados (StRS — Ciclo Meso)

## 1. Introducción, Propósito y Glosario
- Referencia a `01-BRS.md`, `01-ConOps.md` y `00-GLOSARIO.md`.

## 2. Contexto y Catálogo de Stakeholders (`STK-XX`)
| ID | Entidad / Rol | Tipo | Visibilidad | Interés Principal |
| :--- | :--- | :--- | :---: | :--- |
| `STK-01` | Usuario Solicitante | Operativo | Directo | Completar trámites sin fricción |
| `STK-02` | Mesa de Soporte / Operaciones | Soporte | Invisible | Diagnosticar incidencias con trazabilidad |
| `STK-03` | Oficial de Seguridad / Auditor | Cumplimiento | Invisible | Evidencia auditable y protección de datos |

## 3. Entorno Operacional, Regulatorio y Supuestos
- **Normativa aplicable:** [Leyes de datos personales, sectoriales, accesibilidad]
- **Restricciones (`REST-01..`):** `REST-01` [Restricción operativa o regulatoria]

## 4. Requisitos de Interesados (`STRS-XX`) con `MoE`
| ID | Categoría | Stakeholder | Origen `BRS` | Necesidad en Lenguaje de Dominio | Criterio de Aceptación / `MoE` Cuantificable |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `STRS-01` | Operacional | `STK-01` | `BR-01` (`OBJ-01`) | Registrar y consultar solicitudes en línea sin acudir presencialmente | **`MoE`:** >= 95% de envíos exitosos en <= 3 min sin soporte |
| `STRS-02` | Ciclo de Vida | `STK-02` | `BR-01` (`OBJ-01`) | Consultar historial cronológico de estados de una solicitud | **`MoE`:** Tiempo de localización de historial <= 15 segundos |

### Las 7 Categorías Normativas
1. Operacional · 2. Interacción / Usabilidad · 3. Entorno / Despliegue · 4. Ciclo de Vida · 5. Regulatorio / Legal · 6. Calidad de Servicio · 7. Restricciones (`REST-XX`).

## 5. Matriz de Trazabilidad `StRS`
| Origen (`BRS`/Norma) | Stakeholder | `STRS-XX` | Destino (`OpsCon`/`SyRS`/`SRS`/`UAT`) |
| :--- | :---: | :---: | :--- |
| `BR-01` (`OBJ-01`) | `STK-01` | `STRS-01` | `OPS-01` → `RF-01` → `UAT-01` |

## 6. Verificación de los 8 Atributos ISO 29148
Necesario · Apropiado · No ambiguo · Completo · Singular · Viable · Verificable · Correcto.

## 7. Aprobaciones
- [ ] Product Owner / Representante `STK-01` / Soporte `STK-02`
```

## Ejemplos de `MoE` (Medida de Efectividad)
| Mal (`No verificable`) | Bien (`MoE Cuantificable`) |
| :--- | :--- |
| "El usuario debe quedar satisfecho con el portal" | "**`MoE`:** Tasa de finalización >= 92% en <= 3 minutos y CSAT >= 4.2/5" |
| "El soporte debe ver los errores rápido" | "**`MoE`:** Identificar la causa de rechazo en <= 30 segundos desde la ficha" |
