# `DOC-001-stakeholders` — Proceso Modular (`8 + 5 + 1`)

Implementación modular de **DOC-001: Mecanismo de Verificación, Parametrización y Cálculo de Stakeholders y Beneficiarios** (*Registro Estandarizado Verificable: PMBOK + ISO/IEC/IEEE 29148 + AA1000SES*), vinculada a **`Fase 0.1` (`F0-PRO-16`)**.

```mermaid
flowchart TD
    ORQ["AG-00 Orquestador recibe DOC-001<br/>y carga MANIFEST.yaml"] --> AG1["AG-01 Identificación (candidato)"]
    AG1 --> AG2["AG-02 Verificación"]
    AG2 --> EV{"¿Evidencias válidas?"}
    EV -->|"No"| PEND["Solicitar info pendiente<br/>(mantener en candidato)"]
    PEND --> AG2
    EV -->|"Sí (verificado)"| AG3["AG-03 Parametrización (1..5 + Mendelow)"]
    AG3 --> AG4["AG-04 Cálculo y Deduplicación"]
    AG4 --> AG5["AG-05 Auditoría (CHK-01..05)"]
    AG5 --> OK{"¿Cumple criterios?"}
    OK -->|"No"| DEV["Registrar desviaciones"]
    DEV --> AG3
    OK -->|"Sí"| OUT["Generar entregables<br/>(Registro Maestro + Fichas + Informe)"]
    OUT --> FIN["Validación y aprobación final"]
```

- **Entry-point skill:** [`.claude/skills/f0-stakeholders-doc001/SKILL.md`](../../../.claude/skills/f0-stakeholders-doc001/SKILL.md)
- **Manifiesto:** [`MANIFEST.yaml`](MANIFEST.yaml)
- **Contratos compartidos:** [`contracts/`](contracts/) (`enums`, `formulas`, `error-codes`, `validation-rules`, `schemas`)
- **8 Skills (`SK-01..SK-08`):** [`skills/`](skills/)
- **5 Agentes especialistas (`AG-01..AG-05`) + Orquestador:** [`agents/`](agents/) · [`orchestrator/`](orchestrator/)
- **Plantillas:** [`templates/`](templates/)
