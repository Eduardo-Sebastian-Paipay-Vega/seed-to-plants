#!/usr/bin/env python3
"""
cola_loop.py — Control determinista del loop F1-PRO-02 ⇄ F1-PRO-03 (skill ers-loop-y-empaquetado).

El loop no termina mientras exista un RF en estado no terminal. El estado vive en un CSV,
así que la corrida es reanudable si la sesión se corta.

Subcomandos:
  init       --lista entrada/lista-v4.csv --cola _estado/cola.csv
  siguiente  --cola _estado/cola.csv --n 10          (marca EN_PROCESO y devuelve el lote en JSON)
  actualizar --cola _estado/cola.csv --rf CODIGO --estado ESTADO [--nota TEXTO]
  estado     --cola _estado/cola.csv                  (código 0 = TERMINADO, 3 = CONTINUAR)
  reanudar   --cola _estado/cola.csv                  (EN_PROCESO → PENDIENTE tras un corte)
  reabrir    --cola _estado/cola.csv --rf CODIGO [--nota]  (APROBADO/APROBADO_OBS → RETORNADO por auditoría global)

Solo biblioteca estándar.
"""
import argparse
import csv
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

COLUMNAS = ["v4_id", "rf_codigo", "archivo", "lote", "estado", "iteracion", "ultimo_resultado", "actualizado"]
TERMINALES = {"APROBADO", "APROBADO_OBS", "BLOQUEADO", "DESCARTADO", "ESCALADO"}
TRANSICIONES = {
    "PENDIENTE": {"EN_PROCESO", "BLOQUEADO"},
    "EN_PROCESO": {"ESPECIFICADO", "BLOQUEADO", "PENDIENTE"},
    "ESPECIFICADO": {"VALIDADO", "RETORNADO", "BLOQUEADO"},
    "VALIDADO": {"APROBADO", "APROBADO_OBS", "RETORNADO", "BLOQUEADO"},
    "RETORNADO": {"EN_PROCESO", "BLOQUEADO"},
}
MAX_ITERACIONES = 3  # retornos a F1-PRO-02 por RF antes de ESCALADO


def ahora():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def leer(cola: Path):
    with cola.open(encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


def escribir(cola: Path, filas):
    tmp = cola.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=COLUMNAS)
        w.writeheader()
        w.writerows(filas)
    tmp.replace(cola)  # escritura atómica: un corte no deja la cola a medias


def bitacora(cola: Path, linea: str):
    with (cola.parent / "bitacora-loop.md").open("a", encoding="utf-8") as fh:
        fh.write(f"- {ahora()} · {linea}\n")


def cmd_init(a):
    cola = Path(a.cola)
    if cola.exists():
        print(f"La cola ya existe en {cola}; usa 'estado' o 'reanudar'. No se sobrescribe.", file=sys.stderr)
        return 2
    filas = []
    with Path(a.lista).open(encoding="utf-8", newline="") as fh:
        for f in csv.DictReader(fh):
            est = f.get("estado", "").strip().lower()
            codigos = [c.strip() for c in f.get("rf_codigos", "").split(";") if c.strip()]
            if est == "descartado":
                filas.append(dict(v4_id=f["v4_id"], rf_codigo="", archivo="", lote="", estado="DESCARTADO",
                                  iteracion="0", ultimo_resultado=f.get("justificacion_descarte", ""), actualizado=ahora()))
                continue
            if not codigos:
                print(f"{f['v4_id']}: estado '{est}' sin rf_codigos asignados.", file=sys.stderr)
                return 2
            for c in codigos:
                filas.append(dict(v4_id=f["v4_id"], rf_codigo=c, archivo=f"especificaciones/{c}.md", lote="",
                                  estado="PENDIENTE", iteracion="0", ultimo_resultado="", actualizado=ahora()))
    codigos = [f["rf_codigo"] for f in filas if f["rf_codigo"]]
    if len(codigos) != len(set(codigos)):
        print("Códigos RF duplicados en la lista: corregir el catálogo antes de iniciar.", file=sys.stderr)
        return 2
    cola.parent.mkdir(parents=True, exist_ok=True)
    escribir(cola, filas)
    bitacora(cola, f"INIT · {len(codigos)} RF a especificar · {len(filas) - len(codigos)} V4 descartados")
    print(json.dumps({"rf_pendientes": len(codigos), "descartados": len(filas) - len(codigos)}))
    return 0


def cmd_siguiente(a):
    cola = Path(a.cola)
    filas = leer(cola)
    lotes = [int(f["lote"].split("-")[1]) for f in filas if f["lote"].startswith("LOTE-")]
    lote = f"LOTE-{(max(lotes) + 1) if lotes else 1:02d}"
    elegidos = [f for f in filas if f["estado"] == "PENDIENTE"][: a.n]
    if len(elegidos) < a.n:
        elegidos += [f for f in filas if f["estado"] == "RETORNADO"][: a.n - len(elegidos)]
    for f in elegidos:
        f.update(estado="EN_PROCESO", lote=lote, actualizado=ahora())
    if elegidos:
        escribir(cola, filas)
        bitacora(cola, f"{lote} · {len(elegidos)} RF → EN_PROCESO: {', '.join(f['rf_codigo'] for f in elegidos)}")
    print(json.dumps({"lote": lote if elegidos else None,
                      "rf": [{"rf_codigo": f["rf_codigo"], "v4_id": f["v4_id"], "archivo": f["archivo"],
                              "iteracion": int(f["iteracion"])} for f in elegidos]}, ensure_ascii=False))
    return 0


