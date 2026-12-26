---
name: f1-pro07-propuesta-go-first
description: Procedimiento y plantillas de F1-PRO-07 - genera 1 propuesta Go-First .md por cada RF (rf/GO-RF-*.md) y por cada CU (cu/GO-CU-*.md), con componentes nombrados y lenguaje Go/Python/Rust por componente, más catalogo-decisiones.yaml/.json, estándares, índice y ADR-SAT (entregable F1-E-13, F1-ART-06-GO-FIRST). Úsala para generar, corregir o auditar cualquier parte de F1-ART-06.
---

# F1-PRO-07 · Propuesta Go-First por cada RF y CU

**ID:** SKL-PRO07 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-05 §4, IN-01.02–03 · **Necesidades:** NEC-04

## Propósito y función
Recibe los N RF y M CU congelados y produce **N + M documentos individuales** (líneas separadas RF y CU) más los artefactos integrales que permiten a F1-PRO-08 consumirlos automáticamente. Ejemplo: 10 RF + 5 CU ⇒ exactamente 15 documentos.

## Cuándo usarla / cuándo no
- **Usar:** tareas `T07-*` del orquestador; correcciones tras `G-07`.
- **No usar:** para blueprints de implementación (→ `f1-pro08-plan-implementacion`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| :--- | :--- | :--- | :--- |
| `entradas-resueltas.json` | JSON | G-00 | Sí |
| `RF-MOD-SUB-NNN.md` del lote | `.md` | PK activo | Sí (lote RF) |
| `CU-NNN.md` del lote | `.md` | Lt-V6 activo | Sí (lote CU) |
| Agrupación RF → CU y `module_id` | `.csv`/`.yaml`/`.md` | Lt-V5 activo | Sí |
| `matriz-v4-rf-acc.csv` | `.csv` | PK activo | Sí |
| `domain-manifest.yaml` | `.yaml` | raíz | Sí |
| Skills | — | `fas002-…`, `decision-lenguaje-go-first`, `f1-sub03-contrato-y-trazabilidad` | Sí |

## Procedimiento

### Etapa 1 · Documentos individuales (por lote; paralelizable)
Para cada **RF** del lote:
1. Leer el RF completo; extraer enunciado EARS, reglas de negocio (RP/RA/RE), criterios ACC, datos e invariantes. Campo no hallado ⇒ `[DATO AUSENTE: <campo>]` + hallazgo Menor (SUP-003).
2. Resolver `module_id` y `submodule_id` (código MOD/SUB vía manifest) y `cu_relacionados` (Lt-V5).
3. Descomponer en componentes y decidir lenguaje con `decision-lenguaje-go-first` (REG-110).
4. Ubicar cada componente GO en capas con `fas002-…`: entidades/VO/políticas en `domain/<sub>/`, puertos outbound en `application/ports/`, persistencia en `db_schema: <module_id>`, necesidad de `public/` o eventos (REG-081).
5. Escribir `rf/GO-<RF>.md` con la plantilla A.

Para cada **CU** del lote:
1. Leer el CU (20 secciones): actor, precondiciones, flujo principal/alternativos, postcondiciones, RF agrupados.
2. Tipo CQRS: muta estado ⇒ `command`; solo lee ⇒ `query` (REG-048c).
3. Diseñar flujo hexagonal: adaptador inbound, archivo en `commands/` o `queries/`, puertos outbound, dependencias solo a `<otro>/public`, eventos Outbox si es `command`; profundidad síncrona ≤ 3 (REG-047).
4. Confirmar orquestación en Go; listar satélites invocados (heredados de los RF agrupados).
5. Escribir `cu/GO-<CU>.md` con la plantilla B.

Cada documento termina con su **fragmento de catálogo** (bloque YAML `catalogo_item`), que el consolidador copia sin reinterpretar.

### Etapa 2 · Consolidación (una sola tarea; después de todos los lotes)
6. Numerar ADR-SAT de forma global (`ADR-SAT-001…`), fusionando satélites idénticos (mismo componente y responsabilidad) y actualizar referencias en los `.md`.
7. Construir `catalogo-decisiones.yaml` desde los fragmentos (plantilla C); calcular `resumen` y `distribucion_lenguaje`.
8. Generar `catalogo-decisiones.json` como volcado exacto del YAML y `catalogo-decisiones.schema.json` (plantilla D).
9. Escribir `estandares-implementacion-go-first.md` (plantilla E) y `00_INDICE_F1_PRO_07.md` (plantilla F).
10. Autocomprobación: `f1sub03_check.py g07` debe salir con 0 antes de entregar al auditor.

### Plantilla A · `rf/GO-RF-MOD-SUB-NNN.md` (REG-084)
~~~markdown
---  (cabecera §E de f1-sub03-contrato-y-trazabilidad, proceso F1-PRO-07)
---
# GO-RF-MOD-SUB-NNN · <título del RF>

## 1. Identificación y trazabilidad
| Campo | Valor |
| :--- | :--- |
| rf_id | RF-MOD-SUB-NNN |
| module_id / submodule_id | <module_id> / <submodule_id> |
| cu_relacionados | CU-… |
| acc_relacionados | ACC-… |
| v4_refs | V4-… |
| Enunciado EARS (resumen fiel) | … |

## 2. Decisión de lenguaje (Go-First)
**Decisión del ítem:** `GO_ONLY` | `GO_PLUS_PYTHON` | `GO_PLUS_RUST` | `GO_PLUS_PYTHON_RUST`
| Componente | Responsabilidad | Capa | Lenguaje | Fase POLI | ADR |
| :--- | :--- | :--- | :--- | :--- | :--- |
| StockReservationPolicy | Invariante: no reservar más que el disponible | domain | GO | POLI-F1 | — |
**Justificación:** <por cada componente no-GO, disparador cumplido y por qué Go no basta; por cada componente GO, "Go por defecto (REG-060)">.

## 3. Propuesta de componentes hexagonales
- **domain/<submodule_id>/**: entidades, VO, agregados, errores de dominio y reglas (invariantes del RF, una por regla RP/RA/RE).
- **application/ports/**: puertos outbound requeridos (`<Agg>Repository`, `<Satelite>Port`, `<Otro>Port`).
- **adapters/outbound/**: `postgres/` (schema `<module_id>`), clientes de satélites/módulos.
- **Persistencia lógica:** `db_schema: <module_id>`; tablas candidatas `<sub>_<entidad>`.
- **public/ y eventos:** ¿el RF exige exponer datos a otro módulo o publicar un hecho? Sí/No + nombre `<module_id>.<evento>.v1`.

## 4. Estándar de implementación aplicable
`context.Context` en toda operación de E/S; errores de dominio tipados mapeados a `public/errors.go`; reglas de dominio solo con stdlib; pruebas unitarias de dominio sin BD; prohibido SQL hacia esquemas ajenos (REG-040).

## 5. Contrato de frontera (si usa satélite)
| Satélite | Protocolo | Request | Response | timeout_ms | Reintentos (Go) | Errores |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
"No aplica: GO_ONLY" si no hay satélites.

## Fragmento de catálogo
```yaml
catalogo_item:
  tipo: rf
  id: "RF-MOD-SUB-NNN"
  module_id: "<module_id>"
  submodule_id: "<submodule_id>"
  lenguaje: "GO_ONLY"
  archivo_md: "rf/GO-RF-MOD-SUB-NNN.md"
  cu_refs: ["CU-NNN"]
  acc_refs: ["ACC-…"]
  adr_refs: []
  componentes: [ { nombre: "…", capa: "domain", lenguaje: "GO", fase_poli: "POLI-F1" } ]
```
~~~

### Plantilla B · `cu/GO-CU-NNN.md` (REG-085)
~~~markdown
---  (cabecera §E)
---
# GO-CU-NNN · <nombre del CU en PascalCase>

## 1. Identificación y trazabilidad
| cu_id | module_id | rf_agrupados | tipo_cqrs | actor |
| CU-NNN | <module_id> | RF-… | command / query | … |

## 2. Decisión de lenguaje (Go-First)
Orquestación en **Go** (obligatoria). Satélites invocados: <lista con ADR> o "ninguno".
**Decisión del ítem:** `GO_ONLY` | `GO_PLUS_…`

## 3. Diseño de flujo hexagonal
| Elemento | Valor |
| :--- | :--- |
| Adaptador inbound | HTTP `POST /v1/<recurso>` · gRPC · LocalFacade (`<Mod>ContractV1.<Metodo>`) · EventListener (`<evento>`) |
| Caso de uso | `application/commands/<sub>/<cu_snake>.go` (`<Nombre>Cmd`) o `application/queries/<sub>/<cu_snake>.go` |
| Puerto inbound | `<Mod>CommandPort` / `<Mod>QueryPort` |
| Puertos outbound | `<Agg>Repository`, `<Otro>Port` (→ `<otro>/public`), `OutboxPublisher` |
| Dependencias a otros módulos | solo `<otro>/public` + método · profundidad síncrona: N ≤ 3 |
| Eventos Outbox (si command) | `<module_id>.<evento>.v1` |
| Contrato public/ afectado | `<Mod>ContractV1.<Metodo>(ctx context.Context, req …) (…, error)` o "ninguno" |

```mermaid
sequenceDiagram
  participant IN as "Inbound"
  participant UC as "CU-NNN"
  participant OUT as "Outbound"
  IN->>UC: "<Cmd/Query>(ctx)"
  UC->>OUT: "…"
```

## 4. Estándar de implementación y pruebas
Firma: `func (h *<Nombre>Handler) Handle(ctx context.Context, cmd <Nombre>Cmd) (<Nombre>Result, error)`; propagación de `ctx` con `timeout_ms`; pruebas unitarias con *mocks* de puertos; prueba de contrato si toca `public/`.

## Fragmento de catálogo
```yaml
catalogo_item:
  tipo: cu
  id: "CU-NNN"
  module_id: "<module_id>"
  tipo_cqrs: "command"
  lenguaje: "GO_ONLY"
  archivo_md: "cu/GO-CU-NNN.md"
  rf_refs: ["RF-…"]
  adr_refs: []
  dependencias_public: ["<otro>/public"]
  eventos_publicados: ["<module_id>.<evento>.v1"]
```
~~~

### Plantilla C · `catalogo-decisiones.yaml` (REG-086, CON-001)
```yaml
schema_version: "1.0.0"
proceso: "F1-PRO-07"
entregable: "F1-E-13"
fuente_f1_sub_02: "PK-V5 / Lt-V5 / Lt-V6"   # o "PK-V5.1 / Lt-V5.1 / Lt-V6.1"
escenario_f1_06: "PASS_SIN_CORRECCIONES"
resumen:
  total_rf: <N>
  total_cu: <M>
  total_documentos_individuales: <N+M>
  distribucion_lenguaje: { go_only: 0, go_plus_python: 0, go_plus_rust: 0, go_plus_python_rust: 0 }
  satelites: [ { adr: "ADR-SAT-001", componente: "…", lenguaje: "PYTHON", fase_poli: "POLI-F2" } ]
items_rf: [ <catalogo_item sin la clave tipo> ]
items_cu: [ <catalogo_item sin la clave tipo> ]
```
La suma de `distribucion_lenguaje` = N + M (cuenta RF y CU).

### Plantilla D · `catalogo-decisiones.schema.json` (SUP-004)
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "catalogo-decisiones F1-PRO-07",
  "type": "object",
  "required": ["schema_version", "proceso", "entregable", "resumen", "items_rf", "items_cu"],
  "properties": {
    "proceso": { "const": "F1-PRO-07" },
    "entregable": { "const": "F1-E-13" },
    "resumen": {
      "type": "object",
      "required": ["total_rf", "total_cu", "total_documentos_individuales", "distribucion_lenguaje"]
    },
    "items_rf": { "type": "array", "items": { "$ref": "#/$defs/item_rf" } },
    "items_cu": { "type": "array", "items": { "$ref": "#/$defs/item_cu" } }
  },
  "$defs": {
    "lenguaje": { "enum": ["GO_ONLY", "GO_PLUS_PYTHON", "GO_PLUS_RUST", "GO_PLUS_PYTHON_RUST"] },
    "item_rf": {
      "type": "object",
      "required": ["id", "module_id", "submodule_id", "lenguaje", "archivo_md", "cu_refs", "componentes"],
      "properties": {
        "id": { "pattern": "^RF-[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-[0-9]{3,4}$" },
        "module_id": { "pattern": "^[a-z][a-z0-9_]{2,31}$" },
        "lenguaje": { "$ref": "#/$defs/lenguaje" },
        "archivo_md": { "pattern": "^rf/GO-RF-.+\\.md$" }
      }
    },
    "item_cu": {
      "type": "object",
      "required": ["id", "module_id", "tipo_cqrs", "lenguaje", "archivo_md", "rf_refs"],
      "properties": {
        "id": { "pattern": "^CU-[0-9]{3,4}$" },
        "tipo_cqrs": { "enum": ["command", "query"] },
        "lenguaje": { "$ref": "#/$defs/lenguaje" },
        "archivo_md": { "pattern": "^cu/GO-CU-.+\\.md$" }
      }
    }
  }
}
```

### Plantilla E · `estandares-implementacion-go-first.md`
Secciones: 1. Principio Go-First y árbol (copia de §A de `decision-lenguaje-go-first`) · 2. Convenciones Go (Go 1.22+, `net/http` estándar, `context.Context` primer parámetro, errores tipados, sin `panic` en dominio, nombres `PascalCase` exportados) · 3. Capas y ubicación (árbol §A de FAS-002) · 4. Contratos `public/` (versionado `v1`, ≤ 20 métodos, DTOs sin tags) · 5. Persistencia (`db_schema = module_id`, migraciones propias, Outbox) · 6. Límites de satélites Python/Rust y contratos de frontera · 7. Pruebas (dominio sin BD, *mocks* de puertos, `tests/arch`) · 8. Prohibiciones (R-06..R-10, `shared/domain`).

### Plantilla F · `00_INDICE_F1_PRO_07.md`
Identificación (fecha, escenario, fuente activa) · Resumen ejecutivo (N, M, total, distribución de lenguaje, satélites con ADR) · Tabla RF (`rf_id | módulo | submódulo | lenguaje | componentes | archivo`) · Tabla CU (`cu_id | módulo | tipo | rf_refs | lenguaje | archivo`) · Satélites y ADR · Hallazgos Menores de datos ausentes · Estado de G-07.

## Reglas incorporadas
| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-009/111 | Exactamente N + M documentos individuales. | LÍMITE | G07-01 |
| REG-080 | Líneas RF y CU separadas en `rf/` y `cu/`. | DEBE | Estructura |
| REG-081 | RF → domain/ports/outbound; CU → commands-queries/inbound/public. | DEBE | Plantillas A/B |
| REG-082 | Árbol Python → Rust → Go. | PROCEDIMIENTO | Sección 2 |
| REG-083 | Estructura exacta de F1-ART-06. | ESTRUCTURA | HER-01 G07-00 |
| REG-084/085 | 5 secciones RF, 4 secciones CU. | FORMATO | Auditor |
| REG-086/087 | Catálogo YAML con esquema; JSON idéntico. | FORMATO | G07-04 |
| REG-088 | Gate G-07 (G07-01..04). | GATE | Auditor + HER-01 |
| REG-089/110 | Lenguaje por componente; enum de 4 valores. | DEBE | G07-03a, CHK-L05 |
| REG-047 | Profundidad síncrona ≤ 3. | LÍMITE | Plantilla B |
| REG-048c | command si muta, query si lee. | PROCEDIMIENTO | G07-05 |
| REG-013 | Ningún `module_id` fuera del manifest. | NO DEBE | G07-02 |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-07-01 | `rf/GO-RF-*.md` (N) | Diseño | `.md` (A) | F1-PRO-08 |
| OUT-07-02 | `cu/GO-CU-*.md` (M) | Diseño | `.md` (B) | F1-PRO-08 |
| OUT-07-03 | `catalogo-decisiones.yaml/.json/.schema.json` | Especificación | YAML/JSON (C, D) | F1-PRO-08, HER-01 |
| OUT-07-04 | `estandares-implementacion-go-first.md` | Estándar | `.md` (E) | F1-PRO-08/09, DDS-Fase2 |
| OUT-07-05 | `00_INDICE_F1_PRO_07.md` | Índice | `.md` (F) | Orquestador, usuario |
| OUT-07-06 | `adr-satelites/ADR-SAT-*.md` | ADR | `.md` | F1-PRO-08/09 |

## Verificación (gate G-07)
- [ ] G07-01 (REG-009): `rf/` tiene N archivos y `cu/` M archivos; cero huérfanos.
- [ ] G07-02 (REG-013): todo `module_id` ∈ manifest.
- [ ] G07-03 (REG-068): todo Python/Rust con ADR-SAT; Go orquesta; satélites sin BD de negocio.
- [ ] G07-04 (REG-087): YAML = JSON = `.md` (IDs, módulo, lenguaje, archivo).
- [ ] Complementarios: cada CU con `tipo_cqrs` y `rf_refs`; todo RF en ≥ 1 CU; plantillas A/B completas; CHK-L01..L06.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Lotes que inventan IDs de ADR distintos | Numeración global en la etapa 2 | — |
| RF sin CU (huérfano) | `G07-07` | Escalar a F1-PRO-04/05 (no corregir aquí) |
| Datos ausentes en RF/CU | `[DATO AUSENTE]` + hallazgo | Ausencia que impide decidir capa o lenguaje ⇒ ítem `PARTIAL` y escalar |

## Trazabilidad
Origen: IN-05 §4, IN-01.02–03 · Consumidores: `AGT-F1-GOFIRST-GEN-001`, `AGT-F1-SUB03-AUDIT-001`, `f1-pro08…` · Dependencias: `fas002-…`, `decision-lenguaje-go-first`, `f1-sub03-contrato-y-trazabilidad`.
> Referencia: [`references/contrato-f1-e-13.md`](references/contrato-f1-e-13.md).

## Ambigüedad Cero y Ejemplos (A/B/C)

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Falta evidencia para Python/Rust | Asignar satélite por preferencia | Mantener en `GO` (`decision-lenguaje-go-first`) |
| `RF` sin `CU` (`G07-07`) | Inventar vínculo | Escalar a `F1-PRO-04/05` sin corregir aquí |

- **Caso A (Válido):** `YAML = JSON = .md`, `N + M` propuestas Go-First con `tipo_cqrs` y `rf_refs` → `G-07 PASS`.
- **Caso B (Borde):** `GO_PLUS_PYTHON_RUST` con `ADR-SAT` justificado por componente → `G-07 PASS`.
- **Caso C (Inválido):** `PYTHON` sin `ADR` ni contrato o `RF` huérfano → `G-07 FAIL`.

**Handoff:** salida `F1-E-13` aprobada en `G-07` → **`f1-pro08-plan-implementacion`** (`F1-PRO-08`).
