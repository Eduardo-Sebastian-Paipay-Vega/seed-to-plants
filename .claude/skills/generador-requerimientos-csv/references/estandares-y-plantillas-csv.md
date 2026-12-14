# Guía Normativa y Plantillas CSV (Formato Institucional 3 Hojas) — `generador-requerimientos-csv`

---

## 1. Mapa Exacto de Columnas por Hoja (RFC 4180)

### Hoja 1: `01_informacion_adicional.csv` (**27 columnas · índices `0..26`**)

| Índices | Bloque | Columnas exactas |
| :---: | :--- | :--- |
| `0..1` | **Área** | `Nombre`, `Iniciales` |
| `3..5` | **Canal Autorizado** | `Nombre y apellidos`, `Iniciales`, `Area` *(debe existir en col `0`)* |
| `7..8` | **Analistas** | `Nombre y apellidos`, `Iniciales` |
| `10` | **Sistemas Relacionados** | `Descripción` |
| `12..16` | **Módulos** | `12`: `R+Código del Módulo` (`R1..`, `RN1..RN6`), `13`: `Descripción`, `15`: `Estado Req.`, `16`: `Funcional/No Funcional` |
| `17` | **Tipo_Requerimiento** | Lista cerrada (`Ap.Web:Formulario`, `Ap.Web:Kiosco`, `Reporte:BI`, `Reporte:PDF`, `Reporte:Excel`, `BD:Configuración`, `BD:Job`, `Seguridad:Transversal`, `API:Integración`, `Calidad:Transversal`) |
| `19..26` | **Criterios** | `19..20`: `Prioridad` (`Alta,A`), `21..22`: `Dificultad` (`Alta,A`), `23..24`: `Visibilidad` (`Visible,V` / `Oculto,O`), `25..26`: `Riesgo` (`Alto,A` / `Medio,M` / `Bajo,B`) |

---

### Hoja 2: `02_catalogo_requerimientos.csv` (**18 columnas · índices `0..17`**)

1. **Bloque `Información General:` (filas 5–8):**
   - `Cód.Proy.` en `col 0`, valor en `col 3`; encabezado `Cant.Reqs.` en `col 4`, `Tipo Proyecto` en `col 5`.
   - `Nombre:` en `col 0`, nombre completo en `col 3`, **`Cant.Reqs.` numérico exacto (`RF + RNF`) en `col 4`**, tipo de proyecto en `col 5`.
   - `Objetivo del Proy.:` en `col 0`, enunciado en `col 3`.
2. **Doble cabecera oficial** (se repite antes de `NO FUNCIONALES`):
   - Fila A: `Correlat.Req.,Cód.Req.,,Requerimiento,Canal Autoriz. (iniciales),Fecha,Analista (iniciales),Atributos,,,,,Obs./Recomendaciones...,Estado,Sistema(s),Módulo(s),Tipo Req.,Funcional o No Funcional`
   - Fila B: `Correlativo,R+Cód.Módulo,N°Req-Módulo,,,,,Prioridad,Dificultad,Visibilidad,Riesgo,Dependencia,,,,,,`
3. **Sub-encabezados de agrupación:**
   - Sección `,,FUNCIONALES,,,,,,,,,,,,,,,` -> bloques `,R1,,Módulo 1: <Nombre> (M1),,,,,,,,,,,,,,`
   - Sección `,,NO FUNCIONALES,,,,,,,,,,,,,,,` -> bloques `,RN1,,Eficiencia de desempeño (ISO 25010),,,,,,,,,,,,,,` (hasta `RN6`)
