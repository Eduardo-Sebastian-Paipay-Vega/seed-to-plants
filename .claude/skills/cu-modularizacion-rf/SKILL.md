---
name: cu-modularizacion-rf
description: Procedimiento F1-PRO-04 de DDS para transformar la lista completa de Requisitos Funcionales (fichas RF de Lt-V.4) en un catálogo modular de Casos de Uso y producir el entregable F1-ART-04 (Lt-V.5) — lista enlazada RF↔CU con justificación por vínculo, catálogo, relaciones UML, bosquejos de flujo y diagrama por módulo. Úsala siempre que haya que "pasar de RF a CU", "modularizar requisitos", "armar el FAR04" o corregir el catálogo tras una auditoría F1-PRO-05.
---

# Modularización RF → CU y construcción del FAR04 (Lt-V.5)

**ID:** SKL-F1-CU-002 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-00, IN-01.05 · **Necesidades:** NEC-001

## Propósito y función

Ejecuta el algoritmo F1-PRO-04 (REG-015) de forma secuencial y verificable y deja el paquete **F1-ART-04 (Lt-V.5)** listo para la auditoría F1-PRO-05. Todas las reglas de decisión (EBP, patrones, operadores UML, PAR) están en la skill **`cu-estandar-modularizacion`** (SKL-F1-CU-001): cárgala antes de empezar; esta skill no las redefine (V-03).

## Cuándo usarla / cuándo no

- **Usar:** primera construcción del catálogo de CU; re-iteración tras un informe AUD-F1-PRO-05 con bloqueantes.
- **No usar:** para auditar (→ AGT-REQ-CUAUD-001), ni para especificar un CU en detalle (→ `cu-especificacion-detallada`).

## Entradas (todas de solo lectura, REG-045)

| Entrada | Origen | Uso |
| :--- | :--- | :--- |
| `dds-f1-rf-descomposicion/fichas/RF-XXX.md` | F1-PRO-01 | RF-XXX.N, ACC, método, prioridad, riesgo, excepciones, trazabilidad |
| `dds-f1-rf-descomposicion/inventario/rf-inventario.csv` | F1-PRO-01 | Universo cerrado de RF incluidos; actores por rol |
| `00_INDICE_DESCOMPOSICION.md` + `trazabilidad-rf.csv` | F1-PRO-01 (T7) | Trazabilidad a Fase 0 |
| `domain-manifest.yaml` | FAS-001-PLAN-INJ §3 | glosario, `module_id`, `db_schema`, `tipo`, `dependencias_rf`, `trazabilidad_fase0`, `dag_validated` |
| `pk-v3/traceability/EXC-wont-have.yaml` | Fase 0 | Exclusiones prohibidas |
| `pk-v3/DOC-001-glosario.yaml`, DOC-002 / F0-SUB-06 | Fase 0 | Términos, roles, hot-paths, reglas RL |
| `auditoria/AUD-F1-PRO-05-iterN.md` (solo en re-iteración) | F1-PRO-05 | Hallazgos a corregir |

## Procedimiento

0. **Gate G0 (REG-047).** Leer `dag_validated` en el manifiesto. Si no es `true` → detenerse con estado `BLOCKED` y reportar al orquestador. No producir nada.
1. **Normalización (REG-015.1, REG-049, AMB-001).** Construir la tabla de trabajo `T1` con una fila por requisito atómico `RF-XXX.N` (o por `RF-XXX` si la ficha no define atómicos) de los RF **incluidos**: `rf_id · actor (rol) · verbo · objeto · tipo (command/query del manifiesto) · module_id candidato · prioridad · riesgo · excepciones · ACC`. Listar aparte los RF excluidos y huérfanos como "fuera de universo" (no se vinculan). → produce `T1`.
2. **Clasificación de nivel (REG-016).** Etiquetar cada fila `KITE`, `SEA` o `SUBFUNCTION` con una frase de motivo. Pistas: verbos *gestionar/administrar/mantener* ⇒ `KITE`; objetivo completo del actor con valor propio ⇒ `SEA`; validar, calcular, formatear, notificar, verificar ⇒ `SUBFUNCTION`. → `T2`.
3. **Agrupación por cohesión EBP (REG-001..007, REG-017).**
   - `SEA` → CU candidato (`DIRECTO`) o núcleo de un CU con `AGREGACION`.
   - `KITE` → dividir en ≥ 2 CU `SEA` (`FACTORIZACION`), uno por objetivo/momento/actor.
   - `SUBFUNCTION` → absorber en el CU `SEA` al que sirve, con `rol_en_cu` = `PASO_PRINCIPAL`, `FLUJO_ALTERNO`, `EXCEPCION` o `REGLA_NEGOCIO`. Los RF de validación o error van **siempre** como `FLUJO_ALTERNO` o `EXCEPCION` (REG-034).
   - Aplicar la prueba EBP a cada CU candidato y registrar `ebp_*` = `SI`/`NO`. Un `NO` obliga a reagrupar antes de seguir.
   - Nombrar cada CU `Verbo infinitivo + objeto de negocio` con términos del glosario (REG-028, REG-041).
   → `T3` (CU candidatos con sus RF).
