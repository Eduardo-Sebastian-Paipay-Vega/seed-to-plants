---
name: cu-estandar-modularizacion
description: Estándar normativo de F1-PRO-04/F1-PRO-05 para agrupar Requisitos Funcionales (RF) en Casos de Uso (CU) y auditarlos — prueba EBP, niveles Cockburn, patrones de cardinalidad, operadores UML 2.5.1 (include/extend/generalización), parámetros PAR-01..PAR-07 y checklist A/B/C. Úsala siempre que se cree, revise o audite una matriz RF↔CU o un catálogo de CU en DDS, aunque solo se pida "revisar la cobertura" o "ver si un CU está bien partido".
---

# Estándar de Modularización y Auditoría de Casos de Uso

**ID:** SKL-F1-CU-001 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-01 (§2–§3), IN-00, IN-05, IN-06 · **Necesidades:** NEC-001, NEC-002

## Propósito y función

Contiene, en forma verificable, **todas** las reglas que deben aplicar por igual quien construye el catálogo de CU (AGT-REQ-CUMOD-001) y quien lo audita (AGT-REQ-CUAUD-001). Existe para que constructor y auditor no interpreten el estándar de forma distinta (DDS-GEN-001 V-03). Incluye la herramienta determinista `scripts/audit_far04.py`.

## Cuándo usarla / cuándo no

- **Usar:** al decidir si un RF se convierte en CU, al elegir patrón de cardinalidad u operador UML, al calcular PAR-01..07, al ejecutar el checklist de F1-PRO-05.
- **No usar** para redactar la especificación detallada de un CU → `cu-especificacion-detallada`. Para el procedimiento paso a paso de construcción → `cu-modularizacion-rf` (que referencia esta skill).

## Entradas

| Entrada | Tipo | Origen | Obligatoria |
| :--- | :--- | :--- | :--- |
| `far04-matriz-rf-cu.csv`, `far04-catalogo-cu.csv`, `far04-relaciones-uml.csv` | CSV | F1-PRO-04 (SKL-F1-CU-002) | Sí (para auditar) |
| `rf-inventario.csv` | CSV | F1-PRO-01 (Lt-V.4) | Sí |
| `fichas/RF-XXX.md` | MD | F1-PRO-01 (Lt-V.4) | Sí |
| `domain-manifest.yaml` | YAML | FAS-001-PLAN-INJ (Lt-V.4) | Sí |
| `EXC-wont-have.yaml` | YAML | Fase 0 pk-v3 | Sí |
| DOC-001 glosario; DOC-002 / F0-SUB-06 | YAML/MD | Fase 0 | Sí (terminología y roles) |

## 1. Regla maestra de granularidad (EBP)

Un CU es válido como unidad modular principal (*Sea-Level*) solo si cumple **las tres** condiciones:

| REG | Condición | Verificación |
| :--- | :--- | :--- |
| REG-001 | **Actor único:** una sola persona o sistema externo, en un solo lugar. | `ebp_actor_unico = SI`, un `actor_principal`. |
| REG-002 | **Continuidad temporal:** una sola sesión continua, sin pausas de días. | `ebp_sesion_unica = SI`. |
| REG-003 | **Valor observable:** valor de negocio medible y estado consistente al terminar (postcondición verificable). | `ebp_valor_observable = SI` + postcondición comprobable. |
| REG-004 | **Anti-patrón CRUD atómico:** un RF sin valor propio (validar formato, calcular, notificar) **NO** es CU independiente; se absorbe en un CU *Sea-Level*. | Ningún CU base con un único RF `SUBFUNCTION`. |

Niveles de objetivo (Cockburn): `KITE` = resumen (agrupa varios objetivos: "Gestionar inventario"); `SEA` = objetivo de usuario completo ("Emitir factura"); `SUBFUNCTION` = paso, regla o validación ("Validar stock").

## 2. Patrones de cardinalidad RF → CU

| Patrón (`patron`) | Cardinalidad | Condición objetiva | REG |
| :--- | :---: | :--- | :--- |
| `DIRECTO` | 1 : 1 | El RF ya es `SEA` y cumple EBP solo. | REG-005 |
| `AGREGACION` *(más común)* | N : 1 | Varios RF atómicos son pasos, alternos o reglas de **un único objetivo** del **mismo actor** en la **misma sesión**. | REG-006 |
| `FACTORIZACION` | 1 : N | RF `KITE` con objetivos en momentos o actores distintos → ≥ 2 CU `SEA`. | REG-007 |
| `TRANSVERSAL` | 1 : N vía `<<include>>` | RF obligatorio repetido por objetivos distintos → CU incluido con ≥ 2 bases. | REG-008 |

Regla del usuario (REG-037): la cardinalidad es libre, **pero todo RF alcanza ≥ 1 CU y todo CU alcanza ≥ 1 RF**.

Coherencia obligatoria (REG-016/017): `DIRECTO ⇒ nivel_rf = SEA`; `FACTORIZACION ⇒ nivel_rf = KITE` y ≥ 2 CU destino; `SUBFUNCTION ⇒ patron ∈ {AGREGACION, TRANSVERSAL}` y `rol_en_cu ≠ OBJETIVO`.

