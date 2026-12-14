---
name: repo-playbook
description: Estándar primordial de reconocimiento técnico, documentación arquitectónica y gobernanza para repositorios ajenos, heredados o existentes (Software Repository Engineering Playbook) orientado a aplicar Vibe Coding / SDD de forma 100% segura. Genera y valida la arquitectura documental en 3 niveles (`PROJECT_PLAYBOOK.md` con los 20 bloques y etiquetas CONFIRMADO/INFERIDO/PENDIENTE, `AGENTS.md` con reglas operativas, zonas protegidas y contrato de modificación, y `docs/engineering/` con línea base `baseline.json`, diagramas y ADRs) siguiendo el flujo `F0–F7` en solo lectura antes de cualquier cambio de código. Incluye `scripts/playbook-cli.mjs` (`seed playbook`) y se complementa con `/iniciar-toolkit`, `/routes-architect`, `/db-guardian`, `/design-tokens-source` y `/change-governance`. Úsala siempre al ingresar a un proyecto ajeno o antes de hacer modificaciones seguras en un repositorio existente.
---

# `/repo-playbook` — Software Repository Engineering Playbook & Safe Vibe-Coding Onboarding

Construye la **documentación primordial** de cualquier repositorio existente o ajeno para que cualquier desarrollador o agente de IA pueda **comprender la arquitectura real, fijar la línea base, delimitar zonas protegidas y ejecutar modificaciones (Vibe Coding / SDD) sin romper nada**.

> [!IMPORTANT]
> **Principio rector:** **Primero comprender. Después diseñar. Luego implementar. Finalmente validar.**
> - **Separación estricta entre auditoría e implementación:** el reconocimiento `F0–F7` es **solo lectura sobre el código fuente** — nunca refactorizar automáticamente mientras se audita.
> - **Convenciones de evidencia obligatorias:** toda afirmación arquitectónica debe etiquetarse como **`CONFIRMADO`** (evidencia directa en archivo/línea), **`INFERIDO`**, **`NO IDENTIFICADO`**, **`PENDIENTE`** o **`OBSOLETO`**. Prohibido presentar suposiciones o el `README.md` como arquitectura confirmada sin verificar el código.
> - **Sin credenciales reales:** jamás pegar tokens, contraseñas ni claves en el Playbook ni en `AGENTS.md`.
>
> Referencias (*progressive disclosure*):
> - `references/playbook-20-blocks-and-workflow.md` — Los 20 bloques de `PROJECT_PLAYBOOK.md`, Flujo de Modificación Fases 0–9, Matriz de Permisos, 5 elementos clave de Vibe Coding Seguro y mapa documental.
> - `templates/ADR-template.md` — Plantilla estándar para `docs/engineering/adr/ADR-XXX.md`.
> - `scripts/playbook-cli.mjs` — CLI sin dependencias (`scan`, `init`, `verify` | `escanear`, `iniciar`, `verificar`).

---

## 1. Arquitectura Documental de 3 Niveles (Complementaria)

| Nivel | Archivo / Carpeta | Pregunta que responde |
| :---: | :--- | :--- |
| **Nivel 1** | **`PROJECT_PLAYBOOK.md`** *(raíz)* | **¿Cómo está construido y cómo funciona realmente el sistema?** (20 bloques, stack real, capas, módulos, flujos, BD, API, UI, seguridad, deuda técnica `DT-XXX` y preguntas `P-XXX`). |
| **Nivel 2** | **`AGENTS.md`** *(raíz)* | **¿Qué reglas obligatorias debo cumplir al programar aquí?** (Contrato de modificación, zonas protegidas, comandos verificados, línea base y flujo de autorización para Vibe Coding seguro). |
| **Nivel 2+** | **`docs/engineering/`** | **Evidencia detallada:** `baseline.json` (línea base preexistente), `adr/ADR-XXX.md`, `diagrams/*.mmd` y (en repos grandes con `--full`) módulos `01..15`. |

**Complemento natural con el resto del toolkit (cero duplicación):**
- Si existen, `PROJECT_PLAYBOOK.md` y `AGENTS.md` enlazan directamente a `toolkit.config.json` (`/iniciar-toolkit`), `docs/arquitectura/CATALOGO_RUTAS.md` (`/routes-architect`), `docs/bd/DICCIONARIO_BD.md` (`/db-guardian`), `docs/diseno/DESIGN_TOKENS.md` (`/design-tokens-source`), `docs/seo/SEO_REPORT.md` (`/busqueda`) y `docs/CHANGELOG_INTERNO.md` (`/change-governance`).

---

## 2. Repository Discovery Workflow (`F0`–`F7`)

| Fase | Naturaleza | Qué ejecuta el agente |
| :---: | :---: | :--- |
| **F0** | Solo lectura | Ejecuta `seed playbook escanear --json`: rama, commit, `git status`, manifiestos reales, scripts y documentación existente. |
| **F1** | Solo lectura | Mapea directorios, módulos, archivos críticos, dependencias fijadas y puntos de entrada reales. |
| **F2** | Solo lectura | Identifica patrón arquitectónico **real** (no solo el del README), capas, dirección de dependencias y límites de módulos. |
| **F3** | Solo lectura | Examina BD, modelos/migraciones, propiedad de tablas y relaciones (apoyándose en `/db-guardian` o `/support-db`). |
| **F4** | Solo lectura | Reconstruye flujos reales E2E (UI → servicio → middleware → controlador → lógica → persistencia → respuesta) y flujos críticos (auth, escritura, documentos, integraciones). |
| **F5** | Generación documental | Ejecuta `seed playbook iniciar` (o `--full` en repos grandes) y completa con evidencia real `PROJECT_PLAYBOOK.md`, `AGENTS.md`, `docs/engineering/baseline.json` y ADRs iniciales. |
| **F6** | Validación documental | Ejecuta `seed playbook verificar --strict`: contrasta cada sección contra el código, separa `CONFIRMADO` / `INFERIDO` / `PENDIENTE` y comprueba cero secretos expuestos. |
| **F7** | Preparación para desarrollo | Registra la **línea base de pruebas/compilación** (errores preexistentes vs nuevos) y entrega el Playbook + `AGENTS.md` listos para Vibe Coding controlado. |

---

## 3. Los 5 Pilares de Vibe Coding Seguro (Obligatorios en `AGENTS.md`)

1. **Mapa de Impacto antes de editar:** Frontend + Backend + BD + Dependencias transversales extraídas del código real.
2. **Contrato de Modificación:** qué archivos puede editar el agente, cuáles solo consultar, qué contratos respetar y qué pruebas correr.
3. **Línea Base (`docs/engineering/baseline.json`):** foto de errores/tests/lint preexistentes para distinguirlos de regresiones nuevas.
4. **Trazabilidad E2E:** `Requerimiento → Módulo → Archivos → Implementación → Pruebas → Evidencias` (vinculado a `/change-governance` en cambios `C2–C4`).
5. **Autorización Explícita:** nunca cambiar arquitectura, esquema de BD, dependencias, seguridad ni hacer commit/push/despliegue sin aprobación.

---

## 4. Comandos CLI Rápidos

```bash
seed playbook escanear --json       # F0–F1 solo lectura: Git, stack, manifiestos, scripts y directorios reales
seed playbook iniciar               # Genera PROJECT_PLAYBOOK.md, AGENTS.md, docs/engineering/baseline.json y ADR-001
seed playbook iniciar --full        # Además genera el árbol modular docs/engineering/01..15 para repos grandes
seed playbook verificar --strict    # Valida los 3 niveles, etiquetas de evidencia, zonas protegidas y cero secretos
```
