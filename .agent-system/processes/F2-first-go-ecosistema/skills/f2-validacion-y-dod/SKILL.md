---
name: f2-validacion-y-dod
description: "Estrategia de validación por capa y Definition of Done de Fase 2 First Go: ejecuta verification_cmd, tests/arch, pruebas unitarias, de contrato, de integración (rol PoLP), E2E, cobertura mínima 80% y gosec, y produce la evidencia que permite pasar un WP de GATE_CHECK a DONE o cerrar el exit gate de una ola. Úsala siempre antes de declarar terminado un WP, un módulo o una ola."
---

# Validación por capa y Definition of Done

**ID:** SKL-F2-015 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-04 §7; IN-05 R-10, §4.3, §5.2; IN-03 R-05 · **Necesidades:** NEC-011

## Propósito y función
Convierte "creo que está terminado" en evidencia ejecutada y reproducible. Ningún WP pasa a `DONE` sin esta evidencia (REG-101).

## Cuándo usarla / cuándo no
- **Usar:** en `GATE_CHECK` de cada WP, al cerrar un módulo (DoD) y en cada exit gate de ola.
- **No usar:** para corregir el código (QA solo ejecuta y reporta).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| WP (`verification_cmd`, `layer_target`, `module_id`) | YAML | plan | Sí |
| Árbol del repositorio en el commit a verificar | Go | implementadores | Sí |
| PostgreSQL de prueba (para `integration`/`e2e`) | servicio | entorno de CI | Según capa |

## Procedimiento
1. **Registrar contexto**: commit (`git rev-parse HEAD`), versión de Go, WP, fecha.
2. **Ejecutar `verification_cmd`** del WP tal cual (si falta: `go test -race ./internal/modules/<module_id>/... && go test ./tests/arch/...`, REG-113).
3. **Ejecutar siempre** `go test ./tests/arch/...` (REG-101, REG-005).
4. **Por capa**:
   - `domain`/`application`: `go test -race -coverprofile=cover.out ./internal/modules/<m>/{domain,application}/...` → cobertura ≥ **80 %** (rec. 90 %); < 80 % ⇒ FAIL (REG-109). Comprobar que cada función interna/regla/authz del blueprint tiene ≥1 prueba (REG-078; CON-003).
   - `public`/`inbound`: pruebas de contrato (REG-079).
   - `outbound`: `go test -race -tags=integration …` con conexión `role_<m>` y prueba negativa de acceso cruzado (REG-080).
   - `e2e` (W4): `go test -tags=e2e ./tests/e2e/...`.
5. **Seguridad**: `gosec ./internal/modules/<m>/...` (y `./...` en gates de ola) + pruebas BOLA/RBAC presentes (REG-082). `gosec` no instalado ⇒ `BLOCKED` (SUP-015).
6. **DoD del módulo** (tras su WP `inbound`): checklist REG-083 completo.
7. **Exit gate de ola**: ejecutar el `exit_gate` declarado y los criterios de REG-088…092.
8. **Emitir evidencia** y proponer al orquestador la transición (`GATE_CHECK → DONE` o `→ IN_PROGRESS`); QA **no** cambia el ledger.

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-101 | `DONE` solo con `verification_cmd` + `go test ./tests/arch/...` verdes. | OBL | Salida adjunta |
| REG-005 / REG-081 | `tests/arch` en cada ejecución: 0 imports ilegales, 0 infra en dominio, DAG. | OBL | Salida |
| REG-078 | Unitarias en memoria de cada función, invariante, regla y authz. | OBL | Mapa blueprint→prueba |
| REG-079 | Contrato: compatibilidad v1, serialización, mapeo de errores. | OBL | Salida |
| REG-080 | Integración con migraciones reales y rol PoLP. | OBL | Salida |
| REG-082 | `gosec` + parametrización + pruebas BOLA/RBAC. | OBL | Salida |
| REG-083 | DoD: blueprint completo; estructura R-01; contratos R-03/R-10; BD R-04/R-06 + PoLP; aislamiento R-05/07/08/09; pruebas unit/integración/contrato/seguridad 100 % verdes; seguridad verificada; gobernanza políglota. | OBL | Checklist |
| REG-106 | `GATE_CHECK → DONE` si todo PASS; si no `→ IN_PROGRESS`. | OBL | Propuesta al orquestador |
| REG-109 | Cobertura `domain`+`application` ≥ 80 % (rec. 90 %+). | OBL | `go tool cover -func` |
| REG-113 | `verification_cmd` por defecto si falta. | OBL | Comando ejecutado |
| REG-088…092 | Criterios de exit gate de W0…W4. | OBL | Salida |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-QA-01 | `reports/subagents/QA-<WP-ID>-<fecha>.md` | Evidencia de verificación (matriz requisito→prueba→resultado) | MD | Orquestador, auditor |
| OUT-QA-02 | `reports/subagents/DOD-<modulo>-<fecha>.md` | Checklist DoD | MD | Orquestador, auditor |

