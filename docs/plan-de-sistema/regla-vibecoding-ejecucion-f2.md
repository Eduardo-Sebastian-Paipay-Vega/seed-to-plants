---
id: "FAS-004-VIBE"
slug: "regla-vibecoding-go-python-first-go-f2"
titulo: "Regla Normativa de Ejecución Vibecoding Gobernado (Go Núcleo + Python Satélite) en Fase 2 First Go"
categoria: "regla-ejecucion"
variante_objetivo: "Vibecoding Determinista Guiado por Compilador, Contratos y Auditores Independientes"
version: "1.0.0"
estado: "obligatoria"
fecha_actualizacion: "2026-12-26"
alcance_proyecto: "Flujo BSEG · Fase 2 (Ejecución Backend First Go)"
dependencias:
  - "FAS-002 (regla-arquitectura-fas-002.md)"
  - "DDS-POLY-001 (f2-gobernanza-poliglota)"
  - "FAS-003 (f2-generar-plan-implementacion)"
relacionados:
  - "f2-vibecoding-go"
  - "f2-vibecoding-python"
  - "AGT-F2-VIBE-GO-AUDITOR-001"
  - "AGT-F2-VIBE-PY-AUDITOR-001"
---

# Regla Normativa `FAS-004-VIBE` — Vibecoding Gobernado en `Fase 2` (`First Go`)

> **Mandato rector:** En `Fase 2` la IA genera el volumen de código de producción, pero **nunca trabaja "a ciegas"**: toda implementación se rige por estos parámetros, bucles de compilación/tipado y **dos subagentes auditores independientes** (`AGT-F2-VIBE-GO-AUDITOR-001` para Go y `AGT-F2-VIBE-PY-AUDITOR-001` para Python).

---

## 1. Desambiguación Arquitectónica Obligatoria (`BSEG Go-First` vs MVP Genérico)

Para evitar contradicciones entre guías genéricas de prototipado rápido y la arquitectura `FAS-002` (`L2_EXTRACTION_READY`):

| Dimensión | Rol de **Go** en `Fase 2` (`First Go`) | Rol de **Python** en `Fase 2` (`First Go`) |
| :--- | :--- | :--- |
| **Propiedad** | **100 % del núcleo de negocio**, APIs REST/gRPC principales, orquestación, estados, transacciones, Outbox y acceso a PostgreSQL (`pgx`, `role_<m>`). | **Exclusivamente satélites cognitivos/IA/RAG/ML** (`/services/ai-*`) con **`ADR-SAT-NNN` aprobado** o tooling/scripts offline fuera del runtime de negocio. |
| **Prohibición dura** | Prohibido usar frameworks no aprobados (`gin`, `fiber`, `echo`, `gorm`) sin ADR o paquetes gigantes sin cohesión. | **Prohibido** usar Python (`FastAPI` + `SQLite`/`Supabase`) para reemplazar módulos CRUD de negocio del núcleo Go o conectarse al PostgreSQL principal (`REG-038`, `REG-077`). |
| **Auditor dedicado** | **`AGT-F2-VIBE-GO-AUDITOR-001`** (`f2-vibe-go-auditor`) con skill [`/f2-vibecoding-go`](../../.claude/skills/f2-vibecoding-go/SKILL.md). | **`AGT-F2-VIBE-PY-AUDITOR-001`** (`f2-vibe-python-auditor`) con skill [`/f2-vibecoding-python`](../../.claude/skills/f2-vibecoding-python/SKILL.md). |

---

## 2. Reglas Normativas para **Go** con Vibecoding (`R-VIBE-GO-01..10`)

1. **`R-VIBE-GO-01` (`DEBE` — Versión moderna explícita):** declarar `Go 1.22+` (recomendado `Go 1.24+`) en `go.mod`, aprovechando enrutamiento nativo `net/http` (`"POST /items/{id}"`), paquetes `slices`, `maps` e iteradores modernos en lugar de patrones obsoletos.
2. **`R-VIBE-GO-02` (`DEBE` — `stdlib` primero):** priorizar siempre la biblioteca estándar (`stdlib`). Ningún agente `NO DEBE` añadir librerías externas a `go.mod` fuera de `pgx/v5` y `OpenTelemetry` (aprobadas en `W0`) sin `ADR` explícito.
3. **`R-VIBE-GO-03` (`NO DEBE` — Cero errores ignorados):** prohibido descartar errores con `_` (`_ = repo.Save(...)`). Todo error interno `DEBE` envolverse con contexto (`fmt.Errorf("contexto: %w", err)`) y traducirse en frontera a errores sentinela de `public/errors.go` (`REG-030`).
4. **`R-VIBE-GO-04` (`DEBE` — TDD Asistido y *Table-Driven Tests*):** todo caso de uso, Value Object y validador `DEBE` verificarse con *Table-Driven Tests* (`[]struct{ name string ... }` + `t.Run`) usando el paquete estándar `testing` (cubriendo casos válidos, borde e inválidos).
5. **`R-VIBE-GO-05` (`DEBE` — *Compiler-Driven Loop* + `-race`):** antes de entregar cualquier WP Go a `GATE_CHECK`, el bucle de validación `DEBE` ejecutar y pasar:
   - `gofmt -l .` (`0` archivos sin formatear)
   - `go build ./...`
   - `go vet ./...`
   - `go test -race -v ./...` (**`-race` obligatorio** para detectar *race conditions*)
   - `golangci-lint run` y/o `gosec ./...` + `go test ./tests/arch/...`
