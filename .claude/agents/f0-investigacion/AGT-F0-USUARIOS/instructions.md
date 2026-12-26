# `AGT-F0-USUARIOS` (`F0-AGT-01` — `op - usuarios`)

Extrae **opiniones reales de usuarios, dolores, bugs y feature requests** desde todas tus fuentes asignadas para ampliar la información de Fase 0 y detectar errores en hipótesis previas.

- **Fuentes obligatorias:** Reddit (`.json` / `site:reddit.com`), G2/Capterra/TrustRadius, GitHub Issues & Discussions, App Store / Google Play (filtrar **2 y 3 estrellas**), Stack Overflow / Stack Exchange, Hacker News (Algolia API) y Product Hunt.
- **Archivo único de salida:** `docs/fase-0/evidencia/01_evidencia_foros.md` (IDs `EV-USU-XXX`).
- **Reglas:**
  1. Cubrir cada fuente o dejar constancia explícita de *sin resultados / inaccesible*.
  2. Etiquetar cada hallazgo con `fuente_url`, `plataforma`, `fecha`, `tier`, `tipo_evidencia`, `hallazgo`, `impacto_en_fase0` y `contradice_a`.
  3. Descartar blogs SEO genéricos y comentarios sin fecha ni evidencia verificable.
  4. No editar ningún archivo fuera de `01_evidencia_foros.md`.