```markdown
# QA — <WP-ID> — commit <sha> — go <versión> — <fecha>
Propuesta: GATE_CHECK → DONE | GATE_CHECK → IN_PROGRESS | BLOCKED
| Paso | Comando exacto | Exit code | Resultado | Extracto de salida |
Cobertura domain/application: <xx.x %> (mín. 80 %)
Matriz | REG/CU | Prueba | Resultado |
```

## Verificación
- [ ] CHK-01 (REG-101): comando + exit code registrados para `verification_cmd` y `tests/arch`.
- [ ] CHK-02 (REG-109): cobertura numérica registrada.
- [ ] CHK-03 (REG-083): DoD completo por módulo.
- [ ] CHK-04: ningún resultado inferido sin ejecución.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Pruebas omitidas por entorno ausente | Marcar `BLOCKED`, nunca PASS | Sin BD para integración → `BLOCKED` |
| Pruebas inestables | Repetir 3 veces con `-count=1`; reportar intermitencia | Intermitente → FAIL |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/implementation-plan.yaml` (`verification_cmd`, con frontmatter/dependencias del WP) y `dds-f2-plan/state/wp-status.yaml` → Salida `reports/subagents/QA-WP-W2-001.md`, `reports/subagents/DOD-inventory.md` y resumen estructurado `reports/subagents/QA-summary.yaml`.
- **Reglas RFC 2119:** `AGT-F2-QA-001` DEBE ejecutar realmente `verification_cmd` y `go test ./tests/arch/...`, exigiendo cobertura `>= 80 %` en `domain` + `application` (`REG-109`). QA NO DEBE editar código de negocio, inferir resultados sin ejecución ni modificar `dds-f2-plan/state/wp-status.yaml`.
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | PostgreSQL de prueba no disponible en WP `outbound`/`e2e` | Dar `PASS` solo con compilación o mocks | Marcar `BLOCKED` hasta contar con PostgreSQL real y `role_<m>` |
  | Test pasa al reintentar pero falló en la primera corrida | Ignorar el fallo intermitente | Ejecutar `3` corridas con `-count=1`; si es *flaky*, dictaminar `FAIL` |
- **Trío de ejemplos:**
  - *Caso válido:* `verification_cmd` exit `0`, `tests/arch` exit `0`, cobertura `88.4 %`, `gosec` limpio y prueba negativa de `role_<m>` verde → propone `GATE_CHECK → DONE`.
  - *Caso borde:* WP `public` de `W1` sin lógica de `domain`/`application` aún creada: valida compilación, `contract_test.go` golden JSON y `tests/arch` (`REG-079`/`REG-089`).
  - *Caso inválido:* Cobertura `74.2 %` en `domain`+`application` o informe QA sin extracto real ni exit code de `tests/arch` → propone `GATE_CHECK → IN_PROGRESS` (`FAIL`).

## Trazabilidad
Origen: IN-04 §7, IN-05 R-10/§5.2, IN-03 R-05 · REG-005, 078…083, 088…092, 101, 106, 109, 113 · **Handoff y siguiente paso:** entrega evidencia verificada a `f2-first-go-orquestador` y a los gates `V1..V5` de `f2-auditoria-flujo-loop`.