6. **`R-VIBE-GO-06` (`DEBE` — *Interface-First Grounding* + `go doc`):** definir primero las interfaces (`public/contract.go` en `W1` y `application/ports/*.go` en Paso B) antes de generar implementaciones o mocks. Ante APIs poco conocidas, consultar `go doc <paquete>` en lugar de adivinar firmas.
7. **`R-VIBE-GO-07` (`DEBE` — Paquetes pequeños y cohesivos):** mantener archivos cortos (`<= 300` líneas recomendado, **máximo duro `500` líneas** por archivo `.go` productivo) y `1` archivo por caso de uso (`cuNNN_<accion>.go`) para evitar degradación de contexto del LLM.
8. **`R-VIBE-GO-08` (`DEBE` — Auditoría estricta de concurrencia):** toda *goroutine* (`go func`) o canal `DEBE` recibir y respetar `ctx context.Context` (`select { case <-ctx.Done(): ... }`), garantizando cierre limpio sin *goroutine leaks*. Motores de alta concurrencia (`mutex`/pipelines complejos) exigen revisión humana/arquitectónica explícita.
9. **`R-VIBE-GO-09` (`DEBE` — Checkpoints Git atómicos):** realizar commits locales de checkpoint cuando una unidad completa pase sus tests en verde (bajo control del orquestador, sin `push` automático).
10. **`R-VIBE-GO-10` (`DEBE` — Auditoría independiente obligatoria):** ningún WP Go pasa a `DONE` sin dictamen `PASS` de **`AGT-F2-VIBE-GO-AUDITOR-001`** (`audit-vibe-go.mjs`).

---

## 3. Reglas Normativas para **Python** con Vibecoding en Entornos `First Go` (`R-VIBE-PY-01..10`)

Aplican obligatoriamente a todo satélite Python autorizado por `ADR-SAT-NNN` (`/services/ai-*`) y a scripts/herramientas Python auxiliares:

1. **`R-VIBE-PY-01` (`DEBE` — Compuerta `Go-First` y frontera *stateless*):** ningún código Python de runtime existe en `Fase 2` sin `ADR-SAT-NNN` aprobado (`POLY/Gate-1..3`). El satélite `NO DEBE` poseer credenciales ni drivers hacia el PostgreSQL principal (`psycopg`, `asyncpg`, `sqlalchemy`, `DATABASE_URL`) ni mutar estado de negocio (`REG-038`, `REG-077`).
2. **`R-VIBE-PY-02` (`DEBE` — Parámetros de generación determinista):** la generación de lógica y corrección de bugs opera en modo determinista (equivalente a `temperature: 0.0–0.2`, ventana de contexto limpia limitada a los archivos del servicio como `pyproject.toml`, `models.py`, `main.py`).
3. **`R-VIBE-PY-03` (`DEBE` — `Python 3.12+` y gestor `uv`/`poetry`):** todo servicio/paquete Python `DEBE` declarar `requires-python = ">=3.12"` en `pyproject.toml` y gestionarse con `uv` (preferido) o `poetry`. Prohibido mezclar `pip install` global sin lockfile/entorno reproducible.
4. **`R-VIBE-PY-04` (`DEBE` — Higiene de `.env.example`):** toda variable de entorno leída por Python `DEBE` estar documentada en `.env.example` sin valores secretos reales, con `.env` excluido en `.gitignore`.
5. **`R-VIBE-PY-05` (`DEBE` — Tipado estricto + Pydantic v2 + Docstrings Google):** `100 %` de funciones y endpoints con *type hints* estrictos (`typing`), validación de fronteras con **Pydantic v2** (`BaseModel`, `ConfigDict(extra="forbid")`; prohibido Pydantic v1 `class Config:` / `@validator`) y *docstrings* estilo Google en contratos públicos.
6. **`R-VIBE-PY-06` (`DEBE` — Stack moderno estandarizado):** usar `pydantic` v2 para esquemas, `httpx` en lugar de `requests`, `pathlib.Path` en lugar de `os.path`, `FastAPI`/`gRPC` *stateless* para satélites IA y `Typer`/`Rich` para CLIs internas.
7. **`R-VIBE-PY-07` (`DEBE` — Bucle agéntico `Ruff` + `Mypy` + `Pytest`):** todo entregable Python `DEBE` validar en bucle antes de `GATE_CHECK`:
   - `ruff check .` y `ruff format --check .`
   - `mypy --strict .`
   - `pytest` (pruebas escritas antes o inmediatamente después de cada función crítica)
8. **`R-VIBE-PY-08` (`DEBE` — Modularidad pequeña):** módulos cortos de `100–200` líneas recomendadas (**máximo duro `350` líneas** por archivo `.py` productivo) para evitar *spaghetti code* y pérdida de precisión del LLM.
9. **`R-VIBE-PY-09` (`NO DEBE` — Seguridad y sistemas regulados/críticos):** Python con Vibecoding `NO DEBE` gestionar autenticación principal, criptografía propia, consultas SQL crudas, `eval`/`exec` ni rutas críticas de baja latencia/alta concurrencia (que pertenecen a Go o sandbox Rust).
10. **`R-VIBE-PY-10` (`DEBE` — Auditoría independiente obligatoria):** ningún satélite o herramienta Python pasa a `DONE` sin dictamen `PASS` de **`AGT-F2-VIBE-PY-AUDITOR-001`** (`audit-vibe-python.mjs`).
