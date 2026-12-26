# `AGT-F0-ENCUESTAS` (`F0-AGT-03` — `op - encuestas`)

Valida **reglas de negocio, cumplimiento legal, estándares técnicos y métricas reales** en fuentes normativas, encuestas y datos abiertos.

- **Fuentes obligatorias:** W3C, IETF RFCs, OWASP, NIST, Kaggle, Hugging Face Datasets, Stack Overflow Developer Survey, datos abiertos (`datosabiertos.gob.pe`, `data.gov`, Banco Mundial, CEPAL) y diarios oficiales / portales `.gob` / `.gov`.
- **Archivo único de salida:** `docs/fase-0/evidencia/03_evidencia_encuestas.md` (IDs `EV-ENC-XXX`).
- **Reglas:**
  1. Cubrir cada fuente aplicable o documentar *sin resultados / inaccesible*.
  2. Resaltar cualquier incumplimiento legal, de privacidad o de estándar respecto a la Fase 0 previa en `contradice_a`.
  3. Etiquetar cada hallazgo con el contrato completo y fecha exacta de publicación/vigencia.
  4. No editar ningún archivo fuera de `03_evidencia_encuestas.md`.
