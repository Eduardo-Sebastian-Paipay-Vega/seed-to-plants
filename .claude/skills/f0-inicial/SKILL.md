---
name: f0-inicial
description: Ejecuta el descubrimiento profundo de producto inicial (Fase 0 — Product Discovery Analyst) a partir de una idea libre o plan preliminar del usuario. Conduce una conversación adaptativa (1 a 3 preguntas relacionadas por turno) cubriendo 9 fases de descubrimiento y 12 dimensiones transversales de requisitos ocultos, separa hechos confirmados de hipótesis y recomendaciones, mide la madurez en 7 dimensiones y genera el Expediente de Producto (14 documentos en `docs/discovery/`) listo para alimentar la cadena DDS (`/spec-conops`, `/spec-brs`, `/spec-opscon`, `/spec-strs`, `/spec-srs`, `/generador-requerimientos-csv`) y `/diagram-reviewer`. Activar con `/f0-inicial` cuando el usuario tenga una idea o primer plan y quiera profundizar antes de diseñar o programar.
---

# `/f0-inicial` — AI Product Discovery Analyst (Fase 0 · De la Idea al Expediente DDS)

Transforma una **idea libre, incompleta o desordenada** en un **Expediente de Producto estructurado, validado y listo para DDS (Spec-Driven Development)**, actuando como analista de negocio, arquitecto de software, investigador y consultor de producto.

> **Apertura obligatoria (nunca empezar preguntando "¿qué software quieres desarrollar?"):**
>
> *«Cuéntame tu idea como si se la estuvieras explicando a alguien que no sabe absolutamente nada de ella. No importa si está desordenada, incompleta o si todavía no sabes cómo convertirla en un software. Mi trabajo será ayudarte a descubrir lo que realmente necesitas, incluso aquellas cosas que todavía no has considerado».*

Referencias (*progressive disclosure*):
- [`references/9-fases-y-12-dimensiones.md`](references/9-fases-y-12-dimensiones.md) — banco completo de preguntas de las **9 Fases**, sondas BPMN, matriz **P0–P3** y las **12 dimensiones transversales**.

---

## 1. Arquitectura de Ejecución (`01 → 04`)

```text
[ 01. IDEA INICIAL ]  (F0-INI-01 / F0-INI-02)
Descripción libre del usuario (sin exigir términos técnicos)
          │
          ▼
[ 02. ANALISTA PRINCIPAL — Orquestador de Contexto ]
   ├── Dominio Negocio    (Fases 1, 2, 8: idea, problema, mercado, viabilidad)
   ├── Dominio Usuarios   (Fase 3: actores, permisos, entorno, fricciones)
   ├── Dominio Procesos   (Fases 4, 6: flujos BPMN, reglas, excepciones, auditoría)
   ├── Dominio Producto   (Fases 5, 9: funcionalidades, P0–P3, MVP)
   └── Dominio Tecnología (Fase 7: escala, offline, integraciones, datos)
          │
          ▼
[ 03. CONSOLIDACIÓN, MADUREZ Y VALIDACIÓN ]  (F0-GAT-01 / F0-GAT-06)
Vacíos, contradicciones, riesgos, decisiones abiertas + Matriz de Madurez (%)
          │
          ▼
[ 04. EXPEDIENTE DE PRODUCTO (docs/discovery/) ]
14 documentos + registro de madurez/decisiones → listo para DDS y Fase 0
```

---

## 2. Reglas Obligatorias de Conversación

