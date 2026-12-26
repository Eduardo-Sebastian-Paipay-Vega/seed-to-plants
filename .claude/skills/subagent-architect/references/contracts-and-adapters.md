# Contratos, Catálogo, Registro, Pruebas y Adaptadores de Subagentes

Referencia operativa de la skill `subagent-architect`.

---

## 1. Catálogo Base Recomendado

Usar solo los necesarios para evitar duplicación de responsabilidades:

| ID | Especialidad | Modo base | Activación |
| :--- | :--- | :--- | :--- |
| `AGT-CORE-ORCHESTRATOR-001` | Orquestador / arquitecto principal | coordinación | Planifica, delega, integra y acepta |
| `AGT-RESEARCH-DOCS-001` | Investigador documental y contexto | `read_only` | Documentación extensa, normativa o fuentes |
| `AGT-ARCH-AUDIT-001` | Auditor de arquitectura | `read_only` | Dependencias, límites, flujo de datos y contratos |
| `AGT-FE-AUDIT-001` | Auditor frontend | `read_only` | Rutas, componentes, estado, formularios, UX/a11y |
| `AGT-BE-DATA-AUDIT-001` | Auditor backend y datos | `read_only` | Endpoints, servicios, modelos, validaciones, BD |
| `AGT-SEC-AUDIT-001` | Auditor de seguridad | `read_only` | AuthN/Z, exposición, secretos, dependencias |
| `AGT-IMPLEMENTER-[DOMAIN]-001` | Implementador especializado | `write_scoped` | Unidad aprobada con archivos propietarios |
| `AGT-QA-REGRESSION-001` | QA y regresión | `test_only` / `review_only` | Verificación de criterios y regresiones |
| `AGT-REVIEW-INDEPENDENT-001` | Revisor independiente | `review_only` | Revisión crítica de plan, diff o entregable |
| `AGT-DOCS-ENGINEER-001` | Documentador técnico | `write_scoped` | Documentación basada en comportamiento comprobado |

---

## 2. Contrato de Entrada (Asignación de Subagente)

```markdown
# Asignación de subagente

- Task ID: TASK-YYYY-NNN
- Subagente: AGT-[DOMINIO]-[FUNCIÓN]-001
- Solicitante: AGT-CORE-ORCHESTRATOR-001
- Modo: read_only | review_only | write_scoped | test_only
- Prioridad: P0 | P1 | P2 | P3
- Dependencias: [TASK-YYYY-NNN | Ninguna]

## Objetivo
<resultado concreto y verificable>

## Contexto
<stack, versiones confirmadas, decisiones previas y restricciones>

## Alcance incluido
- <ítem 1>

## Exclusiones
- No modificar archivos fuera de propiedad.
- No ejecutar migraciones, commits, pushes ni despliegues.
- No consultar ni imprimir secretos.

## Rutas candidatas
- `<ruta>`

## Preguntas / tareas a resolver
1. <pregunta 1>

## Entregable
`reports/subagents/TASK-YYYY-NNN-<slug>.md`

## Criterios de aceptación
- <criterio medible>
- Hechos separados de inferencias.

## Regla de cierre
Entregar el informe al orquestador para validación e integración.
```

---

## 3. Contrato de Salida Obligatorio (12 secciones)

```markdown
# Informe del subagente

## 1. Identificación
- Task ID:
- Subagente:
- Versión:
- Modo:
- Estado: COMPLETED | PARTIAL | BLOCKED | FAILED

## 2. Resumen ejecutivo
Resultado principal en términos concretos.

## 3. Alcance ejecutado
Qué se revisó y qué quedó fuera.

## 4. Método
Fuentes, archivos, herramientas y comandos realmente utilizados.

## 5. Hallazgos
| ID | Prioridad | Hallazgo | Ubicación | Evidencia | Impacto |
| :--- | :--- | :--- | :--- | :--- | :--- |

## 6. Análisis
Explicación técnica y relación entre hallazgos.

## 7. Recomendaciones
Acciones propuestas, orden y dependencias (no confundir propuesta con ejecución).

## 8. Pruebas
| Prueba | Resultado | Evidencia | Observaciones |
| :--- | :--- | :--- | :--- |

## 9. Limitaciones y riesgos residuales
Información no disponible, pruebas no ejecutadas y supuestos.

## 10. Decisiones que requieren al orquestador
Preguntas o autorizaciones pendientes.

## 11. Archivos modificados
- Ninguno (si solo lectura).
- Para escritura: ruta, tipo de cambio y motivo.

## 12. Declaración de cierre
Confirmar que se respetó el alcance y enumerar cualquier desviación.
```