## 3. Operadores UML 2.5.1

| Operador | Cuándo (REG) | Dirección (REG) | Prohibido |
| :--- | :--- | :--- | :--- |
| `<<include>>` | Comportamiento **obligatorio** repetido en **≥ 2** CU base (REG-009). | `CU Base → CU Incluido` (REG-010). | Usarlo para trocear el flujo de un solo CU (REG-011). |
| `<<extend>>` | Comportamiento **opcional, excepcional o condicional**, no necesario para el éxito básico (REG-012). | `CU Extensión → CU Base`, con **Extension Point** explícito (REG-013). | Extender sin condición o sin punto de extensión. |
| Generalización | Hijo hereda flujo y RF del padre y sobrescribe/añade pasos (REG-014). | `Hijo → Padre`. | Hijo sin diferencias declaradas. |

Resolución CON-001: RF compartido **obligatorio** → `<<include>>`; RF compartido **condicional** → `<<extend>>`.

## 4. Restricciones heredadas del paquete congelado

| REG | Regla |
| :--- | :--- |
| REG-040 | `module_id` solo de la lista cerrada de `domain-manifest.yaml`; no crear módulos. |
| REG-041 | Nombres de CU, actores y objetos con términos del `ubiquitous_glossary` / DOC-001. Término nuevo = hallazgo. |
| REG-042 | `db_schema` del módulo del CU ≠ `public`. |
| REG-043 | `tipo_operacion ∈ {command, query}` coherente con el `tipo` de sus RF; mezcla ⇒ `command`. |
| REG-044 | Relaciones entre CU coherentes con `dependencias_rf` (recomendada). |
| REG-045 | Entradas congeladas en solo lectura. |
| REG-046 | Conservar `trazabilidad_fase0`. |
| REG-047 | Gate de arranque: `dag_validated: true`; si no → `BLOCKED`. |
| REG-048 | Prohibido reintroducir elementos de `EXC-wont-have.yaml`. |
| REG-049 | Universo de cobertura = RF **incluidos** del inventario; excluidos y huérfanos no se vinculan. |
| REG-050 | Actores = roles de DOC-002/F0-SUB-06. |

Unidad de cobertura (AMB-001): requisito atómico `RF-XXX.N` cuando la ficha lo define; se informa también el padre `RF-XXX`.

## 5. Parámetros de auditoría (umbrales exactos)

| ID | Parámetro | Fórmula | Umbral | Severidad |
| :--- | :--- | :--- | :---: | :--- |
| PAR-01 (REG-021) | Cobertura de RF | RF mapeados a ≥ 1 CU / total RF aprobados × 100 | **100 %** | **Bloqueante** |
| PAR-02 (REG-022) | RF huérfanos | nº RF sin CU | **0** | **Bloqueante** |
| PAR-03 (REG-023) | CU sin respaldo (*gold plating*) | nº CU sin RF ni requisito de negocio | **0** | **Bloqueante** |
| PAR-04 (REG-024) | Profundidad `<<include>>` | arcos include consecutivos máximos (A→B→C = 2) | **≤ 2** | Advertencia / refactorizar |
| PAR-05 (REG-025) | Tamaño del flujo principal | nº pasos del escenario principal | **3 a 9** | Advertencia |
| PAR-06 (REG-026) | Densidad RF/CU *Sea-Level* | promedio RF por CU base | **1 a 5** (ref.); revisar si **> 8** | Informativo |
| PAR-07 (REG-027) | Acoplamiento entre paquetes | include/extend que cruzan `module_id` | **Minimizar**; idealmente solo hacia Core/Transversal | Advertencia arquitectónica |

## 6. Checklist F1-PRO-05 (binario: `Cumple` / `No Cumple`, REG-035)

**A. Validez de modularización y granularidad**
- [ ] CHK-A1 (REG-001..003): el CU es un objetivo completo en una sesión y deja estado consistente.
- [ ] CHK-A2 (REG-028): nombre = `Verbo en infinitivo + objeto de negocio` (no *Módulo de…*, no *Pantalla de…*).
- [ ] CHK-A3 (REG-029): límite del sistema claro (acciones del actor vs del sistema).
- [ ] CHK-A4 (REG-030, REG-004): sin CU para pasos técnicos internos.

**B. Corrección semántica UML 2.5.1**
- [ ] CHK-B1 (REG-031): todo CU base tiene ≥ 1 actor principal.
- [ ] CHK-B2 (REG-010, REG-013): include Base→Incluido; extend Extensión→Base con extension point.
- [ ] CHK-B3 (REG-032): grafo include/extend sin ciclos.
- [ ] CHK-B4 (REG-009, REG-011): todo CU incluido tiene ≥ 2 bases.

**C. Calidad de especificación y trazabilidad (ISO/IEC/IEEE 29148)**
- [ ] CHK-C1 (REG-020): trazabilidad bidireccional RF ↔ CU explícita.
- [ ] CHK-C2 (REG-033): pre/postcondiciones (éxito y fallo) observables y verificables.
- [ ] CHK-C3 (REG-034): RF de validación/error reflejados en flujos alternos o de excepción.
- [ ] CHK-C4 (REG-036): cada vínculo tiene justificación con la regla/estándar aplicado.

