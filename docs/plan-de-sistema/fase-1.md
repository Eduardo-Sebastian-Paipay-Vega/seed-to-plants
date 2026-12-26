# Fase 1 — Preparación de la Ejecución del Dominio (`Go-First` DDS)

> **Flujo:** **Flujo BSEG** (Etapa `Fase 1`: Arquitectura `FAS-002` `L2_EXTRACTION_READY` + `Go-First`)  
> **Estado:** 🟢 Arquitectura y contratos listos (sin instancia de proyecto aún)  
> **Índice:** [README — PLAN DE SISTEMA](README.md)  
> **Fase previa:** [Fase 0 — Dominio del Dominio (`AUDITORIA_COMPLETA_FASE_0.md`)](AUDITORIA_COMPLETA_FASE_0.md)  
> **Skill ejecutable:** [`/f1-preparacion-ejecucion`](../../.claude/skills/f1-preparacion-ejecucion/SKILL.md)  
> **Regla arquitectónica obligatoria:** [`FAS-002` — Monolito Modular Hexagonal Nivel 2 Extraction-Ready](regla-arquitectura-fas-002.md) · Auditor: [`/go-hexagonal-auditor`](../../.claude/skills/go-hexagonal-auditor/SKILL.md)

> **Mandato central de `Fase 1`:** toda la fase está enfocada exclusivamente en **dos pilares obligatorios**, proyectando todo sistema a crecer en el futuro sin reescrituras:  
> 1. **Enfoque arquitectónico único (`First Go` + `FAS-002` `Nivel 2 Extraction-Ready`)** — todo artefacto documental (`F1-ART-01..F1-ART-10`) y cada módulo que se cree **DEBE** diseñarse bajo **reglas hexagonales estrictas** (`public/`, `domain/`, `application/{commands,queries,ports}`, `adapters/{inbound,outbound}`, `db_schema != "public"`, `context.Context`, Outbox, `tests/arch/`, DAG acíclico) listo para evolución futura a `L3_MICROSERVICE`.  
> 2. **Auditoría de skills y artefactos DDS** — toda skill, subagente y artefacto de `Fase 1` debe superar [`/dds-skill-auditor`](../../.claude/skills/dds-skill-auditor/SKILL.md) (calidad de artefactos y formatos formales) y [`/go-hexagonal-auditor`](../../.claude/skills/go-hexagonal-auditor/SKILL.md) (cumplimiento `FAS-002`).

---

## 1. Propósito y Transición (`Fase 0 → Fase 1 → First Go`)

- **`Fase 0` (Dominio del dominio):** qué necesita el sistema, quién lo usa, reglas, exclusiones y baseline DDS (`/dds-baseline-f0/`).
- **`Fase 1` (Preparación de la ejecución):** convierte `Fase 0` en el **MAPA MAESTRO DE EJECUCIÓN DEL BACKEND** (`F1-ART-01`..`F1-ART-10`) para que la implementación posterior sea determinista y sin reinterpretación de requisitos.
- **`First Go` (Implementación controlada):** ejecución del núcleo Go en orden DAG estricto, con contratos explícitos y ADRs para cualquier satélite Python o Rust.

---

## 2. Principio Arquitectónico: `Go-First` con Especialización Políglota

| Lenguaje | Rol | Criterio obligatorio de asignación | Prohibiciones |
| :---: | :--- | :--- | :--- |
| **`Go`** *(default)* | Núcleo principal | Lógica de negocio, orquestación, APIs, persistencia, estados, eventos y control del sistema | — |
| **`Python`** *(satélite)* | Cognitivo / IA | Necesidad real y demostrada de IA, ML, RAG, NLP o librerías científicas sin equivalente maduro en Go | NO posee estados maestros, lógica de negocio ni persistencia principal |
| **`Rust`** *(satélite)* | Crítico / Alto rendimiento | Necesidad demostrada de seguridad crítica, aislamiento estricto o cuello de botella medible de CPU/memoria | NO posee orquestación de dominio ni CRUD de negocio |

