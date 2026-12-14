---
name: engineering-qa
description: Estándar de Ingeniería QA y verificación sistemática de software (Unit, Integration, Contract, E2E, Regression, cobertura y validación contra criterios de aceptación). Aplica la regla Verification-Before-Completion y detecta anti-patrones en suites de pruebas (.only, .skip, tests sin aserciones, aserciones tautológicas) mediante el CLI `seed qa` (`escanear|iniciar|auditar`).
---

# 🧪 `/engineering-qa` — Engineering QA & Verification-Before-Completion

> **Principio rector:** Que el código compile o "se vea bien" **NO** significa que funciona. Ningún cambio C2–C4 se marca como terminado sin **evidencia real de ejecución de pruebas** y trazabilidad contra los criterios de aceptación (`spec.md` / `tasks.md`).

---

## 1. Dónde encaja en el flujo natural del toolkit

- **Consume:** `tasks.md` / `spec.md` (`/pt #plan`), `docs/rutas/routes-map.json` (`/routes-architect`), `docs/backend/BACKEND_ARCHITECTURE.md` (`/backend-architect`) y código real implementado.
- **Trabaja junto a:** `/appsec-engineering` (seguridad), `/mock-free-audit` (cero mocks y Chaos Test) y `/frontend-review` (calidad UI).
- **Entrega evidencia a:** `/change-governance` (`CHG-XXXX`) antes de commit, PR o despliegue.

---

## 2. Pirámide de Pruebas Obligatoria

| Capa | Qué valida | Cuándo es obligatoria |
| :--- | :--- | :--- |
| **1. Unitarias** | Invariantes de dominio, cálculos, validadores y funciones puras | Todo cambio de lógica de negocio (`C1–C4`) |
| **2. Integración** | Service + BD/transacción real, rollback, idempotencia, concurrencia (`412`), RBAC y aislamiento `tenant_id` | Todo cambio en backend o BD (`C2–C4`) |
| **3. Contrato** | Payloads, headers y códigos HTTP (`200/201/400/401/403/404/409/412/422/500`) contra `routes-map.json` | Todo endpoint nuevo o modificado |
| **4. E2E** | Flujos críticos completos en UI/API (login, creación, flujo principal, errores) | Features mayores (`C3–C4`) y releases |
| **5. Regresión** | Suite previa completa en verde antes de fusionar | Siempre antes de cerrar `CHG-XXXX` |

---

## 3. Reglas de Calidad de Tests (`QA-001`–`QA-006`)

1. **Cero tests fantasma:** Prohibido dejar archivos de prueba sin aserciones reales (`QA-004`) o con aserciones tautológicas tipo `expect(true).toBe(true)` / `assert True` (`QA-005`).
2. **Cero `.only` en CI:** Prohibido commitear `it.only`, `test.only`, `describe.only` o `fit` (`QA-002`), ya que silencian el resto de la suite.
3. **Control de `.skip`:** Todo `.skip` / `@pytest.mark.skip` (`QA-003`) debe tener ticket/justificación temporal y nunca ocultar una regresión real.
4. **Verification-Before-Completion:** Antes de declarar éxito, ejecutar el comando real de tests y reportar exactamente el comando ejecutado, el conteo (`aprobadas / fallidas`) y la cobertura cuando aplique.

---

## 4. Protocolo de Trabajo (`Q0–Q4`)

1. **`Q0 · Escaneo:**` `seed qa escanear` (detecta runners de test, scripts y distribución unit/integration/e2e).
2. **`Q1 · Estrategia:**` Si no existe `docs/qa/QA_STRATEGY.md`, ejecuta `seed qa iniciar`.
3. **`Q2 · Mapeo de aceptación:**` Cruza cada criterio de aceptación de `spec.md` / `tasks.md` con al menos un test ejecutable.
4. **`Q3 · Auditoría de suite:**` Ejecuta `seed qa auditar --strict` para bloquear `.only`, tests sin aserciones o tautologías (`QA-001`–`QA-006`).
5. **`Q4 · Ejecución real y cierre:**` Corre la suite completa del proyecto + `seed escanear --strict` (`/mock-free-audit`) + `seed seguridad auditar --strict` (`/appsec-engineering`) y adjunta la evidencia a `/change-governance`.

---

## 5. Comandos CLI (`seed qa`)

```bash
seed qa escanear [--json]           # Detecta runners de test, scripts y conteo de suites
seed qa iniciar                     # Genera docs/qa/QA_STRATEGY.md y plantilla de reporte QA
seed qa auditar [--strict] [--json] # Audita salud real de los tests (QA-001..QA-006)
```

Consulta la guía completa de reglas y checklist en `references/qa-strategy-and-rules.md`.
