# 02: Registro normativo (E2 + E3)

## Reglas atómicas

El texto verificable completo de cada regla está en `skills/f1pro06-estandar-alineacion-rf-cu/SKILL.md` § Reglas incorporadas. Aquí se registra el origen, el tipo y la fuerza.

| REG | Origen | Tipo | Enunciado corto | Ámbito | Fuerza |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REG-001 | IN-01.35 (§1.4, §3.5) | GATE | Liberar solo con PASS/WARN; FAIL bloquea | proceso | obligatoria |
| REG-002 | IN-01.42 | PROCEDIMIENTO | Gates secuenciales, sin omisión | proceso | obligatoria |
| REG-003 | IN-01.42 paso 6 | GATE | Consolidación FAIL > WARN > PASS | proceso | obligatoria |
| REG-004 | IN-01.35 `on_fail` | ESTRUCTURA | Gates de integridad dan FAIL; los de calidad dan WARN | proceso | obligatoria |
| REG-005 | IN-01.44 | ESTRUCTURA | Estados PENDIENTE → EN_AUDITORIA → PASS/WARN/FAIL; FAIL vuelve a EN_AUDITORIA tras corregir | proceso | obligatoria |
| REG-006 | IN-01.53, CHK-06 | NO_DEBE | No inventar datos: null + cobertura parcial / [POR VERIFICAR] | todo | obligatoria |
| REG-007 | IN-01.35 `output_contract`, IN-01.46 | FORMATO | `gate_verdict` + `violations` en JSON | salida | obligatoria |
| REG-008 | IN-01.46 | DEBE | Política explícita ante el fallo de una entrada upstream | entradas | obligatoria → `ERR_INPUT_MISSING`, `WARN` far04 |
| REG-009 | IN-01.83 | FORMATO | Checklist binario de aceptación CHK | salida | obligatoria |
| REG-00A | IN-01.83 (QA-06) | FORMATO | Etiquetas epistemológicas [INF]/[SUP]/[POR VERIFICAR] | todo | obligatoria |
| REG-00B | IN-01.45 | NO_DEBE | No modificar artefactos automáticamente | proceso | **anulada por CON-001** |
| REG-00C | IN-01.44 | DEBERIA | WARN permite operar con plan de mejora | proceso | recomendada |
| REG-010…018 | IN-02.1, IN-02.2 | DEBE | Precondiciones de PK-V5, Lt-V5 y Lt-V6 (ver la skill) | ramas | obligatoria |
| REG-020…024 | IN-02.3 | DEBE / NO_DEBE | manifest_version único, db_schema ≠ public, module_id ∈ manifest, tipo ∈ {command, query}, 0 RF de EXC | referencia | obligatoria |
| REG-025 | IN-02.3 "solo lectura" | NO_DEBE | No escribir en domain-manifest ni en EXC | referencia | obligatoria |
| REG-026 | IN-02.1/2.2 "congelada" | NO_DEBE | No mutar las ramas congeladas | ramas | obligatoria |
| REG-030…035 | IN-02.1 "conciliar contra CU", IN-02.2 "identidad 1:1", "0 RF huérfanos", "0 CU vacíos" | DEBE | Identidad de conjuntos RF/CU y atributos | cruce | obligatoria (REG-034 con formato [SUP-006]) |
| REG-040…043 | IN-02.1 "cruce V4 ↔ RF ↔ ACC para conciliar contra CU" | DEBE | Trazabilidad V4 → RF → ACC → CU | cruce | obligatoria (REG-042 [INF] del verbo "conciliar") |
| REG-050…053 | IN-02.3 `ubiquitous_glossary`, `tipo`; IN-01.22 "coherencia de intención" (análogo) | DEBERIA | Coherencia semántica | cruce | recomendada [INF] |
| REG-060 | IN-02.4 | DEBE | Aplicar correcciones automáticamente, sin pedir confirmación | proceso | obligatoria (precedencia 1) |
| REG-061 | Precedencia: REG-026 + REG-006 | DEBE | Solo el catálogo COR (C1/C2); el resto es C3 | proceso | obligatoria [INF] |
| REG-062 | Skill generadora §4.3 | LIMITE | ≤ 3 iteraciones | proceso | obligatoria |
| REG-063 | Línea base §6.4 (separación análisis/ejecución) | DEBE | El auditor es independiente del corrector | proceso | obligatoria |
| REG-064 | IN-01.45 "registro de reporte" + REG-00A | FORMATO | Registro antes/después de cada corrección | salida | obligatoria |
| REG-X01 | IN-01.51 R-01…R-10 y límites §5.1 (UTM, CWV, canonical, rel=sponsored, quality_score) | — | Reglas de dominio SEO/SEM | SEO/SEM | **fuera de alcance**: el dominio de F1-PRO-06 es RF/CU; FAS-001 se usa como patrón de mecanismo, no como dominio |

