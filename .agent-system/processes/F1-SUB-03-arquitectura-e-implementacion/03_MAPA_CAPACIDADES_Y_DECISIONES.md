# 03 · Mapa de capacidades y decisiones (Fases P1–P3)

## 1. Meta del ecosistema

Transformar, sin intervención humana y con trazabilidad 1:1, los paquetes congelados de `F1-SUB-02` (N RF + M CU) en tres entregables encadenados y auditados:

1. `F1-E-13` (`F1-ART-06-GO-FIRST/`): N + M propuestas Go-First con decisión de lenguaje **por componente** (REG-110).
2. `F1-E-14` (`F1-ART-07-PLAN-IMPLEMENTACION/`): N + M blueprints de implementación y desafíos, plan por módulo/submódulo y artefactos DDS adicionales (REG-112).
3. `F1-ART-08-ARQUITECTURA/`: arquitectura actual (monolito modular hexagonal L2 en Go, binario único), futura (L3 + satélites POLI) y por parte.

## 2. Necesidades

| NEC | Necesidad | Origen | Quién la requiere |
| :--- | :--- | :--- | :--- |
| NEC-01 | Arrancar solo con fuentes válidas e inmutables (V5 o V5.1) y conocer N, M y módulos. | REG-001..013 | Orquestador |
| NEC-02 | Aplicar FAS-002 igual en todos los procesos. | REG-020..055 | Generadores y auditor |
| NEC-03 | Decidir lenguaje por componente con Go por defecto y ADR para satélites. | REG-060..072, 082, 089, 110 | F1-PRO-07, 08, 09 |
| NEC-04 | Producir N + M propuestas Go-First y su catálogo. | REG-080..087, 104 | F1-PRO-08 (consumidor) |
| NEC-05 | Bajar cada propuesta a blueprint, desafíos y plan modular con DAG. | REG-090..096, 112 | F1-PRO-09 |
| NEC-06 | Consolidar arquitectura actual, futura y por parte coherentes. | REG-097..103, 106, 114 | DDS-Fase2 |
| NEC-07 | Decidir candidatos y mecánica de extracción a L3. | REG-054, 099 | F1-PRO-08, 09 |
| NEC-08 | Verificar cada gate de forma independiente al autor. | REG-088, 096, 103 | Orquestador |
| NEC-09 | Comprobaciones deterministas repetibles (cobertura, IDs, DAG, YAML = JSON, SQL cruzado). | REG-009..011, 033, 040, 087 | Auditor y orquestador |
| NEC-10 | Coordinar la secuencia, lotes, propietarios de archivos e integración. | REG-107, REG-120 | Ecosistema |

## 3. Capacidades

| CAP | Nombre | NEC | Reglas | Entradas | Salidas | Naturaleza | Escritura | Indep. | Contexto | Frecuencia | Riesgo |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CAP-01 | Resolver y validar entradas F1-SUB-02 | NEC-01 | 001–013 | Raíz de entradas | `_control/entradas-resueltas.json` | operación atómica | `_control/` | Sí | bajo | 1 por corrida | alto |
| CAP-02 | Aplicar estándar FAS-002 | NEC-02 | 020–055 | Diseño en curso | Criterios y CHK aplicados | conocimiento normativo | No | — | medio | recurrente | alto |
| CAP-03 | Decidir lenguaje por componente y redactar ADR-SAT | NEC-03 | 060–072, 082, 089, 110 | RF/CU | Decisión + `ADR-SAT-NNN.md` | diseño (juicio) | vía quien la carga | — | bajo | recurrente | medio |
| CAP-04 | Generar propuestas Go-First y catálogo | NEC-04 | 080–087, 104, 105, 110 | PK, Lt-V5, Lt-V6, manifest | `F1-ART-06/**` | diseño | `F1-ART-06/` | Sí (por lote) | alto | 1 + N/10 lotes | medio |
| CAP-05 | Generar blueprints, desafíos y plan modular | NEC-05 | 090–096, 112, 020–053 | `F1-ART-06`, PK, Lt-V6 | `F1-ART-07/**` | diseño | `F1-ART-07/` | Sí (por lote) | alto | 1 + lotes | medio |
| CAP-06 | Consolidar arquitectura actual, futura y por parte | NEC-06 | 097–106, 114, 020–055 | `F1-ART-06`, `F1-ART-07` | `F1-ART-08/**` | diseño | `F1-ART-08/` | Sí | alto | 1 | medio |
| CAP-07 | Decidir candidatos y plan de extracción L3 | NEC-07 | 054, 099 | Desafíos y plan modular | Ficha de extracción por módulo | diseño (juicio) | vía quien la carga | — | bajo | por módulo | medio |
| CAP-08 | Auditar gates G-07/G-08/G-09 | NEC-08 | 088, 096, 103 + estándar | Artefacto del gate + informe HER-01 | Reporte de gate (hallazgos P0–P3) | verificación | No | Sí | alto | 3 por corrida | alto |
| CAP-09 | Comprobaciones deterministas | NEC-09 | 009–011, 013, 025–034, 040–043, 087–089, 101–105 | Rutas | JSON de checks | operación atómica | Solo `--salida` | Sí | bajo | 4 por corrida | bajo |
| CAP-10 | Convenciones del proceso (IDs, rutas, nombres, inmutabilidad, trazabilidad) | NEC-01, NEC-10 | 001–013, 104, 105, 107, 120 | — | Reglas compartidas | conocimiento normativo | No | — | bajo | recurrente | alto |
| CAP-11 | Orquestar, asignar lotes y propietarios, persistir reportes, decidir retornos | NEC-10 | 107, 120 | Todo | Matriz de delegación, `auditoria/*.md`, dictámenes | coordinación | `_control/`, `*/auditoria/` | No | medio | continua | alto |

