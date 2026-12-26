---
name: f2-vibecoding-go
description: "Estándar operativo y auditoría determinista de Vibecoding en Go (FAS-004-VIBE) para Fase 2 First Go: exige Go 1.22+/1.24+, stdlib primero sin dependencias no autorizadas, cero errores ignorados con '_', wrapping '%w', Table-Driven Tests, bucle compilador con gofmt/go vet/go test -race, anclaje Interface-First, archivos <=500 líneas y concurrencia gobernada por context.Context. Úsala al escribir o auditar cualquier código Go en W0..W4."
---

# Vibecoding Gobernado en Go (`First Go` · `FAS-004-VIBE`)

**ID:** `SKL-F2-017` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Regla base:** `docs/plan-de-sistema/regla-vibecoding-ejecucion-f2.md` · **Auditor:** `scripts/audit-vibe-go.mjs`

## 1. Propósito y Contrato Entrada → Salida
Gobierna la generación y auditoría de código Go asistida por IA en `Fase 2` para que la velocidad del Vibecoding nunca degrade la arquitectura `FAS-002` (`L2_EXTRACTION_READY`).

- **Entrada:** `go.mod`, paquetes `cmd/` e `internal/`, `dds-f2-plan/implementation-plan.yaml` (con frontmatter/dependencias de `ADR`) e informes `QA`.
- **Salida:** Dictamen `reports/subagents/VIBE-GO-dictamen.md` y reporte estructurado `reports/subagents/VIBE-GO-dictamen.yaml` emitido por [`scripts/audit-vibe-go.mjs`](scripts/audit-vibe-go.mjs).

## 2. Parámetros y Mecanismos Obligatorios (`R-VIBE-GO-01..10`)

| Código | Regla verificable (RFC 2119) | Severidad | Verificación |
| :--- | :--- | :---: | :--- |
| `VGO-01` | `go.mod` DEBE declarar `go 1.22` o superior (rec. `1.24+`) y NO DEBE incluir frameworks/ORMs no autorizados (`gin`, `fiber`, `echo`, `gorm`, `sqlx`) sin `ADR`. | `HIGH` (`P0`/`P1`) | `audit-vibe-go.mjs` |
| `VGO-02` | El código Go NO DEBE ignorar errores devueltos con `_ = fn(...)` ni `_, _ = fn(...)`; los errores internos DEBEN envolverse con `fmt.Errorf("...: %w", err)`. | `HIGH` (`P1`) | `audit-vibe-go.mjs` + `go vet` |
| `VGO-03` | Todo paquete con lógica en `domain/` o `application/` DEBE contar con *Table-Driven Tests* (`[]struct` + `t.Run`) en `*_test.go` usando `testing` estándar. | `HIGH` (`P1`) | `audit-vibe-go.mjs` |
| `VGO-04` | El bucle compilador DEBE ejecutar `gofmt -l .` (`0` archivos), `go build ./...`, `go vet ./...`, `go test -race -v ./...` (`-race` obligatorio) y `go test ./tests/arch/...`. | `HIGH` (`P0`) | `verification_cmd` / QA |
| `VGO-05` | *Interface-First Grounding*: interfaces en `public/contract.go` y `application/ports/*.go` DEBEN existir antes de sus implementaciones; usar `go doc` ante APIs dudosas. | `MEDIUM` (`P1`) | Orden `W1 → A → B → C → D` |
| `VGO-06` | Archivos `.go` productivos DEBEN ser pequeños y cohesivos: recomendado `<= 300` líneas, **máximo duro `500` líneas** (`1` archivo por `CU`: `cuNNN_<accion>.go`). | `HIGH` (`P1`) | `audit-vibe-go.mjs` |
| `VGO-07` | Toda *goroutine* (`go func`) DEBE propagar/escuchar cancelación vía `ctx.Done()` o canal cerrado para impedir *goroutine leaks*. | `HIGH` (`P0`) | `audit-vibe-go.mjs` + `-race` |

## 3. Procedimiento de Ejecución y Auditoría

1. **Al implementar (`AGT-F2-IMPL-*`):** fijar interfaz/contrato → redactar *Table-Driven Tests* (TDD asistido) → implementar paquete pequeño (`stdlib`-first) → correr `gofmt -w . && go vet ./... && go test -race ./... && go test ./tests/arch/...`.
2. **Al auditar (`AGT-F2-VIBE-GO-AUDITOR-001`):**
   ```bash
   node .claude/skills/f2-vibecoding-go/scripts/audit-vibe-go.mjs --repo <ruta-repo-go> --json
   node .claude/skills/f2-vibecoding-go/scripts/audit-vibe-go.mjs --self-test
   ```
3. **Dictamen:** `0` hallazgos `HIGH` → `PASS`; `>= 1` hallazgo `HIGH` → `FAIL` (devolver al implementador dueño del WP).

## 4. Tabla de Ambigüedad Cero y Trío de Ejemplos

| Situación ambigua | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| Función externa poco conocida en `pgx` u OTel | Inventar nombre de método o firma | Ejecutar `go doc <paquete>` antes de escribir la llamada |
| Operación de cierre (`Close()`) devuelve `error` | Descartarla con `_ = rows.Close()` | Manejar o registrar explícitamente el error (o `defer rows.Close()` cuando la API sea idempotente) |
| Archivo `.go` supera `500` líneas | Mantener archivo monolítico | Dividir en archivos cohesivos por responsabilidad/CU dentro del paquete |
| Se requiere pipeline concurrente complejo con canales/mutex | Confiar ciegamente en código generado | Exigir `ctx.Done()`, `go test -race` y marcar revisión arquitectónica explícita |

- **Caso A (Válido):** Módulo Go `1.24`, solo `stdlib` + `pgx/v5`, archivos de `80..220` líneas, errores envueltos con `%w`, *Table-Driven Tests* con `t.Run` y `go test -race ./...` verde → `PASS`.
- **Caso B (Borde):** Archivo con `340` líneas (`> 300` pero `<= 500`) o *goroutine* en worker que selecciona explícitamente `case <-ctx.Done(): return` → `PASS` con advertencia `WARN` de tamaño.
- **Caso C (Inválido):** `go.mod` importa `github.com/gin-gonic/gin` sin ADR, existe `_ = repo.Save(ctx, item)`, un archivo tiene `620` líneas o `go func()` corre sin `ctx.Done()` ni tests *table-driven* → `FAIL`.

## 5. Checklist Binario y Handoff

- [ ] `CHK-01`: `go.mod` en `Go >= 1.22` (`1.24+` rec.) y sin librerías externas no autorizadas (`VGO-01`).
- [ ] `CHK-02`: `0` errores descartados con `_ =` y wrapping con `%w` verificado (`VGO-02`).
- [ ] `CHK-03`: *Table-Driven Tests* (`[]struct` + `t.Run`) presentes y ejecutados con `go test -race` (`VGO-03`, `VGO-04`).
- [ ] `CHK-04`: `100 %` de archivos `.go` productivos `<= 500` líneas y *goroutines* gobernadas por `ctx.Done()` (`VGO-06`, `VGO-07`).
- [ ] `CHK-05`: `node .claude/skills/f2-vibecoding-go/scripts/audit-vibe-go.mjs --repo .` devuelve `PASS` (`exit 0`).

**Handoff y siguiente paso:** ejecutada por `AGT-F2-VIBE-GO-AUDITOR-001` (`f2-vibe-go-auditor`) en cada `GATE_CHECK` de `W0..W4`, alimenta a `f2-first-go-orquestador` y a los puntos `AUD-W0..AUD-FINAL` de `f2-auditoria-flujo-loop`.
