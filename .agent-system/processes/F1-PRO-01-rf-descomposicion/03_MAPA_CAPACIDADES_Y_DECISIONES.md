---
id: "GEN-F1RF-03"
nombre: "Mapa de capacidades y decisiones"
version: "1.0.0"
fase_generador: "P1 + P2 + P3"
origen: "02_REGISTRO_NORMATIVO.md"
consumidor: "skills/, agents/, orchestrator/, 04_MATRIZ_TRAZABILIDAD.md"
---

# 03 · Mapa de capacidades y decisiones (P1–P3)

## 1. Meta del ecosistema

A partir del baseline de Fase 0 (`/dds-baseline-f0/` y paquetes upstream), producir **una ficha `.md` de descomposición por cada RF vigente** de la línea base pk-v4, con RF atómicos, criterios de aceptación, método de verificación, cobertura de excepciones y trazabilidad, aprobada por el gate G-RF y lista para alimentar fases siguientes. **Sin** diseño, CU detallados, pruebas desarrolladas ni código.

## 2. Necesidades

| NEC | Necesidad | Origen | Quién la requiere |
| --- | --- | --- | --- |
| NEC-01 | Arrancar solo si Fase 0 está habilitada (gates y 0 bloqueantes). | REG-033 | Orquestador / Fase 1 |
| NEC-02 | Contar con la lista canónica, completa y sin duplicados de los RF a descomponer, con su contexto (NEED, actores, reglas) y excluyendo won't-have. | REG-034…043 | Descomponedor |
| NEC-03 | Descomponer cada RF en RF atómicos verificables según la guía. | REG-001…026 | Fases siguientes |
| NEC-04 | Un archivo por RF (N → N). | REG-030 | Usuario |
| NEC-05 | Garantizar calidad independiente (G-RF, ISO 29148, antipatrones). | REG-017, REG-027, REG-048 | Usuario / fases siguientes |
| NEC-06 | Trazabilidad global e índice para construir las fases siguientes. | REG-028, REG-032 | Fases siguientes |
| NEC-07 | No invadir otras fases ni exponer datos personales. | REG-031, REG-044 | Proyecto |

## 3. Capacidades

| CAP | Nombre | NEC | Reglas | Entradas | Salidas | Naturaleza | Escritura | Independencia | Contexto | Frecuencia | Riesgo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAP-01 | Verificar gate de arranque F1-GATE-00 | NEC-01 | REG-033 | `baseline-fase-0.yaml`, `auditoria-final/handoff.yaml`, `reporte-incoherencias.yaml` | Decisión arranque / bloqueo | verificación | No | Sí | bajo | puntual | alto |
| CAP-02 | Construir inventario canónico de RF | NEC-02, NEC-07 | REG-034…044, REG-004, REG-023 | pk-v4, pk-v3, EXC-wont-have, conflictos-resueltos, decisiones-agregacion, unicornio, DOC-002, POV, glosario | `rf-inventario.csv`, `INVENTARIO_RF.md` | investigación + análisis | Sí (solo `inventario/`) | Sí (tras CAP-01) | **alto** | puntual por corrida | medio |
| CAP-03 | Descomponer un RF en RF atómicos | NEC-03, NEC-04, NEC-07 | REG-001…026, REG-028, REG-030…032, REG-037…039, REG-041, REG-042, REG-044…046 | Fila del inventario + fuentes del RF | `fichas/<RF>.md` | diseño de requisitos | Sí (solo fichas del lote) | **Sí, por RF** (paralelizable) | medio | **recurrente (N veces)** | medio |
| CAP-04 | Validación determinista de fichas | NEC-04, NEC-05 | REG-010, REG-013, REG-014, REG-015, REG-018, REG-024…026, REG-030, REG-043 | `fichas/`, `rf-inventario.csv` | Informe de validación | operación atómica | No | Sí | bajo | recurrente | bajo |
| CAP-05 | Auditoría de calidad G-RF independiente | NEC-05 | REG-017, REG-019…022, REG-027, REG-029, REG-031, REG-037, REG-044, REG-048, REG-050 | `fichas/` del lote, inventario, glosario | `reports/qa/QA-LOTE-NN.md` | verificación | No | Sí, por lote | medio | recurrente | medio |
| CAP-06 | Conocimiento normativo de calidad de RF (criterios, antipatrones, gate) compartido | NEC-05 | REG-009…022, REG-027 | IN-01 | Criterios reutilizables | procedimiento | No | — | bajo | recurrente | bajo |
| CAP-07 | Asignar lotes, resolver conflictos, integrar índice y trazabilidad global | NEC-06 | REG-028, REG-032, REG-049, REG-052 | Inventario, fichas, informes QA | `00_INDICE_DESCOMPOSICION.md`, `trazabilidad-rf.csv` | coordinación | Sí (índice) | No | medio | puntual | medio |
| CAP-08 | Diseño, CU, pruebas desarrolladas, código | — | REG-031 (prohíbe) | — | — | — | — | — | — | — | — |

