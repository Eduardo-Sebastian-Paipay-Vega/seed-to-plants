---
name: f1-pro09-arquitectura
description: Procedimiento y plantillas de F1-PRO-09 - consolida F1-E-13 y F1-E-14 en la arquitectura oficial - actual (monolito modular hexagonal Nivel 2 en Go, binario único), futura (extracción a Nivel 3 y satélites Python/Rust) y por parte (ARQ-PARTE por módulo con submódulos, RF y CU), más architecture-manifest.yaml, public-contracts-registry.yaml, matriz de trazabilidad final y DICTAMEN-F1-09. Úsala para generar, corregir o auditar F1-ART-08-ARQUITECTURA.
---

# F1-PRO-09 · Arquitectura actual, futura y por parte

**ID:** SKL-PRO09 · **Versión:** 1.0.0 · **Estado:** APROBADO CON OBSERVACIONES (AMB-002) · **Origen:** IN-05 §6, IN-01.05 · **Necesidades:** NEC-06

## Propósito y función
Produce la **arquitectura oficial del sistema** como tres vistas coherentes entre sí y con un manifiesto máquina, de modo que DDS-Fase2 pueda implementar sin reinterpretar. Organización de vistas según ISO/IEC/IEEE 42010.

## Cuándo usarla / cuándo no
- **Usar:** tareas `T09-*`; correcciones tras `G-09`.
- **No usar:** para redecidir lenguajes o desafíos (son entradas aprobadas; si están mal, se escala a F1-PRO-07/08).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| :--- | :--- | :--- | :--- |
| `F1-ART-07-PLAN-IMPLEMENTACION/` aprobado (G-08) | carpeta | F1-PRO-08 | Sí |
| `F1-ART-06-GO-FIRST/catalogo-decisiones.yaml` + ADR | YAML/MD | F1-PRO-07 | Sí |
| `matriz-v4-rf-acc.csv` | CSV | PK activo | Sí (columna V4) |
| `entradas-resueltas.json` | JSON | G-00 | Sí |
| Skills | — | `fas002-…`, `decision-lenguaje-go-first`, `decision-extraccion-microservicio`, `f1-sub03-contrato-y-trazabilidad` | Sí |

## Procedimiento
1. **Manifiesto primero:** construir `contratos/architecture-manifest.yaml` (plantilla A) desde `module-specs/*.yaml` y `plan-maestro-modulos.yaml`. Todo lo demás se deriva de él (fuente única para G09-02).
2. **Registro de contratos:** `contratos/public-contracts-registry.yaml` (plantilla B) desde `public_contracts` del manifiesto y `catalogo-eventos.yaml`.
3. **Por parte:** un `por-parte/ARQ-PARTE-<module_id>.md` por módulo activo (plantilla C), incluidos sus submódulos.
4. **Actual:** `01_ARQUITECTURA_ACTUAL.md` (plantilla D).
5. **Futura:** `02_ARQUITECTURA_FUTURA.md` (plantilla E) aplicando `decision-extraccion-microservicio` a cada módulo y `decision-lenguaje-go-first` a los satélites.
6. **Trazabilidad final:** `03_MATRIZ_TRAZABILIDAD_FINAL.csv` (plantilla F), una fila por par (RF, CU) de la agrupación de Lt-V5.
7. **Índice:** `00_INDICE_ARQUITECTURA.md` (plantilla G).
8. **Autocomprobación:** `f1sub03_check.py g09` exit 0; luego entregar al auditor. El `auditoria/DICTAMEN-F1-09.md` lo escribe el orquestador con el informe del auditor (plantilla H).

### Plantilla A · `contratos/architecture-manifest.yaml` (REG-102)
```yaml
schema_version: "1.0.0"
proceso: "F1-PRO-09"
sistema:
  nombre: "<sistema>"
  estilo: "Monolito Modular Hexagonal Extraction-Ready"
  maturity_level_global: "L2_EXTRACTION_READY"
  binario: "cmd/server"
  lenguaje_nucleo: "Go 1.22+"
  persistencia: { motor: "PostgreSQL", estrategia: "1 db_schema por módulo; esquema public prohibido" }
  mensajeria: { patron: "Outbox transaccional", despacho: "internal/platform/messaging (mismo binario)" }
  pruebas_arquitectura: "tests/arch"
modulos:
  - module_spec: { <copia validada de module-specs/<module_id>.yaml> }
dag:
  aristas: [ { desde: "sales", hacia: "inventory", via: "inventory/public" } ]
  ciclos: 0
satelites:
  - { adr: "ADR-SAT-001", componente: "DemandForecaster", lenguaje: "PYTHON", ubicacion: "services/demand-forecaster",
      protocolo: "grpc", consumido_por: ["inventory"], fase_poli: "POLI-F2", estado: "planificado" }
versiones: { contratos: "v1", manifest: "1.0.0" }
```