## Contradicciones

| ID | Reglas | Resolución |
| :--- | :--- | :--- |
| CON-001 | REG-00B (FAS-001 §4.5: "No modifica… automáticamente") vs. REG-060 (usuario: "aplicarlas automáticamente") | Gana REG-060 (precedencia 1: instrucción del usuario). La corrección queda acotada por REG-025/026/061. **Resuelto.** |
| CON-002 | REG-060 (corregir) vs. REG-026 (ramas congeladas G1/G2/PK) | Ambas son de nivel alto; se elige la forma más restrictiva compatible: corregir **copias** (`correccion/work/`) y proponer el re-congelamiento PK-V5.1 / Lt-V5.1 / Lt-V6.1 al orquestador. **Resuelto.** |
| CON-003 | COR-08 (re-sellar hashes) vs. REG-015 (integridad del sello original) | COR-08 solo re-sella archivos modificados por el corrector en la copia; los desajustes del original son siempre C3. **Resuelto.** |

## Ambigüedades

| ID | Ambigüedad | Interpretación adoptada |
| :--- | :--- | :--- |
| AMB-001 | Variantes de nombre: "PK - V5", "Lt - V5", "Lt-V.5", "Lt-V.6" | Canónicos: **PK-V5**, **Lt-V5** (modularización, G1) y **Lt-V6** (especificación CU, G2). Se aceptan alias en la documentación. |
| AMB-002 | F1-ART-04 se describe como Lt-V5 pero contiene dos paquetes | F1-ART-04 = {Lt-V5, Lt-V6}; se verifican ambos. |
| AMB-003 | "Conciliar contra CU": nivel de granularidad | El más restrictivo: nivel ACC (REG-042). |
| AMB-004 | "Correcciones… aplicar automáticamente": ¿sobre qué? | Sobre copias (CON-002), con el catálogo cerrado COR-01…09. |
| AMB-005 | FAS-001 como "estándar" | Se aplica su **mecanismo** (gates, estados, consolidación, ambigüedad cero, CHK, contratos); sus reglas SEO quedan fuera de alcance (REG-X01). |

## Vacíos y supuestos

Todos los supuestos son configurables en `f1pro06.config.yaml`; si el formato real difiere, se cambia la configuración y no el script.

| ID | Vacío | Supuesto conservador |
| :--- | :--- | :--- |
| SUP-001 | Formato del diccionario CU de Lt-V5 | `diccionario-cu.yaml` con `manifest_version` y `casos_uso: [{cu_id, module_id, tipo, rf: []}]` |
| SUP-002 | Frontmatter de las especificaciones CU | `cu_id, module_id, tipo, rf, manifest_version?`; existe una sección `## …Trazabilidad…` |
| SUP-003 | Frontmatter de las especificaciones RF | `id, estado (vigente), v4: []`; ACC con ID `ACC-…` |
| SUP-004 | Estructura de `manifest-pk-v5.yaml` | `domain_manifest_version`, `files: [{path, sha256}]` |
| SUP-005 | Columnas de los CSV | matriz `v4_id,rf_id,acc_id`; hallazgos `id,estado,documento_escalamiento`; cola `id,estado` |
| SUP-006 | Formato del ID de CU | `^CU-[A-Z0-9]+(-[A-Z0-9]+)*-\d{3}$` |
| SUP-007 | Estructura de EXC | `excluded: [{rf_id}]` (se aceptan `excluidos` o una lista simple) |
| SUP-008 | Forma de "CHK cerrado" | Casilla markdown `- [x] CHK-SNN` |
| SUP-009 | Evidencia de far04 | Comando a ejecutar o `far04.json` con `exit_code`; si falta, `WARN [POR VERIFICAR]` |
| SUP-010 | Umbrales de las métricas F1-03 | No se re-evalúan: rige DICTAMEN-F1-03; solo se exige la presencia de las 6 métricas |
| SUP-011 | Nombre del artefacto de salida de F1-PRO-06 | `F1-ART-05-ALINEACION/` con `DICTAMEN-F1-06` |
| SUP-012 | Glosario sin sinónimos prohibidos | Si el glosario no tiene `prohibidos`, REG-051 no se evalúa y se declara la cobertura parcial |
