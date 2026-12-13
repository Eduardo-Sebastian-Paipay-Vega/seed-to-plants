---
name: infra-as-is-to-be
description: Documentación técnica de Pre-Arquitectura de Infraestructura (AS-IS) y Arquitectura Objetivo Escalable (TO-BE) en 6 capas lógicas (Perímetro/Edge, Gateway/Entrada, Aplicación, Datos/Caché 4 niveles/Colas/R2, Observabilidad y Alta Disponibilidad/Seguridad). Evalúa despliegues híbridos (ej. Cloudflare Edge/R2/Queues/KV/DO/Hyperdrive + API/PostgreSQL/Redis administrados) y genera roadmap por fases (`1..6`) mediante `autopilot infra` (`escanear|iniciar|verificar`).
---

# 🏗️ `/infra-as-is-to-be` — Pre-Arquitectura (AS-IS) & Arquitectura Objetivo (TO-BE)

> **Principio rector:** Diseñar una infraestructura profesional, escalable y distribuida separando **responsabilidades lógicas** (no necesariamente servidores sueltos) y evitando forzar todo en un solo runtime cuando conviene una **arquitectura híbrida**. Documenta primero **cómo está hoy el sistema (`AS-IS` / PRE)** y luego **cómo debe evolucionar por fases (`TO-BE`)** con evidencia real.

---

## 1. Dónde encaja en el flujo natural del toolkit

- **Consume:** `toolkit.config.json` (`/iniciar-toolkit`), `PROJECT_PLAYBOOK.md` (`/repo-playbook`), `docs/backend/BACKEND_ARCHITECTURE.md` (`/backend-architect`) y los manifiestos/IaC reales del repositorio.
- **Genera en `docs/infraestructura/`:**
  1. `INFRA_AS_IS.md` — Fotografía actual (PRE) con etiquetas `CONFIRMADO | INFERIDO | NO IDENTIFICADO | AUSENTE`.
  2. `INFRA_TO_BE.md` — Arquitectura objetivo en 6 capas, jerarquía de caché de 4 niveles, matriz híbrida y diagramas Mermaid.
  3. `INFRA_GAP_ROADMAP.md` — Brechas `AS-IS → TO-BE` priorizadas en **6 fases** (sin contratar 15 servicios el día 1).
  4. `infra-baseline.json` — Inventario mecánico detectable por CLI.
- **Entrega a:** `/cl-flare` (si despliega Edge/Workers/R2/Queues en Cloudflare), `/update-main-staging` (si despliega en GCP) o `/pt #plan` para ejecutar cada fase.

---

## 2. Arquitectura de Referencia en 6 Capas Lógicas

1. **Capa Perimetral (Edge & Seguridad):** DNS, CDN, WAF, protección DDoS, SSL/TLS, Rate Limiting y reglas de caché pública.
2. **Capa de Entrada y Distribución:** API Gateway, Reverse Proxy, Balanceador de Carga (cuando hay múltiples instancias) y enrutamiento.
3. **Capa de Aplicación:** Frontend (Pages/Workers/SSR) y Backend (Monolito modular primero — ej. Django, Go, Node.js — escalable a servicios solo por necesidad real).
4. **Capa de Datos, Caché y Procesamiento:**
   - **Fuente de Verdad:** PostgreSQL administrado (nunca sustituido por Redis).
   - **Jerarquía de Caché (4 Niveles):** `N1 Navegador → N2 CDN/Edge → N3 Redis administrado → N4 PostgreSQL`. *(Regla crítica: nunca cachear respuestas privadas por usuario en caché pública/CDN compartida.)*
   - **Almacenamiento de Objetos:** R2 / S3 para documentos, imágenes y adjuntos.
   - **Procesamiento Asíncrono y Estado:** Colas (Queues / BullMQ / Celery) para correos, PDFs, imports; KV para datos efímeros; Durable Objects para coordinación en tiempo real; Hyperdrive para pooling hacia PostgreSQL externo.
5. **Capa de Operación y Observabilidad:** Métricas, logs estructurados centralizados, trazas distribuidas, alertas y seguimiento de errores (Sentry / Grafana / OTel).
6. **Capa de Seguridad, IaC y Continuidad:** Mínimo privilegio, gestión de secretos, separación de ambientes (`staging`/`prod`), backups automáticos, pruebas de restauración y pruebas de carga antes de escalar.

---

## 3. Protocolo de Trabajo (`I0–I4`)

1. **`I0 · Escaneo Read-Only:`** Ejecuta `autopilot infra escanear` para detectar señales reales en el repositorio (`Dockerfile`, `wrangler.*`, `terraform/`, `.github/workflows/`, BD, Redis, colas, R2/S3, observabilidad, load tests).
2. **`I1 · Generación Base:`** Ejecuta `autopilot infra iniciar` para crear los 4 artefactos base en `docs/infraestructura/`.
3. **`I2 · Documentación AS-IS (PRE):`** Completa `INFRA_AS_IS.md` con evidencia real de qué existe hoy por capa, cuellos de botella actuales y riesgos sin mitigar.
4. **`I3 · Diseño TO-BE y Brechas:`** Completa `INFRA_TO_BE.md` y `INFRA_GAP_ROADMAP.md` definiendo qué va en Edge/Cloudflare vs infraestructura administrada externa y ordenando la implementación en las **6 Fases** (`1. Fundamentos → 2. Rendimiento → 3. Procesamiento → 4. Escalabilidad → 5. Observabilidad → 6. Alta Disponibilidad`).
5. **`I4 · Verificación Estricta:`** Ejecuta `autopilot infra verificar --strict` para validar completitud documental, diagramas Mermaid y ausencia de secretos reales.

---

## 4. Comandos CLI (`autopilot infra`)

```bash
autopilot infra escanear [--json]           # Detecta señales reales de infra, caché, colas, storage y observabilidad
autopilot infra iniciar [--force]           # Crea INFRA_AS_IS.md, INFRA_TO_BE.md, INFRA_GAP_ROADMAP.md e infra-baseline.json
autopilot infra verificar [--strict] [--json] # Audita estructura AS-IS/TO-BE, 6 capas, 4 niveles caché y cero secretos
```

Consulta las matrices completas de decisión, caché de 4 niveles y fases `1..6` en `references/reference-architecture-6-layers.md`.
- **Alineación ISO/IEC/IEEE 15288:2023 (Etapa 3 · `SyRS`):** En sistemas híbridos o con múltiples subsistemas, redes y Edge, `INFRA_AS_IS.md` + `INFRA_TO_BE.md` alimentan la **Especificación del Sistema Integrado (`03-SyRS.md`)** mediante `autopilot ciclo iniciar --con-syrs` (en software puro se consolida directo en el SRS).
