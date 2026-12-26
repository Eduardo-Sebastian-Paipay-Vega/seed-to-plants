# Plantillas Obligatorias — `PK - V.4` (`/f0-auditoria-necesidades-pk-v4`)

## 1. `decisiones-agregacion.csv`

```csv
item_id,origen,tipo,rol_origen,descripcion,ventajas,desventajas,impacto,esfuerzo,riesgo,chequeo_exc,veredicto,destino_pk_v4,justificacion
PROP-001,POV-ROL-001,propuesta,ROL-OPERADOR-CAJA,"Cuadre parcial en vivo","Evita desbalances al cierre","Pequeña carga extra en consultas",alto,bajo,bajo,limpio,incorporar_v4,RF-CAJ-008,"Alto valor operativo y bajo costo"
NEC-004,POV-ROL-002,brecha,ROL-SUPERVISOR,"Exportar reporte en 1 clic","Ahorra 15 min/dia","Ninguna critica",medio,bajo,bajo,limpio,ajustar_existente,CU-REP-001,"Refinar CA existente sin crear RF nuevo"
```

Veredictos válidos: `incorporar_v4` · `ajustar_existente` · `diferir_backlog` · `descartar`.

## 2. `conflictos-resueltos.yaml` (`Bucle R3`)

```yaml
version: "4.0"
gate_g3: "G3_APROBADO" # G3_PENDIENTE | G3_APROBADO
conflictos:
  - conf_id: CONF-001
    roles: ["ROL-OPERADOR-CAJA", "ROL-SUPERVISOR-FINANZAS"]
    severidad: alta
    mecanismo_resolucion: particion # endurecimiento | particion | compensacion
    decision: "Anulacion < umbral en 1 clic; >= umbral exige aprobacion previa."
    artefactos_afectados: ["RN-CAJ-004", "RL-rbac-matriz.csv"]
    estado: resuelto # resuelto | riesgo_aceptado_adr
```

## 3. `pk-v4-delta.yaml`

```yaml
version: "4.0"
base_inmutable: "PK_V3_CONGELADO"
pov_origen: "F0SUB06_APROBADO"
nuevos_items: []        # RF / RNF / CU / RN nuevos con veredicto incorporar_v4
ajustados_items: []     # IDs existentes modificados (ajustar_existente)
rbac_ajustes: []        # Altas/bajas en RL-rbac-matriz.csv
diferidos_backlog: []   # diferir_backlog
descartados: []         # descartar (incluye colision_exc)
```
