# Referencia Técnica — Arquitectura de Infraestructura AS-IS / TO-BE en 6 Capas

---

## 1. Matriz de Componentes, Función y Cuándo se Necesita

| Componente | Función | ¿Cuándo es necesario? |
| :--- | :--- | :--- |
| **DNS** | Traduce dominios a destinos de red | **Siempre** |
| **CDN** | Distribuye contenido estático y caché pública globalmente | **Casi siempre** |
| **WAF / DDoS** | Filtra solicitudes maliciosas y protege contra abuso | **Siempre** en sistemas expuestos a Internet |
| **SSL / TLS** | Cifrado en tránsito y terminación segura | **Siempre** |
| **Load Balancer / Gateway** | Distribuye tráfico y aplica rate limiting entre instancias | Cuando existen múltiples instancias o APIs expuestas |
| **PostgreSQL** | Persistencia relacional, transacciones ACID e integridad | Cuando el dominio requiere datos estructurados y consistentes |
| **Redis** | Caché en memoria, sesiones, rate limit y datos temporales | Cuando necesitas reducir latencia y carga sobre PostgreSQL |
| **Message Queue** | Desacopla procesos pesados o lentos (PDFs, correos, imports) | Cuando existen tareas asíncronas o picos de escritura |
| **Object Storage (R2 / S3)** | Almacena archivos, imágenes y documentos fuera de la BD | Cuando el sistema maneja archivos o multimedia |
| **Observabilidad** | Métricas, logs centralizados, trazas y alertas | **Obligatorio en producción** |

---

## 2. Arquitectura Híbrida Recomendada (Ejemplo Cloudflare + Servicios Administrados)

No todo debe forzarse dentro de un solo runtime. En backends tradicionales con alta carga transaccional (ej. Django, Go, NestJS + PostgreSQL):

- **Cloudflare (Perímetro y Servicios Edge):** DNS, CDN, WAF, DDoS, SSL/TLS, Rate Limiting, Pages/Workers (frontend y lógica edge compatible), **R2** (archivos), **Queues** (colas), **KV** (datos efímeros), **Durable Objects** (coordinación en tiempo real) y **Hyperdrive** (optimización de conexiones hacia PostgreSQL externo).
- **Proveedor de Infraestructura / Administrado Externo:** API principal (cuando usa runtime tradicional como Django/Go), **PostgreSQL administrado** y **Redis administrado**.
- **Observabilidad:** Sentry (errores), Grafana/Prometheus/OTel (métricas y trazas), logs JSON centralizados y alertas de disponibilidad.

---

## 3. Jerarquía de Caché en 4 Niveles

```text
Nivel 1 · Navegador       -> Assets estáticos, fuentes, imágenes inmutables (Cache-Control)
Nivel 2 · CDN / Edge      -> Contenido público global y respuestas HTTP públicas cacheables
Nivel 3 · Redis           -> Sesiones, resultados frecuentes de consulta, caché de aplicación con TTL
Nivel 4 · PostgreSQL      -> Fuente única de verdad persistente (Source of Truth)
```

**Regla de seguridad:** Nunca almacenar datos privados o específicos de un usuario/tenant en caché pública compartida (CDN/Edge). Controlar siempre clave (`tenant/user/version`), TTL e invalidación explícita.

---

## 4. Roadmap de Implementación en 6 Fases

| Fase | Componentes | Prioridad |
| :--- | :--- | :---: |
| **Fase 1 · Fundamentos** | DNS, SSL/TLS, CDN, WAF, Frontend, Backend (monolito modular), PostgreSQL | **Esencial** |
| **Fase 2 · Rendimiento** | Redis administrado, caché HTTP por niveles, índices y optimización de queries | **Alta** |
| **Fase 3 · Procesamiento** | Colas asíncronas (Queues), Object Storage (R2/S3) | **Según necesidad** |
| **Fase 4 · Escalabilidad** | Load Balancer, múltiples instancias stateless, réplicas de lectura + pruebas de carga | **Según carga** |
| **Fase 5 · Observabilidad** | Métricas, logs centralizados, trazas distribuidas, Sentry y alertas | **Alta en producción** |
| **Fase 6 · Alta Disponibilidad** | Backups automáticos, pruebas de restauración, redundancia y plan DR | **Alta en producción** |

---

## 5. Principios Arquitectónicos No Negociables

1. **Monolito modular primero:** Organizar por dominios funcionales antes de fragmentar en microservicios.
2. **PostgreSQL como fuente de verdad:** Redis acelera lecturas; nunca reemplaza la persistencia transaccional.
3. **Redis separado y gobernado:** Políticas explícitas de expiración (`TTL`), `maxmemory-policy` y límites de conexión.
4. **Infraestructura reproducible:** Configuración versionada (IaC / Docker / `wrangler.jsonc` / CI), cero cambios manuales opacos en consola.
5. **Medir antes de escalar:** Resolver consultas N+1, índices faltantes y pool de conexiones, y validar con pruebas de carga (`k6` / `Locust`) antes de multiplicar nodos.