4. **Factorización UML (REG-008..014, REG-018, CON-001).** Detectar RF `SUBFUNCTION` repetidos en ≥ 2 CU: obligatorio ⇒ CU `INCLUIDO` (`CU-SYS-NN` si es transversal) + relaciones `INCLUDE` desde cada base; condicional ⇒ CU `EXTENSION` + `EXTEND` con `extension_point` y `condicion`. Variantes de un mismo objetivo con pasos propios ⇒ `GENERALIZATION` (hijo `ESPECIALIZADO`). Controlar PAR-04 (≤ 2 arcos include) y ausencia de ciclos. Contrastar con `dependencias_rf` (REG-044). → `far04-relaciones-uml.csv`.
5. **Paquetes (REG-019, REG-040, REG-042).** Asignar cada CU a un `module_id` de la lista cerrada; comprobar `db_schema ≠ public`. Minimizar relaciones entre módulos (PAR-07); las inevitables apuntan al módulo Core/Transversal. Dibujar un diagrama mermaid de CU por módulo. → `far04-catalogo-cu.csv` + diagramas.
6. **Bosquejo de flujo (AMB-005).** Por cada CU, escenario principal en formato *casual*: pasos numerados `Actor …` / `Sistema …`, sin interfaz gráfica. Anotar el número de pasos en `pasos_flujo_principal` (objetivo 3–9, PAR-05) y redactar precondición, postcondición de éxito y garantía mínima en una línea cada una (REG-033).
7. **Matriz y justificaciones (REG-020, REG-036, REG-037).** Una fila por vínculo en `far04-matriz-rf-cu.csv`; justificación en una o dos frases que nombran la condición objetiva cumplida y citan las reglas (`REG-…`/`STD-…`). Generar las dos vistas (por RF y por CU) en el documento FAR04.
8. **Autoverificación.** Ejecutar `scripts/audit_far04.py` de SKL-F1-CU-001. Si hay bloqueantes, corregir y repetir (máx. 3 veces dentro de la misma iteración). Entregar aunque queden advertencias, declarándolas.
9. **Cierre.** Escribir `00_INDICE_MODULARIZACION.md` (recuentos, resultado del script, cambios respecto a la iteración anterior) y devolver el contrato de salida al orquestador.

## Reglas incorporadas (resumen operativo; texto completo en SKL-F1-CU-001)

| REG | Regla | Verificación |
| :--- | :--- | :--- |
| REG-015 | Seguir los pasos 1–6 del algoritmo en orden | Existen T1, T2, T3 y los CSV |
| REG-021/022/023 | 100 % cobertura, 0 huérfanos, 0 CU sin RF | `audit_far04.py` |
| REG-036 | Cada vínculo con justificación y regla citada | Columnas `justificacion`, `reglas_aplicadas` no vacías |
| REG-037 | Cardinalidad libre; todo RF ↔ ≥ 1 CU | `audit_far04.py` |
| REG-040..050 | Restricciones del paquete congelado | `audit_far04.py` + revisión |
| REG-045 | No modificar entradas | Escribir solo en `dds-f1-cu-modularizacion/` (salvo `auditoria/`) |

## Artefactos de salida — F1-ART-04 (Lt-V.5)

