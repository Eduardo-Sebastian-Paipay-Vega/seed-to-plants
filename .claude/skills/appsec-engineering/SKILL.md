---
name: appsec-engineering
description: Estándar de ingeniería de ciberseguridad (AppSec & DevSecOps) integrado en el flujo principal de diseño e implementación: OWASP Top 10 (XSS, SQLi, CSRF, SSRF, IDOR/BOLA), IAM/JWT en cookies HttpOnly, RBAC/ABAC, aislamiento multi-tenant, validación estricta de entradas, CORS, Rate Limiting, cabeceras HTTP de seguridad, gestión de secretos y auditoría de dependencias. Incluye CLI `seed seguridad` (`escanear|iniciar|auditar`).
---

# 🛡️ `/appsec-engineering` — AppSec Engineering & DevSecOps (Security-by-Design)

> **Principio rector:** La seguridad no es una revisión opcional al final del sprint. Es un **requisito transversal obligatorio** durante el diseño (`/routes-architect`, `/db-guardian`), la construcción (`/backend-architect`, `/screen-builder-sdd`) y antes de cerrar cualquier cambio (`/change-governance`).

---

## 1. Dónde encaja en el flujo natural del toolkit

- **Se activa automáticamente** al crear o modificar: endpoints API/WS, flujos de login/sesión/permisos, formularios con entrada de usuario, consultas a BD, middlewares de servidor, configuraciones CORS/headers, webhooks o integraciones externas.
- **Complementa a:** `/backend-architect` (capas y fronteras), `/routes-architect` (RBAC por ruta), `/db-guardian` (RLS y PII) y `/mock-free-audit` (verificación real).

---

## 2. Los 7 Controles Obligatorios (Security-by-Design)

1. **OWASP Top 10 en tiempo de código:**
   - **XSS:** sanitizar HTML dinámico (`DOMPurify` / sanitizer auditado); prohibido `dangerouslySetInnerHTML` o `innerHTML` crudo.
   - **SQLi / NoSQLi:** solo consultas parametrizadas (`$1`, `?`, ORM); prohibida toda interpolación en SQL.
   - **CSRF:** cookies con `SameSite=Lax|Strict` + validación `Origin`/`Referer` o token anti-CSRF en mutaciones.
   - **SSRF:** si el servidor llama a URLs externas provistas por el cliente, validar protocolo `https://`, allowlist de dominios y bloquear rangos privados (`127.0.0.1`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.169.254`).
   - **IDOR / BOLA:** toda lectura/escritura por `:id` verifica pertenencia de usuario y `tenant_id` en el servidor.
2. **IAM, Sesiones y Contraseñas:**
   - Tokens JWT/sesión **solo** en cookies `HttpOnly`, `Secure`, `SameSite=Lax|Strict`. **Prohibido** `localStorage`/`sessionStorage` para tokens de acceso/refresh.
   - Contraseñas con `Argon2id` o `bcrypt` (costo ≥12); prohibido `MD5`/`SHA1`/`SHA256` simple.
3. **Autorización Server-Side (RBAC + ABAC + Multi-Tenant):**
   - La autorización se exige en middleware/servicio del servidor y políticas RLS de BD (nunca solo ocultando botones en UI).
   - En sistemas multi-tenant, el `tenant_id` viene **siempre** del contexto autenticado (sesión/JWT), jamás del `req.body` sin validación de rol.
4. **Validación Estricta de Entradas:**
   - Todo `body`, `query` y `params` pasa por esquemas estrictos (`Zod`, `Valibot`, `Pydantic`, `class-validator`) que rechazan o eliminan campos no declarados.
5. **Protección de APIs (CORS, Rate Limiting y Cabeceras):**
   - CORS restringido a orígenes explícitos de `.env` (prohibido `*` con credenciales).
   - Rate limiting en auth (ej. ≤5 req/min por IP) y APIs públicas sensibles.
   - Cabeceras obligatorias: `CSP`, `HSTS`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
6. **Gestión de Secretos y TLS:**
   - Cero credenciales, llaves privadas o tokens reales en código fuente o repositorios.
   - `.env*` cubierto en `.gitignore`. Prohibido `rejectUnauthorized: false` o `NODE_TLS_REJECT_UNAUTHORIZED=0`.
7. **Cadena de Suministro (Dependencias):**
   - Ejecutar `npm audit` / `pnpm audit` / `pip-audit` al incorporar o actualizar dependencias; bloquear CVEs `CRITICAL/HIGH` sin mitigación documentada.

---

## 3. Protocolo de Ejecución (`S0–S4`)

1. **`S0 · Escaneo:**` `seed seguridad escanear` (detecta `.gitignore`, `.env`, gestor de paquetes, middlewares de seguridad y baseline).
2. **`S1 · Baseline:**` Si no existe `docs/seguridad/APPSEC_BASELINE.md`, ejecuta `seed seguridad iniciar`.
3. **`S2 · Auditoría estática:**` `seed seguridad auditar --strict` para validar cero hallazgos `CRITICAL/HIGH` (`SEC-001`–`SEC-010`).
4. **`S3 · Dependencias:**` Corre el auditor nativo de dependencias del stack (`npm audit --omit=dev` / `pip-audit`).
5. **`S4 · Evidencia:**` Adjunta el resultado de `auditar --strict` al PR o registro `CHG-XXXX` (`/change-governance`).

---

## 4. Comandos CLI (`seed seguridad` / `seed appsec`)

```bash
seed seguridad escanear [--json]           # Inspecciona postura base de seguridad del proyecto
seed seguridad iniciar                     # Genera docs/seguridad/APPSEC_BASELINE.md
seed seguridad auditar [--strict] [--json] # Audita reglas SEC-001..SEC-010 sobre el código fuente
```

Consulta el catálogo completo de reglas `SEC-001`–`SEC-010` y cabeceras HTTP en `references/owasp-and-sec-rules.md`.
