# Plantilla Obligatoria — `REQ_V1_Maestro_Unificado.md`

Usar `N/A` cuando un campo no aplique y `[POR DEFINIR]` cuando falte información en la evidencia. No omitir columnas.

```markdown
# Documento Maestro de Requisitos Unificados (Req. V.1)

## 1. Control del Documento y Fuentes Ingeridas
- **Versión:** 1.0 (Req. V.1)
- **Etapa:** F0-PRO-11 (F2: Unificación y Consolidación)
- **Total de Artefactos Unificados:** [N]
- **Estado Global:** [REQ_V1_CONSOLIDADO | CONSOLIDADO_CON_OBSERVACIONES]

### 1.1 Inventario de Artefactos de Entrada (Trazabilidad de Origen)
| ID Fuente | Archivo / Artefacto | Tipo | Alcance / Contenido Principal | Estado de Ingesta |
| :--- | :--- | :--- | :--- | :--- |
| `EV-00` | `00_resumen_evidencia.md` | Resumen | Visión general y síntesis | Ingerido 100% |
| `EV-JSON` | `evidencia_consolidada.json` | Estructurado | Contrato de datos y entidades | Ingerido 100% |
| `EV-01` | `01_evidencia_*.md` | Evidencia | ... | Ingerido 100% |

---

## 2. Índice Maestro de Módulos
| ID Módulo | Nombre del Módulo | Propósito / Alcance | Cant. RF | Cant. CU | Actores Involucrados |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `MOD-00` | Transversal / Núcleo | ... | X | Y | ... |
| `MOD-01` | ... | ... | X | Y | ... |

---

## 3. Catálogo de Actores y Reglas de Negocio Globales

### 3.1 Actores del Sistema
| ID Actor | Nombre del Actor | Descripción / Rol | Módulos donde interactúa | Fuente(s) |
| :--- | :--- | :--- | :--- | :--- |

### 3.2 Reglas de Negocio (RN)
| ID RN | Nombre | Descripción Exacta de la Regla | RF / CU Afectados | Fuente(s) |
| :--- | :--- | :--- | :--- | :--- |

---

## 4. Especificación Detallada por Módulos

> Repetir `4.X` para cada módulo (`MOD-00` hasta `MOD-NN`).

### 4.X Módulo: [ID Módulo] - [Nombre del Módulo]
**Descripción del módulo:** [Resumen del propósito y límites.]

#### 4.X.1 Requisitos Funcionales (RF)
| ID RF | Nombre del Requisito | Descripción Detallada | Actor(es) | Reglas de Negocio / Restricciones | Criterios de Aceptación | Prioridad | CU Asociado(s) | Trazabilidad (Fuente) | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- | :---: |
| `RF-01-001` | ... | ... | ... | `RN-001`, ... | 1. ...<br>2. ... | Alta / Media / Baja | `CU-01-001` | `EV-01`, `EV-03` | `[OK]` / `[CONFLICTO]` |

#### 4.X.2 Casos de Uso (CU)
| ID CU | Nombre del Caso de Uso | RF Asociado(s) | Actor Principal / Secundario | Precondiciones | Flujo Principal (Paso a Paso) | Flujos Alternos y Excepciones | Postcondiciones | Datos / Entradas Clave | Trazabilidad (Fuente) | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `CU-01-001` | ... | `RF-01-001` | Principal: ...<br>Secundario: ... | 1. ... | 1. El actor...<br>2. El sistema... | **A1:** ...<br>**E1:** ... | 1. ... | Campos, estados, archivos | `EV-01`, `EV-JSON` | `[OK]` / `[POR VALIDAR]` |

---

## 5. Matriz de Trazabilidad Completa (Cobertura 100%)
| ID Fuente | Hallazgo / Elemento Original | Mapeado a Módulo | Mapeado a RF | Mapeado a CU | Observaciones de Fusión |
| :--- | :--- | :--- | :--- | :--- | :--- |

---

## 6. Registro de Conflictos, Supuestos y Pendientes
| ID | Tipo | Elemento(s) Afectado(s) | Descripción del Conflicto / Vacío | Fuentes Involucradas | Acción Recomendada |
| :--- | :---: | :--- | :--- | :--- | :--- |
| `CONF-001` | Conflicto | `RF-01-004` | ... | `EV-01` vs `EV-04` | Validar con stakeholder |
```
