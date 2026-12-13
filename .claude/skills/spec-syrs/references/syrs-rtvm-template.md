# Plantilla `03-SyRS.md` + Matriz RTVM (`I | A | D | T`)

```markdown
# 03. Especificación de Requisitos del Sistema Integrado (SyRS — Ciclo Macro)

## 3.1 Introducción y Frontera del Sistema (`System Boundary`)
- **Sistema de Interés (`SoI`):** [Nombre]
- **Subsistemas integrados:** Software + Infraestructura Edge/Cloud + Redes + Factor Humano [+ Hardware/Sensores]

```mermaid
flowchart LR
    USR(["Operadores / Usuarios"]) <-->|"UI / HMI"| SYS["Frontera del Sistema (SoI)"]
    HW["Dispositivos / Red / Edge"] <-->|"ICD-HW / Comms"| SYS
    SYS <-->|"ICD-SW (APIs / Eventos)"| EXT["Servicios Externos"]
```

## 3.2 Descripción General (`SoS`, Modos y Perfiles)
- Enlace a `02-OpsCon.md` y `INFRA_TO_BE.md` (`/infra-as-is-to-be`).

## 3.3 Requisitos Específicos del Sistema
### Funcionales Globales (`SYS-FUNC-XXX`)
- **`SYS-FUNC-001` (Origen `STRS-01`):** El sistema integrado DEBE procesar la solicitud de extremo a extremo manteniendo consistencia transaccional y auditoría.

### Interfaces Externas / ICD (`SYS-INT-XXX`)
- **`SYS-INT-001` [ICD-SW / Comms]:** La frontera perimetral DEBE aceptar tráfico HTTPS TLS 1.3 con límite de tasa configurable.

### Desempeño Global (`SYS-PERF-XXX`)
- **`SYS-PERF-001`:** La latencia total de extremo a extremo (Cliente → Edge → Backend → BD) DEBE ser <= 500 ms en el percentil 95.

### Factor Humano, RAM (`MTBF/MTTR/Ao`), Safety & Security (`SYS-HUM-XXX`)
- **`SYS-HUM-001`:** Disponibilidad operativa $A_o \ge 99.9\%$, `MTTR <= 30 min`, controles de acceso RBAC y cifrado en tránsito/reposo.

### Instalaciones, Entorno y Restricciones (`SYS-ENV-XXX`)
- **`SYS-ENV-001`:** [Aplica condiciones físicas/eléctricas/IP66/EMC si existe hardware en campo; o N/A documentado en nube administrada].

## 3.4 Matriz de Trazabilidad y Verificación (`RTVM`)
| ID Sistema | Origen `StRS` | Destino (`SRS`/Infra/HW) | Método (`I \| A \| D \| T`) | Criterio de Verificación |
| :--- | :---: | :---: | :---: | :--- |
| `SYS-FUNC-001` | `STRS-01` | `RF-01` | `T` | Prueba de integración end-to-end |
| `SYS-INT-001` | `STRS-01` | `INFRA_TO_BE` | `I` | Inspección de configuración TLS/WAF |
| `SYS-PERF-001` | `STRS-01` | `RNF-01` | `T` | Prueba de carga p95 <= 500 ms |
| `SYS-HUM-001` | `STRS-02` | `RNF-02` | `A` | Análisis de SLA y arquitectura HA |
```

## Leyenda de Métodos RTVM
- **`I` (Inspección):** Revisión documental, código o configuración estática.
- **`A` (Análisis):** Modelado matemático, cálculo de disponibilidad, complejidad o capacidad.
- **`D` (Demostración):** Operación observada en escenario real o staging sin instrumentación invasiva.
- **`T` (Prueba / Test):** Ejecución automatizada con entradas controladas y aserciones cuantificables.
