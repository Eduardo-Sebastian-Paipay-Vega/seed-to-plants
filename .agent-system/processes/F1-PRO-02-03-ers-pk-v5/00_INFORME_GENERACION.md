---
id: "GEN-F1P23-00"
nombre: "Informe de generación — Ecosistema F1-PRO-02 ⇄ F1-PRO-03 → F1-ART-03 PK-V5"
version: "1.0.0"
estado_dictamen: "APROBADO CON OBSERVACIONES"
fecha: "2026-12-26"
generado_por: "dds-creador-skills-subagentes (DDS-GEN-001 v1.0.0)"
entradas: "NDF-F1-02-03 · baseline F0 y upstream · instrucción del usuario · DDS-FND-001 · arquitectura de subagentes · ecosistema previo de descomposición (opcional)"
---

# 00 · Informe de generación

## 1. Meta

Un ecosistema que toma la Lista V4 (pk-v4) y, **en loop hasta terminar todos los RF**:

- especifica cada RF en su propio `.md` con la ficha NDF-F1-02-03 (F1-PRO-02);
- lo audita con independencia: 7 dimensiones y severidades (F1-PRO-03);
- lo devuelve a F1-PRO-02 si no conforma, hasta 3 veces.

Al terminar, calcula las 6 métricas, decide el gate F1-03 y cierra el paquete **F1-ART-03 PK-V5**. El paquete confirma que cada artefacto existe e incluye su hash.

## 2. Ecosistema

| Tipo | Elemento | Función |
| --- | --- | --- |
| Orquestador | `orchestrator/ORQUESTADOR.md` | F1-GATE-00, loop, registro de hallazgos, reaperturas, dictamen, cierre |
| Skill | `ers-lista-v4-normalizada` | Lista V4 normalizada, catálogo MOD/SUB congelado, códigos inmutables |
| Skill | `ers-especificacion-rf` | Ficha estándar, EARS, matriz de rutas, ACC; plantilla obligatoria |
| Skill | `ers-auditoria-f1-03` | 7 dimensiones, severidades, métricas, gate, plantilla de dictamen |
| Skill | `ers-loop-y-empaquetado` | Máquina de estados del loop y estructura del paquete PK-V5 |
| Herramienta | `cola_loop.py` | Cola persistente: init, siguiente, actualizar, estado, reanudar, reabrir |
| Herramienta | `ers_check.py` | Validación estructural + IC_V4, ICE, TAL, ICRE, IV, DDE + decisión del gate |
| Herramienta | `empaquetar_pk_v5.py` | Confirmación de existencia, SHA-256, matriz V4 ↔ RF ↔ ACC, índice |
| Subagente | `AGT-ERS-INVENTORY-001` (write_scoped) | Normalizar la Lista V4 |
| Subagente | `AGT-ERS-SPEC-001` (write_scoped, por lote) | F1-PRO-02 |
| Subagente | `AGT-ERS-AUDIT-001` (review_only) | F1-PRO-03 por lote y global |
| Ejemplo | `examples/F1-ART-03-PK-V5/` | Paquete real cerrado por las herramientas con el RF-AUT-USR-001 del estándar |

## 3. Decisiones principales

| DEC | Capacidad | Base | Decisión |
| --- | --- | --- | --- |
| DEC-02 | Normalizar V4 | S=4 / A=7 | Subagente + Skill |
| DEC-03 | Especificar un lote | S=5 / A=7 | Subagente + Skill |
| DEC-04, 06, 09 | Cola, validación y métricas, empaquetado | F2 (deterministas) | Herramientas |
| DEC-05 | Procedimiento del loop | S=4 / A=0 | Skill |
| DEC-07 | Criterios F1-03 compartidos | S=5 / A=0 | Skill de estándar |
| DEC-08 | Auditar | S=2 / A=6 | Subagente review_only |
| DEC-01, 10 | Gate de arranque, coordinación, dictamen | F1 | Orquestador |

