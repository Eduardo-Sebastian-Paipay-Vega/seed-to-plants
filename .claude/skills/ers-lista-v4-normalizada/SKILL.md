---
name: ers-lista-v4-normalizada
description: Normaliza la Lista V4 desde el baseline pk-v4 (decisiones, won't-have, unicornio aprobados) y asigna códigos RF-MOD-SUB-NNN únicos e inmutables con un catálogo de módulos congelado. Úsala antes de iniciar F1-PRO-02.
---

# Lista V4 normalizada y catálogo de códigos

**ID:** SKL-ERS-V4-001 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** NDF-F1-02-03 §3.1, §3.2, §6 · IN-02/03 · **Necesidades:** NEC-02

## Propósito y función

F1-PRO-02 necesita una entrada estable: qué ítems V4 existen, cuáles se descartan y qué código RF tiene cada uno. Los códigos son **inmutables** (REG-005). Si se asignan sobre la marcha durante el loop, aparecen duplicados o cambios de nombre que rompen la trazabilidad. Por eso se asignan y congelan aquí, una sola vez.

## Cuándo usarla / cuándo no

- **Usar:** una vez por corrida, después de F1-GATE-00 y antes de `cola_loop.py init`. También para añadir códigos cuando se divide un ítem compuesto (solo se añaden; nunca se renombran).
- **No usar:** para especificar o auditar.

## Entradas

| Entrada | Ruta | Uso |
| --- | --- | --- |
| Línea base | `/pk-v4/manifest-pk-v4.yaml`, `pk-v4-delta.yaml` | Ítems vigentes |
| Decisiones | `/pk-v4/decisiones-agregacion.csv`, `conflictos-resueltos.yaml` | Versión resuelta de cada ítem |
| Exclusiones | `/pk-v3/EXC-wont-have.yaml` | Descarte formal |
| Diferenciadores | `/pk-v4/unicornio/evaluacion-propuestas.csv` | Solo los aprobados |
| Dominios | `/pk-v3/domains/01-rf..04-limites-contratos/`, `DOC-000-indice.md` | Catálogo MOD |
| Glosario | `doc-001-glosario-canonico.md`, `DOC-001-glosario.yaml` | Catálogo SUB, nombres |
| Actores y necesidades | DOC-002 `registro-maestro`, `pov-maestro` | `actores`, `need_ids` |
| Índice de entregables | `/dds-baseline-f0/indice-entregables-fase-0.csv` | Localizar archivos |
| Fichas de descomposición previas | `dds-f1-rf-descomposicion/fichas/` | Opcional: señal de ítems compuestos |

## Procedimiento

1. **Extraer** los ítems vigentes de pk-v4 y aplicar las decisiones y los conflictos resueltos (REG-052). Registrar el conteo de origen.
2. **Descartar formalmente** los ítems de won't-have y los superados: `estado=descartado` con `justificacion_descarte` no vacía (REG-053). Así cuentan como cubiertos en IC_V4.
3. **Añadir** los diferenciadores de unicornio aprobados (REG-057).
4. **Asignar `v4_id`** (AMB-001): el ID nativo de pk-v4 si es único; si no, `V4-NNN` con el original en `id_original`. Verificar unicidad (REG-002).
5. **Construir el catálogo** `entrada/catalogo-modulos.yaml` (SUP-003): MOD = 3 mayúsculas por dominio de pk-v3; SUB = 2–3 mayúsculas por entidad o subproceso del glosario. Cada sigla lleva nombre y fuente. El catálogo queda **congelado**: solo admite altas (REG-006).
6. **Asignar códigos** `RF-[MOD]-[SUB]-[NNN]` por ítem incluido, secuenciales por MOD-SUB desde 001 (REG-004). Un ítem = un código por defecto (AMB-002). Si la fuente (o una ficha de descomposición previa) muestra que el ítem contiene capacidades independientes, asigna varios códigos separados por `;`. Nunca reutilices un número.
7. **Enriquecer:** `fuente_ruta`, `need_ids`, `actores` (roles; nunca personas, REG-055/056), `pendiente_validacion=si` si falta el origen de negocio o el actor (REG-003).
8. **Conciliar:** `origen + unicornio aprobados − superados = incluidos + descartados`.
9. **Escribir** `entrada/lista-v4.csv`, `entrada/catalogo-modulos.yaml` y `entrada/LISTA_V4_NORMALIZADA.md`.

## Reglas incorporadas

| REG | Regla verificable | Fuerza |
| --- | --- | --- |
| REG-002 | Ítems con ID único; sin ellos no se inicia F1-PRO-02. | obligatoria |
| REG-003 | Sin origen o actor → `pendiente_validacion=si`; no inventar. | obligatoria |
| REG-004 | Código `RF-[MOD]-[SUB]-[NNN]`: MOD 3 mayúsculas, SUB 2–3, NNN 001–999. | obligatoria |
| REG-005 | Único, inmutable, no reutilizable. | obligatoria |
| REG-006 | Catálogo MOD/SUB congelado antes de codificar. | obligatoria |
| REG-052, 053, 057 | pk-v4 con decisiones; won't-have descartado con justificación; unicornio solo aprobados. | obligatoria |
| REG-054…056 | Glosario canónico; actores DOC-002/POV; sin datos personales. | obligatoria |

## Artefactos de salida

| ID | Nombre | Formato | Destino |
| --- | --- | --- | --- |
| OUT-V4-01 | `entrada/lista-v4.csv` — columnas `v4_id, titulo, estado, rf_codigos, mod, sub, fuente_ruta, need_ids, actores, pendiente_validacion, justificacion_descarte, id_original`; `estado` ∈ {incluido, descartado} | `.csv` | `cola_loop.py`, `ers_check.py`, especificador |
| OUT-V4-02 | `entrada/catalogo-modulos.yaml` — `modulos: [{mod, nombre, fuente, subprocesos: [{sub, nombre, fuente}]}]`, `congelado: true` | `.yaml` | Especificador, auditor |
| OUT-V4-03 | `entrada/LISTA_V4_NORMALIZADA.md` — fuentes, conciliación, incluidos, descartados, ítems divididos, pendientes de validación, supuestos `[INF]` | `.md` | Orquestador |

## Verificación

- [ ] CHK-01: `v4_id` únicos; `rf_codigos` únicos en todo el CSV.
- [ ] CHK-02: cada código cumple la regex y usa MOD/SUB del catálogo.
- [ ] CHK-03: todo `descartado` tiene justificación.
- [ ] CHK-04: la conciliación cuadra.
- [ ] CHK-05: `actores` solo contiene roles.

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Esquema real de pk-v4 distinto al supuesto | Leer cabeceras y registrar el mapeo `[INF]` en el informe | pk-v4 ausente → `BLOCKED` |
| Siglas MOD ambiguas | Catálogo con nombre y fuente por sigla | — |
| Sobre-división de ítems | Dividir solo con evidencia de capacidades independientes | — |

## Trazabilidad

Origen: NDF-F1-02-03 §3.1, §3.2, §6 (QST-001, QST-003) · REG-002…006, 052…058 · Consumidores: `AGT-ERS-INVENTORY-001` · Dependencias: `F1-GATE-00` (`/f1-gate0-auditor`).

## Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos (A/B/C)

- **R-LV4-01 (`DEBE`):** congelar el catálogo `MOD`/`SUB` desde `domain-manifest.yaml` / `pk-v3` antes de iniciar el loop (`R-PAR-01`).
- **R-LV4-02 (`NO DEBE`):** NO DEBE escribir en `cu-specs/` ni modificar `domain-manifest.yaml` durante `F1-SUB-02` (`R-PAR-02`).

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Falta `pk-v4/` | Inventar lista V4 | **DETENER** (`BLOCKED`) |
| Sigla `MOD` ambigua | Inventar sigla | Cruzar con `domain-manifest.yaml` / glosario y registrar `[INF]` |

- **Caso A (Válido):** `lista-v4.csv` conciliada con `pk-v4/` y `domain-manifest.yaml` congelado → `PASS`.
- **Caso B (Borde):** ítem compuesto dividido en 2 RF con el mismo origen V4 → códigos nuevos trazados.
- **Caso C (Inválido):** `pk-v4/` ausente o código duplicado → `BLOCKED` / `LT_V4_SCHEMA_ERROR`.

**Handoff:** `entrada/lista-v4.csv` → `ers-especificacion-rf` (`AGT-ERS-SPEC-001`) y `cola_loop.py init`.
