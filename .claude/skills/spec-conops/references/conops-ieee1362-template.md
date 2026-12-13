# Plantilla IEEE Std 1362-1998 `01-ConOps.md` (7 Secciones)

```markdown
# 01. Concepto de Operaciones Organizacional (ConOps — Ciclo Macro)

## 1. Alcance y Visión Ejecutiva
- **Organización / Dominio:** [Nombre]
- **Propósito:** Explicar cómo operará la organización integrando el nuevo sistema visto como Caja Negra.

## 2. Documentos de Referencia
- `01-BRS.md` (`OBJ-01..`, `BR-01..`)
- `00-GLOSARIO.md`

## 3. Situación Actual (`As-Is`) y Puntos de Dolor
- [Descripción operativa del flujo vigente y sus cuellos de botella]

## 4. Justificación y Drivers del Cambio
- **Cambios Deseados:** [Eficiencia, trazabilidad, cumplimiento]
- **Cambios No Deseados (a evitar):** [Fricción operativa, pérdida de continuidad]

## 5. Concepto Propuesto (`To-Be` — Vista Caja Negra C4 Nivel 1)

```mermaid
flowchart LR
    ACT(["Actores / Entidades Externas"]) -->|"Inputs: Solicitudes, Documentos"| SYS["Sistema de Interés<br/>(Caja Negra)"]
    SYS -->|"Outputs: Resoluciones, Reportes, Alertas"| ACT
    SYS <-->|"Interfaces Externas / Fronteras"| EXT["Sistemas Vecinos / Reguladores"]
```

### Modos Operacionales Macro y Gobernanza
| Modo | Descripción Organizacional | Responsable / Gobernanza |
| :--- | :--- | :--- |
| **Normal** | Operación estándar diaria dentro de SLAs | Operaciones |
| **Pico** | Sobrecarga estacional o cierre de periodo | Operaciones + Soporte |
| **Degradado** | Contingencia ante caída de servicio externo | Continuidad de Negocio |
| **DR (Desastre)** | Recuperación y operación mínima vital | Comité de Crisis |

## 6. Escenarios Operativos Estratégicos (`CON-ESC-XX`)
- **`CON-ESC-01` (Trazado a `OBJ-01` / `BR-01`):** [Descripción de extremo a extremo de cómo interactúa la organización con la Caja Negra para generar valor].

## 7. Resumen de Impactos
- **Impacto Operativo y SLAs:** [Cambios en tiempos de respuesta y carga]
- **Impacto Organizacional:** [Nuevos roles, capacitación, comunicación]
- **Impacto Financiero / ROI:** [Costos operativos frente a beneficios esperados]
```