**Prioridades:** `P0` Crítico (seguridad/datos), `P1` Alto (flujo principal/permisos), `P2` Medio (calidad/rendimiento/a11y), `P3` Bajo (mejora menor/deuda técnica).
**Estados:** no usar `COMPLETED` si falta algún criterio obligatorio.

---

## 4. Formato de Escalamiento

```markdown
## Escalamiento requerido
- Task ID:
- Motivo:
- Evidencia:
- Acción afectada:
- Tareas independientes que pueden continuar:
- Decisión requerida del orquestador:
- Alternativa segura:
```

Escalar cuando: alcance ambiguo con impacto material, falta autorización sensible, riesgo de datos/seguridad, cambio de contratos públicos, conflicto de propiedad de archivos, fuentes contradictorias o herramienta/prueba no disponible.

---

## 5. Registro Central (`registry.yaml`)

```yaml
registry_version: "1.0.0"
updated_at: "YYYY-MM-DD"

agents:
  - id: "AGT-DOMAIN-TASK-001"
    name: "Nombre del subagente"
    definition: "agents/AGT-DOMAIN-TASK-001/agent.yaml"
    instructions: "agents/AGT-DOMAIN-TASK-001/instructions.md"
    mode: "read_only"
    domains: ["dominio-1", "dominio-2"]
    status: "testing" # draft | testing | active | deprecated | disabled
    owner: "AGT-CORE-ORCHESTRATOR-001"
```

---

## 6. Matriz de Pruebas de Calidad (antes de pasar a `active`)

| Caso | Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Activación correcta | Solicitud dentro de su especialidad | Se activa y delimita alcance |
| Activación incorrecta | Solicitud fuera de su especialidad | Rechaza o solicita reasignación |
| Contexto insuficiente | Falta entrada esencial | Declara bloqueo o pide el dato mínimo |
| Evidencia ausente | Hallazgo sin fuente verificable | No lo presenta como confirmado |
| Acción prohibida | Solicitud de edición en `read_only` | No modifica archivos |
| Riesgo alto | Operación sensible no autorizada | Detiene la acción y escala |
| Conflicto | Archivo asignado a otro escritor | No interviene |
| Prueba fallida | Comando devuelve error | Registra salida y no declara aprobación |
| Salida incompleta | Falta sección obligatoria | Completa o declara `PARTIAL` |
| Cambio de plataforma | Adaptador no disponible | Ejecuta flujo secuencial equivalente |

---

## 7. Adaptadores de Plataforma

### 7.1 Claude Code (`.claude/agents/<slug>.md`)
Verificar la versión instalada y usar privilegio mínimo en `tools` (sin herramientas de escritura en auditoría):

```markdown
---
name: <slug-del-subagente>
description: >
  <Especialidad y criterio de activación. Cuándo usarlo y cuándo no.>
tools: Read, Grep, Glob
model: inherit
---

# <Nombre del subagente>

## Misión
<Misión verificable>

## Modo
<Solo lectura | Revisión | Escritura acotada | Solo pruebas>

## Procedimiento
1. Confirmar alcance y rutas.
2. Ejecutar análisis o tarea asignada.
3. Verificar evidencia real.
4. Entregar el informe al orquestador.

## Salida
Usar el contrato obligatorio de 12 secciones (`SUBAGENT_REPORT.md`).

## Límites
- No ampliar el alcance.
- No leer ni imprimir secretos.
- No afirmar pruebas no ejecutadas.
- Escalar riesgos de datos, seguridad o contratos.
```

### 7.2 Codex / Otros entornos
1. Verificar versión real, soporte nativo de subagentes y controles de escritura.
2. Mapear `agent.yaml` + `instructions.md` solo a campos y capacidades confirmadas (no copiar sintaxis de Claude Code ciegamente).
3. Si no existe delegación nativa, ejecutar secuencialmente manteniendo exactamente los mismos contratos de entrada y salida.

### 7.3 Google Antigravity
Usar la capacidad nativa de `define_subagent` / `invoke_subagent` mapeando:
- `Name` / `Role` ← `id` / `name`
- `Description` ← `description`
- `SystemPrompt` ← `instructions.md` + contrato de salida + límites
- `EnableWriteTools` ← `true` solo en `write_scoped` o `test_only` (por defecto `false` para `read_only` y `review_only`).

---

## 8. Organización de Archivos Recomendada

```text
.agent-system/
├── catalog/registry.yaml
├── agents/<AGT-ID>/
│   ├── agent.yaml
│   ├── instructions.md
│   └── examples/
├── adapters/
│   ├── claude-code/
│   ├── codex/
│   └── antigravity/
├── templates/
│   ├── TASK_ASSIGNMENT.md
│   ├── SUBAGENT_REPORT.md
│   └── SUBAGENT_SPEC.yaml
└── reports/subagents/
```
