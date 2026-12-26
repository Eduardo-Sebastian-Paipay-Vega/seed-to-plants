---
id: "GEN-F1P23-04"
nombre: "Matriz de trazabilidad y verificación — F1-PRO-02/03"
version: "1.0.0"
fase_generador: "V"
consumidor: "00_INFORME_GENERACION.md"
---

# 04 · Matriz de trazabilidad y verificación

Cobertura calculada escaneando las referencias `REG-NNN` (con rangos y listas) en cada artefacto. **SV** `ers-lista-v4-normalizada` · **SE** `ers-especificacion-rf` · **SA** `ers-auditoria-f1-03` · **SL** `ers-loop-y-empaquetado` · **A-INV / A-SPEC / A-AUD** subagentes · **ORQ** orquestador.

## 1. Incorporación de reglas

| Bloque | REG | Incorporadas en | Verificación |
| --- | --- | --- | --- |
| Flujo y entrada | 001…003 | ORQ, SL, SV, A-INV, SE, A-SPEC, SA | Máquina de estados; inventario |
| Codificación | 004…006 | SV, A-INV, SE, A-SPEC, SL | `ers_check.py` (regex), `cola_loop.py init` (duplicados) |
| Ficha estándar | 007…014, 017…020, 022, 023 | SE, A-SPEC | `ers_check.py` (secciones y campos) + auditor |
| EARS y vocabulario | 015, 016, 021 | SE, A-SPEC, SA, A-AUD | `ers_check.py` (regex EARS, léxico) |
| Rutas y ACC | 024…028 | SE, A-SPEC | `ers_check.py` (RP-01, 5 tipos, RE, ACC) |
| Matriz V4 | 029, 047 | ORQ, SE, SL, SA, A-AUD | `empaquetar_pk_v5.py` → `matriz-v4-rf-acc.csv` |
| Sin conformidad declarada | 030 | SE, A-SPEC, SA, A-AUD | Auditor |
| Auditoría y métricas | 031…040, 045, 046 | SA, A-AUD (+ SE: 031, 032, 033, 037) | `ers_check.py metricas` + auditor |
| N → N y existencia | 041, 049 | SE, A-SPEC, SA, A-AUD, SL, ORQ | `ers_check.py` + `empaquetar_pk_v5.py` (SHA-256) |
| Gate y retorno | 042…044 | SA, A-AUD, ORQ, SL | `metricas.json`; RETORNADO en la cola |
| Loop y paquete | 048, 050, 051 | ORQ, SL | `cola_loop.py estado`; `manifest-pk-v5.yaml` |
| Baseline | 052…058 | SV, A-INV, SE, A-SPEC, A-AUD | Inventario y auditor |
| FND y agentes | 059…067 | Agentes, ORQ, SL, SA | Fichas, contrato de 12 secciones, permisos |

**Cobertura:** 67/67 reglas efectivas (66 obligatorias, 1 recomendada: REG-027; 1 opcional: REG-058). Sin faltantes en el escaneo.

## 2. Resultados V-01…V-12

| ID | Resultado | Evidencia |
| --- | --- | --- |
| V-01 Cobertura | ✔ 100 % | §1 |
| V-02 Trazabilidad inversa | ✔ | Cada artefacto lista NEC y REG (03 §3, §Trazabilidad de cada skill, `incorporated_rules`) |
| V-03 No duplicación | ✔ | Los criterios de auditoría solo viven en SA; SE remite al validador; misiones distintas (normalizar, especificar, auditar) |
| V-04 DAG | ✔ | SE → SA; SL → SA; SV y SA sin dependencias. El loop es un ciclo de ejecución acotado (≤ 3 retornos), no una dependencia entre artefactos |
| V-05 Privilegio mínimo | ✔ | Auditor `review_only` sin escritura; especificador sin acceso a `_estado/` ni a `cola_loop.py`; red, commit y deploy en `false` |
| V-06 Propiedad de archivos | ✔ | ORQ §9 |
| V-07 Autocontención | ✔ | Reglas copiadas en forma verificable; plantilla completa en SE; fórmulas y umbrales en SA |
| V-08 Contratos | ✔ | 4 skills con todas las secciones; 3 agentes con 25/25 campos (parseo YAML) |
| V-09 Límites exactos | ✔ | NNN 001–999, MOD 3, SUB 2–3; 5 patrones EARS; 5 tipos de ruta; IC_V4 = 100, ICE ≥ 98, TAL 0/≤ 2, ICRE 100, IV 100, DDE ≤ 0.10; ≤ 2 Mayores; plan < 24 h |
| V-10 Honestidad | ✔ | Adaptadores con aviso de versión y nota de que Claude Code no limita la escritura por ruta |
| V-11 Riesgos | ✔ | Tabla de riesgos en cada skill; `stop_conditions` en cada agente |
| V-12 Orquestación | ✔ | `ORQUESTADOR.md` con matriz, algoritmo del loop, gates y criterios |

## 3. Pruebas funcionales de las herramientas

| Prueba | Entrada | Esperado | Obtenido |
| --- | --- | --- | --- |
| P-01 Flujo completo | Ejemplo PK-V5 (1 RF incluido, 1 V4 descartado) | init → siguiente → ESPECIFICADO → validar 0 ERROR → VALIDADO → métricas → APROBADO_OBS → TERMINADO → paquete cerrado | ✔ Gate "APROBADO CON OBSERVACIONES" (DDE 1.0 por 1 Menor abierto cuenta como un Mayor efectivo); manifiesto con 11 archivos y SHA-256 |
| P-02 Ficha corrupta | Descripción sin EARS, "rápida y fácil", sin RE-03, sin ACC, actor PENDIENTE; lista con un RF sin archivo | ERROR por cada defecto y RECHAZADO | ✔ 5 ERROR (incluido "Faltan especificaciones: RF-AUT-USR-002"); métricas IC_V4 33.33, IV 0, TAL 100 → RECHAZADO, código 1 |
| P-03 Límite de retornos | 1 RF retornado 4 veces | ESCALADO automático; loop TERMINADO | ✔ iteración 4 → ESCALADO; `siguiente` devuelve un lote vacío |
| P-04 Protecciones | `init` sobre una cola existente; transición desde terminal; transiciones inválidas | Rechazo | ✔ Código 2 en los tres casos |
| P-05 Cierre prematuro | `empaquetar` con el loop abierto | Rechazo | ✔ "el loop sigue abierto para …", código 1 |
| P-06 Reapertura | RF APROBADO + `reabrir` | RETORNADO, iteración +1, loop CONTINUAR | ✔ |
