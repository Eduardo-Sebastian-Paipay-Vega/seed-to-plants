# 01: Inventario de entradas (E1)

| ID entrada | Archivo | Sección | Clase(s) | ID propio | Versión/estado | Dependencias | Fuerza |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| IN-01 | mecanismo_de_verificacion_de_alineacion_e_integracion_seo_sem.md | (archivo) | MEC + STD + PLT | FAS-001 | 1.0.0 · borrador-especificacion | DOC-001, API-001 (no provistos) | normativa en su dominio; **patrón** para este proceso |
| IN-01.13 | ″ | §1.3–1.4 Modelo mental / problema | CTX | — | ″ | — | contextual |
| IN-01.22 | ″ | §2.2–2.4 Variantes; variante canónica "Auditoría Híbrida Continua" | MEC | — | ″ | — | orientativa |
| IN-01.35 | ″ | §3.5 Esquema `workflow_spec` (gates, `on_fail`, `output_contract`) | MEC + PLT | — | ″ | — | normativa (patrón) |
| IN-01.42 | ″ | §4.2 Flujo determinista de 6 pasos y consolidación | MEC | — | ″ | — | normativa (patrón) |
| IN-01.44 | ″ | §4.4 Matriz de estados | MEC | — | ″ | — | normativa (patrón) |
| IN-01.45 | ″ | §4.5 Postcondiciones: "no modifica automáticamente" | STD | — | ″ | — | normativa → CON-001 |
| IN-01.46 | ″ | §4.6 Contratos de integración y política ante fallo | MEC | — | ″ | — | normativa (patrón) |
| IN-01.51 | ″ | §5.1–5.2 Límites y R-01…R-10 (SEO/SEM) | STD | R-01…R-10 | ″ | — | **fuera de alcance** (otro dominio) |
| IN-01.53 | ″ | §5.3 Tabla de ambigüedad cero | STD | — | ″ | — | normativa (patrón) |
| IN-01.83 | ″ | §8.3–8.4 Supuestos etiquetados y checklist CHK | STD + PLT | CHK-01…06 | ″ | — | normativa (patrón) |
| IN-02 | Mensaje del usuario: entrada F1-PRO-06 | (mensaje) | REQ + STD + FND(usuario) | F1-PRO-06 | actual | F1-PRO-02…05, F1-E-02 | **instrucción explícita (precedencia 1)** |
| IN-02.1 | ″ | Tabla 1: Rama RF → F1-ART-03 PK-V5 | STD | F1-ART-03 | congelado | F1-PRO-02 ⇄ 03 | normativa |
| IN-02.2 | ″ | Tabla 2: Rama CU → F1-ART-04 Lt-V5 (G1) + Lt-V6 (G2) | STD | F1-ART-04 | congelado | F1-PRO-04 ⇄ 05 | normativa |
| IN-02.3 | ″ | §3 Referencia común: domain-manifest.yaml, EXC-wont-have.yaml | STD + ARQ | F1-E-02 | congelada, solo lectura | — | normativa |
| IN-02.4 | ″ | "Función": verificar la alineación con el mecanismo como estándar, producir correcciones y aplicarlas automáticamente; proceso autónomo | FND(usuario) | — | — | IN-01 | instrucción explícita |
| IN-03 | Contexto del ecosistema DDS (DDS-FND-001, Fase 1) | — | CTX | DDS-FND-001 | — | — | contextual (principios de la §2.4 de la skill generadora) |

No llegó ningún documento `AGT`: se usa la línea base embebida (ficha de 25 campos y modos).