```text
dds-f1-cu-modularizacion/
├── 00_INDICE_MODULARIZACION.md
├── FAR04-LTV5-vinculacion-rf-cu.md      # documento principal (lista enlazada + justificación)
├── far04-matriz-rf-cu.csv               # una fila por vínculo RF→CU
├── far04-catalogo-cu.csv                # una fila por CU
├── far04-relaciones-uml.csv             # include / extend / generalization
├── trabajo/T1-normalizacion.csv · T2-niveles.csv · T3-agrupacion.md
└── auditoria/                           # SOLO lo escribe el orquestador (informes F1-PRO-05)
```

### Plantilla `far04-matriz-rf-cu.csv`

```csv
vinculo_id,rf_id,cu_id,patron,rol_en_cu,nivel_rf,justificacion,reglas_aplicadas
V-0001,RF-012.1,CU-004,AGREGACION,OBJETIVO,SEA,"Objetivo completo del Cajero en una sesión; núcleo del CU","REG-001;REG-002;REG-003;REG-006"
V-0002,RF-012.2,CU-004,AGREGACION,EXCEPCION,SUBFUNCTION,"Validación sin valor propio; se absorbe como excepción 3a","REG-004;REG-017;REG-034"
```

Vocabularios: `patron` ∈ {DIRECTO, AGREGACION, FACTORIZACION, TRANSVERSAL} · `rol_en_cu` ∈ {OBJETIVO, PASO_PRINCIPAL, FLUJO_ALTERNO, EXCEPCION, REGLA_NEGOCIO, COMPORTAMIENTO_INCLUIDO, COMPORTAMIENTO_EXTENSION, ESPECIALIZACION} · `nivel_rf` ∈ {KITE, SEA, SUBFUNCTION}.

### Plantilla `far04-catalogo-cu.csv`

```csv
cu_id,nombre,module_id,actor_principal,actores_secundarios,tipo_cu,cu_padre,tipo_operacion,db_schema,pasos_flujo_principal,prioridad,riesgo,ebp_actor_unico,ebp_sesion_unica,ebp_valor_observable,trazabilidad_fase0
CU-004,Registrar Pedido,ventas,Cajero,Pasarela de pago,BASE,,command,ventas,6,MUST,ALTO,SI,SI,SI,"NEC-003;RL-07"
CU-SYS-01,Autenticar Usuario,core,,,INCLUIDO,,command,core,4,MUST,ALTO,NA,NA,NA,"NEC-001"
```

IDs: `CU-NNN` (base, extensión, especializado) y `CU-SYS-NN` (incluidos transversales). Prioridad y riesgo heredan el máximo de sus RF (REG-058). `ebp_*` = `NA` solo para `INCLUIDO`/`EXTENSION`.

### Plantilla `far04-relaciones-uml.csv`

```csv
rel_id,origen,tipo,destino,extension_point,condicion,justificacion
R-001,CU-004,INCLUDE,CU-SYS-01,,,"Autenticación obligatoria compartida por CU-004 y CU-007 (REG-009)"
R-002,CU-009,EXTEND,CU-004,EP-1 Aplicar promoción (paso 4),"Cliente con cupón vigente","Comportamiento condicional no necesario para el éxito (REG-012/013)"
R-003,CU-011,GENERALIZATION,CU-010,,,"Pagar con Tarjeta especializa Pagar Pedido: añade autorización 3DS (REG-014)"
```

Dirección: INCLUDE base→incluido · EXTEND extensión→base · GENERALIZATION hijo→padre.

### Plantilla `FAR04-LTV5-vinculacion-rf-cu.md`

~~~markdown
# F1-ART-04 · FAR04 Lt-V.5 — Vinculación RF ↔ CU

**Proceso:** F1-PRO-04 · **Iteración:** N · **Entrada:** F1-ART-01 (Lt-V.4) · **Estado:** BORRADOR | CONGELADO
**Resumen:** RF universo (padres/atómicos) · CU (base/incluidos/extensión/especializados) · cobertura PAR-01 · huérfanos · gold plating

## 1. Universo de RF
Tabla: rf_id · estado (incluido / fuera de universo) · actor · nivel · motivo del nivel

