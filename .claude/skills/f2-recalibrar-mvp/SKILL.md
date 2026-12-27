---
name: f2-recalibrar-mvp
description: "Recalibra Fase 2 First Go en dos pistas aisladas (FULL completo intacto vs MVP propuesto y aprobado): lee dds-f2-plan/inputs/f1-index.yaml en modo solo lectura, propone un recorte MVP con cierre transitivo de dependencias DAG, congela hashes SHA-256 de la pista FULL y genera el plan MVP independiente en dds-f2-plan/profiles/mvp/ más _bseg/estado-f2-mvp.csv sin tocar ningún archivo de las olas W0..W4 completas. Úsala cuando necesites proponer, recalibrar o ejecutar un MVP antes del sistema completo."
---

# Recalibración de Fase 2 — Pistas Aisladas `MVP` vs `FULL` (`FAS-003-MVP`)

**ID:** `SKL-F2-026` · **Versión:** `1.0.0` · **Estado:** `APROBADO` · **Script determinista:** [`scripts/recalibrar_mvp.mjs`](scripts/recalibrar_mvp.mjs)

## 1. Propósito y Principio de Aislamiento Absoluto (`R-MVP-01`)
Permite **definir, proponer y recalibrar un alcance `MVP`** para ejecutar `W0..W4` en Go (`First Go`) **sin modificar ni un solo byte** de la planificación ni de la cola de ejecución de la pista **`FULL` (sistema completo)**.

| Dimensión | Pista **`FULL`** (intacta / solo lectura) | Pista **`MVP`** (recalibrada / derivada) |
| :--- | :--- | :--- |
| **Índice F1** | `dds-f2-plan/inputs/f1-index.yaml` | `dds-f2-plan/profiles/mvp/f1-index.mvp.yaml` |
| **Plan maestro** | `dds-f2-plan/implementation-plan.yaml` | `dds-f2-plan/profiles/mvp/implementation-plan.mvp.yaml` |
| **Olas `W0..W4`** | `dds-f2-plan/waves/W0..W4.yaml` | `dds-f2-plan/profiles/mvp/waves/W0..W4.yaml` |
| **Cola persistente** | `_bseg/estado-f2.csv` | `_bseg/estado-f2-mvp.csv` |
| **Trazabilidad** | `100 %` de `RF` / `CU` / módulos | `mvp-proposal.yaml` + `deferred-to-full.yaml` (lo diferido a `FULL`) |

## 2. Contrato Entrada → Salida

- **Entrada (solo lectura):** `dds-f2-plan/inputs/f1-index.yaml`, `dds-f2-plan/implementation-plan.yaml` (con frontmatter/dependencias `outbound_dependencies`) y la selección de objetivos MVP (`--modules` / `--rfs`).
- **Salida (solo dentro de `dds-f2-plan/profiles/mvp/`):**
  - `dds-f2-plan/profiles/mvp/mvp-proposal.yaml` (propuesta editable con estado `PROPUESTO` → `APROBADO`).
  - `dds-f2-plan/profiles/mvp/full-baseline-lock.json` (hashes SHA-256 de la pista `FULL`).
  - `dds-f2-plan/profiles/mvp/f1-index.mvp.yaml` y `dds-f2-plan/profiles/mvp/implementation-plan.mvp.yaml`.
  - `dds-f2-plan/profiles/mvp/waves/W0_fundacion.yaml` .. `W4_integracion_cierre.yaml`.
  - `dds-f2-plan/profiles/mvp/deferred-to-full.yaml` y `dds-f2-plan/profiles/mvp/00_INDICE_PLAN_MVP.md`.

## 3. Procedimiento de Recalibración (3 pasos)

```bash
# 1. Proponer MVP (calcula cierre transitivo del DAG y sella hashes SHA-256 de FULL sin modificarlo)
node ~/.claude/skills/f2-recalibrar-mvp/scripts/recalibrar_mvp.mjs proponer --repo . --modules <mod1,mod2>

# 2. Tras revisar y aprobar (status: APROBADO en mvp-proposal.yaml), generar la pista MVP aislada
node ~/.claude/skills/f2-recalibrar-mvp/scripts/recalibrar_mvp.mjs generar --repo .

# 3. Verificar en cualquier momento que FULL sigue intacto (0 bytes alterados)
node ~/.claude/skills/f2-recalibrar-mvp/scripts/recalibrar_mvp.mjs verificar-aislamiento --repo .

# 4. Ejecutar el loop persistente sobre la pista MVP (sin tocar _bseg/estado-f2.csv)
node ~/.claude/skills/f2-first-go-orquestador/scripts/f2_loop.mjs init --state _bseg/estado-f2-mvp.csv
```

