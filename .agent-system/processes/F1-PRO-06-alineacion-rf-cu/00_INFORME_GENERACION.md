# 00: Informe de generación: ecosistema F1-PRO-06

**Fecha:** 2026-12-26 · **Generador:** DDS-GEN-001 v1.0.0 · **Entradas:** IN-01 (FAS-001, mecanismo de verificación de alineación e integración), IN-02 (especificación F1-PRO-06 del usuario)

## Meta deducida
F1-PRO-06 concilia las dos ramas de la Fase 1, **RF** (F1-ART-03 PK-V5) y **CU** (F1-ART-04: Lt-V5 G1 + Lt-V6 G2), contra la referencia común congelada (domain-manifest.yaml, EXC-wont-have.yaml). Emite un veredicto PASS/WARN/FAIL y **aplica de forma autónoma las correcciones** que se pueden derivar sin decisiones de diseño.

## Resumen del ecosistema

| Tipo | Cantidad | Elementos |
| :--- | :--- | :--- |
| Skills | 1 | `f1pro06-estandar-alineacion-rf-cu` |
| Subagentes | 2 | `AGT-F1-ALIGN-AUDIT-001` (`review_only`), `AGT-F1-ALIGN-FIX-001` (`write_scoped`) |
| Herramientas | 1 (+1 de prueba) | `audit_f1pro06.py` (audit/fix), `tests/make_fixture.py` |
| Orquestador | 1 | `orchestrator/ORQUESTADOR.md` |
| Reglas | 48 registradas | 46 incorporadas, 1 anulada (CON-001), bloque SEO/SEM fuera de alcance |
| Gates | 5 | PRE, REF, ID, TRACE (`on_fail: FAIL`) y SEM (`on_fail: WARN`) |
| Correcciones automáticas | 9 | COR-01…COR-09 (C1/C2); el resto es C3 y se escala |

## Cómo se aplicó FAS-001
Del documento se tomó el **mecanismo**: compuertas con `on_fail`, flujo secuencial, consolidación FAIL > WARN > PASS, matriz de estados, tabla de ambigüedad cero, contratos upstream con política ante fallo, salida `gate_verdict` + `violations` y checklist CHK. Sus reglas de dominio SEO/SEM (UTM, canonical, CWV, `rel="sponsored"`, quality score) no aplican a RF/CU y se declararon fuera de alcance (AMB-005). La analogía estructural es esta: FAS-001 cruza el inventario SEO contra el inventario SEM bajo un mismo dominio, y F1-PRO-06 cruza el inventario RF contra el inventario CU bajo un mismo `domain-manifest`.

## Decisiones

| DEC | CAP | Filtro / S·A | Decisión |
| :--- | :--- | :--- | :--- |
| DEC-001 | Estándar F1-PRO-06 | S = 5 · A = 0 | Skill |
| DEC-002 | Validación y aplicación deterministas | F2 | Herramienta dentro de la skill |
| DEC-003 | Auditoría independiente + juicio | S = 1 · A = 5 | Subagente `review_only` |
| DEC-004 | Correcciones en copias | S = 1 · A = 4 | Subagente `write_scoped` |
| DEC-005 | Re-verificación | F3 | Reutiliza DEC-003 |
| DEC-006 | Clasificación C1/C2/C3 | F3 | Absorbida en la skill |
| DEC-007 | Dictamen y re-congelamiento | F1 | Orquestador |

## Supuestos y contradicciones
- **SUP-001…SUP-012** (formatos de archivos, columnas, ID de CU, evidencia de far04, nombre F1-ART-05): todos configurables en `f1pro06.config.yaml`. Detalle en `02_REGISTRO_NORMATIVO.md`.
- **CON-001:** FAS-001 §4.5 ("no modifica automáticamente") frente a tu instrucción de corregir automáticamente. Gana tu instrucción.
- **CON-002:** corregir frente a ramas congeladas. Se corrige sobre copias y se proponen PK-V5.1 / Lt-V5.1 / Lt-V6.1.
- **CON-003:** el re-sellado de hashes nunca oculta un desajuste del original.

## Pruebas ejecutadas (evidencia real)

| Prueba | Resultado |
| :--- | :--- |
| Caso con 8 defectos sembrados (`make_fixture.py`), modo `audit` | `FAIL` (exit 20), 8 hallazgos, cada uno con su COR |
| Mismo caso, modo `fix` | inicial `FAIL` → final `PASS` (exit 0), 9 correcciones en 2 iteraciones |
| Integridad de los originales | SHA-256 de todos los archivos antes = después |
| Caso de escalamiento (RF huérfano + `.md` sin sello) | final `FAIL` con 2 escalamientos C3; no se aplicó ninguna corrección indebida |
| Guarda de congelación (`--out` dentro de PK-V5) | `ERR_OUT_INSIDE_FROZEN`, exit 2 |
| Reproducibilidad | 2 ejecuciones dan el mismo dictamen |
| Fichas, registry y frontmatters | YAML válido; fichas con 25/25 campos |

## Iteraciones de corrección (V)
1. **Script:** la extracción del ID de CU no reconocía el mensaje de COR-05 (faltaban los dos puntos). Se corrigió el regex y COR-05 pasó a aplicarse.
2. **Script:** COR-07 escribía en disco sin actualizar el estado en memoria, con riesgo de revertir el cambio. Se sincronizó el estado.
3. **Ficha del auditor:** tenía una ruta de escritura incompatible con `review_only` (V-05). Se dejó `write: []`; el informe lo persiste el orquestador.
4. **Skill:** REG-005/008/009/00A/00C no estaban citadas por ID (V-01). Se añadieron.

## Dictamen
| Artefacto | Estado |
| :--- | :--- |
| Skill `f1pro06-estandar-alineacion-rf-cu` + herramienta | APROBADO CON OBSERVACIONES (supuestos de formato SUP-001…012 sin contrastar con tus archivos reales) |
| AGT-F1-ALIGN-AUDIT-001 | APROBADO CON OBSERVACIONES (V-05: la restricción de Bash es por instrucción) |
| AGT-F1-ALIGN-FIX-001 | APROBADO |
| ORQUESTADOR | APROBADO |
| **Global** | **APROBADO CON OBSERVACIONES** |

**Bloqueos:** ninguno.

## Riesgos residuales
- Si tus `diccionario-cu.yaml`, los frontmatters o los CSV usan otros nombres de campo, el primer `audit` dará FAIL en GATE-PRE o leerá 0 elementos. Se resuelve ajustando `layout`, `columns` y `regex` en la configuración, no el código.
- Las métricas de F1-03 no se re-evalúan contra umbrales (SUP-010); manda DICTAMEN-F1-03.
- La revisión de juicio J-01…J-04 depende del auditor (no es determinista); por eso es WARN o C3, nunca una corrección automática.