4. **Reglas de llenado por fila:**
   - **Correlativo (`0`):** `1..N_RF` continuo en Funcionales; `1..N_RNF` continuo en No Funcionales.
   - **N°Req-Módulo (`2`):** `1..k` reiniciado en cada bloque `R<n>` o `RN<n>`.
   - **Requerimiento (`3`):**
     - RF: `RF-XX · <Título>. El sistema deberá <acción verificable>...`
     - RNF: `RNF-XX · El sistema deberá <métrica cuantificable>...`
   - **Canal (`4`) y Analista (`6`):** iniciales declaradas en Hoja 1.
   - **Fecha (`5`):** `YYYY-MM-DD`.
   - **Atributos (`7..11`):** valores exactos de Hoja 1 + `Dependencia` (`RN-...; RF-...` o `Todos`).
   - **Observaciones (`12`):** iniciar con prefijo `OEP:`, `OCA:`, `REP:` o `RCA:` (ej. `OEP: avance Hecho al 22/11/2026 · CU-SEG-01 · HU-01 (propuesta) · Pruebas: ...`).
   - **Estado (`13`):** `Aprobado` | `Propuesto` | `Postergado`.
   - **Tipo Req. (`16`) y Clasificación (`17`):** `Tipo_Requerimiento` de Hoja 1 y `Funcional` / `No Funcional`.

---

### Hoja 3: `03_criterios_aceptacion.csv` (**8 columnas · índices `0..7`**)

1. **Sub-tabla 1 (`Criterios de aceptación generales`):**
   - Columnas: `Nº`, `Criterios de aceptación generales...`, *(vacía col 2)*, `Aplica a`, `Cómo se verifica`, `Responsable`, *(vacías col 6..7)*.
2. **Sub-tabla 2 (`CRITERIOS DE ACEPTACIÓN POR REQUISITO FUNCIONAL (formato Dado / Cuando / Entonces)`):**
   - Columnas: `Nº`, `Requisito funcional` (`RF-XX · <Título>`), `Criterio de éxito (Dado / Cuando / Entonces)`, `Caso de fallo (Dado / Cuando / Entonces)`, `Prueba que lo cubre`, `Responsable validador (usuario)`, `Verifica (EP)`, `Estado`.
   - **Paridad 1:1:** debe haber exactamente una fila por cada `RF` de la Hoja 2, en el mismo orden (`Nº === Correlativo`), con el mismo `Verifica (EP)` (= `Analista`) y el mismo `Estado`.

---

## 2. Reglas Validadas por `req-csv-cli.mjs` (`--strict`)

| Regla | Qué verifica |
| :--- | :--- |
| **`REQ-001`** | Existencia de los 3 CSV (o del archivo consolidado `--file`) y sintaxis RFC 4180 válida (comillas cerradas). |
| **`REQ-002`** | Geometría exacta de columnas (`27` en Hoja 1, `18` en Hoja 2, `8` en Hoja 3) y cabeceras oficiales. |
| **`REQ-003`** | Catálogos maestros completos en Hoja 1 (`Area`, `Canal Autorizado`, `Analistas`, `Módulos R/RN`, `Tipo_Requerimiento`, `Criterios`). |
| **`REQ-004`** | Bloque `Información General:` completo y coincidencia exacta `Cant.Reqs. === RF + RNF`. |
| **`REQ-005`** | Numeración continua `Correlativo` (`1..N`), reinicio correcto de `N°Req-Módulo` por bloque `R<k>`/`RN<j>`, cero códigos duplicados y clasificación `Funcional`/`No Funcional`. |
| **`REQ-006`** | Integridad referencial Hoja 2 -> Hoja 1 (`Módulo`, `Canal`, `Analista`, `Prioridad`, `Dificultad`, `Visibilidad`, `Riesgo`, `Tipo Req.`) y fecha `YYYY-MM-DD`. |
| **`REQ-007`** | Formato normativo `RF-XX · <Título>. El sistema deberá...`, `RNF-XX · ... deberá ...`, prefijo `OEP:/OCA:/REP:/RCA:` y `Estado` válido. |
| **`REQ-008`** | Sub-tabla 1 de Criterios de aceptación generales completa y numerada `1..K`. |
| **`REQ-009`** | Formato BDD obligatorio (`Dado ... cuando ... entonces ...`) tanto en éxito como en fallo, con `Prueba que lo cubre` y `Responsable validador`. |
| **`REQ-010`** | Paridad 1:1 Hoja 2 <-> Hoja 3: misma cantidad y orden de `RF`, mismo `Verifica (EP)` y mismo `Estado`. |
