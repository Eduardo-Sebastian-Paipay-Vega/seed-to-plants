---
name: f0-benchmark-req-v2
description: Ejecuta el bucle controlado `V.1 → V.2 → V.3` en Fase 0 (`F0-PRO-12`, `F0-PRO-13`, `Bucle R2`, Gate `G2`, `F0-PRO-14`, `F0-ART-17`) siguiendo el artefacto `ART-BMK-RF-001`. Verifica Gate `G1` de entrada, normaliza la línea base `RF` con 4 ejes obligatorios, investiga 2 bloques de competidores (3–5 Nacionales + 3–5 Internacionales) en fuentes reales (pricing, docs/`llms.txt`, demos, reviews 2–3★, status pages, GitHub Issues/OpenAPI), construye Gap Analysis (`✅/🟡/❌/⭐`), clasifica en 4 bolsas (Paridad, Ventaja, Mitigación→RNF/CA, Arbitraje Int→Nac), prioriza con MoSCoW + Impacto/Esfuerzo (anti-feature creep), valida Gate `G2` y SOLO tras `G2_APROBADO` ejecuta la extracción real `V.3` sin anticipar `PK - V.3`.
---

# `/f0-benchmark-req-v2` — Bucle Controlado `Req. V.1 → V.2 → V.3` (`ART-BMK-RF-001`)

Estandariza el benchmarking competitivo **Nacional vs. Internacional** y la extracción real hacia **`V.3` (pre-empaquetado)** en **dos fases estrictamente separadas por Gate `G2`**, manteniendo trazabilidad 100%, evidencia real y cero *feature creep*.

> [!IMPORTANT]
> **Regla Anti-Feature Creep (`ART-BMK-RF-001`):**
> El `RF` preliminar (`V.1`) define las **filas iniciales**; los softwares de los bloques Nacional e Internacional son las **columnas**. Ninguna funcionalidad nueva entra al alcance sin **evidencia real, clasificación en las 4 bolsas y priorización MoSCoW**.
>
> **Separación estricta:** `V.3` (`F0-PRO-14`) **NO** puede iniciar hasta que `V.2` supere **Gate `G2` (`G2_APROBADO`)**, y esta skill **NO** genera el paquete segregado `PK - V.3` (`F0-SUB-04`).

> Referencia (*progressive disclosure*):
> - [`references/plantilla-req-v2.md`](references/plantilla-req-v2.md) — plantillas completas de los Pasos 0–5 (`ART-BMK-RF-001`), CSVs, YAMLs y extracción `V.3`.

---

## 1. Contrato Entrada → Salida

| Etapa | Etiquetas | Entradas exactas | Salidas exactas (multi-formato) |
| :--- | :--- | :--- | :--- |
| **Ciclo `V.2`** *(Pasos 0–5 + `Bucle R2`)* | `F0-PRO-12`, `F0-PRO-13`, `F0-ART-16`, `F0-GAT-08` *(equiv. `F0-ART-05`, `F0-PRO-03`, `F0-LOP-02`, `F0-GAT-03`)* | `Req. V.1` completo (`REQ_V1_Maestro_Unificado.md`, `req-v1-indice.yaml`, `req-v1-matriz.csv`, `handoff.yaml` con `G1` aprobado) + `01..04_evidencia_*.md` | `docs/fase-0/benchmark/bench_software.md` + `bench_software.csv` + `competidores.yaml` + `REQ_V2_Sintesis_Mitigacion.md` + `req-v2-mitigaciones.yaml` + `req-v2-trazabilidad.csv` + `handoff.yaml` |
| **Ciclo `V.3`** *(solo tras `G2_APROBADO`)* | `F0-PRO-14`, `F0-ART-17` | `Req. V.2` completo (`G2_APROBADO`) + `req-v2-mitigaciones.yaml` + `req-v2-trazabilidad.csv` | `docs/fase-0/requisitos/REQ_V3_Preempaquetado.md` + `req-v3-catalogo.yaml` + `req-v3-matriz.csv` + `handoff.yaml` |

---

## 2. Arquitectura en Bucle Separado (`V.2` → Gate `G2` → `V.3`)

```text
[V.1 / Gate G1]
      │
      ▼
┌─── CICLO V.2 (ART-BMK-RF-001 · máx. 3 iteraciones de Bucle R2) ───┐
│ Paso 0: Normalización RF línea base + 4 ejes obligatorios          │
│ Paso 1: Selección de 2 bloques (3–5 Nacionales + 3–5 Int.)         │
│ Paso 2: Extracción de evidencia real (4+ fuentes de alto valor)    │
│ Paso 3: Matriz Gap Analysis (✅ / 🟡 / ❌ / ⭐) + RF-NEW-XX         │
│ Paso 4: 4 Bolsas (Paridad · Ventaja · Mitigación · Innovación)     │
│ Paso 5: Filtrado MoSCoW + Impacto/Esfuerzo + Trazabilidad V.1→V.2  │
└────────────────────────────────┬───────────────────────────────────┘
                                 ▼
                    { Gate G2: F0-GAT-08 }
                   FAIL ──► re-entra a Bucle R2 (sin perder contexto)
                   PASS (G2_APROBADO)
                                 │
                                 ▼
┌─── CICLO V.3 (F0-PRO-14: Extracción real sin feature creep) ──────┐
│ Extrae solo Must/Should/Could aprobados + RNF/CA de Bolsa 3        │
│ Descarta Won't have con trazabilidad explícita                     │
│ Emite REQ_V3_Preempaquetado.md + req-v3-catalogo.yaml + .csv       │
└────────────────────────────────┬───────────────────────────────────┘
                                 ▼
               handoff.yaml → listo para F5 (F0-PRO-15)
```