## 4. Decisiones

Puntuación S (skill) / A (subagente) según DDS-GEN-001 §P3.

| DEC | CAP | Filtro | S (detalle) | A (detalle) | Decisión | Validación situacional |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-01 | CAP-01 | **F1**: es una aprobación (gate) | — | — | **Orquestador** (tarea T0) | "Coordinación / aprobación → orquestador" |
| DEC-02 | CAP-02 | Ninguno | S=4 (procedimiento reutilizable 2, normativo 2) | A=7 (contexto grande 2, independiente 2, permisos distintos 2, entregable autocontenido 1) | **Subagente + Skill**: `AGT-REQ-INVENTORY-001` (`write_scoped` a `inventario/`) + skill `rf-inventario-canonico` | "Investigación documental extensa → subagente"; el procedimiento de precedencia de fuentes es reutilizable → skill |
| DEC-03 | CAP-03 | Ninguno | S=5 (reutilizable 2, normativo 2, recurrente 1) | A=7 (paralelizable 2, contexto por RF aislado 2, escritura acotada 2, entregable 1) | **Subagente + Skill**: `AGT-REQ-DECOMP-001` (`write_scoped` por lote) + skill `rf-descomposicion-atomica` | "Implementación sobre rutas concretas con criterios → subagente write_scoped + skill de construcción" |
| DEC-04 | CAP-04 | **F2**: determinista, sin juicio | — | — | **Herramienta** `validar_fichas.py` dentro de la skill `rf-calidad-g-rf` | "Validación sintáctica determinista → herramienta en skill" |
| DEC-05 | CAP-05 | Ninguno | S=2 (normativo 2; el procedimiento lo aporta CAP-06) | A=6 (revisión independiente 2, permisos solo lectura 2, paralelizable 2) | **Subagente**: `AGT-REQ-QA-001` (`review_only`) que usa la skill `rf-calidad-g-rf` | "Checklist de aceptación por alguien que no hizo el trabajo → review_only + skill del estándar" |
| DEC-06 | CAP-06 | Ninguno | S=5 (reutilizable por descomponedor y auditor 2, normativo 2, recurrente 1) | A=0 | **Skill de estándar**: `rf-calidad-g-rf` | "Estándar DEBE/NO DEBE aplicado por varios actores → skill de estándar"; evita duplicar criterios en dos agentes (V-03) |
| DEC-07 | CAP-07 | **F1**: integración y resolución de conflictos | — | — | **Orquestador** | Responsabilidad no delegable |
| DEC-08 | CAP-08 | **F3/alcance**: excluido por REG-031 | — | — | **No crear** | — |

## 5. Ecosistema resultante

```mermaid
flowchart TD
    O["ORQUESTADOR<br/>T0 gate · lotes · integración"]
    S1["skill rf-inventario-canonico"]
    S2["skill rf-descomposicion-atomica"]
    S3["skill rf-calidad-g-rf<br/>+ validar_fichas.py"]
    A1["AGT-REQ-INVENTORY-001<br/>write_scoped: inventario/"]
    A2["AGT-REQ-DECOMP-001 ×N lotes<br/>write_scoped: fichas del lote"]
    A3["AGT-REQ-QA-001 ×N lotes<br/>review_only"]
    O --> A1 --> A2 --> A3 --> O
    S1 -.usa.-> A1
    S2 -.usa.-> A2
    S3 -.usa.-> A2
    S3 -.usa.-> A3
    S3 -.script.-> O
```

**Totales:** 3 skills · 3 subagentes · 1 herramienta · 1 orquestador.
