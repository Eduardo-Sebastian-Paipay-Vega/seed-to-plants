# Ecosistema DDS — Fase 2 First Go (planificación + implementación W0…W4 + auditor en bucle)

Generado con `dds-creador-skills-subagentes` (DDS-GEN-001) a partir de FAS-002, FAS-003, SOP-MOD-001 v2, DDS-POLY-001 y el contrato de entrada `F1-GATE-EXIT`.

## Qué hay
```text
00_INFORME_GENERACION.md            Resumen, decisiones, supuestos, verificación y dictamen
01_INVENTARIO_ENTRADAS.md           Documentos procesados
02_REGISTRO_NORMATIVO.md            121 reglas atómicas (REG), contradicciones, ambigüedades, supuestos
03_MAPA_CAPACIDADES_Y_DECISIONES.md Necesidades, capacidades y decisión skill/subagente (puntuación S/A)
04_MATRIZ_TRAZABILIDAD.md           REG → artefacto y V-01…V-12
catalog/registry.yaml               Registro de skills, subagentes y herramientas
orchestrator/ORQUESTADOR.md         Punto de entrada (también instalable como skill)
skills/f2-*/SKILL.md                16 skills
agents/AGT-F2-*/                    10 subagentes (agent.yaml portable + instructions.md)
adapters/claude-code/agents/*.md    Adaptadores de los 10 subagentes para Claude Code
tools/dds-f2-plan-lint/             Validador determinista en Go (handoff, dag, lint) con pruebas
tools/reference/tests_arch/         tests/arch de referencia (Go, solo stdlib)
```

## Cómo usarlo en Claude Code (en tu PC)
1. Copia `skills/*` y `orchestrator/ORQUESTADOR.md` (como `skills/f2-first-go-orquestador/SKILL.md`) a `.claude/skills/` del repositorio destino.
2. Copia `adapters/claude-code/agents/*.md` a `.claude/agents/`.
3. Copia `tools/` a `.dds/tools/` y compila: `cd .dds/tools/dds-f2-plan-lint && go mod tidy && go build -o dds-f2-plan-lint .`
4. Asegúrate de tener `dds-f1-sub03/handoff-first-go.yaml`, `dds-f1-sub03/00_INDICE_SUB03.md`, F1-ART-05 y F1-ART-06 en el repositorio.
5. Pide: *"Ejecuta la Fase 2 First Go con el orquestador f2-first-go-orquestador"*. El flujo empieza por el validador de handoff y no avanza de ola sin el `PASS` del auditor final.

## Orden del flujo
`HANDOFF` → `AUD-HO` → `PLAN` → aprobación → `AUD-PLAN` → `W0` → `AUD-W0` → `W1` → `AUD-W1` → `W2` → `AUD-W2` → `W3` → `AUD-W3` → `W4` → `AUD-W4` → `AUD-FINAL`.
