# Plantilla Normativa ISO 29148 Anexo A `02-OpsCon.md` (9 Secciones)

```markdown
# 02. Concepto Operacional del Sistema (OpsCon — Ciclo Meso)

## 1. Alcance
- **1.1 Identificación:** [Nombre y versión del Sistema de Interés (SoI)]
- **1.2 Descripción general y Frontera:** [Qué entra y qué queda fuera del SoI]
- **1.3 Diagrama de contexto:** [Actores e interfaces externas]

## 2. Documentos de Referencia
- `01-BRS.md`, `01-ConOps.md`, `02-StRS.md`

## 3. Sistema / Situación Actual (`As-Is`)
- Modos actuales, clases de usuarios actuales y soporte operativo vigente.

## 4. Justificación y Naturaleza de los Cambios
- **Prioridades de cambio:** [Must / Should]
- **Cambios descartados:** [Qué no cambiará]

## 5. Conceptos Propuestos para el Sistema (`To-Be`)
### Modos de Operación y Transiciones
```mermaid
stateDiagram-v2
    [*] --> Normal
    Normal --> Pico: Alta demanda
    Pico --> Normal: Carga estabilizada
    Normal --> Degradado: Falla servicio externo
    Degradado --> Emergencia: Falla crítica / Fail-safe
    Normal --> Mantenimiento: Ventana programada
    Mantenimiento --> Normal: Validación OK
    Normal --> Capacitacion: Ambiente Sandbox
```
- **Modos cubiertos:** `Normal`, `Pico`, `Degradado`, `Emergencia/Fail-safe`, `Mantenimiento`, `Capacitación`.

### Clases de Usuarios (`STK-XX`)
| Clase / Actor | Experiencia | Frecuencia | Entorno Físico | Accesibilidad |
| :--- | :---: | :---: | :--- | :--- |
| `STK-01` [Usuario Principal] | Básica/Media | Diaria | Oficina / Móvil | WCAG 2.2 AA |
| `STK-02` [Soporte / Operador] | Alta | Continua | Mesa de ayuda | Teclado completo |

## 6. Escenarios Operacionales (`OPS-XX` / `OPS-ESC-XX`)
### `OPS-01` — [Nombre del Escenario] (Trazado a `STRS-01` · Incremento `ACTIVO`)
- **Quién:** `STK-01` · **Qué:** [Acción] · **Cuándo:** [Momento/Frecuencia] · **Dónde:** [Canal] · **Por qué:** [Propósito] · **Cómo:** [Interacción]
- **Precondición:** [Estado previo requerido]
- **Disparador:** [Evento que inicia el escenario]
- **Flujo Principal:** 1) ... 2) ... 3) ...
- **Excepciones / Flujos Alternos:** E1) [Qué pasa si falla validación o conectividad]
- **Postcondición:** [Estado final verificable]

## 7. Impactos Operacionales, Organizacionales y de Transición
- **Operacionales / Organizacionales:** [Cambios en procesos y turnos]
- **Transición / Migración:** [Convivencia, migración de datos, capacitación]

## 8. Análisis (`Trade-offs` y Limitaciones)
- [Decisiones de compromiso operativo y restricciones conocidas]

## 9. Notas, Glosario y Anexos
- Referencia a `00-GLOSARIO.md`.
```

## Checklist de Calidad `OpsCon` (8 Puntos)
1. Claramente separado del `ConOps` organizacional (enfocado en el `SoI`).
2. Incluye las 9 secciones del Anexo A de ISO 29148.
3. Modos `Normal`, `Pico`, `Degradado`, `Emergencia`, `Mantenimiento` y `Capacitación` definidos.
4. Clases de usuarios con experiencia, frecuencia, entorno físico y accesibilidad.
5. Escenarios responden Quién/Qué/Cuándo/Dónde/Por qué/Cómo.
6. Cada escenario declara precondición, disparador, excepciones y postcondición.
7. Todo `OPS-XX` enlaza a un `STRS-XX` válido.
8. Pasa `autopilot ciclo validar-doc opscon --strict`.
