---
name: f2-seguridad-por-diseno
description: "Controles de seguridad obligatorios por capa del hexágono en Fase 2 (OWASP API Security Top 10, OWASP ASVS, mínimo privilegio): rol PoLP por esquema, SQL parametrizado, validación inbound, Zero Trust con ActorContext, autorización RBAC/BOLA, DTOs sin fuga de datos, eventos idempotentes firmados, logs sin PII, cero secretos en código y aislamiento de satélites. Úsala para diseñar, implementar o revisar la seguridad de cualquier módulo, WP o gate."
---

# Seguridad por diseño (por capa)

**ID:** SKL-F2-014 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-04 §5, §7.1; IN-01 §5; IN-02 §2.3 · **Necesidades:** NEC-010, NEC-012

## Propósito y función
Matriz única de controles de seguridad verificables. La usan los implementadores al construir y `AGT-F2-SECURITY-REVIEW-001` para revisar de forma independiente.

## Cuándo usarla / cuándo no
- **Usar:** en cada WP de capa (consulta), al cierre de cada módulo (revisión) y en el gate W4.
- **No usar:** para reglas arquitectónicas no de seguridad (→ `f2-estandar-monolito-hexagonal-go`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| Código del módulo / diff del WP | Go/SQL | implementadores | Sí |
| Clasificación de datos y matriz de permisos por CU (PII, credenciales, financieros, públicos) | blueprint / F1-ART-06 | planificador | Sí |
| Informe `gosec` y pruebas de acceso denegado | texto | QA | Sí |

## Procedimiento
1. **Clasificar datos** que maneja el módulo y la matriz rol/scope × CU.
2. Recorrer la **matriz de controles** capa por capa y marcar PASS/FAIL con evidencia (archivo:línea, prueba, salida de herramienta).
3. Para cada FAIL asignar prioridad: P0 (explotable o fuga de datos/credenciales), P1 (control obligatorio ausente), P2 (control parcial), P3 (mejora).
4. Emitir informe; cualquier P0/P1 bloquea el `DONE` del WP o el gate.

## Reglas incorporadas
| REG | Capa | Control (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- | --- |
| REG-070 | PostgreSQL | `role_<m>` con permisos solo en su esquema y `REVOKE ALL ON SCHEMA public`; la BD bloquea consultas cruzadas aunque falle la revisión. | OBL | Prueba negativa con el rol |
| REG-061 | Consultas | 100 % parametrizadas (`pgx` `$1,$2`); prohibida concatenación. | OBL | `gosec` G201/G202 + grep |
| REG-071 | Inbound | OWASP API1/3/4: esquema estricto, límite de body, rate limiting, timeout por petición, rechazo de campos desconocidos. | OBL | `httptest` 400/413/429 |
| REG-072 | AuthN/AuthZ | AuthN en `platform/security` (JWT/OAuth2/mTLS) → `ActorContext{UserID, TenantID, Roles}` en `ctx`; Zero Trust interno. | OBL | Prueba de middleware |
| REG-058 | Aplicación | RBAC + autorización a nivel de objeto (BOLA, ownership) antes de mutar. | OBL | Pruebas de acceso denegado |
| REG-057 | Dominio | VO impiden estados inválidos (montos negativos, emails malformados, transiciones ilegales). | OBL | Pruebas unitarias |
| REG-073 | `public/` | DTOs mínimos; nunca hashes, secretos, tokens ni errores SQL (`pgx.ErrNoRows`). | OBL | Revisión de DTO |
| REG-030 | `public/` | Errores contractuales sin detalles técnicos. | OBL | Prueba |
| REG-074 | Eventos | `event_id` + `correlation_id`, metadatos firmados/validados, procesamiento idempotente (anti-repetición, anti-doble cargo). | OBL | Prueba de doble entrega |
| REG-066 | Eventos | Tabla `processed_events` por consumidor. | OBL | DDL + prueba |
| REG-075 | Logs | Enmascarar PII y secretos; auditoría inmutable de comandos críticos (quién, qué, cuándo, resultado). | OBL | Prueba del logger + revisión |
| REG-076 | Secretos | 0 credenciales/claves en código; solo entorno o *Secret Manager* en `cmd/server`. | OBL | `gosec` G101 + grep |
| REG-077 | Satélites | Sin credenciales de BD principal; código no confiable en sandbox Rust con límites CPU/RAM/red. | OBL | Revisión |
| REG-038 | Satélites | Python/Rust no alteran estado ni acceden a PostgreSQL. | OBL | Revisión |
| REG-082 | Validación | SAST (`gosec`), verificación de consultas parametrizadas, pruebas BOLA/RBAC. | OBL | Informe QA |
| REG-006 | BD | 0 accesos a esquemas ajenos (defensa en profundidad con REG-070). | OBL | Grep + rol |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-SEC-01 | `reports/subagents/SEC-<modulo|WP>-<fecha>.md` | Informe de revisión | MD | Orquestador, auditor de flujo |

```markdown
# Revisión de seguridad — <modulo|WP> — <fecha>
Estado: PASS | FAIL | BLOCKED · Clasificación de datos: <PII|credenciales|financieros|públicos>
| ID | Prioridad | REG | Control | Resultado | Ubicación | Evidencia | Impacto | Corrección |
gosec: <resumen> · Pruebas BOLA/RBAC: <n verdes / n> · Riesgos residuales: …
```

## Verificación
- [ ] CHK-01 (REG-070, REG-061, REG-006): BD con PoLP y SQL parametrizado.
- [ ] CHK-02 (REG-071, REG-072, REG-058): inbound endurecido y authz por objeto.
- [ ] CHK-03 (REG-073, REG-075, REG-076): sin fuga de datos, logs sin PII, sin secretos.
- [ ] CHK-04 (REG-074, REG-066): eventos idempotentes y validados.
- [ ] CHK-05 (REG-077, REG-038): satélites aislados (si existen).

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Falso PASS por falta de herramienta | `gosec` ausente → `BLOCKED` (SUP-015) | Herramienta no disponible |
| Revisión por el propio autor | Revisor independiente `review_only` | Autor = revisor → invalidar |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/blueprints/inventory.module_blueprint.yaml` (clasificación de datos/permisos con frontmatter/dependencias) y salida de `gosec` → Salida `reports/subagents/SEC-inventory.md` y matriz auditable `reports/subagents/SEC-inventory.yaml`.
- **Reglas RFC 2119:** Todo módulo DEBE cumplir mínimo privilegio en BD (`role_<m>`), SQL parametrizado, validación inbound OWASP, RBAC + BOLA antes de mutar y `0` secretos en código. El revisor NO DEBE ser el mismo agente autor del código ni emitir `PASS` si `gosec` no está disponible (`SUP-015`).
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | `gosec` no está instalado en el entorno | Omitir SAST y marcar `PASS` por inspección visual | Emitir estado `BLOCKED` (`SUP-015`) hasta disponer de evidencia SAST |
  | Endpoint autenticado pero sin chequeo de `TenantID`/dueño | Asumir que el JWT basta para autorizar el objeto | Clasificar como `P0`/`P1` BOLA (`REG-058`) y bloquear `DONE` |
- **Trío de ejemplos:**
  - *Caso válido:* `role_inventory` revocado en `public`, `gosec` con `0` hallazgos, pruebas BOLA/RBAC verdes, logs con PII enmascarada y `0` campos sensibles en `public/dto.go` → `PASS`.
  - *Caso borde:* Módulo con satélite Rust en sandbox sin red ni credenciales PostgreSQL, validado mediante `ADR-SAT` y límites estrictos de CPU/RAM (`REG-077`).
  - *Caso inválido:* Clave JWT hardcodeada en un test/config, `fmt.Sprintf` en SQL (`G201`) o DTO público que devuelve `PasswordHash` → `FAIL` (`P0`).

## Trazabilidad
Origen: IN-04 §5, §7.1; IN-01 §5; IN-02 · REG-006, 030, 038, 057, 058, 061, 066, 070…077, 082 · **Handoff y siguiente paso:** alimenta la transición de `GATE_CHECK` en `f2-first-go-orquestador` y los gates `AUD-W1..AUD-FINAL` en `f2-auditoria-flujo-loop`.
