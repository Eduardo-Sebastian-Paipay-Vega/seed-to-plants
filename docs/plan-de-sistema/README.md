# 📋 PLAN DE SISTEMA — **Flujo BSEG** (`Fase 0` + `Fase 1` + `Fase 2`)

> Sección de planificación del toolkit **Seed to Plants** para el **Flujo BSEG** *(descubrimiento y dominio `Fase 0` → preparación de ejecución, arquitectura `FAS-002` `L2_EXTRACTION_READY` y `Go-First` `Fase 1` → ejecución e implementación backend `First Go` `Fase 2`)*.  
> *Nota:* los nombres de archivo (`fase-0*.md`, `fase-1*.md`, `fase-2*.md`) se conservan para no romper enlaces ni validadores.

## 🗂️ Fases

| Fase | Documento | Estado | Descripción |
| :---: | :--- | :---: | :--- |
| **Fase 0** | [fase-0.md](fase-0.md) | ✅ Cerrada (75/75) | Pipeline completo `Fase 0.0` + `Fase 0.1` (`12` skills de Fase 0 + `2` meta-skills + `4` subagentes de evidencia + `2` paquetes modulares `DOC-002` y `F0-SUB-06` + `4` validadores ejecutables) · [fase-0.drawio.json](fase-0.drawio.json) · [fase-0-etiquetas.md](fase-0-etiquetas.md) · **[AUDITORIA_COMPLETA_FASE_0.md](AUDITORIA_COMPLETA_FASE_0.md)** · [TECH_DEBT_FASE_0.md](TECH_DEBT_FASE_0.md). |
| **Fase 1** | [fase-1.md](fase-1.md) | ✅ Completa (`21/21` DDS) | Flujo completo **`Go-First` + `FAS-002` `L2_EXTRACTION_READY`** (`F1-INI-01` → `F1-PRO-01` → `F1-SUB-02` `[RF ∥ CU → F1-PRO-06]` → `F1-SUB-03` `[07 → 08 → 09]` → `F1-GATE-EXIT`) · **`34` nodos · `36` aristas · `0` hallazgos** · [fase-1.drawio.json](fase-1.drawio.json) · [fase-1-etiquetas.md](fase-1-etiquetas.md). |
| **Fase 2** | [fase-2.md](fase-2.md) | ✅ Completa (`27/27` DDS) | Ecosistema completo **`First Go`** (`1` orquestador `/f2-first-go-orquestador` + `26` skills `f2-*` en `100/100` incluidas las `5` olas `FAS-003-W0..W4`, las `5` compuertas auditoras `V1..V5` y recalibración aislada `MVP`/`FULL` `/f2-recalibrar-mvp` + `17` subagentes `AGT-F2-*` + `6` herramientas deterministas) · **`18` nodos · `26` aristas · `0` hallazgos** · [fase-2.drawio.json](fase-2.drawio.json) · [fase-2-etiquetas.md](fase-2-etiquetas.md). |
| **Regla Arch** | [regla-arquitectura-fas-002.md](regla-arquitectura-fas-002.md) | 🔒 Obligatoria | **`FAS-002`** — Monolito Modular Hexagonal con Contratos Explícitos (Nivel 2 Extraction-Ready en Go) + `FAS-002-INJ` + `R-DOC-FAS002` + `validate-fas002.mjs`. |
| **Regla Plan** | [regla-planeacion-fas-001-plan-inj.md](regla-planeacion-fas-001-plan-inj.md) | 🔒 Obligatoria | **`FAS-001-PLAN-INJ`** — Blindaje *fail-closed* de `F1-SUB-01` (solo planificación/información `R-PLAN-ONLY`, `F1-GATE-00`, `domain-manifest.yaml`, bucles máx. 2 ciclos, `F1-GATE-EXIT` → `READY_FOR_PHASE_2`). |
| **Regla Vibe** | [regla-vibecoding-ejecucion-f2.md](regla-vibecoding-ejecucion-f2.md) | 🔒 Obligatoria | **`FAS-004-VIBE`** — Vibecoding Gobernado en `Fase 2` (`Go` núcleo `R-VIBE-GO-01..10` + `Python` satélite `ADR-SAT` `R-VIBE-PY-01..10`) con auditores dedicados `f2-vibe-go-auditor` y `f2-vibe-python-auditor`. |

---

## 📌 Referencias del Repositorio

* [README principal](../../README.md)
* [Mapa Maestro de Capas y Submódulos](../MAPA_CAPAS_Y_SUBMODULOS.md)
* [Arquitectura y Flujo de Skills](../ARQUITECTURA_Y_FLUJO_SKILLS.md)
* [Jerarquía máquina (`skills-hierarchy.json`)](../../skills-hierarchy.json)
