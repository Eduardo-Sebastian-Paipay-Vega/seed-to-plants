# Catálogo de Fuentes Abiertas y Regla de Tiers (`/f0-investigacion-evidencia`)

## 1. Regla de Autoridad (Tiers)

| Nivel | Qué incluye | Uso permitido |
| :---: | :--- | :--- |
| **Tier 1 — Verdad Oficial / Primaria** | Documentación oficial, RFCs, estándares (W3C/OWASP/NIST), leyes, repositorios de código fuente, papers revisados por pares, datasets gubernamentales | Definir reglas, arquitectura, seguridad y sustento técnico |
| **Tier 2 — Evidencia Empírica de Usuarios** | GitHub Issues/Discussions, reseñas verificadas (G2/Capterra/TrustRadius), hilos técnicos con votos altos (Stack Overflow, Reddit, Hacker News), tesis universitarias | Detectar dolores, brechas de software y requisitos funcionales |
| **Tier 3 — Contexto y Tendencias** | Blogs de ingeniería reconocidos (Netflix TechBlog, Uber Engineering, Cloudflare Blog), Product Hunt, noticias técnicas | Inspiración y benchmarks |
| **Descartar (Ruido)** | Blogs genéricos SEO ("Los 10 mejores software de..."), contenido sin autor ni fecha, foros sin evidencia verificable | **No almacenar ni citar** |

---

## 2. Fuentes Obligatorias por Subagente

### A. `AGT-F0-USUARIOS` (`01_evidencia_foros.md`)
- **Reddit** (`r/software`, `r/SaaS` y nichos específicos — `site:reddit.com` o JSON público `.json`).
- **G2, Capterra y TrustRadius** (*Pros*, *Contras*, *Problemas que resuelve*).
- **GitHub Issues & Discussions** (bugs reales, *feature requests*, casos extremos; API REST/GraphQL).
- **App Store / Google Play Reviews** (priorizar reseñas de **2 y 3 estrellas**).
- **Stack Overflow / Stack Exchange** (API pública; fricciones de integración y limitaciones).
- **Hacker News (Y Combinator)** (Algolia API; críticas técnicas y de modelo de negocio).
- **Product Hunt** (lanzamientos recientes y preguntas de *early adopters*).

### B. `AGT-F0-SOFTWARES` (`02_evidencia_softwares.md`)
- **Documentación oficial y Changelogs** (`/docs`, `/api`, `/changelog`, `/release-notes`, y archivos **`llms.txt`** / **`llms-full.txt`** cuando existan).
- **Repositorios de código** (GitHub, GitLab, Hugging Face: `README.md`, `/docs`, `openapi.yaml`, esquemas de BD, arquitecturas de referencia).
- **AlternativeTo y SaaSHub** (mapeo de competidores directos e indirectos).
- **Status Pages** (`status.dominio.com` — historial de incidentes reales y debilidades operativas).

### C. `AGT-F0-ENCUESTAS` (`03_evidencia_encuestas.md`)
- **Estándares técnicos abiertos:** W3C, IETF RFCs, OWASP, NIST.
- **Datasets y encuestas abiertas:** Kaggle, Hugging Face Datasets, Stack Overflow Developer Survey, Datos Abiertos gubernamentales (`datosabiertos.gob.pe`, `data.gov`, Banco Mundial, CEPAL).
- **Diarios oficiales y marcos legales:** portales gubernamentales `.gob` / `.gov`.

### D. `AGT-F0-PAPERS` (`04_evidencia_docs.md`)
- **Semantic Scholar** (API abierta, TLDR y grafo de citas).
- **OpenAlex** (API REST global abierta, prioridad para barrido sistemático).
- **arXiv / bioRxiv / medRxiv** (preprints en texto completo + API oficial).
- **CORE y BASE** (agregadores de repositorios universitarios de acceso abierto).
- **ALICIA (CONCYTEC) y RENATI** (tesis oficiales en Perú, OAI-PMH).
- **LA Referencia y SciELO** (tesis y revistas científicas de Latinoamérica en español).
- **Google Scholar** (solo para descubrimiento de títulos; no scraping directo — verificar en OpenAlex/Semantic Scholar).