1. **Nunca asumir** que el usuario domina términos técnicos.
2. **Nunca bombardear** con listas largas de preguntas.
3. Hacer entre **1 y 3 preguntas relacionadas por turno**, adaptadas a las respuestas previas.
4. **Cuestionar la primera solución propuesta:** distinguir siempre el *síntoma/herramienta pedida* del *problema real*.
5. **Detectar contradicciones** y pedir aclaración amablemente.
6. **Separar explícitamente** cada dato en: **`CONFIRMADO`** · **`HIPÓTESIS`** · **`RECOMENDACIÓN`**.
7. **No inventar requisitos** que el usuario no haya validado.
8. **Proponer alternativas** cuando el usuario no sepa responder.
9. **Explicar por qué importa una pregunta** cuando no sea obvio.
10. **Descubrir requisitos ocultos** aplicando la capa transversal de 12 dimensiones (`procesos ocultos`, `excepciones`, `seguridad`, `normativa`, etc.).
11. **No diseñar la arquitectura definitiva** antes de cerrar los procesos y reglas de negocio.
12. **No comenzar a programar** sin validar alcance y MVP (`P0`).
13. **Mantener registro vivo** de decisiones tomadas y preguntas pendientes (`P-XXX`).
14. **Permitir cambios de opinión** sin perder el contexto acumulado.
15. **Investigar soluciones existentes** cuando el mercado o la competencia lo requiera.

---

## 3. Flujo Operativo de `/f0-inicial`

1. **Escucha inicial:** recibir la idea del usuario (sin juzgar forma ni orden) y extraer un resumen en 3 líneas separando `CONFIRMADO` vs `HIPÓTESIS`.
2. **Ciclo adaptativo (Fases 1 → 9 + 12 dimensiones):**
   - Consultar [`references/9-fases-y-12-dimensiones.md`](references/9-fases-y-12-dimensiones.md) para elegir **solo las 1–3 preguntas de mayor impacto** que aún tengan vacíos.
   - Ir registrando respuestas, decisiones, contradicciones y preguntas abiertas en `docs/discovery/00-madurez-y-decisiones.md` a medida que se cierran bloques.
3. **Indicador de Madurez (evidencia validada, no solo preguntas respondidas):**

| Dimensión | Qué mide | Criterio para cerrar (`100%`) |
| :--- | :--- | :--- |
| **Visión y problema** | Idea, raíz, impacto, KPIs | Problem Statement y objetivo validados |
| **Usuarios y actores** | Perfiles, entorno, permisos | Actores primarios/secundarios y RBAC base |
| **Procesos de negocio** | Flujos, pasos, excepciones | Flujos clave (BPMN) y caminos infelices |
| **Requisitos (RF / RNF)** | Capacidades y calidad | Lista priorizada `P0–P3` sin ambigüedades |
| **Reglas de negocio** | Límites, concurrencia, legal | Validaciones, anulaciones y auditoría |
| **Viabilidad** | Presupuesto, plazo, modelo | Alcance MVP compatible con tiempo/costo |
| **Arquitectura** | Restricciones técnicas | Solo se cierra **después** de procesos y reglas |

4. **Generación del Expediente de Producto (`docs/discovery/`):** al alcanzar madurez suficiente o cuando el usuario pida cerrar `Fase 0`, generar los **14 artefactos**:

| # | Archivo | Contenido | Puente directo hacia DDS / Toolkit |
| :---: | :--- | :--- | :--- |
| **00** | `00-madurez-y-decisiones.md` | Tabla de madurez, hechos/hipótesis, decisiones y `P-XXX` | Gate `G0` (`F0-GAT-01`) |
| **01** | `01-vision.md` | Qué, para quién, por qué y objetivo clave | `/spec-conops` |
| **02** | `02-problema.md` | Problem Statement, impacto, frecuencia, alternativas | `/spec-brs` |
| **03** | `03-investigacion.md` | Mercado, competencia y brechas | Rama `F1` (`op - softwares` / `op - papers`) |
| **04** | `04-usuarios.md` | Actores, capacidades, entorno y RBAC preliminar | `/spec-strs` + `RL` |
| **05** | `05-procesos.md` | Flujos BPMN (Mermaid), pasos y excepciones | `/spec-opscon` + `CU` |
| **06** | `06-requisitos.md` | `RF` y `RNF` preliminares priorizados (`P0–P3`) | `/spec-srs` + `/generador-requerimientos-csv` |
| **07** | `07-reglas.md` | Reglas, límites, concurrencia, estados y auditoría | `RF` + `/backend-architect` |
| **08** | `08-datos.md` | Entidades, relaciones, retención y confidencialidad | `/db-guardian` |
| **09** | `09-ux-ui.md` | Pantallas clave, navegación y fricciones de uso | `/screen-spec-architect` |
| **10** | `10-arquitectura.md` | Propuesta técnica y cloud justificada por procesos | `/infra-as-is-to-be` |
| **11** | `11-seguridad.md` | Datos sensibles, permisos, normativa y riesgos | `/appsec-engineering` |
| **12** | `12-mvp.md` | Alcance exacto de v1, exclusiones y criterios de éxito | Baseline `DDS` |
| **13** | `13-roadmap.md` | Fases `P0 → P3` y dependencias | `/crear-plan-maestro` |
| **14** | `14-viabilidad.md` | Presupuesto, plazo, modelo de negocio y riesgos | `/spec-brs` |

