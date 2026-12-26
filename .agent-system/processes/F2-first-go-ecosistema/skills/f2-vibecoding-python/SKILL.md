---
name: f2-vibecoding-python
description: "Estándar operativo y auditoría determinista de Vibecoding en Python para entornos First Go (FAS-004-VIBE + DDS-POLY-001) en Fase 2: exige ADR-SAT aprobado, frontera stateless sin acceso a PostgreSQL principal, Python 3.12+ con uv/poetry y pyproject.toml, .env.example, type hints estrictos, Pydantic v2, httpx/pathlib, módulos <=350 líneas y bucle Ruff + Mypy + Pytest. Úsala siempre que se escriba o audite un satélite Python o herramienta Python en Fase 2."
---

# Vibecoding Gobernado en Python para Entornos `First Go` (`FAS-004-VIBE`)

**ID:** `SKL-F2-018` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Regla base:** `docs/plan-de-sistema/regla-vibecoding-ejecucion-f2.md` · **Auditor:** `scripts/audit-vibe-python.mjs`

## 1. Propósito, Desambiguación `First Go` y Contrato Entrada → Salida
En **BSEG `Fase 2` (`First Go`)**, el núcleo de negocio, APIs CRUD, estado y PostgreSQL pertenecen **100 % a Go**. Python + Vibecoding interviene **únicamente** en satélites cognitivos/IA/RAG/ML (`/services/ai-*`) respaldados por un **`ADR-SAT-NNN` aprobado** o en scripts/herramientas offline aisladas.

- **Entrada:** carpeta del satélite/servicio Python (`pyproject.toml`, `.env.example`, `*.py`), `dds-f2-plan/implementation-plan.yaml` (con frontmatter/dependencias `adr_refs`) y `docs/adr/ADR-SAT-001.md`.
- **Salida:** Dictamen `reports/subagents/VIBE-PY-dictamen.md` y reporte estructurado `reports/subagents/VIBE-PY-dictamen.yaml` generado por [`scripts/audit-vibe-python.mjs`](scripts/audit-vibe-python.mjs).

## 2. Parámetros y Reglas Obligatorias (`R-VIBE-PY-01..10`)

| Código | Regla verificable (RFC 2119) | Severidad | Verificación |
| :--- | :--- | :---: | :--- |
| `VPY-01` | Todo satélite Python runtime DEBE tener `ADR-SAT-NNN` aprobado y NO DEBE importar drivers/ORMs de BD principal (`psycopg`, `psycopg2`, `asyncpg`, `sqlalchemy`, `sqlite3`) ni leer `DATABASE_URL`/`POSTGRES_*` (`REG-038`/`REG-077`). | `HIGH` (`P0`) | `audit-vibe-python.mjs` |
| `VPY-02` | El proyecto Python DEBE tener `pyproject.toml` con `requires-python` `>=3.12`, gestor reproducible (`uv` o `poetry`) y configuración `[tool.ruff]` + `[tool.mypy]`; si lee entorno, DEBE existir `.env.example` y nunca `.env` versionado. | `HIGH` (`P1`) | `audit-vibe-python.mjs` |
| `VPY-03` | `100 %` de funciones/endpoints DEBEN llevar *type hints* explícitos (`->`) y los contratos de entrada/salida DEBEN validarse con **Pydantic v2** (`BaseModel`, `ConfigDict`; prohibido Pydantic v1 `class Config:` / `@validator`). | `HIGH` (`P1`) | `audit-vibe-python.mjs` + `mypy` |
| `VPY-04` | El código DEBE usar `httpx` en lugar de `requests` y `pathlib` en lugar de `os.path`; NO DEBE usar `eval(`, `exec(`, SQL crudo ni criptografía/autenticación ad-hoc. | `HIGH` (`P0`/`P1`) | `audit-vibe-python.mjs` + `ruff` |
| `VPY-05` | Modularidad pequeña: `100–200` líneas recomendadas (**máximo duro `350` líneas** por `.py` productivo) y pruebas automatizadas `pytest` (`test_*.py`) obligatorias. | `HIGH` (`P1`) | `audit-vibe-python.mjs` + `pytest` |
| `VPY-06` | El bucle agéntico DEBE pasar `ruff check .`, `ruff format --check .`, `mypy --strict .` y `pytest` en exit `0` con generación determinista (`temperature: 0.0–0.2`). | `HIGH` (`P1`) | QA / CI |

