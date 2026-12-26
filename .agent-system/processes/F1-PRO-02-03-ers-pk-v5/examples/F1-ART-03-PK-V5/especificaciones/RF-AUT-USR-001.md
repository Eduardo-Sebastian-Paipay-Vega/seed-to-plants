---
codigo: "RF-AUT-USR-001"
nombre: "Autenticar usuario mediante credenciales estándar"
version: "v1.0"
estado: "En Auditoría"
prioridad: "Must"
nivel: "Crítica"
origen_v4: "V4-012"
altera_datos: "si"
sistemas_externos: "si"
lote: "LOTE-01"
iteracion: "0"
generado_por: "AGT-ERS-SPEC-001"
fecha: "2026-12-26"
paquete: "F1-ART-03-PK-V5"
consumidores: "F1-PRO-03 (auditoría); fase siguiente (línea base de requisitos)"
---

# RF-AUT-USR-001 — Autenticar usuario mediante credenciales estándar

> Ejemplo de referencia construido con el §5 del estándar NDF-F1-02-03. Se corrigió la Descripción Formal del original (decía "validar … y otorgar acceso", un requisito compuesto): el acceso pasa a la postcondición y a RP-01.

## 1. Identificación
| Campo | Valor |
| --- | --- |
| **Código** | RF-AUT-USR-001 |
| **Nombre** | Autenticar usuario mediante credenciales estándar |
| **Versión y Estado** | v1.0 / En Auditoría |
| **Prioridad** | Must (Crítica) |

## 2. Contexto (Pretexto)
| Campo | Valor |
| --- | --- |
| **Origen / Trazabilidad** | V4-012 — Control de acceso al portal operativo |
| **Pretexto / Justificación** | Garantizar que únicamente personal autorizado acceda a los módulos internos, como control básico de seguridad de la información. |
| **Actores** | Usuario Registrado (primario); Servicio de Identidad (secundario, sistema externo) |

## 3. Condiciones
| Campo | Valor |
| --- | --- |
| **Prerrequisitos (Precondiciones)** | 1. El usuario existe en el repositorio de identidades con estado `ACTIVO`. 2. La conexión usa TLS 1.2 o superior. |
| **Disparador (Trigger)** | El usuario envía el formulario de inicio de sesión. |
| **Postcondiciones** | Existe un token de sesión válido por 30 minutos, el usuario accede al panel principal y el acceso queda registrado en la bitácora. |

## 4. Especificación
| Campo | Valor |
| --- | --- |
| **Descripción Formal** | CUANDO el usuario envíe su correo electrónico y contraseña, el sistema DEBERÁ validar las credenciales contra el repositorio de identidades en un tiempo máximo de 2 segundos. |
| **Entradas y Salidas** | Entradas: `email` (texto, formato RFC 5322, obligatorio), `password` (texto, obligatorio). Salidas: token de sesión (30 min) o código de error. |
| **Reglas de Negocio** | RN-AUT-001: 5 intentos fallidos consecutivos en 15 minutos bloquean la cuenta 30 minutos. RN-AUT-002: el mensaje de error no revela qué credencial falló. |

## 5. Rutas (Flujos)

### Ruta Principal (RP-01)
1. El sistema recibe `email` y `password`.
2. El sistema valida el formato y verifica el hash de la contraseña con el Servicio de Identidad.
3. El sistema emite el token de sesión y dirige al usuario al panel principal.

### Matriz de rutas ("¿Qué pasaría si…?")
| Código de Ruta | Tipo de Ruta | Escenario | Comportamiento Esperado (EARS) | Código de Error / Salida |
| --- | --- | --- | --- | --- |
| RP-01 | Principal | Credenciales válidas y usuario `ACTIVO`. | CUANDO las credenciales sean válidas, el sistema DEBERÁ emitir un token de sesión de 30 minutos. | 200 OK |
| RA-01 | Alternativa | No aplica: motivo — el estándar de entrada no define variantes (2FA, SSO) para V4-012. | No aplica | — |
| RE-01 | Excepción (Datos) | ¿Qué pasaría si la contraseña no coincide o el email tiene formato inválido? | SI las credenciales son inválidas, ENTONCES el sistema DEBERÁ incrementar el contador de intentos fallidos, registrar la IP y retornar el mensaje "Credenciales incorrectas". | ERR-AUT-401 |
| RE-02 | Excepción (Seguridad) | ¿Qué pasaría si el usuario falla 5 veces consecutivas en 15 minutos? | SI el contador alcanza 5 intentos fallidos en 15 minutos, ENTONCES el sistema DEBERÁ bloquear la cuenta durante 30 minutos y notificar al usuario por correo. | ERR-AUT-423 |
| RE-03 | Excepción (Técnica) | ¿Qué pasaría si el Servicio de Identidad no responde en 2 segundos? | SI el Servicio de Identidad no responde en 2 segundos, ENTONCES el sistema DEBERÁ rechazar el inicio de sesión sin crear sesión, registrar la traza técnica y mostrar un mensaje seguro. | ERR-SYS-503 |

## 6. Verificación
| Campo | Valor |
| --- | --- |
| **Criterios de Aceptación** | Ver lista ACC. |
| **Dependencias** | Servicio de Identidad (API externa); RN-AUT-001; RN-AUT-002. |

- **ACC-AUT-USR-001-01:** DADO un usuario `ACTIVO`, CUANDO ingrese credenciales válidas, ENTONCES el sistema responde `HTTP 200` con un token de sesión de 30 minutos.
- **ACC-AUT-USR-001-02:** DADO un usuario con 4 intentos fallidos en los últimos 15 minutos, CUANDO falle el quinto intento, ENTONCES la cuenta pasa a `BLOQUEADO_TEMP` y se retorna `ERR-AUT-423`.
- **ACC-AUT-USR-001-03:** DADO un Servicio de Identidad que no responde en 2 segundos, CUANDO el usuario envíe sus credenciales, ENTONCES no se crea sesión y se retorna `ERR-SYS-503`.
