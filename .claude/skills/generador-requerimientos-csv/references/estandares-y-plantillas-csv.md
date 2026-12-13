# Guía Normativa y Plantillas CSV — `generador-requerimientos-csv`

---

## 1. Frontera del Sitio (`IREB CPRE`)

Antes de redactar una sola fila en CSV:
1. **Incluir (`In-Scope`):** Capacidades, módulos y trámites que el usuario o entidad ejecuta directamente dentro del sitio web/sistema documentado.
2. **Excluir (`Out-of-Scope`):** Funciones marcadas como fuera de alcance, diferidas o pertenecientes a sistemas externos de terceros que el sitio no controla.
3. **Puntos medios:** Revisar especificaciones intermedias (diagramas Mermaid, rutas, vistas `SCR-XXX`, casos de uso `CU`) para no omitir necesidades reales que no estaban en el resumen inicial.

---

## 2. Traducción Coloquial (`ISO/IEC/IEEE 29148:2018` y `BABOK v3`)

Los CSV están dirigidos a personas de negocio, clientes y auditores no técnicos.

| Requisito Técnico (PROHIBIDO en el CSV) | Requerimiento Coloquial (CORRECTO en el CSV) |
| :--- | :--- |
| Implementar endpoint POST `/api/auth/login` con emisión de JWT en cookie HttpOnly. | El usuario necesita ingresar de forma segura a su cuenta usando su correo y contraseña. |
| Validar payload con Zod y retornar HTTP 422 si falta un campo en `POST /solicitudes`. | El solicitante necesita registrar su pedido y recibir un aviso claro si olvidó llenar algún dato obligatorio. |
| Aplicar RBAC en middleware para restringir `GET /reclamaciones` a `admin` y `specialist`. | El encargado necesita revisar los reclamos recibidos sin que personas no autorizadas puedan verlos. |
| Ejecutar consulta SQL paginada con filtro por fecha y exportación CSV. | La coordinadora necesita buscar registros por rango de fechas y descargar el listado en una hoja de cálculo. |
| Registrar auditoría en tabla `audit_log` con `foreign key` hacia `usuarios`. | La dirección necesita consultar quién realizó cada cambio importante y en qué fecha ocurrió. |

### Jerga técnica prohibida en `Descripcion` y `Necesidad_General_en_el_Sitio`
Evita términos como: `endpoint`, `API REST`, `JSON`, `JWT`, `SQL`, `ORM`, `DTO`, `middleware`, `webhook`, `foreign key`, `varchar`, `Postgres`, `Prisma`, `GraphQL`, `microservicio`, `backend`, `frontend`, `query param`, `status 400/500`.

---

## 3. Esquema de `docs/requerimientos/stakeholders.csv` (RFC 4180)

| Columna | Formato / Regla |
| :--- | :--- |
| `ID_Stakeholder` | Identificador único (ej. `STK-01`, `STK-02`). |
| `Nombre_Entidad_Rol` | Cargo, persona, área o entidad real vinculada al sitio. |
| `Categoria` | `Interno` · `Externo` · `Operativo` · `Directivo` · `Regulador`. |
| `Nivel_Participacion` | `Primario` · `Secundario` · `Supervisor` · `Consultivo`. |
| `Necesidad_General_en_el_Sitio` | Qué espera lograr en el sitio, en lenguaje cotidiano. |
| `Modulos_Vinculados` | Módulos donde participa (separados por `;` si son varios). |

```csv
ID_Stakeholder,Nombre_Entidad_Rol,Categoria,Nivel_Participacion,Necesidad_General_en_el_Sitio,Modulos_Vinculados
STK-01,Ciudadano o Solicitante,Externo,Primario,"Enviar sus solicitudes en linea y consultar el estado de su tramite sin ir presencialmente",Solicitudes;Seguimiento
STK-02,Coordinador de Atencion,Interno,Operativo,"Revisar las solicitudes recibidas, asignar responsables y responder dentro del plazo",Solicitudes;Reportes
```

---

## 4. Esquema de `docs/requerimientos/requerimientos_sistema.csv` (RFC 4180)

| Columna | Formato / Regla |
| :--- | :--- |
| `Modulo` | Nombre funcional del módulo del sitio. |
| `Codigo_Modulo` | Código corto único del módulo (ej. `MOD-01`). |
| `Nombre_Corto` | Título breve de la necesidad operativa. |
| `Descripcion` | Redacción coloquial desde la necesidad del stakeholder (sin jerga técnica). |
| `Stakeholder_Vinculado` | `ID_Stakeholder` exacto (o varios separados por `;`) existente en `stakeholders.csv`. |
| `Trazabilidad_RF` | Código(s) `RF-XX` de origen (ej. `RF-01` o `RF-01;RF-02`). |

```csv
Modulo,Codigo_Modulo,Nombre_Corto,Descripcion,Stakeholder_Vinculado,Trazabilidad_RF
Solicitudes,MOD-01,Registro de nueva solicitud,"El solicitante necesita completar sus datos y adjuntar sus documentos para iniciar su tramite desde el portal",STK-01,RF-01
Solicitudes,MOD-01,Aviso de datos faltantes,"La persona que llena el formulario necesita ver de inmediato que campo le falta o tiene un error antes de enviarlo",STK-01,RF-01
Solicitudes,MOD-01,Revision y atencion,"El coordinador necesita ver las nuevas solicitudes ordenadas por fecha para atenderlas a tiempo",STK-02,RF-02
```

---

## 5. Reglas Validadas por `req-csv-cli.mjs` (`--strict`)

| Regla | Qué verifica |
| :--- | :--- |
| **`REQ-001`** | Existencia de `stakeholders.csv` y `requerimientos_sistema.csv` + sintaxis válida RFC 4180 (comillas cerradas). |
| **`REQ-002`** | Exactamente los 6 encabezados oficiales, 6 columnas en cada fila y al menos 1 fila de datos. |
| **`REQ-003`** | Cero campos obligatorios vacíos y cero `ID_Stakeholder` duplicados. |
| **`REQ-004`** | Integridad referencial: todo `Stakeholder_Vinculado` existe en `stakeholders.csv`. |
| **`REQ-005`** | Guardrail coloquial: cero jerga técnica prohibida en descripciones o necesidades. |
| **`REQ-006`** | Trazabilidad obligatoria: cada fila de `requerimientos_sistema.csv` enlaza al menos un código `RF-...`. |
