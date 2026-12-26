---
id: "GEN-F1P23-03"
nombre: "Mapa de capacidades y decisiones — F1-PRO-02/03"
version: "1.0.0"
fase_generador: "P1 + P2 + P3"
origen: "02_REGISTRO_NORMATIVO.md"
consumidor: "skills/, agents/, orchestrator/, 04"
---

# 03 · Mapa de capacidades y decisiones

## 1. Meta

Transformar la Lista V4 (pk-v4) en **una especificación `.md` por RF** según la ficha estándar NDF-F1-02-03 (F1-PRO-02), mediante un loop que no termina hasta que todos los RF alcanzan un estado terminal. Cada RF pasa la auditoría independiente F1-PRO-03 (7 dimensiones, 6 métricas, severidades). Al final se cierra el paquete **F1-ART-03 PK-V5**: especificaciones, matriz V4 ↔ RF ↔ ACC, auditoría, dictamen del gate, manifiesto con hash e índice.

## 2. Necesidades

| NEC | Necesidad | Origen |
| --- | --- | --- |
| NEC-01 | Arrancar solo con Fase 0 habilitada. | REG-051 |
| NEC-02 | Lista V4 normalizada con códigos RF únicos e inmutables y catálogo MOD/SUB congelado. | REG-002…006, 052…057 |
| NEC-03 | Especificar cada RF con la ficha estándar, EARS y matriz de rutas. | REG-007…028, 031 |
| NEC-04 | Procesar todos los RF sin detenerse, de forma reanudable, con retornos acotados. | REG-044, REG-048 |
| NEC-05 | Auditar con independencia (7 dimensiones, severidades). | REG-032, 033, 040, 045, 046 |
| NEC-06 | Calcular métricas y decidir el gate de forma objetiva. | REG-034…039, 042, 043 |
| NEC-07 | Confirmar existencia e integridad y cerrar el paquete PK-V5. | REG-029, 041, 047, 049, 050 |

## 3. Capacidades y decisiones

| CAP | Capacidad | NEC | Naturaleza | Filtro | S | A | DEC | Decisión |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAP-01 | Verificar F1-GATE-00 | NEC-01 | verificación / aprobación | **F1** | — | — | DEC-01 | Orquestador (T0) |
| CAP-02 | Normalizar la Lista V4 y congelar el catálogo de códigos | NEC-02 | investigación + análisis | — | 4 (procedimiento 2, normativo 2) | 7 (contexto grande 2, independiente 2, escritura acotada 2, entregable 1) | DEC-02 | **Subagente + Skill**: `AGT-ERS-INVENTORY-001` + `ers-lista-v4-normalizada` |
| CAP-03 | Especificar un lote de RF (F1-PRO-02) | NEC-03 | diseño de requisitos | — | 5 (reutilizable 2, normativo 2, recurrente 1) | 7 (paralelizable 2, contexto por RF 2, escritura acotada 2, entregable 1) | DEC-03 | **Subagente + Skill**: `AGT-ERS-SPEC-001` + `ers-especificacion-rf` |
| CAP-04 | Controlar el loop (cola, transiciones, reanudación, límite de retornos) | NEC-04 | operación determinista | **F2** | — | — | DEC-04 | **Herramienta** `cola_loop.py` |
| CAP-05 | Procedimiento del loop y del empaquetado (orden, gates, cierre) | NEC-04, NEC-07 | procedimiento | — | 4 (procedimiento 2, normativo 2) | 0 | DEC-05 | **Skill** `ers-loop-y-empaquetado` (la usa el orquestador) |
| CAP-06 | Validación estructural y cálculo de métricas | NEC-06, NEC-07 | operación determinista | **F2** | — | — | DEC-06 | **Herramienta** `ers_check.py` |
| CAP-07 | Criterios de auditoría F1-PRO-03 (dimensiones, severidades, gate) compartidos | NEC-05, NEC-06 | normativo | — | 5 (lo usan especificador y auditor 2, normativo 2, recurrente 1) | 0 | DEC-07 | **Skill de estándar** `ers-auditoria-f1-03` |
| CAP-08 | Auditar un lote y la ERS completa (F1-PRO-03) | NEC-05 | verificación | — | 2 | 6 (independencia 2, solo lectura 2, paralelizable 2) | DEC-08 | **Subagente `review_only`** `AGT-ERS-AUDIT-001` + skill `ers-auditoria-f1-03` |
| CAP-09 | Cerrar el paquete PK-V5 (manifiesto, hash, matriz, índice) | NEC-07 | operación determinista | **F2** | — | — | DEC-09 | **Herramienta** `empaquetar_pk_v5.py` |
| CAP-10 | Decidir retornos, reaperturas, gate global e integración | NEC-04, NEC-06 | coordinación | **F1** | — | — | DEC-10 | Orquestador |

**Validación situacional:** estándar compartido → skill de estándar (DEC-07) · auditoría por quien no hizo el trabajo → `review_only` (DEC-08) · escritura sobre rutas concretas → `write_scoped` + skill de construcción (DEC-03) · validación determinista → herramienta (DEC-04, 06, 09) · coordinación → orquestador (DEC-01, 10).

## 4. Ecosistema

```mermaid
flowchart TD
    O["ORQUESTADOR<br/>T0 · loop · gate · cierre"]
    SL["skill ers-loop-y-empaquetado<br/>cola_loop.py · empaquetar_pk_v5.py"]
    SA["skill ers-auditoria-f1-03<br/>ers_check.py"]
    SE["skill ers-especificacion-rf"]
    SV["skill ers-lista-v4-normalizada"]
    AI["AGT-ERS-INVENTORY-001<br/>write: entrada/"]
    AS["AGT-ERS-SPEC-001 (F1-PRO-02)<br/>write: especificaciones del lote"]
    AA["AGT-ERS-AUDIT-001 (F1-PRO-03)<br/>review_only"]
    SL -.-> O
    SV -.-> AI
    SE -.-> AS
    SA -.-> AS
    SA -.-> AA
    SA -.-> O
    O --> AI --> O
    O -->|lote| AS --> O
    O -->|lote validado| AA --> O
```

**Totales:** 4 skills · 3 subagentes · 3 herramientas · 1 orquestador.
