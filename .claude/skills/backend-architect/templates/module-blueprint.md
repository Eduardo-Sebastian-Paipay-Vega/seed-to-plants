# Blueprint Técnico de Módulo Backend — `<NOMBRE_MODULO>`

- **Módulo:** `<modulo>`
- **Fecha:** `YYYY-MM-DD`
- **Spec / Cambio origen:** `spec.md` / `proposal.md` / `CHG-XXXX`
- **Contratos enlazados:** `docs/rutas/routes-map.json` · `docs/bd/DICCIONARIO_BD.md`

---

## 1. Frontera del Módulo
- **Responsabilidad única:** `<Qué posee este módulo>`
- **Tablas/Entidades propias:** `<tabla_1, tabla_2>`
- **Interfaz pública exportada:** `<ModuloService / puertos expuestos>`
- **Dependencias permitidas hacia otros módulos:** `<solo servicios públicos autorizados>`
- **Fuera de alcance (Out-of-Scope):** `<Qué NO debe hacer este módulo>`

## 2. Mapa de Capas
| Capa | Ruta de archivo | Responsabilidad |
| :--- | :--- | :--- |
| Controller / Router | `src/modules/<modulo>/controllers/...` | Validación DTO, Auth/RBAC, respuesta HTTP |
| Application Service | `src/modules/<modulo>/services/...` | Orquestación, transacciones, idempotencia |
| Domain | `src/modules/<modulo>/domain/...` | Invariantes puras y reglas de negocio |
| Repository | `src/modules/<modulo>/repositories/...` | Persistencia parametrizada y locks |
| Jobs / Adapters | `src/modules/<modulo>/jobs/...` | Tareas asíncronas, clientes externos con timeout |

## 3. Transacciones, Idempotencia y Concurrencia
- **Operaciones transaccionales:** `<Listar casos de uso atómicos>`
- **Estrategia de idempotencia:** `<Idempotency-Key / constraint UNIQUE>`
- **Control de concurrencia:** `<Optimistic locking (version/If-Match -> 412) o SELECT FOR UPDATE>`
- **Colas / Jobs / Integraciones externas:** `<Timeout ms, retries, DLQ>`

## 4. Matriz de Errores y Seguridad
| Caso | Código HTTP | Código Interno | Acción / Log |
| :--- | :---: | :--- | :--- |
| Payload inválido | `422` | `VALIDATION_ERROR` | Sin stack trace |
| Sin permiso RBAC/ABAC | `403` | `FORBIDDEN` | Auditoría de intento |
| Conflicto de versión | `412` | `PRECONDITION_FAILED` | Releer recurso |
| Error inesperado | `500` | `INTERNAL_ERROR` | `traceId` + log JSON |

## 5. Estrategia de Pruebas
- [ ] **Unitarias (Domain):** invariantes y transiciones de estado.
- [ ] **Integración (Service + DB real):** transacciones, rollback, idempotencia y concurrencia.
- [ ] **Contrato (HTTP):** validación contra `routes-map.json`, códigos `401/403/409/412/422`.
- [ ] **Auditoría:** `seed backend auditar --strict` + `seed escanear --strict`.
