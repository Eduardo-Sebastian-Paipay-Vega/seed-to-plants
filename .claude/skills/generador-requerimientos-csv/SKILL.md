---
name: generador-requerimientos-csv
description: Audita documentación intermedia del proyecto (RF, CU, diagramas y vistas) bajo la Frontera del Sitio (IREB CPRE), distingue Requisitos técnicos de Requerimientos operativos en lenguaje coloquial (ISO/IEC/IEEE 29148:2018 y BABOK v3) y genera stakeholders.csv y requerimientos_sistema.csv en formato RFC 4180 con integridad referencial y verificación estricta mediante `autopilot requerimientos`.
---

# 📊 `/generador-requerimientos-csv` — Requerimientos Coloquiales & Stakeholders en CSV (RFC 4180)

> **Principio rector:** Traducir especificaciones técnicas (`RF`, casos de uso, diagramas y vistas) a **requerimientos cotidianos comprensibles por cualquier persona o entidad involucrada**, filtrando estrictamente lo que vive dentro de la **Frontera del Sitio** y validando integridad referencial en CSV estándar.

---

## 1. Marco Normativo Obligatorio

1. **Frontera del Sitio (`IREB CPRE`):** Barre toda la documentación intermedia (`docs/`, `plan-maestro.md`, requisitos funcionales `RF`, casos de uso `CU`, diagramas y vistas `SCR-XXX`) y filtra únicamente lo que opera dentro del alcance real del sitio (`In-Scope`), descartando explícitamente elementos `Out-of-Scope` o de sistemas externos.
2. **Distinción entre Requisitos y Requerimientos (`ISO/IEC/IEEE 29148:2018` y `BABOK v3`):**
   - **Requisito (técnico — entrada):** especificación de ingeniería (`endpoint`, `JWT`, `DTO`, `tabla`, `ORM`, `API REST`).
   - **Requerimiento (coloquial — salida):** necesidad operativa redactada en lenguaje cotidiano desde la voz de las personas o entidades usuarias, **sin jerga de ingeniería de software**.
3. **Formato Tabular Estricto (`RFC 4180`):** Archivos CSV en UTF-8, exactamente 6 columnas por tabla, con comillas dobles `"` en campos que contengan comas, saltos de línea o comillas internas (escapadas como `""`).

---

## 2. Flujo de Trabajo (`R0–R4`)

1. **`R0 · Auditoría de Frontera y Puntos Medios:`**
   Ejecuta `autopilot requerimientos escanear` y lee los `.md` del repositorio para inventariar módulos, actores reales, códigos `RF`/`CU` en alcance y secciones `Out-of-Scope`.
2. **`R1 · Panel de Stakeholders (`docs/requerimientos/stakeholders.csv`):`**
   Identifica cada entidad, área o cargo real vinculado al sitio usando exactamente estas 6 columnas:
   `ID_Stakeholder,Nombre_Entidad_Rol,Categoria,Nivel_Participacion,Necesidad_General_en_el_Sitio,Modulos_Vinculados`
3. **`R2 · Desglose Atómico y Coloquial (`docs/requerimientos/requerimientos_sistema.csv`):`**
   Abre cada `RF` técnico dentro de la frontera en uno o más requerimientos atómicos en lenguaje cotidiano usando exactamente estas 6 columnas:
   `Modulo,Codigo_Modulo,Nombre_Corto,Descripcion,Stakeholder_Vinculado,Trazabilidad_RF`
4. **`R3 · Integridad Referencial:`**
   Todo valor en `Stakeholder_Vinculado` (si hay varios, sepáralos con `;`) debe corresponder a un `ID_Stakeholder` (o `Nombre_Entidad_Rol`) existente en `stakeholders.csv`.
5. **`R4 · Verificación Mecánica Estricta:`**
   Ejecuta `autopilot requerimientos verificar --strict` hasta obtener `0` errores (`REQ-001`–`REQ-006`).

---

## 3. Comandos CLI (`autopilot requerimientos` / `autopilot req-csv`)

```bash
autopilot requerimientos escanear [--json]           # Escanea docs/, detecta códigos RF/CU y delimitaciones Out-of-Scope
autopilot requerimientos iniciar [--force]           # Crea docs/requerimientos/stakeholders.csv y requerimientos_sistema.csv base
autopilot requerimientos verificar [--strict] [--json] # Valida RFC 4180, 6 columnas, integridad referencial, 0 jerga técnica y trazabilidad RF
```

---

## 4. Puentes con el Toolkit y Referencia

- **Consume:** `/crear-plan-maestro` (`plan-maestro.md`), `/repo-playbook` (`PROJECT_PLAYBOOK.md`), `/routes-architect` (`CATALOGO_RUTAS.md`) y `/screen-spec-architect` (`docs/frontend/modulos/*.md`).
- **Alineación ISO/IEC/IEEE 29148:2018 (Etapa 2 · Ciclo Meso):** `stakeholders.csv` y `requerimientos_sistema.csv` materializan el **StRS** y los escenarios **OpsCon** en lenguaje de dominio, alimentando `docs/requisitos/05-RTM.json` bajo la **Regla 1 (Derivación descendente estricta: `BRS → StRS/OpsCon → SRS`)**. Verifica la trazabilidad con `autopilot ciclo auditar --strict`.
- **Referencia normativa y plantillas:** Lee `references/estandares-y-plantillas-csv.md` antes de redactar los CSV finales.