### Plantilla B · `contratos/public-contracts-registry.yaml`
```yaml
contratos:
  - module_id: "inventory"
    interface_name: "InventoryContractV1"
    version: "v1"
    archivo: "internal/modules/inventory/public/contract.go"
    methods: ["CheckAvailability(ctx context.Context, req CheckAvailabilityReq) (CheckAvailabilityRes, error)"]
    dtos: ["CheckAvailabilityReq", "CheckAvailabilityRes"]
    errores: ["ErrProductNotFound"]
    consumidores: ["sales"]
eventos:
  - { nombre: "inventory.stock_reserved.v1", publicador: "inventory", consumidores: ["sales"], outbox: true }
```

### Plantilla C · `por-parte/ARQ-PARTE-<module_id>.md` (REG-100, REG-114)
~~~markdown
# ARQ-PARTE-<module_id>
## 1. Ficha module_spec
```yaml
<module_spec idéntico al del manifiesto>
```
## 2. Diagrama hexagonal interno
```mermaid
flowchart LR
  subgraph IN["adapters/inbound"]
    H["http"] ; F["local_facade (public)"] ; L["listeners"]
  end
  subgraph APP["application"]
    C["commands/<sub>"] ; Q["queries/<sub>"] ; P["ports"]
  end
  subgraph DOM["domain/<sub>"]
    D["entidades · VO · reglas"]
  end
  subgraph OUT["adapters/outbound"]
    R["postgres (schema <db_schema>)"] ; O["outbox"] ; X["<otro>_client → <otro>/public"]
  end
  IN --> APP --> DOM
  APP --> P --> OUT
```
## 3. Submódulos
| submodule_id | Responsabilidad | Carpetas | RF | CU |
## 4. Mapeo RF → domain/ports
| RF | Componentes (lenguaje) | domain/ | ports/ |
## 5. Mapeo CU → commands/queries
| CU | Tipo | Archivo | Inbound | Outbound | Eventos |
## 6. Contratos public/ y eventos
Interfaces (v1) · DTOs · errores · eventos publicados / consumidos.
## 7. Esquema de base de datos propio
`<db_schema>`: tablas, Outbox, `processed_events`, migraciones `migrations/<db_schema>/`.
## 8. Plan de evolución de esta parte
Ficha de extracción (decision-extraccion-microservicio) y satélites con fase POLI.
## 9. Cumplimiento FAS-002 (sobre diseño, AMB-002)
CHK-01..CHK-06 con resultado y evidencia.
~~~

### Plantilla D · `01_ARQUITECTURA_ACTUAL.md` (REG-098)
Secciones: 1. Resumen (estilo, L2, binario único, Go 1.22+) · 2. Topología del repositorio (árbol completo con todos los módulos y submódulos reales) · 3. Diagrama de contenedores (Mermaid: cliente → binario `cmd/server` [módulos] → PostgreSQL [esquemas por módulo]; satélites marcados "planificado") · 4. DAG de dependencias entre módulos (Mermaid, desde el manifiesto) · 5. Comunicación (síncrona vía `public/` para queries; eventos Outbox para reacciones a commands; profundidad ≤ 3) · 6. Persistencia (1 `db_schema` por módulo, migraciones propias, R-12) · 7. Plataforma transversal (`internal/platform/*`) · 8. Gobernanza (R-01..R-12, `tests/arch` en CI, CHK) · 9. Decisiones y supuestos heredados.

### Plantilla E · `02_ARQUITECTURA_FUTURA.md` (REG-099)
Secciones: 1. Principio (extracción evolutiva por métricas) · 2. Candidatos de extracción (tabla `módulo | clasificación | disparadores | desafíos origen DES-… | métricas`) · 3. Disparadores objetivos (D1..D4) · 4. Mecánica *Strangler Fig* (in_process → gRPC/HTTP, migración de `db_schema`, Sagas, broker, resiliencia, OpenTelemetry, *feature flag*) · 5. Evolución políglota (POLI-F1 → F2 → F3; cada satélite con ADR, disparador y contrato) · 6. Arquitectura objetivo (Mermaid con servicios extraídos y satélites) · 7. Riesgos de la evolución.

### Plantilla F · `03_MATRIZ_TRAZABILIDAD_FINAL.csv` (REG-101)
`v4_id,rf_id,cu_id,module_id,submodule_id,decision_lenguaje,artefacto_go_first,artefacto_imp,plan_mod,arq_parte`
Una fila por par RF–CU; `v4_id` desde `matriz-v4-rf-acc.csv` (varios V4 ⇒ separados por `;`); `artefacto_go_first`/`artefacto_imp` del RF (los del CU se infieren por `cu_id`). Ninguna celda vacía.

### Plantilla G · `00_INDICE_ARQUITECTURA.md` (REG-106)
Mapa ISO/IEC/IEEE 42010: stakeholders y preocupaciones (desarrollo, operación, evolución) · vistas (lógica = por-parte; desarrollo = actual §2; despliegue = actual §3 y futura §6; datos = actual §6) · correspondencias (manifest ↔ vistas) · decisiones (ADR-SAT) · enlaces a todo F1-ART-08 y a F1-E-13/E-14.