**Reglas inquebrantables:**
1. Go es el lenguaje predeterminado; toda funcionalidad nace en el núcleo Go.
2. Todo componente satélite (`Python` o `Rust`) exige **`ADR`** (`F1-ART-08`) + **contrato explícito** (`F1-ART-06`).
3. Prohibido compartir memoria directamente entre lenguajes en etapas iniciales.
4. Prohibido diseñar microservicios prematuros sin justificación arquitectónica (partir de monolito modular Go).
5. **Cumplimiento automático `FAS-002`:** todo módulo diseñado en `F1-ART-04` y `F1-ART-06` **DEBE** adoptar la estructura `Nivel 2 Extraction-Ready` (`public/`, `domain/`, `application/{commands,queries,ports}`, `adapters/{inbound,outbound}`, `db_schema != "public"`, `context.Context`, `Outbox`, `tests/arch/`) y aprobar [`/go-hexagonal-auditor`](../../.claude/skills/go-hexagonal-auditor/SKILL.md) en `F1-G3` y `F1-G5`.

---

## 3. Flujo Controlado de Etapas y Gates (`F1-G0` .. `F1-G5`)

```mermaid
flowchart LR
    F0["/dds-baseline-f0/<br/>(Fase 0)"] --> G0["F1-G0: Auditoría Fase 0<br/>e Inventario (F1-ART-01)"]
    G0 --> G1["F1-G1: Descomposición<br/>Funcional (F1-ART-02)"]
    G1 --> G2["F1-G2: Discriminación<br/>Go/Python/Rust + ADRs<br/>(F1-ART-03, F1-ART-08)"]
    G2 --> G3["F1-G3: Módulos, Contratos<br/>y Datos/Estados<br/>(F1-ART-04, 06, 07)"]
    G3 --> G4["F1-G4: Mapas de Ejecución<br/>y Orden First Go (DAG)<br/>(F1-ART-05, F1-ART-09)"]
    G4 --> G5["F1-G5: Pruebas, Aceptación<br/>y Auditoría Final<br/>(F1-ART-10)"]
    G5 --> FG(["Autorización → First Go"])
```

---

## 4. Entregables Obligatorios (`F1-ART-01` .. `F1-ART-10`)

| ID | Artefacto | Formato recomendado | Propósito | Gate |
| :---: | :--- | :--- | :--- | :---: |
| **`F1-ART-01`** | Inventario maestro de funcionalidades | `CSV` + `MD` | Inventariar 100% de funcionalidades conocidas trazadas a `Fase 0` | `F1-G0` |
| **`F1-ART-02`** | Catálogo de funciones y subfunciones | `YAML` + `CSV` | Descomponer cada funcionalidad en operaciones, funciones, subfunciones, reglas, validaciones, E/S y eventos | `F1-G1` |
| **`F1-ART-03`** | Matriz de discriminación de lenguajes | `CSV` | Justificar `Go`, `Python` o `Rust` por función (`adr_ref` obligatorio para satélites) | `F1-G2` |
| **`F1-ART-04`** | Mapa maestro de módulos | `MD` + `Mermaid` | Límites, responsabilidades y dependencias del monolito modular | `F1-G3` |
| **`F1-ART-05`** | Mapa de ejecución funcional | `MD` + `Mermaid` | Flujos de ejecución en 10 pasos (entrada → módulo → funciones → secuencia → validaciones → IPC → persistencia → salida → errores → fin) | `F1-G4` |
| **`F1-ART-06`** | Contratos e interfaces | `YAML` / `OpenAPI` / `JSON Schema` | Fronteras internas y entre Go ↔ Python / Rust | `F1-G3` |
| **`F1-ART-07`** | Modelo de datos y estados | `SQL DDL` / `YAML` + `erDiagram` | Entidades, persistencia y máquinas de estado finitas | `F1-G3` |
| **`F1-ART-08`** | Registro de decisiones arquitectónicas | `MD` (`ADR-XXX`) | Justificaciones de arquitectura y de cada satélite Python/Rust | `F1-G2` |
| **`F1-ART-09`** | Plan de implementación `First Go` | `YAML` + `CSV` | Secuencia DAG sin ciclos, base fundacional, dependencias y entregas | `F1-G4` |
| **`F1-ART-10`** | Matriz de pruebas y aceptación | `CSV` + `MD` (`Gherkin`) | Estrategia de verificación y DoD por componente | `F1-G5` |

---

## 5. Restricciones Estrictas de `Fase 1`

- **NO** escribir código de producción ni inicializar proyectos Go/Rust/Python.
- **NO** inventar funcionalidades sin fundamento en `Fase 0`.
- **NO** asumir que una funcionalidad equivale a un único endpoint (`1 RF != 1 endpoint`).
- **NO** asignar Python o Rust sin justificación técnica + `ADR` + contrato explícito.
- **NO** diseñar microservicios por anticipado sin justificación real.
- Todo vacío o incertidumbre se registra como decisión pendiente (`DEC-F1-XXX`), nunca como suposición silenciosa.
