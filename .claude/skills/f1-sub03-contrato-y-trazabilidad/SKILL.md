---
name: f1-sub03-contrato-y-trazabilidad
description: Contrato operativo de F1-SUB-03 - resolución de entradas de F1-SUB-02 (PK-V5/V5.1, Lt-V5/V5.1, Lt-V6/V6.1, DICTAMEN-F1-06), convenciones de IDs, nombres y rutas, inmutabilidad, alineación 1:1 y la herramienta f1sub03_check.py para los gates G-00, G-07, G-08 y G-09. Úsala al iniciar F1-SUB-03, al nombrar o ubicar cualquier archivo de F1-ART-06/07/08 y al verificar cobertura o trazabilidad.
---

# Contrato y trazabilidad de F1-SUB-03

**ID:** SKL-F1S03 · **Versión:** 1.0.0 · **Estado:** APROBADO CON OBSERVACIONES (SUP-001, SUP-002) · **Origen:** IN-02, IN-05 §1, §7, §8 · **Necesidades:** NEC-01, NEC-09, NEC-10

## Propósito y función
Define **qué entra, dónde se escribe, cómo se llama cada archivo y cómo se demuestra que nada se perdió**. Es el contrato común que permite a los tres procesos encadenarse sin interpretación.

## Cuándo usarla / cuándo no
- **Usar:** siempre en F1-SUB-03 (orquestador, generadores, auditor).
- **No usar:** para criterios de arquitectura (→ `fas002-…`) o de lenguaje (→ `decision-lenguaje-go-first`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| :--- | :--- | :--- | :--- |
| Raíz con las salidas de F1-SUB-02 | carpeta | Usuario / F1-SUB-02 | Sí |
| `domain-manifest.yaml`, `EXC-wont-have.yaml` | `.yaml` | F1-SUB-02 (solo lectura) | Sí |

## Procedimiento
1. **G-00 · Resolver entradas:** `python3 -I scripts/f1sub03_check.py entradas --raiz <raiz> --salida dds-f1-sub03/_control/entradas-resueltas.json`.
   - exit 0 ⇒ continuar con las rutas resueltas · exit 1 ⇒ continuar solo si los checks fallidos son recomendados (`G00-11`); si falla uno obligatorio, escalar · exit 2 ⇒ **BLOQUEADO** (`FAIL` en F1-PRO-06): no generar nada · exit 3 ⇒ entrada faltante: `BLOQUEADO` con la ruta exacta ausente.
2. **Fijar la fuente activa** (tabla §A). Desde aquí todos los procesos leen solo las rutas de `entradas-resueltas.json`.
3. **Nombrar y ubicar** todo artefacto con §B y §C.
4. **Verificar** cada gate con HER-01 (§D) antes de la revisión del auditor.
5. **Cerrar trazabilidad** con §E.

### §A. Fuente activa (REG-001..005)
| Escenario F1-PRO-06 | Paquetes activos | Solo lectura |
| :--- | :--- | :--- |
| `PASS` sin correcciones | `F1-ART-03-PK-V5/` + `dds-f1-cu-modularizacion/` (Lt-V5) + `dds-f1-cu-especificacion/` (Lt-V6) + `DICTAMEN-F1-06.md` | `domain-manifest.yaml`, `EXC-wont-have.yaml` |
| `PASS`/`WARN` con correcciones (`correcciones-aplicadas.csv` con filas) | `F1-ART-05-ALINEACION/correccion/work/{PK-V5.1,Lt-V5.1,Lt-V6.1}/` + `DICTAMEN-F1-06.md` + `correcciones-aplicadas.csv` | idem |
| `FAIL` | **BLOQUEADO** — retorno a F1-PRO-02/03, F1-PRO-04/05, F1-E-02 o spec CU según el dictamen | — |
Todas las entradas son **inmutables**: ningún agente escribe dentro de ellas.

Qué leer de cada paquete:
| Paquete | Archivo | Uso |
| :--- | :--- | :--- |
| PK | `especificaciones/RF-MOD-SUB-NNN.md` (6 secciones, EARS, RP/RA/RE, ACC) | Línea RF |
| PK | `trazabilidad/matriz-v4-rf-acc.csv` | Columna V4 y ACC |
| Lt-V5 | agrupación RF → CU, diccionario, diagramas por módulo (SUP-002: `*agrupacion*`, `*diccionario*`) | `module_id` del CU, `rf_refs` |
| Lt-V6 | `CU-NNN.md` (20 secciones) | Línea CU |
| F1-ART-05 | `DICTAMEN-F1-06.md` (WARN y observaciones C3 cerradas) | Observaciones heredadas |
| raíz | `domain-manifest.yaml` (SUP-001) | Conjunto cerrado de `module_id` y `submodule_id` |

### §B. Identificadores y nombres (REG-105, CON-002, AMB-005)
| Elemento | Patrón | Ejemplo |
| :--- | :--- | :--- |
| RF | `^RF-[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-[0-9]{3,4}$` (tal cual F1-SUB-02) | `RF-INV-STK-001` |
| CU | `^CU-[0-9]{3,4}$` | `CU-010` |
| Módulo | `module_id` de `domain-manifest.yaml` (`^[a-z][a-z0-9_]{2,31}$`); código `MOD` del RF ⇒ `module_id` vía manifest | `INV` ⇒ `inventory` |
| Submódulo | `submodule_id` del manifest; código `SUB` del RF ⇒ `submodule_id` | `STK` ⇒ `stock` |
| Go-First | `GO-<RF>.md`, `GO-<CU>.md` | `GO-RF-INV-STK-001.md` |
| Implementación | `IMP-<RF>.md`, `IMP-<CU>.md` | `IMP-CU-010.md` |
| Plan de módulo | `PLAN-MOD-<module_id>.md` | `PLAN-MOD-inventory.md` |
| Arquitectura por parte | `ARQ-PARTE-<module_id>.md` | `ARQ-PARTE-inventory.md` |
| ADR de satélite | `ADR-SAT-NNN-<componente-kebab>.md` | `ADR-SAT-001-demand-forecaster.md` |
| Desafío | `DES-NNNN` (global) | `DES-0007` |
| Evento | `<module_id>.<evento_snake>.v<N>` | `inventory.stock_reserved.v1` |
| Fases | `DDS-Fase2` (Backend First) · `POLI-F1/F2/F3` (políglota) (AMB-001) | — |

### §C. Estructura de salida (SUP-007; REG-083, 090, 097, 112)
```text
dds-f1-sub03/
├── _control/                              # Solo orquestador
│   ├── entradas-resueltas.json            # G-00
│   ├── matriz-delegacion.md               # Lotes, propietarios, estados
│   └── checks/{g07,g08,g09}.json          # Salidas HER-01
├── F1-ART-06-GO-FIRST/                    # F1-E-13 (F1-PRO-07)
│   ├── 00_INDICE_F1_PRO_07.md
│   ├── estandares-implementacion-go-first.md
│   ├── catalogo-decisiones.yaml
│   ├── catalogo-decisiones.json
│   ├── catalogo-decisiones.schema.json    # SUP-004
│   ├── rf/GO-RF-*.md                      # N
│   ├── cu/GO-CU-*.md                      # M
│   ├── adr-satelites/ADR-SAT-*.md         # solo si hay delegaciones
│   └── auditoria/reporte-gate-07.md
├── F1-ART-07-PLAN-IMPLEMENTACION/         # F1-E-14 (F1-PRO-08)
│   ├── 00_INDICE_F1_PRO_08.md
│   ├── plan-maestro-modulos.yaml
│   ├── matriz-desafios-riesgos.csv
│   ├── rf/IMP-RF-*.md                     # N
│   ├── cu/IMP-CU-*.md                     # M
│   ├── modulos/PLAN-MOD-<module_id>.md    # 1 por módulo activo
│   ├── module-specs/<module_id>.yaml      # REG-112 (borrador module_spec)
│   ├── catalogo-eventos.yaml              # REG-112
│   ├── matriz-verificacion.csv            # REG-112 (requisito → prueba)
│   ├── backlog-implementacion.csv         # REG-112 (tareas ordenadas)
│   └── auditoria/reporte-gate-08.md
└── F1-ART-08-ARQUITECTURA/                # F1-PRO-09
    ├── 00_INDICE_ARQUITECTURA.md
    ├── 01_ARQUITECTURA_ACTUAL.md
    ├── 02_ARQUITECTURA_FUTURA.md
    ├── 03_MATRIZ_TRAZABILIDAD_FINAL.csv
    ├── contratos/architecture-manifest.yaml
    ├── contratos/public-contracts-registry.yaml
    ├── por-parte/ARQ-PARTE-<module_id>.md
    └── auditoria/DICTAMEN-F1-09.md
```
**Módulo activo** = `module_id` con ≥ 1 RF o CU en `catalogo-decisiones.yaml`. Los módulos del manifest sin RF ni CU se listan en los índices como "sin alcance en esta corrida" y no generan `PLAN-MOD` ni `ARQ-PARTE`.

### §D. Herramienta HER-01 `scripts/f1sub03_check.py`
Solo lectura (escribe únicamente el JSON de `--salida`). Requiere Python ≥ 3.9 y PyYAML. Ejecutar con `python3 -I`.

| Subcomando | Comprueba | Uso |
| :--- | :--- | :--- |
| `entradas --raiz R` | `G00-01..14`: veredicto, escenario, paquetes, N, M, formato de IDs, `cola.csv`, sellos SHA-256, manifest, RF vs EXC-wont-have | Orquestador, antes de F1-PRO-07 |
| `g07 --entradas E --art06 A6` | `G07-00..07`: N + M sin huérfanos, YAML = JSON, totales, IDs = entrada, `archivo_md` existe, `module_id` ∈ manifest, enum de lenguaje, ADR por satélite, satélite sin BD, distribución, `tipo_cqrs`, `rf_refs`, RF sin CU | Generador (autocomprobación) y orquestador (JSON para el auditor) |
| `g08 --entradas E --art06 A6 --art07 A7` | `G08-01..04`: cobertura IMP + PLAN-MOD, módulos plan = activos, DAG, orden topológico, SQL cruzado / esquema `public` / internos ajenos en `.md`, Crítico/Alto con mitigación | idem |
| `g09 --entradas E --art06 A6 --art07 A7 --art08 A8` | `G09-00..03`: artefactos, RF/CU perdidos, celdas vacías en matriz, módulos manifest = plan = por-parte, `module_spec` (§3.4 FAS-002), DAG del manifest, RF/CU del manifest = entrada, sin `shared/core/common`, registro = manifest, violaciones en por-parte | idem |
Códigos: 0 OK · 1 fallos · 2 BLOQUEADO · 3 entrada faltante. La herramienta **no sustituye** la revisión semántica del auditor (calidad de decisiones, desafíos y diseño).

### §E. Trazabilidad mínima
Cada documento individual abre con un bloque YAML de cabecera:
```yaml
---
doc_id: "GO-RF-INV-STK-001"        # o IMP-…, ARQ-PARTE-…
proceso: "F1-PRO-07"
origen: ["PK-V5.1/especificaciones/RF-INV-STK-001.md"]   # rutas reales leídas
rf_id: "RF-INV-STK-001"            # o cu_id
module_id: "inventory"
submodule_id: "stock"
v4_refs: ["V4-…"]                   # de matriz-v4-rf-acc.csv
acc_refs: ["ACC-…"]
estado: "generado"                  # generado | corregido | aprobado
---
```

## Reglas incorporadas
| REG | Regla | Fuerza | Verificación |
| :--- | :--- | :--- | :--- |
| REG-001 | No iniciar con `FAIL`. | GATE | HER-01 exit 2 |
| REG-002/003 | Fuente activa según escenario. | DEBE | `G00` escenario |
| REG-004/005 | Entradas y referencias solo lectura e inmutables. | NO DEBE | `file_ownership.forbidden` |
| REG-006 | `cola.csv` TERMINADO, 0 no terminales. | GATE | `G00-10` |
| REG-007 | `audit_far04.py` exit 0 en Lt-V5. | GATE (R) | Reporte |
| REG-008 | Sellos SHA-256 coinciden. | DEBERÍA | `G00-11` |
| REG-009/010/011 | Cardinalidades N + M, PLAN-MOD y ARQ-PARTE por módulo activo. | LÍMITE | `G07-01`, `G08-01`, `G09-02a` |
| REG-012 | Nada de EXC-wont-have se diseña. | NO DEBE | `G00-14` |
| REG-013 | No inventar módulos; no omitir RF/CU. | NO DEBE | `G07-02`, `G07-04c`, `G09-02b` |
| REG-104 | Cada proceso emite un índice YAML/JSON integral. | DEBE | `catalogo-decisiones`, `plan-maestro-modulos`, `architecture-manifest` |
| REG-105 | Identidad 1:1 de IDs en toda la cadena. | DEBE | `G07-04c`, `G09-02b` |
| REG-107 | Secuencia 07 → 08 → 09 con gate previo aprobado. | PROCEDIMIENTO | Orquestador |
| REG-120 | Hechos vs. inferencias (`[INF]`), supuestos explícitos. | PRINCIPIO | Revisión |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-F1S-01 | `entradas-resueltas.json` | Especificación | JSON (`datos.rutas`, `N`, `M`, `rf_ids`, `cu_ids`, `modulos`, `codigo_a_modulo`, `submodulos`) | Todos los procesos |
| OUT-F1S-02 | `checks/g0X.json` | Informe de verificación | JSON (`gate`, `resultado`, `checks[]`) | Auditor, orquestador |

## Verificación
- [ ] CHK-C01: G-00 ejecutado; escenario registrado.
- [ ] CHK-C02: ningún archivo escrito dentro de las entradas.
- [ ] CHK-C03: nombres conforme a §B; rutas conforme a §C.
- [ ] CHK-C04: cabecera §E en cada documento individual.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Esquema real del manifest distinto de SUP-001 | Lector tolerante (`modules`/`modulos`) | `G00-12` falla ⇒ BLOQUEADO con pregunta del esquema |
| Archivos de Lt-V5 con otros nombres | SUP-002 | Sin agrupación ni sección en CU ⇒ BLOQUEADO |

## Trazabilidad
Origen: IN-02, IN-05 §1, §7, §8 · Consumidores: todos · Dependencias: ninguna.

## Ambigüedad Cero y Ejemplos (A/B/C)

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Esquema real de `domain-manifest.yaml` distinto de `SUP-001` | Adivinar claves | `G00-12` falla ⇒ `BLOQUEADO` con pregunta exacta del esquema |
| Sin agrupación ni sección en `CU` | Inventar relación `RF ↔ CU` | `BLOQUEADO` y escalar a `F1-PRO-04/05` |

- **Caso A (Válido):** `entradas`, `g07`, `g08` y `g09` en verde con trazabilidad 1:1 `N + M` → `PASS`.
- **Caso B (Borde):** lector tolerante acepta claves `modules` o `modulos` → `PASS`.
- **Caso C (Inválido):** falta `domain-manifest.yaml` o desajuste `N + M` → `FAIL` (`G00-12`).

**Handoff:** resultados de `f1sub03_check.py` → **`AGT-F1-SUB03-AUDIT-001`** y `ORQUESTADOR.md` (`F1-PRO-07 → F1-PRO-08 → F1-PRO-09 → F1-GATE-EXIT`).
