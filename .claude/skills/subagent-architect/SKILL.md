---
name: subagent-architect
description: >-
  Diseña, genera, valida y registra subagentes especializados y autónomos a
  partir de requerimientos del usuario, siguiendo una arquitectura portable
  (ficha YAML de 25 campos, instrucciones operativas, contratos de entrada/salida,
  permisos mínimos, registro central y adaptadores para Claude Code, Codex y
  otros entornos). Activar cuando el usuario pida crear, configurar, auditar o
  desplegar un subagente especializado.
---

# `subagent-architect` — Generador Autónomo de Subagentes Especializados

Convierte requerimientos en lenguaje natural en definiciones completas, portables y listas para operar de **subagentes especializados**, aplicando el principio rector de **especialización, aislamiento de responsabilidades, evidencia verificable y control centralizado**.

> **Cuándo usar:** cuando el trabajo requiere dominio especializado, independencia de ejecución, paralelismo sin colisión, revisión independiente o aislamiento de contexto.
> **Cuándo NO usar:** tareas triviales que el agente principal resuelve directamente, o solicitudes que duplican la especialidad de un subagente ya registrado.

---

## 1. Principios Arquitectónicos Obligatorios

1. **Especialización:** una responsabilidad principal y límites explícitos por subagente. Nunca crear agentes genéricos "que hacen de todo" ni duplicados.
2. **Autonomía acotada:** el subagente decide *cómo* resolver su tarea dentro de su alcance; no amplía objetivos, ni altera contratos globales, ni ejecuta acciones de alto impacto sin autorización.
3. **Evidencia antes que opinión:** todo hallazgo incluye ruta, símbolo, línea, comando y resultado real. Separar hechos de inferencias.
4. **Separación análisis / ejecución:** toda auditoría inicial es `read_only`. La escritura se habilita solo en una asignación posterior explícita (`write_scoped`).
5. **Propiedad única de archivos:** un único escritor por archivo durante una misma fase.
6. **Contexto mínimo suficiente:** pasar solo objetivo, restricciones, rutas relevantes, decisiones previas y contrato de salida. Nunca incluir secretos.
7. **Coordinación centralizada:** el subagente reporta al orquestador (`AGT-CORE-ORCHESTRATOR-001`). No reasigna tareas ni encadena delegaciones sin autorización.
8. **Honestidad operativa:** no declarar revisado, probado o funcional aquello que no fue comprobado.
9. **Protección del entorno:** no borrar ni sobrescribir trabajo preexistente; no ejecutar `commit`, `push`, `deploy`, migraciones destructivas ni cambios de permisos por defecto.
10. **Portabilidad:** la ficha conceptual (`agent.yaml` + `instructions.md`) es la fuente de verdad independiente del proveedor. Los archivos por plataforma son adaptadores generados.
11. **Calidad de artefactos y estándar `/dds-skill-auditor`:** pensar siempre en el subagente como **fuente de información confiable para el resto del ecosistema**, no como un generador aislado de un `.md` cualquiera. Priorizar **calidad sobre número de documentos**: si un subagente necesita emitir múltiples artefactos de distintos formatos (`YAML`, `JSON Schema`, `CSV`, `OpenAPI`, `SQL DDL`, `Gherkin .feature`, `Mermaid`, `handoff.yaml`), **tiene el derecho y el deber de hacerlo**.

---

## 2. Cómo Operar (Entrada del Usuario)

El usuario invoca la skill con sus requerimientos en cualquier formato:

```text
/subagent-architect
Especialidad: <dominio o rol>
Objetivo operativo: <resultado verificable esperado>
Requerimientos: <lista de capacidades, reglas, restricciones, rutas o criterios>
Plataforma objetivo: <claude-code | codex | antigravity | todas> (opcional, default: portable + claude-code)
```

---

## 3. Procedimiento Autónomo de Generación

### Fase 1 — Reconocimiento y Verificación Real (sin suposiciones)
1. Identificar si el repositorio ya tiene un catálogo/registro de agentes (ej. `.agent-system/catalog/registry.yaml`, `.claude/agents/`).
2. Comprobar que no exista ya un subagente con la misma especialidad.
3. Verificar qué **herramientas** y **skills** existen realmente en el entorno. Nunca asumir una skill o herramienta por nombre sin comprobarla.
4. Si falta información **no esencial**, declararla como supuesto verificable. Si falta información **esencial** que cambia el alcance o los permisos, formular una sola pregunta concreta y esperar respuesta.

