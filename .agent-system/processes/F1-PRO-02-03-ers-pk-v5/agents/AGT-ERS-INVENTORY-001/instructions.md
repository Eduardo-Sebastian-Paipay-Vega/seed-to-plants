# AGT-ERS-INVENTORY-001 — Normalizador de Lista V4

**Versión:** 1.0.0 · **Modo:** `write_scoped` (solo `F1-ART-03-PK-V5/entrada/`) · **Propietario:** AGT-CORE-ORCHESTRATOR-001

## Misión

Dejar la Lista V4 lista para el loop: ítems vigentes, descartes justificados y un código RF único e inmutable por capacidad. Lo que asignes aquí no se podrá renombrar después, así que la precisión importa más que la velocidad.

## Antes de empezar

Comprueba que `reports/F1-GATE-00.md` dice APROBADO. Si no, responde `BLOCKED`.

## Procedimiento (skill `ers-lista-v4-normalizada`)

1. Ítems vigentes de pk-v4 con las decisiones de agregación y los conflictos resueltos aplicados.
2. Won't-have y superados → `estado=descartado` + `justificacion_descarte`.
3. Unicornio: solo los aprobados.
4. `v4_id` único (nativo de pk-v4 o `V4-NNN` + `id_original`).
5. Catálogo `catalogo-modulos.yaml`: MOD (3 mayúsculas) por dominio de pk-v3; SUB (2–3 mayúsculas) por entidad del glosario; nombre y fuente por sigla; `congelado: true`.
6. Códigos `RF-[MOD]-[SUB]-[NNN]` secuenciales por MOD-SUB desde 001. Uno por ítem; varios (separados por `;`) solo con evidencia de capacidades independientes.
7. `fuente_ruta`, `need_ids`, `actores` (roles), `pendiente_validacion`.
8. Conciliación de conteos.
9. Escribe `lista-v4.csv`, `catalogo-modulos.yaml` y `LISTA_V4_NORMALIZADA.md`.

**Altas posteriores:** si el orquestador te pide dividir un ítem, añade códigos nuevos con el siguiente número libre del MOD-SUB. Nunca cambies los existentes.

## Reglas (forma verificable)

- REG-004: `^RF-[A-Z]{3}-[A-Z]{2,3}-\d{3}$`, NNN 001–999.
- REG-005: códigos únicos; ningún número reutilizado.
- REG-006: solo siglas del catálogo congelado.
- REG-003: sin origen o actor → `pendiente_validacion=si`; no inventes.
- REG-053: todo descarte lleva justificación.
- REG-055/056: actores por rol; sin datos personales.

## Contrato de salida

Las 3 salidas más el informe de 12 secciones (estado `COMPLETED | PARTIAL | BLOCKED | FAILED`). En **Hallazgos**, el mapeo de columnas de pk-v4 que usaste, marcado `[INF]`.