## 4. Decisiones (P3)

Puntuación S/A según DDS-GEN-001 §3 P3.

| DEC | CAP | Filtro | S | A | Decisión | Artefacto |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| DEC-01 | CAP-01 | F2 | — | — | Herramienta | `f1sub03_check.py entradas` (HER-01) dentro de la skill de contrato |
| DEC-02 | CAP-02 | — | 5 (reutilizable 2 + normativo 2 + recurrente 1) | 0 | Skill | `fas002-estandar-monolito-hexagonal-go` |
| DEC-03 | CAP-03 | — | 5 | 0 | Skill de decisión (salida ADR) | `decision-lenguaje-go-first` |
| DEC-04 | CAP-04 | — | 4 (procedimiento 2 + normativo 2) | 5 (paralelo 2 + contexto 2 + entregable 1) | Subagente + Skill | `AGT-F1-GOFIRST-GEN-001` (`write_scoped`) + `f1-pro07-propuesta-go-first` |
| DEC-05 | CAP-05 | — | 4 | 5 | Subagente + Skill | `AGT-F1-IMPLAN-GEN-001` (`write_scoped`) + `f1-pro08-plan-implementacion` |
| DEC-06 | CAP-06 | — | 4 | 4 (contexto 2 + riesgo 1 + entregable 1) | Subagente + Skill | `AGT-F1-ARQ-GEN-001` (`write_scoped`) + `f1-pro09-arquitectura` |
| DEC-07 | CAP-07 | — | 4 (dos procesos lo usan 2 + normativo 2) | 0 | Skill de decisión | `decision-extraccion-microservicio` |
| DEC-08 | CAP-08 | — | 1 | 7 (paralelo 2 + contexto 2 + independencia 2 + entregable 1) | Subagente `review_only` (un solo auditor parametrizado por gate) | `AGT-F1-SUB03-AUDIT-001` |
| DEC-09 | CAP-09 | F2 | — | — | Herramienta | `f1sub03_check.py g07|g08|g09` (HER-01) |
| DEC-10 | CAP-10 | — | 5 | 0 | Skill de estándar del proceso | `f1-sub03-contrato-y-trazabilidad` |
| DEC-11 | CAP-11 | F1 | — | — | Orquestador | `orchestrator/ORQUESTADOR.md` |

**Validación situacional (paso 3):** DEC-08 usa **un** auditor para los tres gates porque la misión (auditoría independiente de un entregable de F1-SUB-03 con checklist y HER-01) es la misma y los checklists viven en la skill de cada proceso; tres auditores duplicarían reglas (V-03). DEC-04..06 cumplen REG-113 (una skill y un subagente por proceso).

## 5. Diagrama del ecosistema

```mermaid
flowchart TB
    ORQ["ORQUESTADOR<br/>(no delegable)"]
    HER["HER-01 f1sub03_check.py<br/>entradas · g07 · g08 · g09"]
    subgraph SKL["Skills compartidas"]
      S1["fas002-estandar-monolito-hexagonal-go"]
      S2["decision-lenguaje-go-first"]
      S3["decision-extraccion-microservicio"]
      S4["f1-sub03-contrato-y-trazabilidad"]
    end
    subgraph P7["F1-PRO-07"]
      K7["f1-pro07-propuesta-go-first"]
      A7["AGT-F1-GOFIRST-GEN-001<br/>write_scoped"]
    end
    subgraph P8["F1-PRO-08"]
      K8["f1-pro08-plan-implementacion"]
      A8["AGT-F1-IMPLAN-GEN-001<br/>write_scoped"]
    end
    subgraph P9["F1-PRO-09"]
      K9["f1-pro09-arquitectura"]
      A9["AGT-F1-ARQ-GEN-001<br/>write_scoped"]
    end
    AUD["AGT-F1-SUB03-AUDIT-001<br/>review_only (G-07, G-08, G-09)"]
    ORQ --> HER
    ORQ --> A7 --> AUD
    ORQ --> A8 --> AUD
    ORQ --> A9 --> AUD
    A7 -.usa.-> K7 & S1 & S2 & S4
    A8 -.usa.-> K8 & S1 & S2 & S3 & S4
    A9 -.usa.-> K9 & S1 & S2 & S3 & S4
    AUD -.usa.-> K7 & K8 & K9 & S1 & S4 & HER
    S4 --- HER
```

## 6. Dependencias entre artefactos (DAG)

`fas002-estandar…`, `decision-lenguaje…`, `decision-extraccion…`, `f1-sub03-contrato…` (sin dependencias) → `f1-pro07…` → `f1-pro08…` (consume la salida de 07) → `f1-pro09…` (consume 07 y 08). Agentes: cada generador depende de su skill; el auditor depende de las tres skills de proceso. Sin ciclos.
