---
name: pt
description: Orquestador Autónomo de Ingeniería con Loop de Auto-Revisión (`#auto`/`#loop`), Traductor Táctico de Prompts (12 parámetros), Enrutador de Skills y Generador Rápido de Planes SDD (Spec Kit / OpenSpec) sin alucinaciones. Convierte cualquier instrucción breve (`/pt <lo que quiero>`) en ejecución autónoma auto-auditada con `autopilot pt gate --strict` (Backend + AppSec + QA + Anti-Mock) y Circuit Breaker seguro.
---

# ⚡ `/pt` — Orquestador Autónomo con Loop de Auto-Revisión & Prompt Router

> **Sí, `/pt` ES el Orquestador Maestro del toolkit.** No solo traduce prompts ni elige skills: en modo **`#auto` / `#loop`** opera de forma autónoma en un **bucle cerrado de ejecución y auto-revisión mecánica** (`Plan → Execute → Self-Review Gate → Self-Fix → Verify → Next Task`) usando `autopilot pt gate --strict` y un **Circuit Breaker** que detiene el bucle ante fallos repetidos o acciones irreversibles.

---

## 1. Activación y 5 Modos de Operación

| Invocación | Modo | Qué hace |
| :--- | :--- | :--- |
| `/pt #auto <objetivo>` *(o `#loop`)* | **Orquestador Autónomo en Bucle** | Escanea el repo, genera `spec/proposal + tasks.md`, ejecuta tarea por tarea con las skills Core exactas, corre `autopilot pt gate --strict` + tests reales tras cada iteración, **se auto-corrige si falla** y solo cierra cuando todo pasa en verde. |
| `/pt <tarea>` | **`#ejecutar`** *(default guiado)* | Contexto real + cadena mínima de skills + plan `Explore → Plan → Code → Verify → Commit` listo para ejecutar con confirmación paso a paso. |
| `/pt #plan <feature o cambio>` | **`#plan`** *(SDD rápido)* | Detecta **Greenfield** (`external/spec-kit/templates/`) o **Brownfield** (`external/openspec/schemas/spec-driven/templates/`) y genera `spec/proposal + plan + tasks.md` verificables. |
| `/pt #skill <capacidad>` | **`#skill`** *(Fábrica Anti-Chatarra)* | Audita las skills existentes para evitar solapamientos; si realmente es nueva, diseña su arquitectura completa para `verify-toolkit.mjs` y `autopilot.mjs`. |
| `/pt #prompt <tarea>` | **`#prompt`** *(Exportable)* | Empaqueta un prompt profesional de **12 parámetros** listo para copiar y pegar en Claude Code, Codex, Cursor o Antigravity. |

---

## 2. Protocolo del Loop Autónomo con Auto-Revisión (`#auto` / `#loop`)

Cuando el usuario invoca `/pt #auto <objetivo>`:

1. **Fase 0 · Contexto Real (Cero Alucinaciones):**
   ```bash
   autopilot pt contexto --json
   autopilot pt loop init --goal "<objetivo>" --max 5
   ```
   Si es un repo ajeno sin `PROJECT_PLAYBOOK.md`, ejecuta primero `/repo-playbook`. Si falta `toolkit.config.json`, ejecuta `/iniciar-toolkit`.
2. **Fase 1 · Plan SDD Verificable:**
   Genera `spec.md` / `proposal.md` + `tasks.md` usando las plantillas read-only de `external/spec-kit` (Greenfield) o `external/openspec` (Brownfield).
3. **Fase 2 · Bucle Cerrado de Ejecución y Auto-Revisión (Iteración `1..N`):**
   - **Pick & Execute:** Toma la siguiente tarea pendiente en `tasks.md` y delega/aplica la skill Core exacta (`/routes-architect`, `/db-guardian`, `/backend-architect`, `/screen-builder-sdd`, `/busqueda`, `/cl-flare`, etc.).
   - **Self-Review Gate (Compuerta Mecánica Obligatoria):** Ejecuta el auditor unificado del toolkit + los tests reales del proyecto:
     ```bash
     autopilot pt gate --strict --json
     ```
     Este comando ejecuta automáticamente en una sola pasada:
     1. `/backend-architect` (`BE-001..BE-008`)
     2. `/appsec-engineering` (`SEC-001..SEC-010`)
     3. `/engineering-qa` (`QA-001..QA-006`)
     4. `/mock-free-audit` (cero mocks)
   - **Auto-Decisión del Loop:**
     - **Si `PASS` (0 CRITICAL/HIGH + tests verdes):** registra `autopilot pt loop step --status PASS --note "<tarea>"`, marca `[x]` en `tasks.md` y avanza a la siguiente tarea.
     - **Si `FAIL`:** registra `autopilot pt loop step --status FAIL --note "<reglas>"`, lee el arreglo `blockers[]` exacto, **se auto-corrige** en la siguiente iteración y vuelve a ejecutar `autopilot pt gate --strict`.
