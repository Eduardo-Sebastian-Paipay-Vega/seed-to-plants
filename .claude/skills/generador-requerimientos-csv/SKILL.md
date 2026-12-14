---
name: generador-requerimientos-csv
description: Audita documentación y catálogo de proyecto bajo la Frontera del Sitio (IREB CPRE) y genera o valida el Catálogo Institucional de Requerimientos en 3 hojas CSV (RFC 4180) con catálogos maestros (`01_informacion_adicional.csv`), catálogo RF/RNF (`02_catalogo_requerimientos.csv`) y criterios de aceptación BDD (`03_criterios_aceptacion.csv`), más consolidado `catalogo_completo_requerimientos.csv` verificado con `seed requerimientos verificar --strict`.
---

# 📊 `/generador-requerimientos-csv` — Catálogo Institucional de Requerimientos (3 Hojas CSV RFC 4180)

> **Principio rector:** Estandarizar el levantamiento, trazabilidad y aceptación de requerimientos funcionales (`RF-XX`) y no funcionales (`RNF-XX` ISO/IEC 25010) en el **formato institucional oficial de 3 hojas CSV (RFC 4180)** con integridad referencial estricta y verificación mecánica `REQ-001`–`REQ-010`.

---

## 1. Arquitectura Oficial de 3 Hojas CSV (+ Consolidado)

Todo entregable generado en `docs/requerimientos/` **DEBE** respetar la geometría exacta de columnas, cabeceras y reglas de llenado:

1. **Hoja 1 — `01_informacion_adicional.csv` (exactamente 27 columnas por fila):**
   - Encabezados maestros paralelos:
     - **Área** (`Nombre`, `Iniciales`)
     - **Canal Autorizado** (`Nombre y apellidos`, `Iniciales`, `Area` existente en Área)
     - **Analistas** (`Nombre y apellidos`, `Iniciales`)
     - **Sistemas Relacionados** (`Descripción`)
     - **Módulos** (`R+Código del Módulo` `R1..Rk` Funcional + `RN1..RN6` ISO 25010 No Funcional, `Descripción`, `Estado Req.`, `Funcional/No Funcional`)
     - **`Tipo_Requerimiento`** (10 valores cerrados: `Ap.Web:Formulario`, `Ap.Web:Kiosco`, `Reporte:BI`, `Reporte:PDF`, `Reporte:Excel`, `BD:Configuración`, `BD:Job`, `Seguridad:Transversal`, `API:Integración`, `Calidad:Transversal`)
     - **Criterios** (`Prioridad` Alta/Media/Baja `A/M/B`, `Dificultad` Alta/Media/Baja `A/M/B`, `Visibilidad` Visible/Oculto `V/O`, `Riesgo` Alto/Medio/Bajo `A/M/B`).
2. **Hoja 2 — `02_catalogo_requerimientos.csv` (exactamente 18 columnas por fila):**
   - Bloque `Información General:` (`Cód.Proy.`, `Nombre:`, `Cant.Reqs. = RF + RNF`, `Tipo Proyecto`, `Objetivo del Proy.:`).
   - Doble fila de encabezados oficial y división explícita en **`FUNCIONALES`** (agrupados por `,R<k>,,Módulo <k>: ...`) y **`NO FUNCIONALES`** (con doble cabecera repetida y agrupados por `,RN<j>,,<Característica> (ISO 25010)`).
   - Formato obligatorio de redacción:
     - **RF:** `RF-XX · <Título Breve>. El sistema deberá <acción verificable>...`
     - **RNF:** `RNF-XX · El sistema deberá <restricción cuantificable>...`
     - **Observaciones (col 13):** prefijo obligatorio `OEP:`, `OCA:`, `REP:` o `RCA:` (incluyendo `CU-XXX`, `HU-XX` y pruebas asociadas).
     - **Estado (col 14):** `Aprobado` | `Propuesto` | `Postergado`.
3. **Hoja 3 — `03_criterios_aceptacion.csv` (exactamente 8 columnas por fila):**
   - **Sub-tabla 1:** `Criterios de aceptación generales` (`1..K`).
   - **Sub-tabla 2:** `CRITERIOS DE ACEPTACIÓN POR REQUISITO FUNCIONAL (formato Dado / Cuando / Entonces)` en **paridad 1:1 exacta** con cada `RF` de la Hoja 2:
     - Tanto `Criterio de éxito` como `Caso de fallo` deben contener la estructura `Dado ... cuando ... entonces ...`.
     - `Verifica (EP)` y `Estado` deben coincidir exactamente con el analista y estado del `RF` en la Hoja 2.
4. **Consolidado — `catalogo_completo_requerimientos.csv`:**
   - Concatena en orden las 3 hojas para importación/exportación en Excel o Google Sheets, y puede validarse o dividirse en cualquier momento con `dividir` / `verificar --file`.

---

## 2. Flujo de Trabajo (`R0–R5`)

1. **`R0 · Auditoría de Frontera (`IREB CPRE`):**` Ejecuta `seed requerimientos escanear` para inventariar `RF`, `RNF`, `CU` y exclusiones `Out-of-Scope`.
2. **`R1 · Tablas Maestras (`01_informacion_adicional.csv`):**` Registra áreas, canal autorizado, analistas, sistemas relacionados, módulos `R1..Rk` y `RN1..RN6`, tipos y escalas.
3. **`R2 · Catálogo (`02_catalogo_requerimientos.csv`):**` Llena `Información General:`, clasifica cada `RF-XX` y `RNF-XX` bajo su bloque `R<k>`/`RN<j>`, valida `Cant.Reqs.` y usa iniciales existentes en Hoja 1.
4. **`R3 · Aceptación BDD (`03_criterios_aceptacion.csv`):**` Redacta criterios generales y 1 fila `Dado / Cuando / Entonces` (éxito + fallo) por cada `RF` de Hoja 2 manteniendo paridad 1:1 en orden, `Verifica (EP)` y `Estado`.
5. **`R4 · Consolidación o División:**` Usa `consolidar` para generar `catalogo_completo_requerimientos.csv` o `dividir --file` para separar un CSV pegado en las 3 hojas.
6. **`R5 · Verificación Mecánica Estricta (`REQ-001`–`REQ-010`):**` Ejecuta `seed requerimientos verificar --strict` hasta obtener `0` errores.

---

## 3. Comandos CLI (`seed requerimientos` / `seed req-csv`)

```bash
seed requerimientos escanear [--json]                         # Audita docs/, detecta RF/RNF/CU
seed requerimientos iniciar [--cod-proy <COD>] [--proyecto "<Nom>"] [--force]
seed requerimientos verificar [--file <csv>] [--strict] [--json]
seed requerimientos consolidar [--file <salida.csv>]         # Une las 3 hojas en un único CSV
seed requerimientos dividir --file <consolidado.csv>         # Extrae las 3 hojas desde un consolidado
```

---

## 4. Puentes con el Toolkit y Referencia

- **Consume:** `/crear-plan-maestro`, `/repo-playbook` (`PROJECT_PLAYBOOK.md`), `/routes-architect`, `/spec-brs` y `/spec-srs`.
- **Alineación ISO/IEC/IEEE 29148:2018 (Etapa 2 · Ciclo Meso):** Materializa el catálogo institucional y los criterios de aceptación verificables por `RF`. Verifica la trazabilidad global con `seed ciclo auditar --strict`.
- **Referencia y plantillas exactas:** Lee `references/estandares-y-plantillas-csv.md` y el validador `scripts/req-csv-cli.mjs` antes de redactar o auditar los CSV finales.
