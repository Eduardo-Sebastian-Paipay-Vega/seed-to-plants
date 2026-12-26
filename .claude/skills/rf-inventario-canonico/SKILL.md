---
name: rf-inventario-canonico
description: Construye el inventario canónico de RF a descomponer desde el baseline de Fase 0 (pk-v4 sobre pk-v3, exclusiones won't-have, conflictos resueltos, actores y NEED). Úsala antes de cualquier descomposición masiva de RF.
---

# Inventario canónico de RF

**ID:** SKL-RF-INV-001 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-02, IN-03 · **Necesidades:** NEC-02, NEC-07

## Propósito y función

Determina **qué RF se descomponen** y con qué contexto. Produce una lista sin duplicados ni versiones superadas, con cada RF ligado a su fuente vigente, su necesidad, sus actores y sus reglas. Esto es lo que permite cumplir "50 RF → 50 fichas". Sin un inventario canónico, las fuentes pk-v3, pk-v4 y unicornio producirían duplicados, RF excluidos o versiones viejas.

## Cuándo usarla / cuándo no

- **Usar:** una vez por corrida, después de aprobar F1-GATE-00 y antes de descomponer.
- **No usar:** para redactar RF atómicos (`rf-descomposicion-atomica`) ni para juzgar la calidad (`rf-calidad-g-rf`).

## Entradas

| Entrada | Ruta | Uso | Obligatoria |
| --- | --- | --- | --- |
| Manifiesto y delta pk-v4 | `/pk-v4/manifest-pk-v4.yaml`, `pk-v4-delta.yaml` | Lista vigente de RF (fuente primaria) | Sí |
| Decisiones y conflictos | `/pk-v4/decisiones-agregacion.csv`, `conflictos-resueltos.yaml` | Versión resuelta de cada RF | Sí |
| Resumen de auditoría pk-v4 | `/pk-v4/PK_V4_Resumen_Auditoria.md` | Contexto y conteos esperados | Sí |
| Estructura pk-v3 | `/pk-v3/domains/01-rf..04-limites-contratos/`, `trazabilidad-v1-v3.csv`, `DOC-000-indice.md` | Dominio, `CU`/`RL`/límites relacionados, historial | Sí |
| Exclusiones | `/pk-v3/EXC-wont-have.yaml` | Exclusiones obligatorias | Sí |
| Diferenciadores | `/pk-v4/unicornio/evaluacion-propuestas.csv`, `matriz-cobertura.csv` | Solo las propuestas aprobadas | Si existen |
| Actores | DOC-002 `registro-maestro.yaml` | Actores verificados | Sí |
| Necesidades por rol | `F0-SUB-06-pov-roles/outputs/pov-maestro.yaml` | `NEED` por rol | Sí |
| Glosario | `doc-001-glosario-canonico.md`, `/pk-v3/DOC-001-glosario.yaml` | Normalizar nombres | Sí |
| Índice de entregables | `/dds-baseline-f0/indice-entregables-fase-0.csv` | Localizar archivos y comprobar que existen | Sí |
| Observaciones de gates | `/dds-baseline-f0/baseline-fase-0.yaml` | Observaciones heredables | Sí |
| Requisitos preliminares | `docs/discovery/requisitos-preliminares.csv` | Solo trazabilidad histórica; **nunca** como fuente de RF vigentes | Opcional |

## Procedimiento

1. **Localizar fuentes** con `indice-entregables-fase-0.csv`. Si falta una fuente obligatoria, regístralo y sigue con el resto. Si falta pk-v4, el inventario queda `BLOQUEADO`.
2. **Extraer la lista vigente** de pk-v4 (REG-034). Registra el conteo de origen.
3. **Aplicar decisiones** de `decisiones-agregacion.csv` y `conflictos-resueltos.yaml`: los RF fusionados pasan a un solo ID vigente, los divididos a sus IDs nuevos y los superados se descartan. Anota `decision_ref` (REG-036).
4. **Añadir diferenciadores aprobados** de `unicornio/` solo si su estado en `evaluacion-propuestas.csv` es aprobado (REG-040). Si el nombre de la columna de estado no es evidente, registra el supuesto `[INF]`.
5. **Excluir won't-have:** todo RF que figure en `EXC-wont-have.yaml` queda con `estado=excluido_wont_have` y su motivo (REG-035). No recibe ficha, pero sigue en el inventario.
6. **Deduplicar** por ID y por contenido equivalente. Ante duplicados sin decisión registrada, conserva el de pk-v4, anota `observaciones=duplicado_sin_decision` y escala al orquestador.
7. **Enriquecer contexto** de cada RF: `fuente_ruta`, dominio pk-v3, `need_ids` (POV o pk-v4), `obj_ids`, `fun_id`, `std_ids`/`rl_refs` (pk-v3 `domains/` y límites, REG-041), `actores` (roles de DOC-002/POV, REG-038; **nunca** nombres de personas, REG-044) y `observaciones` de gates (REG-042). Normaliza los términos con el glosario (REG-037).
8. **Marcar orfandad:** sin `need_ids`, `obj_ids` ni `std_ids` justificados → `estado=huerfano` (REG-004, REG-023). Los huérfanos sí reciben ficha (REG-030).
9. **Conciliar conteos** (REG-043): `origen pk-v4 + unicornio aprobados − fusionados/superados = incluidos + huérfanos + excluidos`. Si no cuadra, el inventario queda `REQUIERE CORRECCIÓN` con la diferencia explicada.
10. **Escribir salidas** en `inventario/`. Deja la columna `lote` vacía: la asigna el orquestador.

## Reglas incorporadas

| REG | Regla verificable | Fuerza |
| --- | --- | --- |
| REG-034 | RF vigentes desde `/pk-v4/`; pk-v3 aporta estructura y trazabilidad. | obligatoria |
| REG-035 | Excluir y registrar todo elemento de `EXC-wont-have.yaml`. | obligatoria |
| REG-036 | Usar la versión resuelta o agregada; nunca una superada. | obligatoria |
| REG-037 | Nombres y términos según el glosario canónico. | obligatoria |
| REG-038 | Actores desde DOC-002/POV; los no registrados se marcan `[INF]`. | obligatoria |
| REG-039 | `NEED` enlazada a necesidades por rol de POV cuando exista. | obligatoria |
| REG-040 | Diferenciadores de unicornio solo si están aprobados. | obligatoria |
| REG-041 | `RL` y límites aplicables como `std_ids`/`rl_refs`. | obligatoria |
| REG-042 | Observaciones de gates heredadas en `observaciones`. | recomendada |
| REG-043 | 100 % procesado; conteos conciliados. | obligatoria |
| REG-004, REG-023 | Sin padre → `huerfano` (candidato a descarte). | obligatoria |
| REG-044 | Sin datos personales. | obligatoria |

## Artefactos de salida

| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-INV-01 | `inventario/rf-inventario.csv` | Contrato de datos | `.csv` UTF-8 | Orquestador, `AGT-REQ-DECOMP-001`, `validar_fichas.py` |
| OUT-INV-02 | `inventario/INVENTARIO_RF.md` | Informe | `.md` | Orquestador |

### Columnas de `rf-inventario.csv`

`rf_id, titulo, estado, fuente_ruta, dominio, need_ids, obj_ids, fun_id, std_ids, rl_refs, actores, decision_ref, observaciones, lote`

- `estado` ∈ {`incluido`, `huerfano`, `excluido_wont_have`, `superado`}.
- Las listas van separadas por `;`.

### Estructura de `INVENTARIO_RF.md`

Frontmatter (`id: INV-RF-F1`, versión, `estado_dictamen`, fuentes, fecha, generado_por, consumidores) · 1. Fuentes leídas y faltantes · 2. Conciliación de conteos · 3. RF incluidos (tabla) · 4. Huérfanos · 5. Excluidos won't-have · 6. Fusiones/superados con `decision_ref` · 7. Supuestos `[INF]` · 8. Escalamientos al orquestador.

## Verificación

- [ ] CHK-01 (REG-043): la conciliación de conteos cuadra.
- [ ] CHK-02 (REG-035): ningún ID de `EXC-wont-have.yaml` tiene `estado` incluido o huérfano.
- [ ] CHK-03 (REG-036): ningún ID superado figura como incluido.
- [ ] CHK-04 (REG-038/044): la columna `actores` solo contiene roles.
- [ ] CHK-05: IDs únicos en el CSV.

## Riesgos y mitigaciones

| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Tomar RF superados de pk-v3 | Prioridad pk-v4 + `decision_ref` | pk-v4 ausente → `BLOQUEADO` |
| Esquemas de archivos distintos a lo esperado | Leer cabeceras reales; registrar el mapeo como `[INF]` | Archivo ilegible → registrar y escalar |
| Datos personales en `fuentes-externas/` | No leer el padrón salvo para confirmar roles | Detectar datos personales → no copiarlos |

## Trazabilidad

Origen: IN-02, IN-03 · REG-004, REG-023, REG-034…044 · Consumidores: `AGT-REQ-INVENTORY-001` · Dependencias: `F1-GATE-00` aprobado (`/f1-gate0-auditor`).

## Reglas Normativas (RFC 2119), Ambigüedad Cero, Puente `domain-manifest.yaml` y Ejemplos (A/B/C)

- **R-INV-01 (`DEBE`):** todo `RF` vigente en `rf-inventario.csv` DEBE conciliar 1:1 con `pk-v4/` y excluir todo ID listado en `EXC-wont-have.yaml`.
- **R-INV-02 (`DEBE` — puente `FAS-001-PLAN-INJ` `R-LTV4-01..02`):** al congelar `F1-ART-01` (`Lt - V.4`) hacia `F1-SUB-02` (`F1-E-02`), DEBE acompañarse de `domain-manifest.yaml` declarando `rf_id`, `module_id`, `db_schema != "public"`, `tipo` (`command` \| `query`), `dependencias_rf`, `trazabilidad_fase0` y `ubiquitous_glossary`.
- **R-INV-03 (`NO DEBE`):** NO DEBE incluir IDs superados de `pk-v3`, inventar `RF` ausentes ni copiar datos personales desde `fuentes-externas/`.
- **R-INV-04 (`DEBE` — precedencia de incremento aprobado):** si un incremento aprobado (`INC-XX`) ya está reflejado en `openapi.yaml` y choca en roles o estados con `pk-v4`, **los roles y estados de `INC-XX` mandan** y el excedente de `pk-v4` se registra como backlog posterior (`D-XXX`).

| Dato faltante / anomalía | Suposición prohibida | Fallback exacto |
| :--- | :--- | :--- |
| Falta `pk-v4/` en el baseline | Tomar solo `pk-v3/` en silencio | **DETENER** (`BLOQUEADO`) y escalar al orquestador |
| Un `RF` no declara `module_id` / `db_schema` | Asignarlo a `core` o `public` | Marcar `[INF]` y congelarlo en `domain-manifest.yaml` antes de `F1-E-02` |
| Cabecera CSV distinta a la esperada | Omitir columnas | Leer cabeceras reales y registrar mapeo como `[INF]` |

- **Caso A (Válido):** `50` RF conciliados con `pk-v4/`, `0` excluidos en estado `incluido`, IDs únicos y `domain-manifest.yaml` congelado → `APROBADO`.
- **Caso B (Borde):** `1` RF huérfano sin `FUN` explícito → se registra `"No identificado en fuente"` con `[INF]` → `APROBADO CON OBSERVACIONES`.
- **Caso C (Inválido):** ID de `EXC-wont-have.yaml` marcado como `incluido` o `db_schema: "public"` → rompe **`R-INV-01`/`R-INV-02`**, rechazado (`LT_V4_SCHEMA_ERROR`).

**Handoff:** `rf-inventario.csv` + `INVENTARIO_RF.md` (+ `domain-manifest.yaml` hacia `F1-E-02`) → `rf-descomposicion-atomica` (`AGT-REQ-DECOMP-001`) y `F1-SUB-02`.
