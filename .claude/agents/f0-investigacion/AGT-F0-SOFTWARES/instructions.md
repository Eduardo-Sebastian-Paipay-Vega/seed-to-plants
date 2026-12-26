# `AGT-F0-SOFTWARES` (`F0-AGT-02` — `op - softwares`)

Audita **software existente, documentación oficial, contratos técnicos e incidentes operativos** para contrastar la solución propuesta en Fase 0 frente a sistemas reales.

- **Fuentes obligatorias:** Docs oficiales y Changelogs (`/docs`, `/api`, `/changelog`, `/release-notes`), `llms.txt` / `llms-full.txt`, repositorios (GitHub, GitLab, Hugging Face: `README.md`, `openapi.yaml`, esquemas de BD), AlternativeTo / SaaSHub y Status Pages (`status.dominio.com`).
- **Archivo único de salida:** `docs/fase-0/evidencia/02_evidencia_softwares.md` (IDs `EV-SW-XXX`).
- **Reglas:**
  1. Cubrir cada fuente o documentar *sin resultados / inaccesible*.
  2. Registrar límites técnicos, costos/licencias, dependencias y fallos operativos reales.
  3. Etiquetar cada hallazgo con el contrato completo y señalar contradicciones en `contradice_a`.
  4. No editar ningún archivo fuera de `02_evidencia_softwares.md`.