## 4. Reglas Normativas (RFC 2119), Ambigüedad Cero y Ejemplos

- **`R-MVP-01` (`NO DEBE`):** el proceso de recalibración `NO DEBE` escribir, renombrar ni borrar ningún archivo fuera de `dds-f2-plan/profiles/mvp/` y `_bseg/estado-f2-mvp.csv`.
- **`R-MVP-02` (`DEBE`):** todo módulo incluido en el `MVP` `DEBE` arrastrar su **cierre transitivo** de `outbound_dependencies` (si `orders` entra en MVP y depende de `inventory`, `inventory` entra automáticamente para preservar un DAG ejecutable).
- **`R-MVP-03` (`DEBE`):** todo `RF`/`CU`/módulo excluido del `MVP` `DEBE` quedar registrado en `deferred-to-full.yaml` con estado `DIFERIDO_A_FULL` (cero pérdida de requisitos).
- **`R-MVP-04` (`DEBE`):** `generar` `DEBE` bloquearse si `mvp-proposal.yaml` no está en estado `APROBADO` o si el hash SHA-256 de algún archivo `FULL` cambió (`ERR_FULL_TRACK_MODIFIED`).

| Dato faltante / anomalía | Suposición prohibida | Acción obligatoria |
| :--- | :--- | :--- |
| No se pasan `--modules` ni `--rfs` en `proponer` | Recortar aleatoriamente módulos | Proponer los módulos raíz (`dag_level: 0`) como semilla mínima y dejar `status: PROPUESTO` para aprobación humana |
| `orders` depende de `inventory`, pero solo se pidió `orders` | Generar un MVP roto con dependencia faltante | Incluir `inventory` automáticamente por cierre transitivo y marcarlo `razon: dependencia_transitiva` |
| Un archivo de `FULL` cambió su SHA-256 | Regenerar sobrescribiendo en silencio | Fallar con `ERR_FULL_TRACK_MODIFIED` hasta revisión humana |

- **Caso A (Válido):** `proponer` sobre `f1-index.yaml` con `--modules inventory` → `status: PROPUESTO`, aprobado → `generar` crea `profiles/mvp/` + `deferred-to-full.yaml` y `verificar-aislamiento` da `PASS`.
- **Caso B (Borde):** `proponer --modules orders` donde `orders` depende de `inventory` → cierre transitivo añade `inventory` automáticamente manteniendo el DAG acíclico.
- **Caso C (Inválido):** `generar` con `status: PROPUESTO` o con `dds-f2-plan/inputs/f1-index.yaml` alterado tras el lock → bloqueado (`ERR_PROPOSAL_NOT_APPROVED` / `ERR_FULL_TRACK_MODIFIED`).

## 5. Checklist Binario y Handoff

- [ ] `CHK-01`: `full-baseline-lock.json` creado con hashes SHA-256 de la pista `FULL`.
- [ ] `CHK-02`: `mvp-proposal.yaml` en `status: APROBADO` con objetivos MVP claros y cierre transitivo DAG válido.
- [ ] `CHK-03`: `deferred-to-full.yaml` registra el `100 %` de los `RF`/`CU`/módulos diferidos a `FULL`.
- [ ] `CHK-04`: `verificar-aislamiento` devuelve `PASS` (`0` bytes tocados en `FULL`).
- [ ] `CHK-05`: `_bseg/estado-f2-mvp.csv` inicializado de forma independiente a `_bseg/estado-f2.csv`.

**Handoff y siguiente paso:** entrega `dds-f2-plan/profiles/mvp/` y `_bseg/estado-f2-mvp.csv` a **`f2-first-go-orquestador`** para ejecutar `W0..W4` en modo `MVP` y, una vez cerrado, continuar con la pista **`FULL`** intacta (`_bseg/estado-f2.csv`).
