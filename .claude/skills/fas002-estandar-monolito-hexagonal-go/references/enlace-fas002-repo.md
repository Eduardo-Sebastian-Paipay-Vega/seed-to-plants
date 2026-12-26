# Referencia `FAS-002` — Regla Maestra del Repositorio

- **Fuente normativa local:** `docs/plan-de-sistema/regla-arquitectura-fas-002.md` (`R-01..R-12`, `FAS-002-INJ`, `R-DOC-FAS002`).
- **Validador ejecutable:** `.claude/skills/go-hexagonal-auditor/scripts/validate-fas002.mjs` (`--self-test`, `--spec`, `--repo`).
- **`CON-002` resuelta:** `validate-fas002.mjs` acepta tanto `^RF-[0-9]{2,4}$` como `^RF-[A-Z0-9]+-[A-Z0-9]+-[0-9]{3,}$`.
