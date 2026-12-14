# Referencia AppSec — Reglas `SEC-001..SEC-010` y Cabeceras HTTP

---

## 1. Catálogo de Reglas Verificadas por `appsec-cli.mjs`

| Código | Severidad | Regla | Qué detecta y cómo mitigar |
| :--- | :---: | :--- | :--- |
| **`SEC-001`** | `CRITICAL` | Secreto o clave privada en código | `AKIA...`, `sk-...`, `ghp_...`, `BEGIN PRIVATE KEY`, o asignaciones literales a `JWT_SECRET`, `SERVICE_ROLE_KEY`, `API_SECRET`. Mover a variables de entorno y rotar clave. |
| **`SEC-002`** | `HIGH` | Token JWT/sesión en `localStorage` / `sessionStorage` | `localStorage.setItem('token'|'jwt'|'access_token'...)`. Migrar a cookie `HttpOnly` + `Secure` + `SameSite`. |
| **`SEC-003`** | `HIGH` | XSS potencial (`dangerouslySetInnerHTML` / `innerHTML`) | Uso sin `DOMPurify.sanitize(...)` ni sanitizer explícito. Sanitizar antes de renderizar o usar interpolación segura. |
| **`SEC-004`** | `HIGH` | Ejecución dinámica / Command Injection | `eval(...)`, `new Function(...)`, o `exec(...)` con interpolación `${...}`. Usar APIs seguras o `execFile` con arreglo de argumentos. |
| **`SEC-005`** | `HIGH` | CORS Wildcard inseguro | `Access-Control-Allow-Origin: *` o `origin: '*'` junto a `credentials: true`. Usar allowlist explícita desde variables de entorno. |
| **`SEC-006`** | `HIGH` | Hash débil para contraseñas | `md5` / `sha1` aplicado a variables `password`/`passwd`/`pwd`. Usar `Argon2id` o `bcrypt` (cost ≥12). |
| **`SEC-007`** | `CRITICAL` | Desactivación de verificación TLS | `rejectUnauthorized: false` o `NODE_TLS_REJECT_UNAUTHORIZED = '0'`. Mantener validación TLS activa. |
| **`SEC-008`** | `HIGH` | `.env` presente sin exclusión en `.gitignore` | Agregar `.env` y `.env.*` (excepto `.env.example`) a `.gitignore`. |
| **`SEC-009`** | `MEDIUM` | Cookie de sesión sin `httpOnly` o `sameSite` | Configurar `{ httpOnly: true, secure: true, sameSite: 'lax' }`. |
| **`SEC-010`** | `MEDIUM` | Falta baseline AppSec documental | Ejecutar `seed seguridad iniciar` para crear `docs/seguridad/APPSEC_BASELINE.md`. |

---

## 2. Cabeceras HTTP de Seguridad Recomendadas

```http
Content-Security-Policy: default-src 'self'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:; object-src 'none'; base-uri 'self'; frame-ancestors 'none';
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```