def cmd_actualizar(a):
    cola = Path(a.cola)
    filas = leer(cola)
    objetivo = [f for f in filas if f["rf_codigo"] == a.rf]
    if not objetivo:
        print(f"RF {a.rf} no existe en la cola.", file=sys.stderr)
        return 2
    f = objetivo[0]
    nuevo = a.estado.upper()
    if f["estado"] in TERMINALES:
        print(f"{a.rf} ya está en estado terminal {f['estado']}.", file=sys.stderr)
        return 2
    if nuevo not in TRANSICIONES.get(f["estado"], set()):
        print(f"Transición inválida {f['estado']} → {nuevo} para {a.rf}.", file=sys.stderr)
        return 2
    if nuevo == "RETORNADO":
        it = int(f["iteracion"]) + 1
        f["iteracion"] = str(it)
        if it > MAX_ITERACIONES:
            nuevo = "ESCALADO"
    f.update(estado=nuevo, ultimo_resultado=a.nota or "", actualizado=ahora())
    escribir(cola, filas)
    bitacora(cola, f"{a.rf} → {nuevo} (iteración {f['iteracion']}){' · ' + a.nota if a.nota else ''}")
    print(json.dumps({"rf_codigo": a.rf, "estado": nuevo, "iteracion": int(f["iteracion"])}))
    return 0


def cmd_estado(a):
    filas = leer(Path(a.cola))
    conteo = {}
    for f in filas:
        conteo[f["estado"]] = conteo.get(f["estado"], 0) + 1
    abiertos = sum(v for k, v in conteo.items() if k not in TERMINALES)
    print(json.dumps({"conteo": conteo, "no_terminales": abiertos,
                      "loop": "CONTINUAR" if abiertos else "TERMINADO"}, ensure_ascii=False))
    return 3 if abiertos else 0


def cmd_reabrir(a):
    """Auditoría global: devuelve a F1-PRO-02 un RF ya aprobado (cuenta como iteración)."""
    cola = Path(a.cola)
    filas = leer(cola)
    objetivo = [f for f in filas if f["rf_codigo"] == a.rf]
    if not objetivo or objetivo[0]["estado"] not in {"APROBADO", "APROBADO_OBS"}:
        print(f"Solo se reabren RF en APROBADO o APROBADO_OBS ({a.rf}).", file=sys.stderr)
        return 2
    f = objetivo[0]
    it = int(f["iteracion"]) + 1
    nuevo = "ESCALADO" if it > MAX_ITERACIONES else "RETORNADO"
    f.update(estado=nuevo, iteracion=str(it), ultimo_resultado=a.nota or "", actualizado=ahora())
    escribir(cola, filas)
    bitacora(cola, f"REABRIR {a.rf} → {nuevo} (iteración {it}){' · ' + a.nota if a.nota else ''}")
    print(json.dumps({"rf_codigo": a.rf, "estado": nuevo, "iteracion": it}))
    return 0


def cmd_reanudar(a):
    cola = Path(a.cola)
    filas = leer(cola)
    n = 0
    for f in filas:
        if f["estado"] == "EN_PROCESO":
            f.update(estado="PENDIENTE", actualizado=ahora())
            n += 1
    escribir(cola, filas)
    bitacora(cola, f"REANUDAR · {n} RF EN_PROCESO → PENDIENTE")
    print(json.dumps({"reencolados": n}))
    return 0


def main():
    ap = argparse.ArgumentParser(description="Control del loop F1-PRO-02/03")
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("init"); p.add_argument("--lista", required=True); p.add_argument("--cola", required=True)
    p = sp.add_parser("siguiente"); p.add_argument("--cola", required=True); p.add_argument("--n", type=int, default=10)
    p = sp.add_parser("actualizar"); p.add_argument("--cola", required=True); p.add_argument("--rf", required=True)
    p.add_argument("--estado", required=True); p.add_argument("--nota")
    p = sp.add_parser("estado"); p.add_argument("--cola", required=True)
    p = sp.add_parser("reanudar"); p.add_argument("--cola", required=True)
    p = sp.add_parser("reabrir"); p.add_argument("--cola", required=True); p.add_argument("--rf", required=True)
    p.add_argument("--nota")
    a = ap.parse_args()
    return {"init": cmd_init, "siguiente": cmd_siguiente, "actualizar": cmd_actualizar,
            "estado": cmd_estado, "reanudar": cmd_reanudar, "reabrir": cmd_reabrir}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
