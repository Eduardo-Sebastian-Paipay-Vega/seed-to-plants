# 03: Mapa de capacidades y decisiones (P1–P3)

## Meta
Cerrar F1-PRO-06: dictaminar de forma reproducible que PK-V5 (Rama RF) y Lt-V5/Lt-V6 (Rama CU) están alineadas contra la misma referencia congelada, y corregir de forma autónoma lo que sea corregible sin romper la congelación.

## Necesidades

| NEC | Necesidad | Origen | Problema que resuelve |
| :--- | :--- | :--- | :--- |
| NEC-001 | Verificar que cada rama llega íntegra (sellos, gates previos) | IN-02.1, IN-02.2 | Conciliar sobre paquetes inválidos produciría falsos PASS |
| NEC-002 | Verificar la identidad y la trazabilidad RF ↔ CU contra la referencia común | IN-02.3, IN-02.4 | Las ramas se bifurcaron: pueden divergir en RF, module_id, ACC o EXC |
| NEC-003 | Aplicar las correcciones automáticamente | IN-02.4 | El usuario no quiere intervenir en las correcciones |
| NEC-004 | Veredicto determinista con contrato de salida | IN-01.35, IN-01.42 | Gate binario para liberar la Fase 2 |

## Capacidades y decisiones

| CAP | Capacidad | NEC | Filtro / S·A | DEC | Decisión |
| :--- | :--- | :--- | :--- | :--- | :--- |
| CAP-001 | Aplicar el estándar F1-PRO-06 (reglas, gates, catálogo COR) | 001–004 | S = 2 + 2 + 1 = 5 · A = 0 | DEC-001 | **Skill** `f1pro06-estandar-alineacion-rf-cu` |
| CAP-002 | Validaciones deterministas (hash, conteos, conjuntos, regex, aplicación de COR) | 001–003 | **F2** | DEC-002 | **Herramienta** `audit_f1pro06.py` dentro de la skill |
| CAP-003 | Auditar de forma independiente la alineación + juicio J-01…J-04 | 002, 004 | S = 1 · A = 2 (revisión independiente) + 2 (contexto grande: todos los RF/CU) + 1 (entregable) = 5 | DEC-003 | **Subagente `review_only`** + skill |
| CAP-004 | Aplicar las correcciones C1/C2 en copias | 003 | S = 1 · A = 2 (permisos distintos) + 1 (riesgo alto) + 1 (entregable) = 4 | DEC-004 | **Subagente `write_scoped`** + skill |
| CAP-005 | Re-verificar tras la corrección | 004 | **F3** (cubierta por CAP-003) | DEC-005 | No crear: se reutiliza el auditor |
| CAP-006 | Clasificar C1/C2/C3 | 003 | **F3** (parte de CAP-001) | DEC-006 | Absorbida en el catálogo de la skill |
| CAP-007 | Dictamen final, re-congelamiento, escalamiento C3 | 004 | **F1** | DEC-007 | **Orquestador** |

Validación situacional: los resultados coinciden con la tabla P3 (estándar compartido → skill; checklist auditado por otro → `review_only`; escritura acotada → `write_scoped`; validación sintáctica → herramienta; integración → orquestador).

## Ecosistema

```mermaid
flowchart LR
    SK["Skill f1pro06-estandar-alineacion-rf-cu"] --- TL["Herramienta audit_f1pro06.py"]
    OR["ORQUESTADOR"] --> AU["AGT-F1-ALIGN-AUDIT-001 review_only"]
    OR --> FX["AGT-F1-ALIGN-FIX-001 write_scoped"]
    AU -. usa .-> SK
    FX -. usa .-> SK
    AU -->|"dictamen + clases"| OR
    FX -->|"copias corregidas + registro"| OR
```

Dependencias: Skill ← Auditor, Skill ← Corrector, Auditor → (orquestador) → Corrector → (orquestador) → Auditor. Es un DAG por iteración: no hay dependencia directa entre subagentes.