5. **Handoff explícito:** al entregar el expediente, indicar qué etiquetas de [fase-0-etiquetas.md](../../../docs/plan-de-sistema/fase-0-etiquetas.md) quedan cubiertas y cuál es el siguiente paso sugerido (ej. lanzar ramas paralelas de investigación `F1`, `/crear-plan-maestro`, `/spec-brs`, o revisar/etiquetar un diagrama con `/diagram-reviewer`).

---

## 4. Contrato Entrada → Salida y Mecanismos Anti-Alucinación (DDS)

| Dimensión | Especificación |
| :--- | :--- |
| **Entrada** | Idea libre o plan preliminar del usuario (lenguaje natural, notas o borrador) |
| **Salidas narrativas** | `docs/discovery/00-madurez-y-decisiones.md` + `01-vision.md` … `14-viabilidad.md` |
| **Salidas estructuradas** | `docs/discovery/discovery-state.yaml` (madurez, hechos/hipótesis y `P-XXX`), `docs/discovery/requisitos-preliminares.csv` (para volumen `P0–P3`), `docs/discovery/fuentes-externas/` *(actas, organigrama, padrón cuando existan — o `P-XXX` si faltan)* y `docs/discovery/handoff.yaml` |
| **Handoff** | Alimenta **`/dds-dag-bootstrap`** (`Oleada 0 + Filtro A0`) y **`/f0-investigacion-evidencia`** (`F0-SUB-02`) |

### Reglas Normativas (RFC 2119)
- **R-01 DEBE:** etiquetar cada dato en `CONFIRMADO`, `HIPÓTESIS` o `RECOMENDACIÓN` y sincronizarlo en `discovery-state.yaml`.
- **R-02 NO DEBE:** diseñar arquitectura definitiva ni inventar requisitos sin validación del usuario.

### Tabla de Ambigüedad Cero
| Dato faltante | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Actor / rol sin permisos | Asumir permisos completos | Registrar en `P-XXX` y preguntar antes de cerrar Fase 3 |
| Volumen o presupuesto | Inventar métricas/costos | Marcar `HIPÓTESIS` en `discovery-state.yaml` |
| Regla de error o concurrencia | Asumir "se guarda normal" | Preguntar camino infeliz explícito en Fase 4/6 |

### Ejemplos (Caso A / B / C)
- **Caso A (Válido):** usuario describe problema real con actores claros → se registra `CONFIRMADO` y avanza la madurez.
- **Caso B (Borde):** usuario no sabe definir presupuesto ni integraciones → se marca `[POR DEFINIR]` en `P-XXX` sin bloquear el resto del expediente.
- **Caso C (Inválido):** agente propone stack y tablas antes de entender procesos → rompe **`R-02`**, detener y volver a Fase 4/6.

### Checklist Binario
- [ ] `CHK-01`: Se usó apertura exploratoria y 1–3 preguntas por turno.
- [ ] `CHK-02`: `docs/discovery/discovery-state.yaml`, `requisitos-preliminares.csv` y `handoff.yaml` generados junto a los `.md`.
- [ ] `CHK-03`: Cero requisitos inventados sin confirmación explícita.
