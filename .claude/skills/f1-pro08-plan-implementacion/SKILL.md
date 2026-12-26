---
name: f1-pro08-plan-implementacion
description: Procedimiento y plantillas de F1-PRO-08 - convierte F1-ART-06-GO-FIRST en blueprints de implementación y desafíos (rf/IMP-RF-*.md, cu/IMP-CU-*.md), plan por módulo y submódulo (PLAN-MOD-*.md), plan-maestro-modulos.yaml con DAG, matriz de desafíos y artefactos DDS adicionales (module-specs, catálogo de eventos, matriz de verificación, backlog). Úsala para generar, corregir o auditar F1-E-14 (F1-ART-07-PLAN-IMPLEMENTACION).
---

# F1-PRO-08 · ¿Cómo implementar?, desafíos y plan por módulo/submódulo

**ID:** SKL-PRO08 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-05 §5, IN-01.04 · **Necesidades:** NEC-05

## Propósito y función
Baja cada propuesta Go-First a **ingeniería concreta**: rutas exactas de archivos Go, firmas, DTOs, migraciones, secuencia de ejecución, errores, desafíos con mitigación y pruebas; y consolida el plan modular con orden topológico y fases POLI. Usa **toda** la información disponible (RF, CU, Go-First, ADR, manifest) y añade los artefactos DDS que F1-PRO-09 y la implementación necesitan (REG-112).

