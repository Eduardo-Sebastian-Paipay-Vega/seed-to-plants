---
name: spec-syrs
description: Especificación de Requisitos del Sistema Integrado (SyRS) bajo ISO/IEC/IEEE 29148:2018, ISO 15288:2023 e INCOSE. Cubre sistemas sociotécnicos (SW + HW + Comms + Instalaciones + Factor Humano) con Matriz RTVM (I/A/D/T) y regla de tailoring en software puro.
---

# `spec-syrs` — Especificación del Sistema Integrado (`03-SyRS.md` · Etapa `E3` · Ciclo `MACRO`)

## 1. Propósito y Regla de *Tailoring* (Cuándo Usar vs Consolidar)
Genera y valida `docs/requisitos/03-SyRS.md` bajo **ISO/IEC/IEEE 29148:2018**, **ISO/IEC/IEEE 15288:2023** e **INCOSE GtWR (EARS)**.
- **Activar `03-SyRS.md` (`autopilot ciclo iniciar --con-syrs`, `syrsConsolidated: false`):** Cuando el sistema incluye **Hardware, IoT/Edge, redes dedicadas, múltiples subsistemas, instalaciones físicas o integración sociotécnica compleja**. Conecta directamente con `/infra-as-is-to-be` y `/cl-flare`.
- **Consolidar en `04-SRS.md` (`syrsConsolidated: true`):** En aplicaciones de **software puro** (web, SaaS, móvil estándar sin hardware propio).

## 2. Taxonomía de Requisitos del Sistema y Matriz RTVM
- `SYS-FUNC-XXX`: Capacidades funcionales del sistema como un todo.
- `SYS-INT-XXX`: Interfaces Externas / ICD (`UI/HMI`, `Hardware`, `Software/APIs`, `Comunicaciones`).
- `SYS-PERF-XXX`: Desempeño global end-to-end (latencia, throughput, concurrencia).
- `SYS-HUM-XXX`: Factor humano, ergonomía, *Ilities* & RAM (`MTBF`, `MTTR`, Disponibilidad $A_o$), *Safety* (`SIL`) y *Security*.
- `SYS-ENV-XXX`: Instalaciones físicas, condiciones ambientales (temperatura, IP66, EMC) y restricciones.
- **RTVM (Requirements Traceability & Verification Matrix):** Todo `SYS-*` enlaza hacia atrás a `STRS-XX` y declara un método formal de verificación:
  - **`I`** = Inspección · **`A`** = Análisis · **`D`** = Demostración · **`T`** = Prueba (*Test*).

## 3. Procedimiento de Ejecución
1. **Paso 0 · Evaluar Tailoring:** Confirma si el proyecto requiere `03-SyRS.md` separado (`--con-syrs`) o si se consolida en `04-SRS.md`.
2. **Paso 1 · Frontera del Sistema (`System Boundary`, Secciones 3.1–3.2):** Dibuja el diagrama Mermaid de fronteras (`SoS`), modos operativos y perfiles.
3. **Paso 2 · Especificación por Categoría (Sección 3.3):** Redacta requisitos `SYS-FUNC/INT/PERF/HUM/ENV-XXX` en sintaxis **EARS** con métricas verificables.
4. **Paso 3 · Matriz RTVM (`I | A | D | T`, Sección 3.4):** Vincula cada `SYS-*` con `STRS-XX`, su destino (`SRS`/HW/Infra) y su método `I|A|D|T`.
5. **Paso 4 · Validación Mecánica:** Ejecuta:
   ```bash
   autopilot ciclo validar-doc syrs --strict
   ```

## 4. Artefactos Ejecutables para IA, Script de Creación y Presupuesto de Tokens
Además de `docs/requisitos/03-SyRS.md`, cuando el sistema requiere SyRS genera en `docs/requirements/03-system-software/`:
- **`syrs.md`** (YAML frontmatter + frontera + RTVM) + **`system-interfaces.yaml`** (protocolos, puertos, TLS, `max_latency_p95_ms`, `rate_limit_rpm` y `verification_method`).
- **Presupuesto de Tokens:** `~2,000–4,500` tokens conjuntos (techo estricto `4,500`).
- **Creación ejecutable:** Usa `scripts/create-syrs.mjs` o `autopilot ciclo crear syrs`.

## 5. Guardrails Inquebrantables
- Ningún `SYS-*` puede quedar sin enlace a `STRS-XX` ni sin método de verificación `I | A | D | T`.
- Consulta la plantilla completa `03-SyRS.md`, ICDs y RTVM en `references/syrs-rtvm-template.md`.
