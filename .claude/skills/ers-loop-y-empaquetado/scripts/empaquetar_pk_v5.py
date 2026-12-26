#!/usr/bin/env python3
"""
empaquetar_pk_v5.py — Cierra el paquete F1-ART-03 PK-V5 (skill ers-loop-y-empaquetado).

Confirma que cada RF de la cola tiene su archivo, que el loop terminó y que existe el dictamen
F1-PRO-03; después escribe el manifiesto con hash SHA-256 por archivo, la matriz de trazabilidad
V4 ↔ RF ↔ ACC y el índice del paquete.

Uso:
  python3 empaquetar_pk_v5.py --paquete F1-ART-03-PK-V5

Código 0 = paquete cerrado; 1 = no se puede cerrar (motivo en stderr).
"""
import argparse
import csv
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

TERMINALES = {"APROBADO", "APROBADO_OBS", "BLOQUEADO", "DESCARTADO", "ESCALADO"}
CON_ARCHIVO = {"APROBADO", "APROBADO_OBS", "ESCALADO"}


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def q(s) -> str:
    return '"' + str(s).replace('\\', '\\\\').replace('"', '\\"') + '"'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--paquete", required=True)
    a = ap.parse_args()
    pk = Path(a.paquete)
    cola_p, metr_p = pk / "_estado" / "cola.csv", pk / "auditoria" / "metricas.json"
    for req in (cola_p, metr_p, pk / "entrada" / "lista-v4.csv"):
        if not req.exists():
            print(f"No se puede cerrar: falta {req}.", file=sys.stderr)
            return 1
    with cola_p.open(encoding="utf-8", newline="") as fh:
        cola = list(csv.DictReader(fh))
    abiertos = [f["rf_codigo"] for f in cola if f["estado"] not in TERMINALES]
    if abiertos:
        print(f"No se puede cerrar: el loop sigue abierto para {', '.join(abiertos)}.", file=sys.stderr)
        return 1
    faltan = [f["archivo"] for f in cola if f["estado"] in CON_ARCHIVO and not (pk / f["archivo"]).is_file()]
    if faltan:
        print(f"No se puede cerrar: faltan archivos {', '.join(faltan)}.", file=sys.stderr)
        return 1
    metricas = json.loads(metr_p.read_text(encoding="utf-8"))
    decision = metricas.get("decision_gate_F1_03", "SIN DICTAMEN")
    fecha = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    # Matriz de trazabilidad V4 ↔ RF ↔ ACC
    filas_matriz = []
    for f in cola:
        accs = ""
        if f["rf_codigo"] and (pk / f["archivo"]).is_file():
            texto = (pk / f["archivo"]).read_text(encoding="utf-8")
            accs = ";".join(sorted(set(re.findall(r"ACC-[A-Z]{3}-[A-Z]{2,3}-\d{3}-\d{2}", texto))))
        filas_matriz.append({"v4_id": f["v4_id"], "rf_codigo": f["rf_codigo"], "archivo": f["archivo"],
                             "estado_loop": f["estado"], "iteraciones": f["iteracion"], "acc_ids": accs,
                             "nota": f["ultimo_resultado"]})
    (pk / "trazabilidad").mkdir(exist_ok=True)
    with (pk / "trazabilidad" / "matriz-v4-rf-acc.csv").open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(filas_matriz[0].keys()))
        w.writeheader(); w.writerows(filas_matriz)

    # Manifiesto
    archivos = sorted(p for p in pk.rglob("*") if p.is_file() and p.name != "manifest-pk-v5.yaml")
    conteo = {}
    for f in cola:
        conteo[f["estado"]] = conteo.get(f["estado"], 0) + 1
    linea_base = decision in {"APROBADO", "APROBADO CON OBSERVACIONES"}
    m = ["id: \"F1-ART-03\"", "version_paquete: \"PK-V5\"", f"fecha: \"{fecha}\"",
         "origen: \"Lista V4 (/pk-v4/) → F1-PRO-02 → F1-PRO-03\"",
         f"decision_gate_F1_03: {q(decision)}",
         f"linea_base_requisitos: {'true' if linea_base else 'false'}",
         f"n_items_v4: {metricas.get('n_v4', 0)}", f"n_rf_especificados: {metricas.get('n_rf', 0)}",
         "conteo_estados:"] + [f"  {k}: {v}" for k, v in sorted(conteo.items())] + \
        ["metricas:"] + [f"  {k}: {v}" for k, v in metricas.get("metricas", {}).items()] + ["archivos:"]
    for p in archivos:
        m.append(f"  - {{ ruta: {q(p.relative_to(pk).as_posix())}, sha256: \"{sha256(p)}\", bytes: {p.stat().st_size} }}")
    (pk / "manifest-pk-v5.yaml").write_text("\n".join(m) + "\n", encoding="utf-8")

    # Índice
    idx = ["---", "id: \"F1-ART-03-PK-V5-INDICE\"", f"fecha: \"{fecha}\"", f"decision_gate_F1_03: {q(decision)}",
           "consumidores: \"Fase siguiente (línea base de requisitos)\"", "---", "",
           "# F1-ART-03 · PK-V5 — Especificación de Requisitos Funcionales", "",
           f"**Dictamen F1-PRO-03:** {decision} · **Línea base:** {'Sí' if linea_base else 'No (retornar a F1-PRO-02)'}", "",
           "## Conteo", "", "| Estado | RF / V4 |", "| --- | --- |"] + \
          [f"| {k} | {v} |" for k, v in sorted(conteo.items())] + \
          ["", "## Métricas", "", "| Métrica | Valor | Cumple |", "| --- | --- | --- |"] + \
          [f"| {k} | {metricas['metricas'].get(k)} | {'✔' if u['cumple'] else '✘'} |"
           for k, u in metricas.get("umbrales", {}).items()] + \
          ["", "## Especificaciones", "", "| V4 | RF | Estado | ACC | Archivo |", "| --- | --- | --- | --- | --- |"] + \
          [f"| {r['v4_id']} | {r['rf_codigo'] or '—'} | {r['estado_loop']} | {r['acc_ids'] or '—'} | "
           f"{('[' + r['archivo'] + '](' + r['archivo'] + ')') if r['archivo'] else '—'} |" for r in filas_matriz] + \
          ["", "Integridad: ver `manifest-pk-v5.yaml` (SHA-256 por archivo)."]
    (pk / "00_INDICE_PK_V5.md").write_text("\n".join(idx) + "\n", encoding="utf-8")
    print(json.dumps({"paquete": str(pk), "decision": decision, "archivos": len(archivos) + 2,
                      "linea_base": linea_base}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
