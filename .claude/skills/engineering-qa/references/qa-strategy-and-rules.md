# Referencia QA — Reglas `QA-001..QA-006` y Verification-Before-Completion

---

## 1. Catálogo de Reglas Verificadas por `qa-cli.mjs`

| Código | Severidad | Regla | Qué detecta y cómo corregir |
| :--- | :---: | :--- | :--- |
| **`QA-001`** | `HIGH` | Ausencia total de pruebas | El proyecto tiene 0 archivos de test detectados. Crear al menos pruebas unitarias e integración para el módulo principal. |
| **`QA-002`** | `HIGH` | Test enfocado (`.only` / `fit` / `fdescribe`) | Desactiva silenciosamente el resto de la suite. Remover `.only` antes de cualquier commit. |
| **`QA-003`** | `MEDIUM` | Test saltado (`.skip` / `xit` / `pytest.mark.skip`) | Revisar si oculta una regresión; reactivar o documentar issue con fecha límite. |
| **`QA-004`** | `HIGH` | Archivo de prueba sin aserciones | Archivo de test sin `expect(`, `assert`, `should`, `toEqual`, `toBe`, `check(`. Agregar aserciones verificables de comportamiento. |
| **`QA-005`** | `HIGH` | Aserción tautológica | `expect(true).toBe(true)`, `expect(1).toBe(1)`, `assert True`. Reemplazar por aserción real sobre el sistema bajo prueba. |
| **`QA-006`** | `MEDIUM` | Falta estrategia QA documental | Ejecutar `seed qa iniciar` para crear `docs/qa/QA_STRATEGY.md`. |

---

## 2. Matriz de Pruebas por Nivel de Cambio (`C1–C4`)

| Nivel | Ejemplo | Pruebas mínimas exigidas |
| :--- | :--- | :--- |
| **`C1` (Menor)** | Copy, estilo puntual, refactor local | Unit + build/typecheck |
| **`C2` (Funcional)** | Nuevo endpoint, regla de negocio o pantalla | Unit + Integration + Contract + `backend/appsec auditar --strict` |
| **`C3` (Estructural)** | Nuevo módulo, cambio de BD o auth | Unit + Integration (DB real) + Contract + E2E flujo crítico + `mock-free-audit --strict` |
| **`C4` (Crítico)** | Pagos, seguridad, migración mayor | Todo `C3` + Regression completa + Chaos Test + evidencia en `CHG-XXXX` |
