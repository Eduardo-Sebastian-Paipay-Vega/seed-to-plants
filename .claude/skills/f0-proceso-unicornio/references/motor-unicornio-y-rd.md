# Motor Unicornio (`F8`) y Mapeo `RD-01..RD-10` (`/f0-proceso-unicornio`)

## 1. Las 6 Categorías de Oportunidades (Generación Controlada)
1. **Automatización:** eliminar tareas repetitivas y trabajo manual.
2. **Inteligencia:** predicciones, recomendaciones, anomalías y asistencia contextual.
3. **Anticipación:** alertas tempranas e indicadores preventivos antes de que ocurra el problema.
4. **Integración:** conectar servicios, APIs y fuentes externas.
5. **Colaboración:** aprobaciones, seguimiento, comunicación y responsabilidades compartidas.
6. **Adaptabilidad:** configuración, módulos extensibles y evolución futura.

*(Combo recomendado de técnicas: **`JTBD + Event Storming + Benchmarking + Kano`**.)*

## 2. Plantilla `matriz-cobertura.csv`

```csv
id_item,origen,descripcion,en_pk_v3,en_pov_rl,en_pk_v4,estado_cobertura,evidencia_ref,observacion
COV-001,POV-ROL-001,"Cuadre parcial de turno",no,si,si,cubierta,EV-USU-004,"Incorporado en V.4"
```
Valores `estado_cobertura`: `cubierta | parcial | ausente | duplicada | contradictoria`.

## 3. Plantilla `evaluacion-propuestas.csv` (12 criterios + pregunta crítica + 7 decisiones)

```csv
prop_id,categoria_oportunidad,necesidad_real,valor_funcional,valor_operativo,ventajas,desventajas,impacto_tecnico,compatibilidad,complejidad,riesgo,mantenimiento,prioridad,evidencia,si_no_incorporamos,clase,decision,justificacion
UNI-001,Anticipación,"Quiebre stock","Alerta stock min","Evita ventas caidas","Menos pérdidas","Configurar umbral","Bajo","OK","Baja","Bajo","Bajo","Alta","EV-USU-002","Continúan quiebres diarios",DIFFERENTIATOR,INCORPORAR,"Alto ROI, bajo riesgo"
```
- **Clases:** `CORE | EXPECTED | DIFFERENTIATOR | INNOVATION | FUTURE | REJECTED`
- **Decisiones:** `INCORPORAR | AJUSTAR | FUSIONAR | SUSTITUIR | DIFERIR | DESCARTAR | PENDIENTE_EVIDENCIA`

## 4. Mapeo `RD-01..RD-10` (Cero Duplicidad en Seed to Plants)

| ID | Módulo conceptual `RD` | Skill real en este repositorio |
| :---: | :--- | :--- |
| `RD-01` | `project-discovery` | `/f0-inicial` |
| `RD-02` | `problem-research` | `/f0-inicial` + `AGT-F0-USUARIOS` |
| `RD-03` | `stakeholder-analysis` | `/f0-stakeholders-doc001` (`DOC-001`) |
| `RD-04` | `requirements-engineering` | `/f0-unificacion-req-v1` + `/dds-dag-bootstrap` |
| `RD-05` | `process-discovery` | `/f0-pov-roles` (`FAS-006`) |
| `RD-06` | `market-benchmarking` | `/f0-benchmark-req-v2` (`ART-BMK-RF-001`) |
| `RD-07` | `feature-innovation` | **`/f0-proceso-unicornio` (`F8`)** |
| `RD-08` | `requirements-prioritization` | `/f0-auditoria-necesidades-pk-v4` + `/f0-proceso-unicornio` |
| `RD-09` | `requirements-validation` | `/f0-normalizacion-pk-v3` + `validate-*.mjs` |
| `RD-10` | `traceability-management` | `/f0-auditoria-necesidades-pk-v4` + `/diagram-reviewer` |