### Plantilla H · `auditoria/DICTAMEN-F1-09.md` (REG-103)
Veredicto global (`APROBADO` / `APROBADO CON OBSERVACIONES` / `REQUIERE CORRECCIÓN` / `BLOQUEADO`) · resultados G09-01..03 (HER-01 + auditor) · CHK-01..06 sobre diseño · observaciones heredadas (DICTAMEN-F1-06, CON-002, AMB-002) · condiciones para DDS-Fase2 (verificar CHK sobre código) · firma: orquestador + auditor.

## Reglas incorporadas
| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-011 | ARQ-PARTE por módulo activo + actual + futura. | LÍMITE | G09-02a |
| REG-097 | Estructura F1-ART-08. | ESTRUCTURA | G09-00 |
| REG-098/099/100 | Contenidos de actual, futura y por parte. | FORMATO | Auditor |
| REG-101 | Matriz final sin pérdidas. | FORMATO | G09-01 |
| REG-102 | Manifest y registro de contratos. | FORMATO | G09-02c |
| REG-103 | G-09 completo. | GATE | Auditor + HER-01 |
| REG-105 | Identidad 1:1. | DEBE | G09-02b |
| REG-106 | Índice ISO 42010. | FORMATO | Auditor |
| REG-114 | Binario único, hexagonal interno por módulo y submódulo. | DEBE | Actual §2, por-parte §2–3 |
| REG-020..055 | FAS-002 completo (vía `fas002-…`). | O | G09-03 |
| REG-069 | Fases POLI. | PROCEDIMIENTO | Futura §5 |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-09-01 | `architecture-manifest.yaml` | Especificación | YAML (A) | DDS-Fase2, HER-01 |
| OUT-09-02 | `public-contracts-registry.yaml` | Contrato | YAML (B) | DDS-Fase2 |
| OUT-09-03 | `ARQ-PARTE-*.md` | Arquitectura | `.md` (C) | DDS-Fase2 |
| OUT-09-04 | `01_ARQUITECTURA_ACTUAL.md` | Arquitectura | `.md` (D) | DDS-Fase2 |
| OUT-09-05 | `02_ARQUITECTURA_FUTURA.md` | Hoja de ruta | `.md` (E) | DDS-Fase2 |
| OUT-09-06 | `03_MATRIZ_TRAZABILIDAD_FINAL.csv` | Trazabilidad | CSV (F) | Auditoría |
| OUT-09-07 | `00_INDICE_ARQUITECTURA.md` | Índice | `.md` (G) | Usuario |

## Verificación (gate G-09)
- [ ] G09-01: matriz con 100 % de RF y CU y sin celdas vacías.
- [ ] G09-02: módulos de manifest = plan = por-parte; `module_spec` idéntico en manifest y ARQ-PARTE; diagramas de actual coherentes con el DAG del manifest; registro = manifest.
- [ ] G09-03: CHK-01..06 al 100 % sobre diseño; `module_spec` en rangos; sin ciclos; sin `shared/core/common`.
- [ ] Ningún módulo en L3 en la arquitectura actual; todo satélite con ADR y fase POLI.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Divergencia entre vistas | Derivar todo del manifiesto (paso 1) | — |
| CHK no verificable sin código | AMB-002: verificar sobre diseño y trasladar a DDS-Fase2 | — |

## Trazabilidad
Origen: IN-05 §6, IN-01.05 · Consumidores: `AGT-F1-ARQ-GEN-001`, `AGT-F1-SUB03-AUDIT-001`, DDS-Fase2 · Dependencias: `f1-pro08…` (salida), `fas002-…`, `decision-lenguaje-go-first`, `decision-extraccion-microservicio`, `f1-sub03-contrato-y-trazabilidad`.
> Referencia: [`references/contrato-g09.md`](references/contrato-g09.md).

## Ambigüedad Cero y Ejemplos (A/B/C)

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| `CHK` no verificable sin código | Omitir el check | Verificar sobre diseño en `F1-PRO-09` y trasladar a `DDS-Fase2` (`AMB-002`) |
| Divergencia entre vistas | Editar una sola vista | Derivar todas las vistas del manifiesto maestro |

- **Caso A (Válido):** arquitectura actual `L2_EXTRACTION_READY` en Go + hoja de ruta `L3` + todos los satélites con `ADR` → `G-09 PASS`.
- **Caso B (Borde):** módulo futuro `EXTRACTION_IN_PROGRESS` documentado con *Strangler Fig* y *rollback* → `G-09 PASS`.
- **Caso C (Inválido):** módulo en `L3_MICROSERVICE` en arquitectura actual o satélite sin `ADR` → `G-09 FAIL`.

**Handoff:** arquitectura consolidada aprobada en `G-09` → **`F1-GATE-EXIT`** (`READY_FOR_PHASE_2` → `F1-ART-05` & `F1-ART-06` hacia `DDS-Fase2` / `First Go`).