## 3. Procedimiento de Ejecución y Auditoría

1. **Al implementar (satélite autorizado):** verificar `ADR-SAT` → definir modelos Pydantic v2 + `pyproject.toml` (`uv`, Python `3.12+`) → escribir tests `pytest` → implementar módulos cortos (`<= 200` líneas) → correr `ruff check . && mypy --strict . && pytest`.
2. **Al auditar (`AGT-F2-VIBE-PY-AUDITOR-001`):**
   ```bash
   node .claude/skills/f2-vibecoding-python/scripts/audit-vibe-python.mjs --repo <ruta-servicio-python> --adr docs/adr/ADR-SAT-001.md --json
   node .claude/skills/f2-vibecoding-python/scripts/audit-vibe-python.mjs --self-test
   ```
3. **Dictamen:** cualquier `HIGH` (`P0`/`P1`) bloquea `DONE` y devuelve hallazgos al dueño del WP.

## 4. Tabla de Ambigüedad Cero y Trío de Ejemplos

| Situación ambigua | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| Se pide un CRUD rápido en Python `FastAPI` + `SQLite` para negocio | Construir el módulo de negocio en Python | Rechazar por `DDS-POLY-001`: implementar el módulo en Go y registrar solo en `dds-f2-plan/candidatos-disparador.md` si aplica |
| Falta `pyproject.toml` y solo hay `requirements.txt` suelto | Ejecutar `pip install` global | Bloquear (`VPY-02`) y exigir `pyproject.toml` con `Python >=3.12` + `uv.lock`/`poetry.lock` |
| Se lee `os.getenv("OPENAI_API_KEY")` sin `.env.example` | Hardcodear clave o dejar variable indocumentada | Exigir `.env.example` con claves vacías y verificar que `.env` no exista/no se versione |

- **Caso A (Válido):** Satélite `services/ai-reranker/` con `ADR-SAT-001` aprobado, `pyproject.toml` (`>=3.12`, `ruff`, `mypy`), `.env.example`, modelos Pydantic v2 (`ConfigDict(extra="forbid")`), `httpx`, `140` líneas por archivo y `tests/test_reranker.py` verde → `PASS`.
- **Caso B (Borde):** Módulo con `240` líneas (`> 200` recomendadas pero `<= 350` máximo duro) completamente tipado y sin acceso a BD → `PASS` con `1` `WARN` de modularidad.
- **Caso C (Inválido):** Satélite Python sin `ADR-SAT`, importa `sqlalchemy`/`psycopg2` o `requests`, usa `os.path.join`, carece de *type hints* (`def run(x):`), supera `350` líneas o no tiene `test_*.py` → `FAIL`.

## 5. Checklist Binario y Handoff

- [ ] `CHK-01`: `ADR-SAT-NNN` aprobado y `0` imports/credenciales de PostgreSQL o SQLite en satélite (`VPY-01`).
- [ ] `CHK-02`: `pyproject.toml` (`>=3.12`, `[tool.ruff]`, `[tool.mypy]`) y `.env.example` presentes (`VPY-02`).
- [ ] `CHK-03`: `100 %` funciones tipadas y validación Pydantic v2 sin residuos v1 (`VPY-03`).
- [ ] `CHK-04`: `0` usos de `requests`, `os.path`, `eval`/`exec` o SQL crudo (`VPY-04`).
- [ ] `CHK-05`: Módulos `<= 350` líneas, suite `pytest` presente y `audit-vibe-python.mjs` en `PASS` (`VPY-05`, `VPY-06`).

**Handoff y siguiente paso:** ejecutada por `AGT-F2-VIBE-PY-AUDITOR-001` (`f2-vibe-python-auditor`) ante todo WP/satélite Python, alimenta a `f2-first-go-orquestador`, `f2-gobernanza-poliglota` y `f2-auditoria-flujo-loop`.