### Ejes y Fuentes Obligatorias de Búsqueda (`Paso 0` y `Paso 2`)
- **4 Ejes por `RF`:** Cobertura funcional · Fricción / UX (pasos/clics) · Automatización vs. trabajo manual · Integraciones y cumplimiento normativo.
- **2 Bloques diferenciados:** **Nacional** (`NAC-A..E`: 1–2 líderes locales, 1 emergente SaaS, 1 legacy/estatal) e **Internacional** (`INT-A..E`: 2 líderes globales SaaS, 1–2 *open-source*/nicho).
- **Fuentes de alto valor (prohibido quedarse en *landing pages*):**
  1. Tablas de precios (*pricing pages*: básico/commodity vs. premium/diferenciador).
  2. Documentación oficial, changelogs, `llms.txt` / `llms-full.txt`, repos (`openapi.yaml`, schemas).
  3. Demos, *trials* y videos en YouTube (fricción/clics reales).
  4. Reseñas de **2 y 3 estrellas** (G2, Capterra, Trustpilot, Reddit, Play Store/App Store, grupos locales).
  5. Status Pages (`status.dominio.com`), GitHub Issues y normativas/RFCs (`EV-ENC-*`, `EV-PAP-*`).

### Regla de las 4 Bolsas (`Paso 4`)
1. **Bolsa 1 — Paridad (`Desventajas Actuales`):** obligatorio incorporar en `RF v2`.
2. **Bolsa 2 — Ventaja (`Fortalezas`):** proteger en MVP con prioridad alta.
3. **Bolsa 3 — Mitigación (`Dolor de la Competencia`):** **NO crear `RF` nuevo**; refinar criterios de aceptación o crear `RNF`.
4. **Bolsa 4 — Innovación (`Arbitraje Int → Nac`):** evaluar tropicalización y filtrar con **MoSCoW** (`Must/Should/Could/Won't`) + **Impacto/Esfuerzo**.

---

## 3. Reglas Normativas (RFC 2119) y Tabla de Ambigüedad Cero

- **R-01 DEBE:** verificar Gate `G1` antes de iniciar `V.2` y verificar `G2_APROBADO` antes de iniciar `V.3`, incluyendo **frontmatter YAML** en cada `.md` (`bench_software.md`, `REQ_V2_Sintesis_Mitigacion.md`, `REQ_V3_Preempaquetado.md`).
- **R-02 DEBE:** respaldar cada celda relevante del *Gap Analysis* con evidencia real (`EV-*` o fuente directa) y no con suposiciones de *landing pages*.
- **R-03 DEBE:** traducir quejas recurrentes (Bolsa 3) en criterios de aceptación más estrictos o `RNF`, sin inflar innecesariamente la lista de `RF`.
- **R-04 NO DEBE:** anticipar la segregación `PK - V.3` (`F0-SUB-04`) ni saltar el límite de **3 iteraciones** del `Bucle R2` sin escalar al usuario.

| Dato faltante | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| `V.1` sin `G1` aprobado | Iniciar `V.2` | **DETENER** y reportar faltantes de `G1` |
| Competidor sin evidencia real | Llenar `✅/❌` de memoria | Marcar `[POR VERIFICAR]` y repetir búsqueda en `Bucle R2` |
| Hallazgo fuera de alcance / bajo valor | Dejarlo ambiguo | Marcar explícitamente **`Won't have`** en `V.2` y excluirlo de `V.3` |

### Ejemplos (Caso A / B / C)
- **Caso A (Válido):** `NAC-A/B` tienen reporte normativo (`✅`) y `V.1` no → Bolsa 1 (Paridad), `Must`, entra a `V.3`.
- **Caso B (Borde):** `INT-A` ofrece copiloto IA en plan Pro, alto esfuerzo local → Bolsa 4, `Could` (backlog / Fase 2).
- **Caso C (Inválido):** la skill intenta iniciar `V.3` con `G2_PENDIENTE` o sin `Won't have` explícitos → rompe **`R-01`**, detener y re-ejecutar `Bucle R2`.

---

## 4. Checklist Binario — Gate `G2` + Cierre `V.3`

- [ ] `CHK-01`: `RF` preliminares normalizados con ID, módulo, estado y 4 ejes antes de investigar.
- [ ] `CHK-02`: 3–5 competidores Nacionales y 3–5 Internacionales con evidencia real (no *landing pages*).
- [ ] `CHK-03`: Matriz *Gap Analysis* (`✅/🟡/❌/⭐`), 4 Bolsas y priorización MoSCoW + Impacto/Esfuerzo completas (`Won't have` explícitos).
- [ ] `CHK-04`: `V.3` (`REQ_V3_Preempaquetado.md`, `req-v3-catalogo.yaml`, `req-v3-matriz.csv`) generado **solo tras `G2_APROBADO`** y con trazabilidad 100% `V.1 → V.2 → V.3`.

> **Handoff:** al cerrar `V.3`, `handoff.yaml` habilita **`F0-PRO-15` (`F5: Normalización estructural DDS`) → `F0-SUB-04` (`PK - V.3`)**.
