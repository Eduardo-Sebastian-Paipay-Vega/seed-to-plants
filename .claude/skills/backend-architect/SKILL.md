---
name: backend-architect
description: Estándar de ingeniería y auditoría para la arquitectura interna del backend (capas Controller/Service/Repository, Domain/Application Services, fronteras de módulos, transacciones, idempotencia, concurrencia, colas/jobs, resiliencia de integraciones y manejo de excepciones RFC 9457). Complementa a /routes-architect y /db-guardian con CLI `seed backend` (`escanear|iniciar|auditar`).
---

# ⚙️ `/backend-architect` — Arquitectura Interna de Backend & Fronteras de Módulos

> **Principio rector:** Un buen backend no es una colección de endpoints con SQL incrustado. Cada módulo debe mantener **separación estricta de capas**, **fronteras limpias entre módulos**, **transacciones atómicas**, **idempotencia**, **concurrencia segura**, **resiliencia en integraciones** y **observabilidad sin fuga de datos**.

---

## 1. Dónde encaja en el flujo natural del toolkit

- **Consume:** `toolkit.config.json` (`/iniciar-toolkit`), `PROJECT_PLAYBOOK.md` + `AGENTS.md` (`/repo-playbook`), `spec/proposal + tasks.md` (`/pt #plan`), `docs/rutas/routes-map.json` (`/routes-architect`) y `docs/bd/DICCIONARIO_BD.md` (`/db-guardian`).
- **Gobierna:** El diseño interno, implementación y auditoría de capas y fronteras de módulos del backend (agnóstico de stack: Node/NestJS/Express/Fastify/Hono, Python/FastAPI/Django, Go, Java/Spring, .NET).
- **Entrega a:** `/mock-free-audit` (verificación real sin mocks) y `/change-governance` (`CHG-XXXX`).

---

## 2. Arquitectura de Capas y Fronteras (Obligatoria)

```text
HTTP / RPC / Queue Event
  │
  ▼
1. Controller / Router / Handler
   - SOLO parseo, validación de esquema/DTO (Zod/Pydantic/class-validator), Auth/RBAC guard y respuesta canónica.
   - PROHIBIDO: SQL directo, consultas ORM complejas, lógica de negocio o llamadas a repositorios de otros módulos.
  │
  ▼
2. Application Service / Use Case
   - Orquesta el caso de uso, abre/cierra transacciones (Unit of Work), valida idempotencia y emite eventos de dominio.
   - Única puerta de entrada pública entre módulos (vía interfaz o servicio exportado).
  │
  ▼
3. Domain (Entities / Value Objects / Domain Services)
   - Invariantes y reglas de negocio puras. Cero imports de HTTP, Express/FastAPI o clientes SQL.
  │
  ▼
4. Repository / Infrastructure Adapters
   - Consultas parametrizadas (cero interpolación SQL), paginación real, locking optimista/pesimista y prevención N+1.
   - Clientes externos SIEMPRE con timeout explícito, retry con backoff + jitter y validación de respuesta.
```

---

## 3. Los 8 Pilares Inquebrantables de Producción

1. **Fronteras de Módulos (Architecture Governance):** Un módulo `A` nunca importa internals (`repositories/`, `domain/`, `models/`) del módulo `B`; solo consume su interfaz pública o servicio de aplicación.
2. **Transacciones y Consistencia:** Toda mutación multi-tabla corre dentro de una transacción atómica. Si publica eventos/webhooks externos, usa patrón **Outbox** o publicación post-commit.
3. **Idempotencia:** Operaciones críticas (pagos, emisiones, reservas, webhooks, imports masivos) exigen `Idempotency-Key` o constraint `UNIQUE` + upsert determinista.
4. **Concurrencia Segura:** Recursos editables por múltiples usuarios usan **Optimistic Locking** (`version` / `ETag` / `If-Match` → `412 Precondition Failed`) o locking pesimista (`SELECT ... FOR UPDATE`) en saldos/stock.
5. **Excepciones Estandarizadas (RFC 9457 / Sobre Canónico):** Errores de dominio mapeados a códigos HTTP exactos (`400/401/403/404/409/412/422/429/500`). Prohibido devolver `err.stack`, mensajes SQL crudos o secretos. Incluir `traceId` solo en `≥500`.
6. **Background Jobs y Colas:** Tareas lentas (correos, PDFs, imports, webhooks, IA) corren en colas durables con reintentos idempotentes y Dead-Letter Queue (DLQ), nunca bloqueando el request HTTP ni con `setTimeout`.
7. **Resiliencia en Integraciones Externas:** Todo cliente HTTP (`fetch`, `axios`, `httpx`, `requests`) declara `timeout` explícito, manejo de `429/5xx`, backoff exponencial y circuit breaker/fallback cuando aplique.
8. **Observabilidad y Pruebas Reales:** Logger estructurado JSON con `correlationId` (sin PII ni secretos, sin `console.log` suelto) + tests unitarios de dominio e integración real contra BD/transacción.

---

## 4. Protocolo de Trabajo (`B0–B6`)

1. **`B0 · Escaneo:**` Ejecuta `seed backend escanear` para detectar stack real, capas y contratos existentes (`routes-map.json`, `DICCIONARIO_BD.md`).
2. **`B1 · Base documental:**` Si no existe `docs/backend/BACKEND_ARCHITECTURE.md`, ejecuta `seed backend iniciar` para generar el contrato de capas y `docs/backend/boundaries.json`.
3. **`B2 · Blueprint del módulo:**` Para features C2–C4, documenta el módulo usando `templates/module-blueprint.md` (entidades, casos de uso, transacciones, idempotencia, concurrencia y errores).
4. **`B3 · Implementación por capas:**` Implementa estrictamente de adentro hacia afuera (`Domain → Repository → Application Service → Controller`) respetando `routes-map.json` y `DICCIONARIO_BD.md`.
5. **`B4 · Auditoría estática estricta:**` Ejecuta `seed backend auditar --strict` para verificar cero violaciones `BE-001`–`BE-008`.
6. **`B5 · Verificación de ejecución:**` Corre los tests unitarios e integración reales + `seed escanear --strict` (`/mock-free-audit`).
7. **`B6 · Cierre:**` Registra el cambio en `/change-governance` (`CHG-XXXX`) y actualiza el contexto con `/actualizar-contexto`.

---

## 5. Comandos CLI (`seed backend`)

```bash
seed backend escanear [--json]           # Detecta stack backend, capas, ORM y contratos del toolkit
seed backend iniciar                     # Crea docs/backend/BACKEND_ARCHITECTURE.md y boundaries.json
seed backend auditar [--strict] [--json] # Audita violaciones de capas, SQL inseguro, timeouts, fronteras (BE-001..BE-008)
```

Consulta patrones detallados y catálogo completo de reglas en `references/backend-patterns-and-boundaries.md`.