## Cuándo usarla / cuándo no
- **Usar:** tareas `T08-*` del orquestador; correcciones tras `G-08`.
- **No usar:** para la arquitectura consolidada (→ `f1-pro09-arquitectura`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| :--- | :--- | :--- | :--- |
| `F1-ART-06-GO-FIRST/` aprobado (G-07) | carpeta | F1-PRO-07 | Sí |
| RF y CU originales del lote | `.md` | PK / Lt-V6 activos | Sí (detalle de flujos y reglas) |
| `entradas-resueltas.json` | JSON | G-00 | Sí |
| Skills | — | `fas002-…`, `decision-lenguaje-go-first`, `decision-extraccion-microservicio`, `f1-sub03-contrato-y-trazabilidad` | Sí |

## Procedimiento

### Etapa 1 · Blueprints individuales (por lote de un mismo módulo; paralelizable)
1. Leer `GO-<ID>.md` y su ítem en el catálogo; releer el RF/CU original para flujos, reglas y ACC.
2. **Árbol de archivos** exacto bajo `internal/modules/<module_id>/` (plantilla A §2) respetando la anatomía de FAS-002 y submódulos (AMB-005).
3. **Firmas**: structs de dominio, interfaces de puertos, `Cmd`/`Query`/`Result`, DTOs `public/` y errores contractuales.
4. **Persistencia**: tablas en `<db_schema>.<sub>_<entidad>`, migración `migrations/<db_schema>/NNNN_<desc>.sql`, índices mínimos de unicidad y FK **solo internas al esquema**; Outbox `<db_schema>.outbox` si publica eventos.
5. **Secuencia** paso a paso con errores contractuales por paso.
6. **Desafíos**: recorrer el detector §B; registrar cada desafío detectado con categoría, severidad (SUP-005), impacto y mitigación concreta; asignar `DES-NNNN` provisional `DES-<ID>-NN` (el consolidador renumera).
7. **Verificación**: pruebas unitarias de dominio, integración (repositorio con BD efímera, contrato `public/`), arquitectura (`tests/arch`) y su vínculo con ACC.
8. Escribir `rf/IMP-<RF>.md` o `cu/IMP-<CU>.md` (plantilla A) con su **fragmento de plan** (bloque YAML final).

### Etapa 2 · Consolidación por módulo (una tarea por módulo; paralelizable entre módulos)
9. Reunir fragmentos del módulo; derivar contratos `public/` (≤ 20 métodos por interfaz; dividir si excede), eventos publicados/consumidos, dependencias salientes (`depends_on`) y entrantes.
10. Escribir `module-specs/<module_id>.yaml` (`module_spec` de FAS-002 §3.5 con extensiones de `fas002-…` §C) y validarlo contra los rangos.
11. Escribir `modulos/PLAN-MOD-<module_id>.md` (plantilla B), incluida la ficha de extracción (`decision-extraccion-microservicio`).

### Etapa 3 · Consolidación global (una sola tarea)
12. Renumerar desafíos a `DES-0001…` y escribir `matriz-desafios-riesgos.csv` (plantilla D).
13. Construir el grafo de módulos, comprobar DAG y escribir `plan-maestro-modulos.yaml` (plantilla C) con orden topológico y fases POLI.
14. Escribir `catalogo-eventos.yaml` (E), `matriz-verificacion.csv` (F), `backlog-implementacion.csv` (G) y `00_INDICE_F1_PRO_08.md` (H).
15. Autocomprobación: `f1sub03_check.py g08` con exit 0 antes de entregar al auditor. Si hay ciclo entre módulos: romperlo sustituyendo la llamada síncrona del lado consumidor por un evento Outbox (REG-045) o, si el ciclo revela un límite de contexto erróneo, escalar (no fusionar módulos).

### §B. Detector de desafíos (REG-094) — evaluar en cada ítem
| Categoría | Pregunta de detección | Mitigaciones de referencia |
| :--- | :--- | :--- |
| Concurrencia | ¿Dos ejecuciones pueden modificar el mismo agregado? ¿Hay contadores/saldos/stock? | Bloqueo optimista (`version`), `SELECT … FOR UPDATE` dentro del propio esquema, transacción local corta, restricción única |
| Consistencia eventual | ¿El efecto llega a otro módulo? ¿Qué pasa si el evento se duplica o llega tarde? | Outbox en la misma transacción, consumidor idempotente (tabla `processed_events`), reintento exponencial, DLQ, compensación |
| Latencia / resiliencia | ¿Llamada síncrona a otro módulo o satélite? ¿Profundidad? | `context.WithTimeout(timeout_ms)`, reintentos acotados en Go, *circuit breaker* en clientes de satélite, degradación |
| Acoplamiento | ¿Necesita datos de otro módulo? ¿Tentación de `JOIN`? ¿Riesgo de ciclo? | Contrato `public/`, proyección local alimentada por eventos (CQRS), DTO ligero duplicado |
| Seguridad / datos [INF] | ¿Datos sensibles, autorización por rol, entrada externa? | Validación en adapter inbound, autorización en caso de uso, `platform/security` |
| Satélite (si aplica) | ¿Disponibilidad del satélite, formato, versionado, sandbox? | Contrato versionado, timeout, *fallback* en Go, límites de recursos del sandbox |

Severidad (SUP-005): **Crítico** (pérdida o corrupción de datos, violación de invariante de negocio), **Alto** (inconsistencia visible o caída del CU), **Medio** (degradación), **Bajo** (mantenibilidad). Crítico/Alto exigen mitigación concreta (REG-096).

### Plantilla A · `rf/IMP-RF-*.md` y `cu/IMP-CU-*.md` (REG-091)
~~~markdown
---  (cabecera §E, proceso F1-PRO-08, origen incluye ../F1-ART-06-GO-FIRST/rf/GO-<ID>.md)
---
# IMP-<ID> · <título>

## 1. Referencia
| Artefacto Go-First | module_id / submodule_id | Tipo (RF / CU command / CU query) | Lenguaje | ADR |
| GO-<ID>.md | … | … | … | … |

## 2. Cómo implementar (blueprint técnico)
### 2.1 Árbol de archivos
```text
internal/modules/<module_id>/
├── domain/<sub>/<entidad>.go            # struct, invariantes, errores
├── application/commands/<sub>/<cu>.go   # (CU command) o queries/<sub>/<cu>.go
├── application/ports/<puerto>.go
├── public/{contract.go,dto.go,events.go,errors.go}   # solo si el ítem los afecta
├── adapters/inbound/http/<recurso>_handler.go
└── adapters/outbound/postgres/<entidad>_repository.go
migrations/<db_schema>/NNNN_<desc>.sql
```
### 2.2 Firmas
```go
// domain
type <Entidad> struct { /* campos */ }
func (e *<Entidad>) <Regla>(…) error
// ports
type <Agg>Repository interface { Get(ctx context.Context, id <ID>) (*<Entidad>, error); Save(ctx context.Context, e *<Entidad>) error }
// application
type <Nombre>Cmd struct { /* … */ }
func (h *<Nombre>Handler) Handle(ctx context.Context, cmd <Nombre>Cmd) (<Nombre>Result, error)
// public (si aplica)
type <Mod>ContractV1 interface { <Metodo>(ctx context.Context, req <Metodo>Req) (<Metodo>Res, error) }
```
### 2.3 Persistencia (`db_schema: <module_id>`)
```sql
CREATE TABLE <db_schema>.<sub>_<entidad> ( … , version INT NOT NULL DEFAULT 0 );
```
Operaciones: lectura/escritura solo sobre `<db_schema>.*`.
### 2.4 Secuencia de ejecución
| Paso | Capa | Acción | Error contractual |
| 1 | adapters/inbound | Validar y mapear | `ErrInvalidInput` → 400 |

## 3. Desafíos técnicos y mitigación
| Desafío | Categoría | Severidad | Impacto | Mitigación concreta |

## 4. Criterios de verificación
| Prueba | Tipo (unitaria / integración / contrato / arch) | Verifica (ACC / REG) | Criterio de éxito |

## Fragmento de plan
```yaml
plan_item:
  id: "<ID>"
  module_id: "<module_id>"
  submodule_id: "<sub>"
  archivos: ["internal/modules/<module_id>/…"]
  tablas: ["<db_schema>.<sub>_<entidad>"]
  public_metodos: ["<Metodo>(ctx context.Context, req <Metodo>Req) (<Metodo>Res, error)"]
  eventos_publicados: []
  eventos_consumidos: []
  depende_de_modulos: []        # module_id consumidos vía public
  satelites: []                 # ADR-SAT-…
  desafios: [ { id: "DES-<ID>-01", categoria: "concurrencia", severidad: "Alto", mitigacion: "…" } ]
  pruebas: [ { id: "TST-<ID>-01", tipo: "unitaria", verifica: "ACC-…" } ]
```
~~~

### Plantilla B · `modulos/PLAN-MOD-<module_id>.md` (REG-092)
~~~markdown
# PLAN-MOD-<module_id>
## 1. Alcance del módulo
module_id · db_schema · submódulos · RF (lista) · CU (lista con tipo) · maturity_level: L2_EXTRACTION_READY
## 2. Contratos públicos (public/)
| Interfaz (v1) | Métodos (≤ 20) | DTOs | Errores contractuales | Consumidores |
Eventos publicados: … · Eventos consumidos: …
## 3. Dependencias entrantes y salientes
| Dirección | Módulo | Vía (`<mod>/public` o evento) | Motivo (CU) |
Verificación: 0 ciclos (ver plan-maestro-modulos.yaml).
## 4. Orden de implementación por submódulo
| Paso | Submódulo | Capa (domain → application → public → adapters) | Ítems (RF/CU) | Criterio de terminado |
## 5. Desafíos agregados del módulo
Cuellos de botella · transacciones críticas · desafíos Crítico/Alto (DES-…) · ficha de extracción (decision-extraccion-microservicio).
## 6. Satélites usados (si aplica)
| ADR | Componente | Lenguaje | Fase POLI | Puerto Go | Cliente Go |
~~~

### Plantilla C · `plan-maestro-modulos.yaml` (REG-093)
```yaml
schema_version: "1.0.0"
proceso: "F1-PRO-08"
entregable: "F1-E-14"
fuente_f1_e13: "F1-ART-06-GO-FIRST/catalogo-decisiones.yaml"
modulos:
  - module_id: "inventory"
    db_schema: "inventory"
    submodulos: ["stock"]
    rf_refs: ["RF-INV-STK-001"]
    cu_refs: ["CU-010"]
    depends_on: []                  # module_id cuyo public/ consume (se construyen antes)
    consume_eventos_de: []          # no crea arista de construcción
    orden: 1
    fases_poli: ["POLI-F1"]
    plan: "modulos/PLAN-MOD-inventory.md"
    module_spec: "module-specs/inventory.yaml"
orden_topologico: ["inventory", "sales"]
fases_poli:
  POLI-F1: { descripcion: "100 % Go: todos los módulos", modulos: ["inventory", "sales"] }
  POLI-F2: { descripcion: "Satélites Python por disparador", satelites: ["ADR-SAT-001"] }
  POLI-F3: { descripcion: "Satélites Rust por disparador", satelites: [] }
dag: { aristas: [ ["inventory", "sales"] ], ciclos: 0 }
```

### Plantilla D · `matriz-desafios-riesgos.csv` (SUP-008)
`desafio_id,origen,module_id,categoria,descripcion,severidad,impacto,mitigacion,responsable_capa`

### Plantilla E · `catalogo-eventos.yaml` (REG-112)
```yaml
eventos:
  - nombre: "inventory.stock_reserved.v1"
    publicador: "inventory"
    origen_cu: "CU-011"
    consumidores: [ { module_id: "sales", cu: "CU-020", idempotencia: "processed_events" } ]
    payload: { product_id: "string", quantity: "int32", occurred_at: "RFC3339" }
    outbox: true
```

### Plantilla F · `matriz-verificacion.csv` (REG-112)
`prueba_id,item_id,module_id,tipo,verifica,criterio_exito,ubicacion_prevista`

### Plantilla G · `backlog-implementacion.csv` (REG-112)
`orden,tarea_id,module_id,submodule_id,capa,descripcion,items,depende_de,fase_poli`
Orden: módulos según `orden_topologico`; dentro de cada módulo `domain → application → public → adapters`; satélites al final de su fase POLI.

### Plantilla H · `00_INDICE_F1_PRO_08.md`
Resumen (N, M, módulos activos, desafíos por severidad) · tabla de módulos con orden y dependencias · diagrama Mermaid del DAG · matriz de riesgos resumida (Crítico/Alto) · enlaces a todos los artefactos · estado de G-08.

## Reglas incorporadas
| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-010 | N + M blueprints + 1 PLAN-MOD por módulo activo. | LÍMITE | G08-01 |
| REG-090 | Estructura F1-ART-07 (+ extensiones REG-112). | ESTRUCTURA | HER-01 |
| REG-091/092 | Plantillas IMP (4 secciones) y PLAN-MOD (5 secciones + satélites). | FORMATO | Auditor |
| REG-093 | DAG, orden topológico, fases POLI. | DEBE | G08-02 |
| REG-094 | Detector de desafíos aplicado. | PROCEDIMIENTO | §B |
| REG-095 | Orden domain → application → public → adapters. | PROCEDIMIENTO | PLAN-MOD §4, backlog |
| REG-096 | G-08; Crítico/Alto con mitigación. | GATE | G08-04 |
| REG-040/042 | Cero SQL cruzado e imports internos ajenos. | NO DEBE | G08-03 |
| REG-032 | ≤ 20 métodos por interfaz pública. | LÍMITE | module-specs |
| REG-049/050/051/052 | 1 archivo por CU, errores contractuales, puertos en consumidor, Outbox transaccional. | DEBE | Plantilla A |
| REG-112 | Artefactos DDS adicionales. | DEBE | Estructura |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-08-01 | `rf/IMP-RF-*.md` (N), `cu/IMP-CU-*.md` (M) | Plan técnico | `.md` (A) | F1-PRO-09, DDS-Fase2 |
| OUT-08-02 | `modulos/PLAN-MOD-*.md` | Plan | `.md` (B) | F1-PRO-09 |
| OUT-08-03 | `plan-maestro-modulos.yaml` | Especificación (DAG) | YAML (C) | F1-PRO-09, HER-01 |
| OUT-08-04 | `matriz-desafios-riesgos.csv` | Registro de riesgos | CSV (D) | F1-PRO-09 (arquitectura futura) |
| OUT-08-05 | `module-specs/*.yaml` | Contrato | YAML | F1-PRO-09 (`architecture-manifest`) |
| OUT-08-06 | `catalogo-eventos.yaml`, `matriz-verificacion.csv`, `backlog-implementacion.csv` | Contrato / verificación / plan | YAML/CSV | F1-PRO-09, DDS-Fase2 |
| OUT-08-07 | `00_INDICE_F1_PRO_08.md` | Índice | `.md` (H) | Usuario |

## Verificación (gate G-08)
- [ ] G08-01: N `IMP-RF`, M `IMP-CU`, 1 `PLAN-MOD` por módulo activo.
- [ ] G08-02: `plan-maestro-modulos.yaml` acíclico; orden topológico coherente.
- [ ] G08-03: cero `JOIN` cruzados, cero acceso a internos ajenos, cero esquema `public`.
- [ ] G08-04: todo desafío Crítico/Alto con mitigación.
- [ ] Complementarios: cada `module-specs/*.yaml` dentro de rangos FAS-002; cada evento del catálogo con publicador y consumidores existentes; cada ACC con ≥ 1 prueba en `matriz-verificacion.csv`.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Ciclo entre módulos | Evento Outbox en el consumidor | Ciclo por límite de contexto erróneo ⇒ escalar |
| Interfaz pública > 20 métodos | Dividir por ISP (`<Mod>QueryContractV1`, `<Mod>CommandContractV1`) | — |
| Blueprint que inventa datos de negocio | Solo lo que dice RF/CU; `[DATO AUSENTE]` | — |

## Trazabilidad
Origen: IN-05 §5, IN-01.04 · Consumidores: `AGT-F1-IMPLAN-GEN-001`, `AGT-F1-SUB03-AUDIT-001`, `f1-pro09…` · Dependencias: `f1-pro07…` (salida), `fas002-…`, `decision-lenguaje-go-first`, `decision-extraccion-microservicio`, `f1-sub03-contrato-y-trazabilidad`.
> Referencia: [`references/contrato-f1-e-14.md`](references/contrato-f1-e-14.md).

## Ambigüedad Cero y Ejemplos (A/B/C)

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Desafío técnico sin mitigación | Dejar nota abierta `[POR VERIFICAR]` | Ligar a mitigación cuantitativa, fallback o `ADR-XXX` (`PLAN_UNRESOLVED_RISK`) |
| Ciclo entre módulos | Permitirlo en el plan | Romper con evento Outbox (`async_event`) |

- **Caso A (Válido):** DAG por oleadas acíclico, `module-specs/*.yaml` en rango `FAS-002`, cada `ACC` con `≥ 1` prueba → `G-08 PASS`.
- **Caso B (Borde):** interfaz pública `> 20` métodos → dividir en `<Mod>QueryContractV1` y `<Mod>CommandContractV1` (ISP).
- **Caso C (Inválido):** `db_schema: "public"`, ciclo A↔B o desafío sin mitigación → `G-08 FAIL`.

**Handoff:** salida `F1-E-14` aprobada en `G-08` → **`f1-pro09-arquitectura`** (`F1-PRO-09`).