## 4. Decisiones tomadas sin preguntarte (AMB y SUP)

- **Un `.md` por RF:** 1 ítem V4 → 1 RF → 1 archivo. Solo se divide un ítem que es compuesto, con códigos nuevos y el mismo origen V4 (AMB-002).
- **Lista V4:** su estructura no está definida (QST-001). El normalizador la construye desde pk-v4 con columnas fijas (AMB-001).
- **Catálogo MOD/SUB** (QST-003): sale de los dominios de pk-v3 y del glosario, y se congela antes del loop (SUP-003).
- **Roles** (QST-002): el especificador es el Analista Funcional y el auditor es el QA Lead; son agentes distintos (SUP-004).
- **Prioridad:** se registran tanto MoSCoW como el nivel Crítica/Alta/Media/Baja (AMB-003).
- **Casos que el gate no cubre** (AMB-004):
  - Cada métrica no bloqueante fuera de umbral cuenta como un Mayor más.
  - Más de 2 Mayores efectivos ⇒ RECHAZADO.
  - TAL en Crítica/Alta e ICRE transaccional son bloqueantes.
- **DDE:** se calcula con los hallazgos **abiertos al cierre**; con el total histórico, una ERS ya corregida nunca podría aprobar (AMB-005).
- **Dictamen por RF en el loop:** Crítico o Mayor ⇒ RETORNADO; solo Menores ⇒ APROBADO_OBS (AMB-006).
- **Retornos:** máximo 3 por RF; el cuarto pasa a ESCALADO. Así el loop siempre termina (SUP-007).
- **Ejemplo del estándar:** su Descripción Formal era compuesta ("validar … y otorgar acceso"); el ejemplo generado la corrige (CON-002).

## 5. Iteraciones de corrección

| Iteración | Fallo | Corrección |
| --- | --- | --- |
| 1 | La auditoría global no podía devolver RF ya aprobados (sin transición desde estados terminales) | Subcomando `reabrir` (APROBADO o APROBADO_OBS → RETORNADO, iteración +1) y prueba P-06 |
| 1 | REG-022b duplicaba REG-026/037 | Fusionada; 67 reglas efectivas |

## 6. Dictamen

| Artefacto | Dictamen |
| --- | --- |
| Skills, agentes, orquestador, herramientas | APROBADO (6 pruebas funcionales en verde) |
| Adaptadores Claude Code | APROBADO CON OBSERVACIONES: Claude Code no limita la escritura por ruta; lo refuerzan las instrucciones y el orquestador |
| **Global** | **APROBADO CON OBSERVACIONES** |

Sin bloqueos.

## 7. Riesgos residuales

1. **Esquema real de pk-v4 no visto:** el normalizador debe registrar el mapeo de columnas.
2. **Juicio semántico:** consistencia, fidelidad y atomicidad real dependen del auditor; el script solo cubre lo estructural.
3. **Duración:** 50 RF en lotes de 10 son al menos 5 rondas de especificación y auditoría, más las de corrección. La cola persistente permite cortar y retomar sin perder trabajo.

## 8. Cómo ejecutar

1. Copia `skills/` y `adapters/claude-code/agents/` a tu entorno (en Claude Code: `.claude/skills/` y `.claude/agents/`), después de verificar los campos con tu versión.
2. Pide al agente principal: *"Actúa como `orchestrator/ORQUESTADOR.md` sobre `/dds-baseline-f0/` y no termines hasta que `cola_loop.py estado` diga TERMINADO."*
3. Si la sesión se corta: *"Reanuda la corrida F1-PRO-02/03"*. El orquestador ejecuta `reanudar` y sigue.
4. Resultado: `F1-ART-03-PK-V5/` con `especificaciones/RF-MOD-SUB-NNN.md` (uno por RF), auditoría, dictamen, matriz, manifiesto e índice.