## 2. Catálogo de CU por módulo
### Módulo `<module_id>` (db_schema `<schema>`)
```mermaid
flowchart LR
  Cajero((Cajero)) --- CU004([CU-004 Registrar Pedido])
  CU004 -. "<<include>>" .-> SYS01([CU-SYS-01 Autenticar Usuario])
  CU009([CU-009 Aplicar Promoción]) -. "<<extend>> EP-1" .-> CU004
```

## 3. Lista enlazada por CU (vista CU → RF)
### CU-004 · Registrar Pedido
- **Módulo / tipo / operación:** ventas · BASE · command
- **Actor principal:** Cajero · **Prioridad / riesgo:** MUST / ALTO
- **Prueba EBP:** actor único ✔ · sesión única ✔ · valor observable ✔ — <frase>
- **Pre:** … · **Post (éxito):** … · **Garantía mínima:** …
- **Bosquejo del escenario principal (N pasos):** 1. Cajero … 2. Sistema … 
- **RF vinculados:**
  | Vínculo | RF | Rol en el CU | Patrón | Justificación | Reglas |
- **Relaciones:** include CU-SYS-01 · extendido por CU-009 (EP-1)

## 4. Lista enlazada por RF (vista RF → CU)
| RF | CU | Patrón | Rol |

## 5. Decisiones de factorización (include / extend / generalización)
## 6. Resultado de autoverificación (audit_far04.py) y advertencias declaradas
## 7. Cambios respecto a la iteración anterior (hallazgo AUD → corrección)
~~~

## Verificación

- [ ] CHK-M1 (REG-047): G0 comprobado antes de producir.
- [ ] CHK-M2 (REG-015): T1, T2, T3 existen y siguen el orden.
- [ ] CHK-M3 (REG-021..023, REG-037): `audit_far04.py` sin bloqueantes, o bloqueantes declarados con motivo.
- [ ] CHK-M4 (REG-036): 100 % de vínculos con justificación y reglas.
- [ ] CHK-M5 (REG-045): ningún archivo fuera de `dds-f1-cu-modularizacion/` modificado; `auditoria/` intacta.
- [ ] CHK-M6: en re-iteración, cada hallazgo bloqueante del informe tiene su corrección listada en §7.

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Monolito (CU con muchos RF) | PAR-06 > 8 ⇒ dividir por objetivo | — |
| Fragmentación (CU por validación) | REG-004 y CHK-A4 | — |
| Término fuera del glosario | Usar el término más cercano del glosario y listar el caso en §6 | Si no hay término adecuado → hallazgo para el orquestador |
| Universo vacío o columnas desconocidas | Script con código 2 | `BLOCKED` con lista de columnas |

## Trazabilidad

Origen: IN-00, IN-01.05 · REG-015..020, REG-036..050 · Usa: SKL-F1-CU-001 · Consumidores: AGT-REQ-CUMOD-001, AGT-REQ-CUAUD-001, F1-PRO-06.
> Referencia: [`references/resumen-r-par-y-par01-07.md`](references/resumen-r-par-y-par01-07.md) — enlace a `R-PAR-01..05` y `audit_far04.py`.

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-MOD-01 (`DEBE`):** escribir únicamente en `dds-f1-cu-modularizacion/` (`R-PAR-02`) agrupando RF vigentes en CU con justificación por vínculo y `module_id` cerrado.
- **R-MOD-02 (`NO DEBE`):** NO DEBE crear módulos fuera de `domain-manifest.yaml` (`GLOSSARY_DRIFT`) ni mutar `rf-specs/` / `PK - V5`.

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Término fuera del glosario | Inventar término nuevo | Usar el más cercano de `domain-manifest.yaml` y listar en §6 |
| `CU` con `> 8` RF (`PAR-06`) | Dejar monolito | Dividir por objetivo verificable (EBP) |

- **Caso A (Válido):** todos los RF cubiertos 100%, `0` ciclos, diagrama Mermaid por módulo → `APROBADO`.
- **Caso B (Borde):** capacidad compartida condicional → `<<extend>>` con punto de extensión explícito.
- **Caso C (Inválido):** `CU` creado por cada validación aislada o módulo fuera de manifiesto → `RETORNADO` por `audit_far04.py`.

**Handoff:** `dds-f1-cu-modularizacion/` (`F1-ART-04: Lt - V5`) → `cu-especificacion-detallada` y barrera *join* **`F1-PRO-06`** (`R-PAR-04`).
