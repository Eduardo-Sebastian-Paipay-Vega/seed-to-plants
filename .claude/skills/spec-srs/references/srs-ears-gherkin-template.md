# Plantilla ISO 29148 + ISO/IEC 25010:2023 `04-SRS.md` (8 Secciones)

## 1. Los 4 Patrones EARS + RFC 2119
| Patrón EARS | Estructura | Ejemplo Canónico |
| :--- | :--- | :--- |
| **Ubicuo** | El sistema `DEBE` [acción]. | El sistema `DEBE` cifrar las contraseñas con Argon2id. |
| **Eventos** | Cuando [disparador], el sistema `DEBE` [respuesta]. | Cuando el usuario envía el formulario válido, el sistema `DEBE` emitir un código único en <= 2 s. |
| **No deseado** | Si [condición anómala], entonces el sistema `DEBE` [mitigación]. | Si falla la validación de esquema, entonces el sistema `DEBE` responder HTTP 422 sin persistir cambios. |
| **Estado** | Mientras [estado activo], el sistema `DEBE` [comportamiento]. | Mientras el sistema opere en modo degradado, el sistema `DEBE` encolar notificaciones diferidas. |

## 2. Plantilla Canónica `docs/requisitos/04-SRS.md`

```markdown
# 04. Especificación de Requisitos de Software (SRS + ISO/IEC 25010:2023)

## 1. Introducción
- **Alcance (`In-Scope` / `Out-of-Scope`):** [Alineado con `01-BRS.md` para el incremento activo]
- **Referencias:** `01-BRS.md`, `02-StRS.md`, `02-OpsCon.md`, `00-GLOSARIO.md`

## 2. Descripción General
- Clases de usuarios, entorno operativo, restricciones y supuestos técnicos.

## 3. Requisitos Funcionales (`RF-XX` · Incremento `INC-XX`)
### Módulo `MOD-01` — [Nombre del Módulo]
- **`RF-01` [Must · Origen `STRS-01` / `OPS-01` · EARS Eventos]:** Cuando un solicitante autenticado envía una solicitud válida, el sistema `DEBE` registrarla y devolver un identificador único en `<= 2 segundos`.
  - **Regla de Negocio (`RN-01`):** No permitir duplicados activos con el mismo número de expediente en el mismo día.
  - **Criterio de Aceptación (Gherkin BDD):**
    - **Dado** un solicitante autenticado en el portal,
    - **Cuando** envía el formulario con los campos obligatorios válidos,
    - **Entonces** el sistema guarda la solicitud, responde HTTP `201` en `<= 2 s` y muestra el código único.

## 4. Requisitos No Funcionales (`RNF-XX` · ISO/IEC 25010:2023)
| ID | Característica ISO/IEC 25010:2023 | Requisito Cuantificable (RFC 2119) | Método Verificación |
| :--- | :--- | :--- | :---: |
| `RNF-01` | Eficiencia de Desempeño | El percentil 95 de respuesta en endpoints de consulta `DEBE` ser `<= 300 ms` con 200 usuarios concurrentes. | `Prueba de Carga` |
| `RNF-02` | Seguridad | Toda sesión `DEBE` usar JWT en cookie `HttpOnly`, `Secure` y `SameSite=Lax`. | `Inspección + Test` |

## 5. Interfaces Externas
- **UI:** Ver `docs/frontend/` y `docs/diseno/design-tokens.json`.
- **APIs / Eventos:** Ver `docs/arquitectura/routes-map.json`.
- **Hardware / Comms:** [O N/A si software puro].

## 6. Modelos de Datos, PII y Continuidad
- **Modelo ER:** Ver `docs/bd/DICCIONARIO_BD.md`.
- **Retención / PII / RPO / RTO:** Datos PII cifrados; `RPO <= 15 min`, `RTO <= 60 min`.

## 7. Matriz de Trazabilidad (`RTM`)
- Sincronizada en `docs/requisitos/05-RTM.json` y `docs/requisitos/05-RTM.md`.

## 8. Apéndices y Gestión de `TBD`
- Cero `[TBD-CRITICO]` abiertos antes de ejecutar `autopilot ciclo congelar`.
```
