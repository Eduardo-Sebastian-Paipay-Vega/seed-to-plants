#!/usr/bin/env python3
"""Genera un caso de prueba sintetico de F1-PRO-06 con defectos sembrados (COR-01..COR-09).
Uso: python3 -I make_fixture.py <dir_destino>   -> crea <dir>/f1pro06.config.yaml y las ramas."""
import hashlib, json, sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
pk, mod, spec = root / "F1-ART-03-PK-V5", root / "dds-f1-cu-modularizacion", root / "dds-f1-cu-especificacion"
for d in (pk / "especificaciones", pk / "trazabilidad", pk / "auditoria", pk / "_estado", mod, spec):
    d.mkdir(parents=True, exist_ok=True)

def rf(rid, accs, v4):
    secs = ["Identidad", "Requisito EARS", "Rutas", "Criterios de aceptacion", "Restricciones", "Trazabilidad"]
    body = f"## {secs[0]}\n{rid}\n## {secs[1]}\nCUANDO el estudiante solicita matricula, el sistema DEBE registrarla.\n"
    body += f"## {secs[2]}\nRP-01 RA-01 RE-01 RE-02 RE-03\n## {secs[3]}\n"
    body += "".join(f"- {a}: DADO un estudiante, CUANDO confirma, ENTONCES queda registrado.\n" for a in accs)
    body += f"## {secs[4]}\nNinguna.\n## {secs[5]}\nV4: {v4}\n"
    (pk / "especificaciones" / f"{rid}.md").write_text(
        f"---\nid: {rid}\nestado: vigente\nv4: [{v4}]\n---\n" + body, encoding="utf-8")

rf("RF-ACA-MAT-001", ["ACC-RF-ACA-MAT-001-01", "ACC-RF-ACA-MAT-001-02"], "V4-001")
rf("RF-ACA-MAT-002", ["ACC-RF-ACA-MAT-002-01"], "V4-002")
rf("RF-ACA-NOT-003", ["ACC-RF-ACA-NOT-003-01"], "V4-003")

# Defecto COR-04: falta la fila ACC-RF-ACA-MAT-001-02
(pk / "trazabilidad" / "matriz-v4-rf-acc.csv").write_text(
    "v4_id,rf_id,acc_id\nV4-001,RF-ACA-MAT-001,ACC-RF-ACA-MAT-001-01\n"
    "V4-002,RF-ACA-MAT-002,ACC-RF-ACA-MAT-002-01\nV4-003,RF-ACA-NOT-003,ACC-RF-ACA-NOT-003-01\n", encoding="utf-8")
(pk / "auditoria" / "DICTAMEN-F1-03.md").write_text("# Dictamen F1-03\n**Dictamen:** APROBADO\n", encoding="utf-8")
(pk / "auditoria" / "metricas.json").write_text(json.dumps(
    {"IC_V4": 1.0, "ICE": 1.0, "TAL": 1.0, "ICRE": 1.0, "IV": 1.0, "DDE": 0.0}), encoding="utf-8")
(pk / "auditoria" / "metricas.md").write_text("# Metricas\n", encoding="utf-8")
(pk / "auditoria" / "hallazgos.csv").write_text("id,estado,documento_escalamiento\nH-01,CERRADO,\n", encoding="utf-8")
(pk / "auditoria" / "validacion-estructural.md").write_text("# Validacion\nOK\n", encoding="utf-8")
(pk / "_estado" / "cola.csv").write_text("id,estado\nRF-ACA-MAT-001,TERMINADO\nRF-ACA-MAT-002,TERMINADO\n"
                                         "RF-ACA-NOT-003,TERMINADO\n", encoding="utf-8")
(pk / "00_INDICE_PK_V5.md").write_text("# Indice PK-V5\n", encoding="utf-8")
files = [p for p in pk.rglob("*.md") if p.name != "00_INDICE_PK_V5.md"] + [pk / "trazabilidad/matriz-v4-rf-acc.csv"]
man = "domain_manifest_version: '1.2.0'\nfiles:\n" + "".join(
    f"  - path: {p.relative_to(pk).as_posix()}\n    sha256: {hashlib.sha256(p.read_bytes()).hexdigest()}\n" for p in files)
(pk / "manifest-pk-v5.yaml").write_text(man, encoding="utf-8")

# Referencias comunes
(root / "domain-manifest.yaml").write_text(
    "manifest_version: '1.2.0'\nmodules:\n  - module_id: academico\n    db_schema: academico\n"
    "  - module_id: notas\n    db_schema: notas\nubiquitous_glossary:\n  estudiante:\n    definicion: persona matriculada\n"
    "    prohibidos: [alumno]\n", encoding="utf-8")
(root / "EXC-wont-have.yaml").write_text("excluded:\n  - rf_id: RF-ACA-MAT-099\n", encoding="utf-8")

# Lt-V5: defecto COR-09 (manifest_version) y COR-06 (RF excluido colado)
(mod / "diccionario-cu.yaml").write_text(
    "manifest_version: '1.1.0'\ncasos_uso:\n"
    "  - {cu_id: CU-ACA-001, module_id: academico, tipo: command, rf: [RF-ACA-MAT-001, RF-ACA-MAT-002]}\n"
    "  - {cu_id: CU-NOT-002, module_id: notas, tipo: query, rf: [RF-ACA-NOT-003, RF-ACA-MAT-099]}\n", encoding="utf-8")
(mod / "modulos.md").write_text("# Modulos\n```mermaid\nflowchart LR\n  academico --> CU-ACA-001\n```\n"
                                "```mermaid\nflowchart LR\n  notas --> CU-NOT-002\n```\n", encoding="utf-8")
(root / "far04.json").write_text(json.dumps({"exit_code": 0}), encoding="utf-8")

def cu(cid, fm, accs, extra=""):
    body = ""
    for i in range(1, 21):
        title = "Trazabilidad" if i == 19 else f"Seccion {i}"
        body += f"## {title}\n"
        if i == 19:
            body += "".join(f"- {a}\n" for a in accs)
        if i == 20:
            body += "".join(f"- [x] CHK-S{j:02d}\n" for j in range(1, 17))
        if i == 5:
            body += extra
    (spec / f"{cid}.md").write_text("---\n" + fm + "---\n" + body, encoding="utf-8")

# Defectos COR-01 (module_id), COR-05 (ACC sin trazar), COR-07 (sinonimo prohibido)
cu("CU-ACA-001", "cu_id: CU-ACA-001\nmodule_id: academia\ntipo: command\nrf: [RF-ACA-MAT-001, RF-ACA-MAT-002]\n"
   "manifest_version: '1.2.0'\n", ["ACC-RF-ACA-MAT-001-01", "ACC-RF-ACA-MAT-001-02"], "El alumno confirma.\n")
# Defectos COR-02 (tipo) y COR-03 (lista RF)
cu("CU-NOT-002", "cu_id: CU-NOT-002\nmodule_id: notas\ntipo: command\nrf: [RF-ACA-NOT-003, RF-ACA-MAT-002]\n",
   ["ACC-RF-ACA-NOT-003-01"])

(root / "f1pro06.config.yaml").write_text(
    "rf_pk: F1-ART-03-PK-V5\ncu_mod: dds-f1-cu-modularizacion\ncu_spec: dds-f1-cu-especificacion\n"
    "domain_manifest: domain-manifest.yaml\nexc: EXC-wont-have.yaml\nfar04:\n  report: far04.json\n", encoding="utf-8")
print(root / "f1pro06.config.yaml")