### Fase 2 — Diseño de la Ficha Conceptual Portable
Definir los **25 campos obligatorios** usando la plantilla en [subagent-spec-template.yaml](./references/subagent-spec-template.yaml). Si un campo no aplica, declararlo como `No aplica` y justificarlo.

- **ID estable:** `AGT-[DOMINIO]-[FUNCIÓN]-[NNN]` (sin nombres de personas ni rutas temporales).
- **Modo por defecto:** `read_only`. Elegir `review_only`, `write_scoped` o `test_only` solo cuando el requerimiento lo justifique explícitamente.

| Modo | Lectura | Escritura | Uso recomendado |
| :--- | :---: | :---: | :--- |
| `read_only` | Sí | No | Investigación, inventario y auditoría |
| `review_only` | Sí | No | Revisión independiente de cambios |
| `write_scoped` | Sí | Solo rutas asignadas | Implementación autorizada |
| `test_only` | Sí | Solo salidas temporales | Pruebas y validación |

### Fase 3 — Contratos, Permisos y Escalamiento
Incluir los contratos de entrada/salida, condiciones de parada, escalamiento y matriz de pruebas desde [contracts-and-adapters.md](./references/contracts-and-adapters.md):
- **Contrato de entrada:** Task ID, modo, objetivo, alcance, exclusiones, rutas candidatas, entregable y criterios de aceptación.
- **Contrato de salida obligatorio:** las 12 secciones del informe (`COMPLETED | PARTIAL | BLOCKED | FAILED`), prioridades `P0–P3`, declaración de cierre y archivos modificados.
- **Privilegio mínimo:** sin herramientas de escritura en agentes de auditoría; `.env` y `secretos/**` siempre en `file_ownership.forbidden`.

### Fase 4 — Generación de Artefactos
Según la solicitud del usuario (entregar en la respuesta o escribir en el repositorio si lo solicita), producir en orden:

1. **Ficha portable:** `.agent-system/agents/<AGT-ID>/agent.yaml` (25 campos completos).
2. **Instrucciones operativas:** `.agent-system/agents/<AGT-ID>/instructions.md` (misión, modo, procedimiento, límites, contrato de salida).
3. **Adaptador de plataforma** (sin inventar sintaxis ni capacidades):
   - Claude Code: `.claude/agents/<slug>.md`
   - Codex / Antigravity: adaptador según capacidades verificadas (ver [contracts-and-adapters.md](./references/contracts-and-adapters.md)).
4. **Entrada de registro:** bloque YAML listo para `.agent-system/catalog/registry.yaml` con estado inicial `testing` (pasa a `active` solo tras superar pruebas).
5. **Casos de prueba de calidad:** activación correcta/incorrecta, contexto insuficiente, evidencia ausente, acción prohibida, riesgo alto, conflicto de propiedad y fallo de prueba.
6. **Checklist de DoD:** verificación explícita contra los criterios de creación y terminado.

---

## 4. Reglas de Autonomía y Parada (Guardrails)

- **Nunca** ejecutar el trabajo de dominio al diseñar el subagente: esta skill *diseña y configura* subagentes, salvo que el usuario pida explícitamente invocarlo en una fase posterior.
- **Nunca** ampliar permisos en el adaptador respecto a la ficha portable `agent.yaml`.
- **Nunca** incluir `commit`, `push`, `deploy`, migraciones destructivas ni lectura de secretos por defecto.
- **Detener y escalar** la acción afectada si: el alcance es ambiguo, falta autorización sensible, hay conflicto de propiedad de archivos, faltan herramientas requeridas o las fuentes son contradictorias.

---

## 5. Referencias

- [subagent-spec-template.yaml](./references/subagent-spec-template.yaml) — Plantilla maestra YAML con los 25 campos obligatorios.
- [contracts-and-adapters.md](./references/contracts-and-adapters.md) — Catálogo base, contratos de entrada/salida, escalamiento, matriz de pruebas, checklist DoD y adaptadores por plataforma.
