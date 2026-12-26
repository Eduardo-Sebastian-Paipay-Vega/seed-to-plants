# 01 · Inventario de entradas (Fase E1)

**Generador:** DDS-GEN-001 v1.0.0 · **Fecha:** 2026-12-26 · **Objetivo:** ecosistema de skills y subagentes para `F1-SUB-03` (`F1-PRO-07 → F1-PRO-08 → F1-PRO-09`)

## 1. Archivos

| ID entrada | Archivo | Clase(s) | ID propio | Versión / estado | Dependencias declaradas | Fuerza |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `IN-01` | Mensaje del usuario (campo `función`) | Instrucción explícita | — | 2026-12-26 | — | Normativa (precedencia 1) |
| `IN-02` | `attachment.txt` (mapa de salidas de `F1-SUB-02`) | `REQ` + `CTX` + `STD` (contrato de entrada) | — | sin versión | `F1-PRO-02..06` | Normativa |
| `IN-03` | `arquitectura_monolito_modular_hexagonal_en_go.md` | `ARQ` + `STD` + `MEC` + `PLT` | `FAS-002` | 1.0.0 / borrador-especificacion | REQ-001, DOC-001 | Normativa |
| `IN-04` | `arquitectura_backend_dds_go_rust_y_python.md` | `ARQ` + `MEC` (gates) | `POLI` (sin ID; asignado aquí) | sin versión | — | Normativa |
| `IN-05` | `especificacion_f1_sub_03_f1_pro_07_f1_pro_08_f1_pro_09.md` | `MET` + `STD` + `PLT` | `F1-SUB-03` | 1.0.0 / especificacion-normativa | IN-02, FAS-002, POLI | Normativa |
| `IN-06` | Imagen del flujo `F1-SUB-03` | `CTX` | — | — | IN-05 | Contextual (confirma la secuencia 07 → E-13 → 08 → E-14 → 09) |
| `IN-07` | DDS-FND-001 (no adjunto; principios resumidos en DDS-GEN-001 §2.4) | `FND` | `DDS-FND-001` | — | — | Normativa (vía línea base) |
| `IN-08` | Línea base embebida de subagentes (DDS-GEN-001 §6) | `AGT` | — | 1.0.0 | — | Contextual (no llegó documento `AGT`) |

## 2. Secciones relevantes

| ID | Origen | Contenido | Clase |
| :--- | :--- | :--- | :--- |
| `IN-01.01` | IN-01 | Tres procesos; una skill o agente por proceso | Instrucción |
| `IN-01.02` | IN-01 | Ejemplo 50 RF + 10 CU; 10 RF + 5 CU ⇒ 15 documentos en `F1-PRO-07` | Instrucción (cardinalidad) |
| `IN-01.03` | IN-01 | Un RF puede combinar Go, Rust y Python ("los 2 o los 3") por componente o funcionalidad, y debe nombrar los componentes | Instrucción (decisión por componente) |
| `IN-01.04` | IN-01 | `F1-PRO-08` genera módulos/submódulos usando **toda** la información disponible y "muchos MD o artefactos" adicionales útiles en DDS | Instrucción (artefactos extendidos) |
| `IN-01.05` | IN-01 | `F1-PRO-09`: arquitectura hexagonal interna por módulo/submódulo, monolito de un solo binario | Instrucción |
| `IN-01.06` | IN-01 | "Te voy a dar más información de las especificaciones" | Contextual (el ecosistema debe aceptar ampliaciones) |
| `IN-02.01` | IN-02 §1 | Estructura `F1-ART-03-PK-V5/` | Contrato |
| `IN-02.02` | IN-02 §2 | `Lt-V5` (modularización) y `Lt-V6` (`CU-NNN.md`, 20 secciones) | Contrato |
| `IN-02.03` | IN-02 §3 | `F1-ART-05-ALINEACION/` (siempre) y `correccion/work/` (solo C1/C2) | Contrato |
| `IN-02.04` | IN-02 §4 | Tabla de escenarios PASS / PASS-WARN con correcciones / FAIL | Contrato (gate de entrada) |
| `IN-03.01` | FAS-002 §1–2 | Definición, niveles L1/L2/L3, árbol de decisión | `ARQ` |
| `IN-03.02` | FAS-002 §3.1–3.3 | Anatomía de carpetas, cardinalidades por pieza | `ARQ`/`STD` |
| `IN-03.03` | FAS-002 §3.4 | Parámetros (`module_id`, `db_schema`, regex, rangos) | `STD` |
| `IN-03.04` | FAS-002 §3.5 | Plantilla `module_spec` YAML + contrato Go | `PLT` |
| `IN-03.05` | FAS-002 §4.1–4.4 | Flujo inter-módulo, estados, criterios de extracción | `MEC` |
| `IN-03.06` | FAS-002 §5.1–5.4 | 5 reglas, límites, `R-01..R-12`, ambigüedad cero | `STD` |
| `IN-03.07` | FAS-002 §7 | Hacer/Evitar, anti-patrones, ejemplos | `STD`/`CTX` |
| `IN-03.08` | FAS-002 §8.2–8.3 | Plantilla de instanciación, `CHK-01..06` | `PLT`/`STD` |
| `IN-04.01` | POLI §1–2 | Go-First; responsabilidades y límites por lenguaje | `ARQ` |
| `IN-04.02` | POLI §3 | Contratos Go↔Python, Go↔Rust | `MEC` |
| `IN-04.03` | POLI §4 | Fases 1/2/3 con disparadores | `MEC` |
| `IN-04.04` | POLI §5 | Gates de lenguaje, satélite y justificación (ADR) | `STD` |
| `IN-05.01` | F1-SUB-03 §1 | Precondición, resolución de fuentes, cardinalidad 1:1 | `STD` |
| `IN-05.02` | F1-SUB-03 §3 | Fundamentos vinculantes (FAS-002 + POLI) | `STD` |
| `IN-05.03` | F1-SUB-03 §4 | `F1-PRO-07`: separación RF/CU, árbol, estructura, plantillas, catálogo, `G-07` | `MET`/`PLT`/`STD` |
| `IN-05.04` | F1-SUB-03 §5 | `F1-PRO-08`: blueprint, desafíos, plan por módulo, `G-08` | `MET`/`PLT`/`STD` |
| `IN-05.05` | F1-SUB-03 §6 | `F1-PRO-09`: vistas actual/futura/por parte, `G-09` | `MET`/`PLT`/`STD` |
| `IN-05.06` | F1-SUB-03 §7 | Matriz de alineación end-to-end | `MET` |
| `IN-05.07` | F1-SUB-03 §8 | `S3-R01..R05` y AI Context Pack | `STD` |
