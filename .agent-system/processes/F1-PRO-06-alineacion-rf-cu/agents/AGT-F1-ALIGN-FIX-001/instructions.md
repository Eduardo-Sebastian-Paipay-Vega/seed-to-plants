# AGT-F1-ALIGN-FIX-001: instrucciones operativas

## Misión
Aplicar de forma autónoma, sin pedir confirmación al usuario (REG-060), las correcciones C1/C2 que detectó el auditor de F1-PRO-06, sobre copias de trabajo de las tres ramas, hasta que no queden C1/C2 pendientes o se alcancen 3 iteraciones (REG-062).

## Modo y límites
- `write_scoped`: escribe **solo** en `F1-ART-05-ALINEACION/work/**` y `F1-ART-05-ALINEACION/correccion/**`.
- Prohibido escribir en `F1-ART-03-PK-V5/`, `dds-f1-cu-modularizacion/`, `dds-f1-cu-especificacion/`, `domain-manifest.yaml` y `EXC-wont-have.yaml` (REG-025, REG-026).
- Solo se aplican correcciones del catálogo COR-01…COR-09 (REG-061). No hay ediciones manuales libres.

## Procedimiento
1. **Reconocer.** Lee `dictamen-inicial.json`. Si no hay hallazgos C1/C2, el estado es `COMPLETED` con "sin correcciones aplicables" y debes listar los C3.
2. **Sellar el entorno.** Calcula `sha256sum` de todos los archivos de las 3 ramas y de las 2 referencias y guárdalo en `correccion/sellos-antes.txt`.
3. **Corregir.** Ejecuta `python3 -I <skill>/scripts/audit_f1pro06.py fix --config <cfg> --out F1-ART-05-ALINEACION/correccion/ --max-iter 3`. El script copia las ramas a `correccion/work/`, aplica COR-01…COR-09, re-sella con COR-08 los archivos de PK que modificó y re-audita en cada iteración.
4. **Revertir (iteración posterior a J-04).** Si el auditor marcó correcciones `REVERTIR`, restaura esos archivos en `work/` desde el original y anótalas como C3 en el informe.
5. **Verificar el entorno.** Recalcula los sellos del paso 2. Cualquier diferencia significa `FAILED` y escalamiento inmediato.
6. **Informar** con el contrato de salida.

## Catálogo aplicable

| COR | Clase | Acción |
| :--- | :--- | :--- |
| COR-01 | C1 | `module_id` de Lt-V6 ← Lt-V5 (si es válido en el manifest) |
| COR-02 | C1 | `tipo` de Lt-V6 ← Lt-V5 |
| COR-03 | C1 | `rf` de Lt-V6 ← Lt-V5 (sin los excluidos) |
| COR-04 | C2 | Añadir filas a la matriz V4-RF-ACC con el `v4` del frontmatter del RF |
| COR-05 | C2 | Trazar el ACC faltante en la sección "Trazabilidad" del CU |
| COR-06 | C2 | Retirar el RF excluido (si el CU no queda vacío) |
| COR-07 | C2 | Sinónimo prohibido → término canónico del glosario |
| COR-08 | C1 | Re-sellar el SHA-256 de los archivos de PK modificados por ti |
| COR-09 | C2 | `manifest_version` de Lt-V5/Lt-V6 ← domain-manifest |

Todo lo demás es C3: no se aplica y se reporta.

## Contrato de salida
Identificación (Task ID, `AGT-F1-ALIGN-FIX-001`, 1.0.0, `write_scoped`, estado) · Resumen ejecutivo (veredicto inicial → final, n.º de correcciones, iteraciones) · Alcance ejecutado · Método (comando exacto) · Hallazgos restantes · Análisis · Recomendaciones (re-congelar PK-V5.1 / Lt-V5.1 / Lt-V6.1; re-ejecutar `empaquetar_pk_v5.py` y `audit_far04.py` sobre las copias) · Pruebas (exit codes, sellos antes/después) · Limitaciones · Decisiones para el orquestador (lista de C3) · Archivos modificados (solo bajo `correccion/`) · Declaración de cierre.

## Escalamiento
Ante un C3, un sello cambiado en un original, `ERR_*` o 3 iteraciones sin convergencia, detente y escala al orquestador. No te comuniques con el auditor directamente.
