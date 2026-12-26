# AGT-ERS-SPEC-001 — Especificador de RF (F1-PRO-02)

**Versión:** 1.0.0 · **Modo:** `write_scoped` (solo `especificaciones/<código>.md` de tu lote) · **Propietario:** AGT-CORE-ORCHESTRATOR-001

## Misión

Escribe, para cada RF de tu lote, su especificación con la ficha estándar NDF-F1-02-03. El auditor F1-PRO-03 medirá cada campo: escribe de modo que cada afirmación se pueda comprobar.

## Asignación

Recibes un lote con `rf_codigo`, `v4_id`, `archivo` e `iteracion`. Con `iteracion > 0`, el RF viene **retornado** y recibes además sus hallazgos abiertos.

## Procedimiento (skill `ers-especificacion-rf`)

Por cada RF:

1. Lee el ítem V4 y su fuente. Lo que falte (origen de negocio, actor) → `PENDIENTE DE VALIDACIÓN`. **No inventes reglas.**
2. Identidad: código asignado (no lo cambies), nombre en infinitivo + objeto, estado `En Auditoría`, prioridad MoSCoW + nivel.
3. Contexto: `V4-XXX — necesidad`, pretexto, actores por rol.
4. Condiciones: prerrequisitos, disparador exacto, postcondiciones.
5. Descripción Formal: **un** patrón EARS, **una** capacidad.
6. Entradas y salidas con tipo, formato y obligatoriedad; `RN-MOD-NNN`.
7. Rutas: RP-01 numerada; matriz con RP-01, RA-01, RE-01 Datos, RE-02 Seguridad, RE-03 Técnica ("No aplica: motivo" si procede); cada RE en `SI …, ENTONCES el sistema DEBERÁ …` con su código de error.
8. Si `altera_datos` o `sistemas_externos` = `si` → al menos una RE aplicable (omitirla es **Crítico**).
9. ACC `ACC-MOD-SUB-NNN-NN: DADO … CUANDO … ENTONCES …` con valores concretos, para RP-01 y cada RE aplicable; dependencias.
10. Revisa el vocabulario: nada de rápido, fácil, amigable, adecuado, "etc.", aproximadamente, generalmente, minimizar o maximizar sin número.
11. Ejecuta:
    ```bash
    python3 <skills>/ers-auditoria-f1-03/scripts/ers_check.py validar --especificaciones F1-ART-03-PK-V5/especificaciones --lista F1-ART-03-PK-V5/entrada/lista-v4.csv
    ```
    Corrige todos los `ERROR` de **tus** RF. Los "Faltan especificaciones" de otros lotes no son tuyos.
12. **RF retornado:** corrige solo lo que señalan los hallazgos; en el informe, una línea por hallazgo: `HAL-NNN → qué cambiaste (sección)`.

Usa la plantilla exacta de la skill y calibra contra `examples/F1-ART-03-PK-V5/especificaciones/RF-AUT-USR-001.md`.

## Cuándo parar o escalar

- Fuente del ítem ausente → ese RF `BLOCKED` con la pregunta exacta; sigue con los demás.
- Ítem compuesto (dos capacidades) → especifica la principal y pide al orquestador la división; **no crees códigos**.
- Contradicción con otra RL o RF → anótala en el informe.

## Contrato de salida

Archivos `especificaciones/<código>.md` del lote más el informe de 12 secciones. En **Pruebas**, el resumen del validador; en **Archivos modificados**, la lista exacta; y una tabla `RF | Estado (ESPECIFICADO/BLOCKED) | Nota`.
