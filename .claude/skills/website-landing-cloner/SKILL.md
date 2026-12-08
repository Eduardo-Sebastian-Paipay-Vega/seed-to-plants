---
name: website-landing-cloner
description: Motor de ingeniería inversa, reconstrucción fiel y validación visual/funcional de landing pages usando Chrome DevTools MCP (DOM, CSS computado, Network, Console, Lighthouse, trazas) y Playwright MCP (capturas en 5 resoluciones, interacciones, responsive y E2E). Opera en 8 fases con Punto de Autorización obligatorio tras Fase 4, genera 13 entregables en `docs/landing-clone/` y evalúa fidelidad 0–100 mediante `autopilot clonar`.
---

# 🧬 `/website-landing-cloner` — Website Landing Reverse Engineering & Cloning Engine

> **Principio rector:** Primero comprender, después documentar, luego solicitar autorización, después implementar en el stack real del repositorio destino y finalmente validar visual, funcional y técnicamente con evidencia real.

---

## 1. Nuevos Comandos del Motor (Sin Colisión con `landing-*`)

| Submodo en Chat | Comando CLI (`autopilot clonar`) | Fases | Responsabilidad |
| :--- | :--- | :---: | :--- |
| `/website-landing-cloner #auditar <url>` | `autopilot clonar iniciar` | `0–1` | Audita el repo destino (`PROJECT_AUDIT.md`) y la URL de referencia (`REFERENCE_AUDIT.md`, `SECTION_INVENTORY.md`, `INTERACTIONS.md`, `RESPONSIVE_ANALYSIS.md`). |
| `/website-landing-cloner #extraer` | `autopilot clonar estado` | `2–3` | Extrae tokens (`DESIGN.md`, `TOKENS.json`), componentes (`COMPONENTS.md`) e inventario de assets (`ASSETS.md`). |
| `/website-landing-cloner #planificar` | `autopilot clonar autorizar` | `4` | Genera `IMPLEMENTATION_PLAN.md` y **se detiene en el Punto de Autorización 1** antes de tocar código. |
| `/website-landing-cloner #reconstruir` | — | `5` | Reconstruye Header, Hero, secciones, Footer, animaciones (`prefers-reduced-motion`) y responsive en el stack real del repo. |
| `/website-landing-cloner #validar` | `autopilot clonar verificar --strict` | `6–7` | Ejecuta Playwright en 5 viewports (`QA_REPORT.md`) + Chrome DevTools/Lighthouse (`PERFORMANCE_REPORT.md`). |
| `/website-landing-cloner #comparar` | `autopilot clonar verificar --strict` | `8` | Ciclo iterativo de comparación visual + corrección de diferencias hasta aprobar `FINAL_REPORT.md` (rúbrica 0–100). |

---

## 2. Separación Obligatoria de MCPs (No Usar Como Equivalentes)

| Actividad | Chrome DevTools MCP | Playwright MCP |
| :--- | :---: | :---: |
| Inspeccionar DOM, CSS computado, fuentes, Network, Console | **Principal** | Complementario |
| Lighthouse, Core Web Vitals (`LCP/INP/CLS`), trazas de rendimiento | **Principal** | No es su función |
| Capturas comparativas en 5 resoluciones (`1440`..`360`) | Sí | **Principal** |
| Clics, formularios, menús, carruseles, modales, responsive y E2E | Complementario | **Principal** |

---

## 3. Reglas Innegociables y Protocolo de Autorización

1. **Cero código antes de Fases 0–4:** Prohibido editar archivos fuente antes de completar `PROJECT_AUDIT.md` .. `IMPLEMENTATION_PLAN.md` y obtener aprobación explícita en el **Punto de Autorización 1** (`autopilot clonar autorizar`).
2. **Respeta el stack real del destino:** Nunca impongas React/Angular/Vue/Next.js si el repositorio usa otro framework; reutiliza componentes, rutas y tokens existentes.
3. **Cero contenido o assets inventados:** Prohibido sustituir logotipos por texto, usar emojis en lugar de iconos, dejar botones decorativos o enlaces rotos, o usar recursos sin autorización.
4. **Alcance y seguridad:** No tocar backend, APIs, autenticación o BD si el alcance es exclusivamente frontend; no ocultar fallos ni declarar porcentajes de fidelidad sin evidencia real.
5. **Git protegido:** Prohibido `git commit` o `git push` sin autorización expresa.

---

## 4. Puente con el Resto del Toolkit

- **Tokens:** Sincroniza `docs/landing-clone/TOKENS.json` con `/design-tokens-source` (`design-tokens.json`) y respeta el aislamiento de `/landing-design-guardian` para no alterar el dashboard privado.
- **SEO & CWV:** Complementa la Fase 7 con `/busqueda` (metadatos/JSON-LD) y `/landing-page-optimization-engineering` (`lighthouserc.json`).
- **Mobile:** Aplica los guardrails de `/responsividad` en los viewports `390×844` y `360×800`.

Consulta el detalle de las **8 Fases**, los **7 Roles Especialistas** y la **Rúbrica 0–100** en `references/cloner-phases-and-rubric.md`.