4. **Fase 3 · Cierre Gobernado:**
   Cuando todas las tareas de `tasks.md` están en `[x]` y el gate final devuelve `PASS`, ejecuta `autopilot pt loop finish`, prepara el registro en `/change-governance` (`CHG-XXXX`) y actualiza docs con `/actualizar-contexto`.

---

## 3. Circuit Breaker y Reglas de Seguridad del Loop (Inquebrantables)

1. **Límite de iteraciones y fallos repetidos:** `pt-cli.mjs loop` activa automáticamente el **Circuit Breaker (`HALTED`)** si ocurre el **3.er fallo consecutivo** o si se alcanza `--max` (default `5`) en estado `FAIL`. En ese punto el agente **DEBE detenerse** y escalar al usuario con el diagnóstico exacto.
2. **Prohibido auto-aprobar acciones irreversibles:** Nunca ejecutar `git push`, `DROP TABLE`, borrado masivo o despliegues a producción dentro del loop autónomo sin autorización explícita del usuario.
3. **Cero skills/archivos inventados:** Solo citar skills presentes en `autopilot pt contexto` y archivos `CONFIRMADO` en disco.
4. **Guardrail Anti-Chatarra en `#skill`:** Si la capacidad solicitada ya está cubierta ≥60% por una skill Core existente, proponer extenderla en vez de crear ruido.

---

## 4. Comandos CLI (`autopilot pt`)

```bash
autopilot pt contexto [--json]                    # Escanea proyecto, 67 skills reales y plantillas SDD
autopilot pt plantillas                           # Lista plantillas oficiales read-only de spec-kit y openspec
autopilot pt verificar <archivo.md> [--strict]    # Audita 12 parámetros y bloquea skills inventadas
autopilot pt gate [--strict] [--json]             # Auto-revisión unificada (Backend + AppSec + QA + Anti-Mock)
autopilot pt loop <init|status|step|finish>       # Estado persistente (docs/pt/loop-state.json) y Circuit Breaker
```

Consulta los 12 parámetros de ingeniería y puentes SDD en `references/prompt-12-params-and-sdd.md`.

---

## 5. Sincronización con el Ciclo Normativo ISO 29148 / 15288 (`autopilot ciclo`)

Cuando orquestes proyectos medianos o empresariales, encadena las **6 skills documentales Core** respetando las **3 velocidades** y las **3 reglas operativas**:
1. **Horizontes y Skills Gestionadas por `/pt`:**
   - **E1 · Ciclo Macro (`BRS + ConOps`):** `/spec-conops` (`01-ConOps.md`) + `/spec-brs` (`01-BRS.md`) → `autopilot ciclo validar-doc conops` y `brs`.
   - **E2 · Ciclo Meso (`OpsCon + StRS`):** `/spec-opscon` (`02-OpsCon.md`) + `/spec-strs` (`02-StRS.md`) + `/generador-requerimientos-csv` → `autopilot ciclo validar-doc opscon` y `strs`.
   - **E3 · Sistema Integrado (`SyRS` condicional):** `/spec-syrs` (`03-SyRS.md`) + `/infra-as-is-to-be` si hay HW/IoT/Edge/redes híbridas (`--con-syrs`); consolidado en `04-SRS.md` si es software puro.
   - **E4 · Software y Calidad (`SRS + ISO 25010`):** `/spec-srs` (`04-SRS.md`) → contratos (`/routes-architect`, `/db-guardian`, `/design-tokens-source`, `/screen-designer-sdd`) → `autopilot ciclo validar-doc srs`.
   - **E5–E6 · Inspección, Línea Base y Construcción:** `autopilot ciclo validar-doc todos --strict` + `autopilot ciclo auditar --strict` → `autopilot ciclo congelar --version <INC>` → construcción y `autopilot pt gate --strict` (incluye verificación ISO automática si existe `05-RTM.json`).
2. **Regla 1 (Derivación descendente):** no generar un `RF` en el `SRS` si no existe su escenario en `OpsCon` o necesidad en `StRS` (`autopilot ciclo auditar --strict`).
3. **Regla 2 (Actualización ascendente):** ante cambios técnicos que alteren reglas o flujos, ejecuta `autopilot ciclo impacto <ID>` y actualiza primero `OpsCon`/`StRS`, luego `SRS`, luego `RTM` y re-congela con `autopilot ciclo congelar`.
4. **Regla 3 (Detalle progresivo):** detalla de forma granular solo el incremento `ACTIVO` (deja el resto como `DIFERIDO`).
5. **Regla 4 (Presupuesto de Contexto por Turno · `4,000–9,000` tokens):** nunca cargues un SRS monolítico. Antes de programar una tarea en `#auto` o `#ejecutar`, ejecuta `autopilot ciclo paquete --rf RF-XXX --json` e inyecta solo `glossary.json` + `scope-constraints.json` + `rnf-iso25010.json` + el escenario `ESC-XXX.md` y las `1..3` fichas `RF-XXX.md` + `RF-XXX.feature` afectadas.
