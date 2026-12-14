# Referencia Técnica — Patrones de Backend, Fronteras de Módulos y Reglas `BE-001..BE-008`

---

## 1. Catálogo de Reglas Verificadas por `backend-cli.mjs`

| Código | Severidad | Regla | Qué detecta y cómo corregir |
| :--- | :---: | :--- | :--- |
| **`BE-001`** | `HIGH` | Violación de capa (SQL/ORM en Controller) | Consultas directas (`prisma.*.find`, `db.query`, `.objects.filter`, `SELECT `) dentro de `controllers/`, `routes/` o `views.py`. Mover a `repositories/` o `services/`. |
| **`BE-002`** | `CRITICAL` | Interpolación insegura de SQL (SQLi) | Template literals o f-strings que interpolan variables dentro de `SELECT/INSERT/UPDATE/DELETE`. Usar parámetros enlazados (`$1`, `?`, ORM). |
| **`BE-003`** | `HIGH` | Llamada HTTP externa sin timeout | Uso de `fetch(...)`, `axios.*(...)`, `requests.*(...)` o `httpx.*(...)` sin `timeout` ni `signal` / `AbortSignal.timeout`. Agregar timeout explícito (ej. `5000–15000 ms`). |
| **`BE-004`** | `HIGH` | Excepción silenciada | Bloques `catch (...) {}` vacíos o `except: pass` que ocultan fallos reales. Registrar con contexto estructurado y relanzar o mapear a error de dominio. |
| **`BE-005`** | `HIGH` | Fuga de stack trace o secreto en respuesta | Respuestas HTTP que devuelven `err.stack` o credenciales embebidas en código. Usar sobre canónico / RFC 9457 con `traceId` interno. |
| **`BE-006`** | `MEDIUM` | `console.log` en código backend | Reemplazar por logger estructurado (`pino`, `winston`, `structlog`, `logging`) con `correlationId` y redacción de PII. |
| **`BE-007`** | `HIGH` | Violación de frontera entre módulos | Archivo dentro de `modules/<A>/` que importa `../<B>/repositories/` o `../<B>/domain/` directamente. Importar únicamente desde el entrypoint público del módulo `<B>`. |
| **`BE-008`** | `MEDIUM` | Falta contrato documental backend | No existe `docs/backend/BACKEND_ARCHITECTURE.md`. Ejecutar `seed backend iniciar`. |

---

## 2. Matriz de Decisión Arquitectónica

| Escenario | Patrón recomendado | Regla clave |
| :--- | :--- | :--- |
| **API CRUD + reglas de negocio medias** | **Modular Monolith por Capas** (`Controller → Service → Repository`) | Cada módulo encapsula sus tablas y expone solo su servicio público. |
| **Dominio complejo / múltiples integraciones** | **Arquitectura Hexagonal / Clean** (`Domain → Application → Ports & Adapters`) | El dominio no importa frameworks, ORM ni SDKs externos. |
| **Operaciones financieras, stock o reservas** | **Transacción ACID + Optimistic/Pessimistic Locking + `Idempotency-Key`** | Nunca leer-modificar-guardar sin lock ni clave de idempotencia. |
| **Integración con webhooks, correos, PDFs o IA** | **Outbox + Cola durable + Worker con DLQ** | El endpoint responde `202 Accepted` y el worker procesa de forma idempotente. |
| **Multi-tenant (SaaS / institucional)** | **Contexto de tenant obligatorio en middleware + filtro en Repository + RLS** | Prohibido ejecutar queries globales sin `tenant_id` explícito salvo rol superadmin auditado. |

---

## 3. Estándar de Manejo de Errores (RFC 9457 / Sobre Canónico)

- **Errores de validación (`400` / `422`):** Lista de campos con código y mensaje accionable.
- **Autenticación (`401`) vs Autorización (`403`):** `401` sin sesión válida; `403` autenticado pero sin permiso RBAC/ABAC (nunca cerrar sesión por un `403`).
- **Conflicto de estado (`409`) y concurrencia (`412`):** `409` para duplicados/transición inválida; `412 Precondition Failed` cuando `If-Match` / `version` no coincide.
- **Error interno (`500`):** Mensaje genérico seguro + `traceId` correlacionado con los logs estructurados; **jamás** exponer `stack`, consultas SQL ni nombres internos de infraestructura.
