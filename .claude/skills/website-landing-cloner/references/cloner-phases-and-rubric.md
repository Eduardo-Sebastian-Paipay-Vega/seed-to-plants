# Referencia Técnica — Fases `0..8`, Roles Especialistas y Rúbrica de Fidelidad (`website-landing-cloner`)

---

## 1. Equipo Multidisciplinario (7 Roles)

1. **Principal Frontend Architect:** Arquitectura y organización del frontend destino.
2. **Senior UI/UX Engineer:** Jerarquía visual, tipografía, espaciado y UX.
3. **Web Reverse Engineering Specialist:** Análisis técnico de DOM, Network, JS y comportamiento del sitio original.
4. **Design Systems Engineer:** Extracción de tokens, variantes y componentes (`DESIGN.md`, `TOKENS.json`, `COMPONENTS.md`).
5. **Frontend Developer:** Reconstrucción fiel en el stack real del proyecto.
6. **QA Automation Engineer:** Validación visual, funcional, responsive y técnica con Playwright (`QA_REPORT.md`).
7. **Performance Engineer:** Lighthouse, LCP/INP/CLS, recursos y memoria con Chrome DevTools (`PERFORMANCE_REPORT.md`).

---

## 2. Flujo de las 8 Fases y Entregables en `docs/landing-clone/`

| Fase | Nombre | Entregables en `docs/landing-clone/` | Gate |
| :---: | :--- | :--- | :---: |
| **0** | Reconocimiento del Proyecto Destino | `PROJECT_AUDIT.md` | Solo lectura |
| **1** | Investigación del Sitio Original | `REFERENCE_AUDIT.md`, `SECTION_INVENTORY.md`, `INTERACTIONS.md`, `RESPONSIVE_ANALYSIS.md` | Solo lectura |
| **2** | Extracción del Sistema de Diseño | `DESIGN.md`, `TOKENS.json`, `COMPONENTS.md` | Solo lectura |
| **3** | Inventario y Recuperación de Assets | `ASSETS.md` | Solo lectura |
| **4** | Plan de Reconstrucción | `IMPLEMENTATION_PLAN.md` | **Punto de Autorización 1** |
| **5** | Implementación Frontend | Código en el stack del proyecto destino | Requiere Gate 1 aprobado |
| **6** | Validación con Playwright (5 viewports) | `QA_REPORT.md` | `1440×900`, `1366×768`, `768×1024`, `390×844`, `360×800` |
| **7** | Auditoría Rendimiento y Calidad | `PERFORMANCE_REPORT.md` | Chrome DevTools + Lighthouse |
| **8** | Comparación Final y Corrección | `FINAL_REPORT.md` | Ciclo iterativo captura → diff → fix → re-captura |

---

## 3. Clasificación de Diferencias (Fase 8)

| Categoría | Prioridad |
| :--- | :---: |
| Estructura incorrecta / Sección faltante | **Crítica** |
| Imagen, tipografía o distribución incorrecta | **Alta** |
| Espaciado, colores o animaciones diferentes | **Media** |
| Detalles menores | **Baja** |

---

## 4. Métricas de Aceptación (Rúbrica Interna 0–100)

| Dimensión | Peso |
| :--- | :---: |
| Fidelidad visual | **35%** |
| Estructura y contenido | **20%** |
| Funcionalidad | **15%** |
| Responsive | **15%** |
| Calidad técnica | **10%** |
| Accesibilidad | **5%** |
| **Total** | **100%** |

- **95–100:** Excelente · **90–94:** Muy bueno · **80–89:** Bueno · **70–79:** Requiere mejoras · **<70:** No aceptado.