**D. Restricciones del paquete**
- [ ] CHK-D1 (REG-040, REG-042): `module_id` de la lista cerrada y `db_schema ≠ public`.
- [ ] CHK-D2 (REG-041, REG-050): terminología del glosario y actores de la lista de roles.
- [ ] CHK-D3 (REG-048, REG-049): sin exclusiones reintroducidas; sin RF fuera de universo.
- [ ] CHK-D4 (REG-043): `tipo_operacion` válido y coherente.

**Regla de dictamen:** cualquier PAR bloqueante incumplido, o `No Cumple` en CHK-A1, A2, A4, B1, B2, B3, B4, C1, C4, D1, D3 ⇒ **bloqueante** (vuelve a F1-PRO-04). PAR-04/05/07 y `No Cumple` en A3, C2, C3, D2, D4 ⇒ **advertencia** (se corrige si es posible en la misma iteración; no impide congelar si queda documentada). PAR-06 ⇒ informativo.

## 7. Herramienta: `scripts/audit_far04.py`

Calcula de forma determinista PAR-01, 02, 03, 04, 06, 07 y la parte mecánica de PAR-05 (sobre `pasos_flujo_principal`), CHK-A2 (regex de nombre), CHK-B2/B3/B4, CHK-D1 (lista cerrada de módulos), CHK-D3 y vocabulario de columnas.

```bash
python3 -I scripts/audit_far04.py \
  --far04-dir dds-f1-cu-modularizacion \
  --inventario dds-f1-rf-descomposicion/inventario/rf-inventario.csv \
  --fichas-dir dds-f1-rf-descomposicion/fichas \
  --manifest domain-manifest.yaml \
  --exclusiones pk-v3/traceability/EXC-wont-have.yaml \
  [--rf-id-col rf_id --estado-col estado --estado-incluido incluido] \
  [--core-modules core,shared] [--json salida.json]
```

Código de salida: `0` sin bloqueantes · `1` con bloqueantes · `2` error de entrada (columna o archivo ausente). La herramienta **no** sustituye el juicio de CHK-A1, A3, C2, C3, D2: esos los verifica el auditor leyendo el FAR04 y las fichas.

## Artefactos de salida

| ID | Nombre | Tipo | Formato | Destino |
| :--- | :--- | :--- | :--- | :--- |
| OUT-STD-01 | Resultado de `audit_far04.py` | Informe de métricas | stdout Markdown + JSON opcional | AGT-REQ-CUAUD-001 |

## Verificación de esta skill

- [ ] Los umbrales de §5 coinciden literalmente con IN-01 §3.1 (V-09).
- [ ] Cada fila del checklist cita su REG.

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| :--- | :--- | :--- |
| Columnas reales del inventario distintas a las supuestas (SUP-003) | Parámetros `--rf-id-col`, `--estado-col`; el script sale con código 2 y lista columnas encontradas | Código 2 → el auditor reporta `BLOCKED` con la lista de columnas |
| Extracción de atómicos `RF-XXX.N` por patrón de texto en fichas | El auditor contrasta muestras con las fichas | Discrepancia → hallazgo P1 |

## Trazabilidad

Origen: IN-01 §2–§3, IN-00, IN-05, IN-06 · REG-001..050 · Consumidores: SKL-F1-CU-002, AGT-REQ-CUMOD-001, AGT-REQ-CUAUD-001 · Dependencias: ninguna.

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-CUM-01 (`DEBE`):** todo `CU` DEBE superar `scripts/audit_far04.py` (`exit 0`) sin RF huérfanos, sin CU vacíos, sin ciclos y con `module_id` perteneciente a `domain-manifest.yaml`.
- **R-CUM-02 (`NO DEBE`):** NO DEBE incluir RF excluidos (`EXC-wont-have.yaml`), flechas `include`/`extend` invertidas ni `extend` sin punto de extensión.

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Columnas CSV distintas en `rf-inventario.csv` | Adivinar columnas | Usar `--rf-id-col`/`--estado-col`; `exit 2` lista columnas encontradas |
| `dag_validated != true` en manifiesto | Ejecutar `F1-PRO-04` | **DETENER** en `G0` (`LT_V4_SCHEMA_ERROR`) |

- **Caso A (Válido):** cobertura bidireccional 100%, `PAR-01..07` en umbral, nombres `Verbo + objeto` → `exit 0`.
- **Caso B (Borde):** módulo Core/Transversal detectado por `--core-modules` → evaluado sin falso positivo.
- **Caso C (Inválido):** ciclo `CU-A -> CU-B -> CU-A`, `extend` sin punto o RF excluido colado → `exit 1` bloqueante.

**Handoff:** estándares `PAR-01..07` + `audit_far04.py` → `cu-modularizacion-rf` (`F1-PRO-04`), `AGT-REQ-CUAUD-001` (`F1-PRO-05`) y `F1-ART-04 (Lt - V5)`.
