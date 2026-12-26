#!/usr/bin/env python3
"""
audit_f1pro06.py — Verificador y corrector determinista de F1-PRO-06
(Alineacion e Integracion RF <-> CU). Parte de la skill f1pro06-estandar-alineacion-rf-cu.

Uso:
  python3 -I audit_f1pro06.py audit --config f1pro06.config.yaml --out <dir>
  python3 -I audit_f1pro06.py fix   --config f1pro06.config.yaml --out <dir> [--max-iter 3]

Codigos de salida: 0 PASS · 10 WARN · 20 FAIL · 2 error de entrada (ERR_*).

Garantias:
  - NUNCA escribe en las ramas congeladas (PK-V5, Lt-V5, Lt-V.6) ni en domain-manifest/EXC.
  - En modo fix copia las ramas a <out>/work/ y aplica solo correcciones clase C1/C2
    del catalogo COR-01..COR-09; las C3 se escalan sin aplicar.
"""
import argparse, copy, csv, hashlib, json, os, re, shutil, subprocess, sys
from pathlib import Path

try:
    import yaml
except ImportError:  # pragma: no cover
    print("ERR_DEPENDENCY: se requiere PyYAML (pip install pyyaml)", file=sys.stderr)
    sys.exit(2)

EXIT = {"PASS": 0, "WARN": 10, "FAIL": 20}

DEFAULT_LAYOUT = {
    "rf_specs_glob": "especificaciones/RF-*.md",
    "matrix_csv": "trazabilidad/matriz-v4-rf-acc.csv",
    "dictamen_md": "auditoria/DICTAMEN-F1-03.md",
    "metricas_json": "auditoria/metricas.json",
    "metricas_md": "auditoria/metricas.md",
    "hallazgos_csv": "auditoria/hallazgos.csv",
    "validacion_md": "auditoria/validacion-estructural.md",
    "pk_manifest": "manifest-pk-v5.yaml",
    "pk_index": "00_INDICE_PK_V5.md",
    "cola_csv": "_estado/cola.csv",
    "cu_dictionary": "diccionario-cu.yaml",
    "cu_specs_glob": "**/CU-*.md",
}
DEFAULT_REGEX = {
    "rf_id": r"^RF-[A-Z0-9]+-[A-Z0-9]+-\d{3}$",
    "cu_id": r"^CU-[A-Z0-9]+(-[A-Z0-9]+)*-\d{3}$",
    "acc_id": r"\bACC-[A-Z0-9]+(?:-[A-Z0-9]+)*\b",
    "dictamen_aprobado": r"(?im)^\s*\**\s*(dictamen|estado)\b[^\n]*\bAPROBADO\b",
}
DEFAULT_COLUMNS = {
    "matrix": {"v4": "v4_id", "rf": "rf_id", "acc": "acc_id"},
    "hallazgos": {"id": "id", "estado": "estado", "escalamiento": "documento_escalamiento"},
    "cola": {"id": "id", "estado": "estado"},
}
F103_METRICS = ["IC_V4", "ICE", "TAL", "ICRE", "IV", "DDE"]
RF_ROUTES = ["RP-01", "RA-01", "RE-01", "RE-02", "RE-03"]
TIPOS = {"command", "query"}


# ----------------------------------------------------------------- utilidades
def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def split_frontmatter(text: str):
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n?(.*)$", text, re.S)
    if not m:
        return {}, text
    try:
        fm = yaml.safe_load(m.group(1)) or {}
    except yaml.YAMLError:
        fm = {"__error__": True}
    return fm, m.group(2)


def join_frontmatter(fm: dict, body: str) -> str:
    return "---\n" + yaml.safe_dump(fm, allow_unicode=True, sort_keys=False) + "---\n" + body


def h2_count(body: str) -> int:
    # Cuenta encabezados de nivel 2 fuera de bloques de codigo.
    n, fence = 0, False
    for line in body.splitlines():
        if line.strip().startswith("```"):
            fence = not fence
        elif not fence and re.match(r"^##\s+\S", line):
            n += 1
    return n


def as_list(v):
    if v is None:
        return []
    return list(v) if isinstance(v, (list, tuple)) else [v]


def read_csv(p: Path):
    with open(p, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


class Report:
    def __init__(self):
        self.findings = []     # dicts
        self.gates = {}        # gate -> PASS/WARN/FAIL
        self.coverage = []     # notas de cobertura parcial

    def add(self, gate, level, code, msg, loc="", cor=None, clase="C3", evid=""):
        self.findings.append({
            "id": f"HAL-{len(self.findings)+1:03d}", "gate": gate, "nivel": level,
            "regla": code, "hallazgo": msg, "ubicacion": loc, "evidencia": evid,
            "correccion": cor or "", "clase": clase if cor else "C3",
        })

    def close_gate(self, gate, on_fail):
        lv = [f["nivel"] for f in self.findings if f["gate"] == gate]
        if "FAIL" in lv:
            self.gates[gate] = on_fail
        elif "WARN" in lv:
            self.gates[gate] = "WARN"
        else:
            self.gates[gate] = "PASS"

    def verdict(self):
        v = list(self.gates.values())
        return "FAIL" if "FAIL" in v else ("WARN" if "WARN" in v else "PASS")


# ------------------------------------------------------------------- carga
def load_config(path: Path):
    cfg = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    base = path.parent
    for k in ("rf_pk", "cu_mod", "cu_spec", "domain_manifest", "exc"):
        if k not in cfg:
            print(f"ERR_CONFIG_MISSING: falta '{k}' en la configuracion", file=sys.stderr)
            sys.exit(2)
        cfg[k] = str((base / cfg[k]).resolve()) if not os.path.isabs(cfg[k]) else cfg[k]
    cfg["layout"] = {**DEFAULT_LAYOUT, **(cfg.get("layout") or {})}
    cfg["regex"] = {**DEFAULT_REGEX, **(cfg.get("regex") or {})}
    cols = copy.deepcopy(DEFAULT_COLUMNS)
    for k, v in (cfg.get("columns") or {}).items():
        cols.setdefault(k, {}).update(v)
    cfg["columns"] = cols
    cfg.setdefault("sections", {"rf": 6, "cu": 20})
    cfg.setdefault("chk_cu", 16)
    cfg.setdefault("far04", {})
    rp = (cfg["far04"] or {}).get("report")
    if rp and not os.path.isabs(rp):
        cfg["far04"]["report"] = str((base / rp).resolve())
    return cfg


def load_state(cfg, roots):
    """roots: dict con rf_pk, cu_mod, cu_spec (pueden ser copias de trabajo)."""
    L, R, C = cfg["layout"], cfg["regex"], cfg["columns"]
    rf_pk, cu_mod, cu_spec = Path(roots["rf_pk"]), Path(roots["cu_mod"]), Path(roots["cu_spec"])
    st = {"roots": roots}
    st["dm"] = yaml.safe_load(Path(cfg["domain_manifest"]).read_text(encoding="utf-8")) or {}
    exc = yaml.safe_load(Path(cfg["exc"]).read_text(encoding="utf-8")) or {}
    exc_items = exc.get("excluded", exc.get("excluidos", exc if isinstance(exc, list) else []))
    st["exc"] = {(e.get("rf_id") if isinstance(e, dict) else str(e)) for e in as_list(exc_items)}
    # RF
    st["rf"] = {}
    for p in sorted(rf_pk.glob(L["rf_specs_glob"])):
        text = p.read_text(encoding="utf-8")
        fm, body = split_frontmatter(text)
        rid = str(fm.get("id") or p.stem)
        st["rf"][rid] = {"path": p, "fm": fm, "body": body, "text": text,
                         "acc": sorted(set(re.findall(R["acc_id"], body)))}
    st["rf_vigentes"] = {k for k, v in st["rf"].items()
                         if str(v["fm"].get("estado", "vigente")).lower() == "vigente"}
    # matriz
    mp = rf_pk / L["matrix_csv"]
    st["matrix_path"] = mp
    st["matrix"] = read_csv(mp) if mp.exists() else None
    # diccionario CU
    dp = cu_mod / L["cu_dictionary"]
    st["dict_path"] = dp
    st["dict"] = yaml.safe_load(dp.read_text(encoding="utf-8")) if dp.exists() else None
    st["cu_dict"] = {}
    if st["dict"]:
        for cu in as_list(st["dict"].get("casos_uso")):
            st["cu_dict"][str(cu.get("cu_id"))] = cu
    # especificaciones CU
    st["cu_spec"] = {}
    for p in sorted(cu_spec.glob(L["cu_specs_glob"])):
        text = p.read_text(encoding="utf-8")
        fm, body = split_frontmatter(text)
        cid = str(fm.get("cu_id") or p.stem)
        st["cu_spec"][cid] = {"path": p, "fm": fm, "body": body,
                              "acc": set(re.findall(R["acc_id"], body))}
    return st


# ------------------------------------------------------------------- gates
def gate_pre(cfg, st, rep, original_hash_ok):
    G, L, C = "GATE-PRE", cfg["layout"], cfg["columns"]
    rf_pk, cu_mod = Path(st["roots"]["rf_pk"]), Path(st["roots"]["cu_mod"])
    # Archivos obligatorios de PK-V5
    for key in ("matrix_csv", "dictamen_md", "metricas_json", "hallazgos_csv",
                "validacion_md", "pk_manifest", "pk_index", "cola_csv"):
        if not (rf_pk / L[key]).exists():
            rep.add(G, "FAIL", "REG-010", f"Falta artefacto obligatorio de PK-V5: {L[key]}", str(rf_pk / L[key]))
    if not st["rf"]:
        rep.add(G, "FAIL", "REG-010", "PK-V5 no contiene especificaciones RF", str(rf_pk))
    # RF: 6 secciones, EARS/ACC, rutas
    for rid, rf in st["rf"].items():
        if not re.match(cfg["regex"]["rf_id"], rid):
            rep.add(G, "FAIL", "REG-011", f"ID RF fuera de formato: {rid}", str(rf["path"]))
        n = h2_count(rf["body"])
        if n != cfg["sections"]["rf"]:
            rep.add(G, "FAIL", "REG-011", f"{rid}: {n} secciones (esperadas {cfg['sections']['rf']})", str(rf["path"]))
        missing = [r for r in RF_ROUTES if r not in rf["body"]]
        if missing:
            rep.add(G, "FAIL", "REG-011", f"{rid}: faltan rutas {missing}", str(rf["path"]))
        if not all(k in rf["body"] for k in ("DADO", "CUANDO", "ENTONCES")) or not rf["acc"]:
            rep.add(G, "FAIL", "REG-011", f"{rid}: ACC DADO/CUANDO/ENTONCES ausente o sin ID ACC", str(rf["path"]))
    # Dictamen F1-03 + metricas
    dp = rf_pk / L["dictamen_md"]
    if dp.exists() and not re.search(cfg["regex"]["dictamen_aprobado"], dp.read_text(encoding="utf-8")):
        rep.add(G, "FAIL", "REG-012", "DICTAMEN-F1-03 no declara APROBADO", str(dp))
    mj = rf_pk / L["metricas_json"]
    if mj.exists():
        try:
            met = json.loads(mj.read_text(encoding="utf-8"))
            flat = met.get("metricas", met) if isinstance(met, dict) else {}
            miss = [k for k in F103_METRICS if k not in flat]
            if miss:
                rep.add(G, "FAIL", "REG-012", f"metricas.json sin {miss}", str(mj))
        except json.JSONDecodeError as e:
            rep.add(G, "FAIL", "REG-012", f"metricas.json invalido: {e}", str(mj))
    # Hallazgos cerrados o escalados documentados
    hp = rf_pk / L["hallazgos_csv"]
    if hp.exists():
        hc = C["hallazgos"]
        for row in read_csv(hp):
            est = (row.get(hc["estado"]) or "").strip().upper()
            if est == "CERRADO":
                continue
            if est == "ESCALADO" and (row.get(hc["escalamiento"]) or "").strip():
                continue
            rep.add(G, "FAIL", "REG-013", f"Hallazgo F1-03 no cerrado: {row.get(hc['id'])} ({est or 'vacio'})", str(hp))
    # Cola TERMINADO
    cp = rf_pk / L["cola_csv"]
    if cp.exists():
        cc = C["cola"]
        nt = [r.get(cc["id"]) for r in read_csv(cp) if (r.get(cc["estado"]) or "").strip().upper() != "TERMINADO"]
        if nt:
            rep.add(G, "FAIL", "REG-014", f"_estado/cola.csv no_terminales={len(nt)}: {nt[:10]}", str(cp))
    # Hashes del manifest (sobre el original: la integridad no se corrige, se escala)
    for item in original_hash_ok:
        rep.add(G, "FAIL", "REG-015", item["msg"], item["loc"])
    # Lt-V5: far04 exit 0
    far = cfg.get("far04") or {}
    if far.get("cmd"):
        try:
            r = subprocess.run(far["cmd"], capture_output=True, text=True, timeout=600)
            if r.returncode != 0:
                rep.add(G, "FAIL", "REG-016", f"audit_far04.py exit {r.returncode}", " ".join(far["cmd"]), evid=r.stdout[-400:])
        except Exception as e:  # noqa
            rep.add(G, "FAIL", "REG-016", f"No se pudo ejecutar audit_far04.py: {e}", " ".join(far["cmd"]))
    elif far.get("report"):
        fp = Path(far["report"])
        try:
            rj = json.loads(fp.read_text(encoding="utf-8"))
            if int(rj.get("exit_code", 1)) != 0:
                rep.add(G, "FAIL", "REG-016", f"audit_far04 exit_code={rj.get('exit_code')}", str(fp))
        except Exception as e:  # noqa
            rep.add(G, "FAIL", "REG-016", f"Reporte far04 ilegible: {e}", str(fp))
    else:
        rep.add(G, "WARN", "REG-016", "Sin evidencia de audit_far04.py (cmd o report) [POR VERIFICAR]", "config.far04")
        rep.coverage.append("GATE-PRE: evidencia far04 no provista; G1 tomado como declarado.")
    if st["dict"] is None:
        rep.add(G, "FAIL", "REG-017", "Falta diccionario CU de Lt-V5", str(st["dict_path"]))
    # Mermaid por modulo
    mds = " ".join(p.read_text(encoding="utf-8") for p in cu_mod.rglob("*.md"))
    blocks = re.findall(r"```mermaid(.*?)```", mds, re.S)
    for mod in sorted({str(c.get("module_id")) for c in st["cu_dict"].values()}):
        if not any(mod in b for b in blocks):
            rep.add(G, "FAIL", "REG-017", f"Modulo {mod} sin diagrama Mermaid en Lt-V5", str(cu_mod))
    # CU spec: 20 secciones + CHK-S01..S16 cerrados
    for cid, cu in st["cu_spec"].items():
        n = h2_count(cu["body"])
        if n != cfg["sections"]["cu"]:
            rep.add(G, "FAIL", "REG-018", f"{cid}: {n} secciones (esperadas {cfg['sections']['cu']})", str(cu["path"]))
        abiertos = [f"CHK-S{i:02d}" for i in range(1, cfg["chk_cu"] + 1)
                    if not re.search(rf"-\s*\[[xX]\]\s*\**CHK-S{i:02d}\b", cu["body"])]
        if abiertos:
            rep.add(G, "FAIL", "REG-018", f"{cid}: CHK no cerrados {abiertos}", str(cu["path"]))
    rep.close_gate(G, "FAIL")


def module_ids(dm):
    mods = as_list(dm.get("modules") or dm.get("modulos"))
    return {str(m.get("module_id")): m for m in mods if isinstance(m, dict)}


def gate_ref(cfg, st, rep):
    G, dm = "GATE-REF", st["dm"]
    mv = dm.get("manifest_version")
    mods = module_ids(dm)
    if mv is None:
        rep.add(G, "FAIL", "REG-020", "domain-manifest.yaml sin manifest_version", cfg["domain_manifest"])
    for mid, m in mods.items():
        if str(m.get("db_schema", "public")).strip().lower() == "public":
            rep.add(G, "FAIL", "REG-021", f"module_id {mid} con db_schema 'public' o ausente", cfg["domain_manifest"])
    # manifest_version en ambas ramas
    dv = (st["dict"] or {}).get("manifest_version")
    if dv is None:
        rep.add(G, "WARN", "REG-020", "Lt-V5 no declara manifest_version [POR VERIFICAR]", str(st["dict_path"]))
    elif str(dv) != str(mv):
        rep.add(G, "FAIL", "REG-020", f"Lt-V5 manifest_version={dv} != {mv}", str(st["dict_path"]),
                cor="COR-09", clase="C2")
    pkm = Path(st["roots"]["rf_pk"]) / cfg["layout"]["pk_manifest"]
    if pkm.exists():
        pv = (yaml.safe_load(pkm.read_text(encoding="utf-8")) or {}).get("domain_manifest_version")
        if pv is None:
            rep.add(G, "WARN", "REG-020", "PK-V5 no declara domain_manifest_version [POR VERIFICAR]", str(pkm))
        elif str(pv) != str(mv):
            rep.add(G, "FAIL", "REG-020", f"PK-V5 domain_manifest_version={pv} != {mv}", str(pkm))
    for cid, cu in st["cu_spec"].items():
        sv = cu["fm"].get("manifest_version")
        if sv is not None and str(sv) != str(mv):
            rep.add(G, "FAIL", "REG-020", f"{cid}: manifest_version={sv} != {mv}", str(cu["path"]),
                    cor="COR-09", clase="C2")
    # module_id y tipo
    for cid, cu in st["cu_dict"].items():
        if str(cu.get("module_id")) not in mods:
            rep.add(G, "FAIL", "REG-022", f"{cid}: module_id {cu.get('module_id')} no existe en domain-manifest",
                    str(st["dict_path"]))
        if str(cu.get("tipo", "")).lower() not in TIPOS:
            rep.add(G, "FAIL", "REG-023", f"{cid}: tipo '{cu.get('tipo')}' fuera de command|query", str(st["dict_path"]))
    # EXC: ningun RF excluido reintroducido
    for rid in sorted(st["exc"] & st["rf_vigentes"]):
        rep.add(G, "FAIL", "REG-024", f"RF excluido (EXC) vigente en PK-V5: {rid}", str(st["rf"][rid]["path"]))
    for cid, cu in st["cu_dict"].items():
        bad = sorted(set(map(str, as_list(cu.get("rf")))) & st["exc"])
        if bad:
            rep.add(G, "FAIL", "REG-024", f"{cid} agrupa RF excluidos {bad} (Lt-V5)", str(st["dict_path"]),
                    cor="COR-06", clase="C2")
    for cid, cu in st["cu_spec"].items():
        bad = sorted(set(map(str, as_list(cu["fm"].get("rf")))) & st["exc"])
        if bad:
            rep.add(G, "FAIL", "REG-024", f"{cid} cita RF excluidos {bad} (Lt-V.6)", str(cu["path"]),
                    cor="COR-06", clase="C2")
    rep.close_gate(G, "FAIL")


def gate_id(cfg, st, rep):
    G = "GATE-ID"
    vig = st["rf_vigentes"] - st["exc"]
    agrupados = {}
    for cid, cu in st["cu_dict"].items():
        rfs = [str(r) for r in as_list(cu.get("rf")) if str(r) not in st["exc"]]
        if not rfs:
            rep.add(G, "FAIL", "REG-031", f"{cid}: CU vacio (sin RF vigente)", str(st["dict_path"]))
        for r in rfs:
            agrupados.setdefault(r, []).append(cid)
        if not re.match(cfg["regex"]["cu_id"], cid):
            rep.add(G, "FAIL", "REG-034", f"ID CU fuera de formato: {cid}", str(st["dict_path"]))
    for r in sorted(vig - set(agrupados)):
        rep.add(G, "FAIL", "REG-030", f"RF huerfano: {r} vigente en PK-V5 sin CU en Lt-V5", str(st["rf"][r]["path"]))
    for r in sorted(set(agrupados) - set(st["rf"])):
        rep.add(G, "FAIL", "REG-030", f"RF fantasma: {r} agrupado en {agrupados[r]} no existe en PK-V5", str(st["dict_path"]))
    for r in sorted((set(agrupados) & set(st["rf"])) - st["rf_vigentes"]):
        rep.add(G, "FAIL", "REG-030", f"RF no vigente agrupado: {r} en {agrupados[r]}", str(st["dict_path"]))
    # Identidad 1:1 Lt-V5 <-> Lt-V.6
    dset, sset = set(st["cu_dict"]), set(st["cu_spec"])
    for c in sorted(dset - sset):
        rep.add(G, "FAIL", "REG-032", f"{c} en Lt-V5 sin especificacion en Lt-V.6", str(st["dict_path"]))
    for c in sorted(sset - dset):
        rep.add(G, "FAIL", "REG-032", f"{c} especificado en Lt-V.6 no existe en Lt-V5", str(st["cu_spec"][c]["path"]))
    for c in sorted(dset & sset):
        d, s = st["cu_dict"][c], st["cu_spec"][c]
        if str(s["fm"].get("module_id")) != str(d.get("module_id")):
            rep.add(G, "FAIL", "REG-033", f"{c}: module_id Lt-V.6={s['fm'].get('module_id')} != Lt-V5={d.get('module_id')}",
                    str(s["path"]), cor="COR-01", clase="C1")
        if str(s["fm"].get("tipo", "")).lower() != str(d.get("tipo", "")).lower():
            rep.add(G, "FAIL", "REG-033", f"{c}: tipo Lt-V.6={s['fm'].get('tipo')} != Lt-V5={d.get('tipo')}",
                    str(s["path"]), cor="COR-02", clase="C1")
        ds = sorted(set(map(str, as_list(d.get("rf")))) - st["exc"])
        ss = sorted(set(map(str, as_list(s["fm"].get("rf")))) - st["exc"])
        if ds != ss:
            rep.add(G, "FAIL", "REG-033", f"{c}: RF Lt-V.6={ss} != Lt-V5={ds}", str(s["path"]), cor="COR-03", clase="C1")
    # Matriz cubre exactamente los RF vigentes
    if st["matrix"] is None:
        rep.add(G, "FAIL", "REG-035", "Falta trazabilidad/matriz-v4-rf-acc.csv", str(st["matrix_path"]))
    else:
        mc = cfg["columns"]["matrix"]
        mrf = {r.get(mc["rf"]) for r in st["matrix"]}
        for r in sorted(vig - mrf):
            rep.add(G, "FAIL", "REG-035", f"{r} ausente de matriz V4-RF-ACC", str(st["matrix_path"]),
                    cor="COR-04" if st["rf"][r]["fm"].get("v4") else None, clase="C2")
        for r in sorted(mrf - set(st["rf"])):
            rep.add(G, "FAIL", "REG-035", f"Matriz referencia RF inexistente {r}", str(st["matrix_path"]))
    rep.close_gate(G, "FAIL")


def gate_trace(cfg, st, rep):
    G = "GATE-TRACE"
    mc = cfg["columns"]["matrix"]
    if st["matrix"] is not None:
        macc = {}
        for row in st["matrix"]:
            macc.setdefault(row.get(mc["rf"]), set()).add(row.get(mc["acc"]))
            if not (row.get(mc["v4"]) or "").strip():
                rep.add(G, "FAIL", "REG-041", f"Fila de matriz sin V4: {row.get(mc['rf'])}/{row.get(mc['acc'])}",
                        str(st["matrix_path"]))
        for rid in sorted(st["rf_vigentes"] - st["exc"]):
            spec_acc, mat_acc = set(st["rf"][rid]["acc"]), macc.get(rid, set())
            for a in sorted(spec_acc - mat_acc):
                if rid in macc:  # el caso RF totalmente ausente ya se reporta en GATE-ID
                    rep.add(G, "FAIL", "REG-040", f"{a} de {rid} ausente en matriz", str(st["matrix_path"]),
                            cor="COR-04" if st["rf"][rid]["fm"].get("v4") else None, clase="C2")
            for a in sorted(mat_acc - spec_acc):
                rep.add(G, "FAIL", "REG-040", f"Matriz cita {a} inexistente en {rid}", str(st["matrix_path"]))
    # Cada ACC de los RF de un CU debe estar trazado en su especificacion
    for cid, cu in st["cu_spec"].items():
        d = st["cu_dict"].get(cid)
        if not d:
            continue
        need = set()
        for r in as_list(d.get("rf")):
            if str(r) in st["rf"] and str(r) not in st["exc"]:
                need |= set(st["rf"][str(r)]["acc"])
        for a in sorted(need - cu["acc"]):
            rep.add(G, "FAIL", "REG-042", f"{cid} no traza {a}", str(cu["path"]), cor="COR-05", clase="C2")
        known = set().union(*[set(v["acc"]) for v in st["rf"].values()]) if st["rf"] else set()
        for a in sorted(cu["acc"] - need):
            lvl = "FAIL" if a not in known else "WARN"
            rep.add(G, lvl, "REG-043", f"{cid} cita {a} que no pertenece a sus RF", str(cu["path"]))
    rep.close_gate(G, "FAIL")


def gate_sem(cfg, st, rep):
    G = "GATE-SEM"
    for cid, cu in st["cu_dict"].items():
        mods = {str(r).split("-")[1] for r in as_list(cu.get("rf")) if str(r).count("-") >= 3}
        if len(mods) > 1:
            rep.add(G, "WARN", "REG-050", f"{cid} agrupa RF de segmentos MOD distintos {sorted(mods)}", str(st["dict_path"]))
    gl = st["dm"].get("ubiquitous_glossary") or {}
    entries = gl.items() if isinstance(gl, dict) else [(g.get("term"), g) for g in as_list(gl) if isinstance(g, dict)]
    have_forbidden = False
    for term, info in entries:
        forb = as_list(info.get("prohibidos") or info.get("sinonimos_prohibidos")) if isinstance(info, dict) else []
        have_forbidden |= bool(forb)
        for syn in forb:
            pat = re.compile(rf"\b{re.escape(str(syn))}\b", re.I)
            for cid, cu in st["cu_spec"].items():
                if pat.search(cu["body"]):
                    rep.add(G, "WARN", "REG-051", f"{cid} usa '{syn}' en lugar del termino canonico '{term}'",
                            str(cu["path"]), cor="COR-07", clase="C2")
            for rid, rf in st["rf"].items():
                if pat.search(rf["body"]):
                    rep.add(G, "WARN", "REG-051", f"{rid} usa '{syn}' en lugar de '{term}'", str(rf["path"]),
                            cor="COR-07", clase="C2")
    if not have_forbidden:
        rep.coverage.append("GATE-SEM: ubiquitous_glossary sin 'prohibidos'; normalizacion lexica no evaluada.")
    rep.close_gate(G, "WARN")


def check_hashes(cfg, rf_pk: Path):
    out = []
    pkm = rf_pk / cfg["layout"]["pk_manifest"]
    if not pkm.exists():
        return out
    man = yaml.safe_load(pkm.read_text(encoding="utf-8")) or {}
    for it in as_list(man.get("files") or man.get("archivos")):
        p = rf_pk / str(it.get("path"))
        if not p.exists():
            out.append({"msg": f"manifest-pk-v5 lista archivo inexistente {it.get('path')}", "loc": str(pkm)})
        elif sha256(p) != str(it.get("sha256", "")).lower():
            out.append({"msg": f"SHA-256 no coincide: {it.get('path')}", "loc": str(p)})
    listed = {str(i.get("path")) for i in as_list(man.get("files") or man.get("archivos"))}
    for p in rf_pk.rglob("*.md"):
        rel = p.relative_to(rf_pk).as_posix()
        if rel not in listed and rel != cfg["layout"]["pk_index"]:
            out.append({"msg": f".md sin hash en manifest-pk-v5: {rel}", "loc": str(p)})
    return out


def run_audit(cfg, roots, hash_findings):
    st = load_state(cfg, roots)
    rep = Report()
    gate_pre(cfg, st, rep, hash_findings)
    gate_ref(cfg, st, rep)
    gate_id(cfg, st, rep)
    gate_trace(cfg, st, rep)
    gate_sem(cfg, st, rep)
    return st, rep


# ------------------------------------------------------------- correcciones
def apply_corrections(cfg, st, rep, log, it):
    """Aplica COR C1/C2 sobre las copias de trabajo. Devuelve set de archivos modificados."""
    mod = set()
    mv = st["dm"].get("manifest_version")
    mc = cfg["columns"]["matrix"]

    def w_spec(cid):
        cu = st["cu_spec"][cid]
        cu["path"].write_text(join_frontmatter(cu["fm"], cu["body"]), encoding="utf-8")
        mod.add(cu["path"])

    def note(cor, target, antes, despues, hal):
        log.append({"iteracion": it, "correccion": cor, "hallazgo": hal["id"], "regla": hal["regla"],
                    "archivo": str(target), "antes": json.dumps(antes, ensure_ascii=False),
                    "despues": json.dumps(despues, ensure_ascii=False)})

    dict_dirty = False
    matrix_rows_add = []
    for h in rep.findings:
        cor = h["correccion"]
        if not cor or h["clase"] == "C3":
            continue
        m = re.match(r"^(CU-[^\s:]+)", h["hallazgo"])
        cid = m.group(1) if m else None
        if cor in ("COR-01", "COR-02", "COR-03") and cid in st["cu_spec"] and cid in st["cu_dict"]:
            d, s = st["cu_dict"][cid], st["cu_spec"][cid]
            key = {"COR-01": "module_id", "COR-02": "tipo", "COR-03": "rf"}[cor]
            if key == "module_id" and str(d.get("module_id")) not in module_ids(st["dm"]):
                h["clase"] = "C3"; continue  # la fuente tambien es invalida: escalar
            antes = s["fm"].get(key)
            s["fm"][key] = d.get(key) if key != "rf" else [str(r) for r in as_list(d.get("rf")) if str(r) not in st["exc"]]
            w_spec(cid); note(cor, s["path"], antes, s["fm"][key], h)
        elif cor == "COR-09":
            if "Lt-V5 manifest_version" in h["hallazgo"]:
                antes = st["dict"].get("manifest_version"); st["dict"]["manifest_version"] = mv
                dict_dirty = True; note(cor, st["dict_path"], antes, mv, h)
            else:
                cid2 = h["hallazgo"].split(":")[0]
                if cid2 in st["cu_spec"]:
                    antes = st["cu_spec"][cid2]["fm"].get("manifest_version")
                    st["cu_spec"][cid2]["fm"]["manifest_version"] = mv
                    w_spec(cid2); note(cor, st["cu_spec"][cid2]["path"], antes, mv, h)
        elif cor == "COR-06":
            cid2 = h["hallazgo"].split(" ")[0]
            if "(Lt-V5)" in h["hallazgo"] and cid2 in st["cu_dict"]:
                antes = list(as_list(st["cu_dict"][cid2].get("rf")))
                nuevo = [r for r in antes if str(r) not in st["exc"]]
                if not nuevo:
                    h["clase"] = "C3"; continue  # quedaria vacio: decision de modularizacion
                st["cu_dict"][cid2]["rf"] = nuevo; dict_dirty = True; note(cor, st["dict_path"], antes, nuevo, h)
            elif cid2 in st["cu_spec"]:
                s = st["cu_spec"][cid2]; antes = list(as_list(s["fm"].get("rf")))
                nuevo = [r for r in antes if str(r) not in st["exc"]]
                if not nuevo:
                    h["clase"] = "C3"; continue
                s["fm"]["rf"] = nuevo; w_spec(cid2); note(cor, s["path"], antes, nuevo, h)
        elif cor == "COR-04":
            mm = re.search(r"(ACC-\S+) de (RF-\S+) ausente", h["hallazgo"])
            m2 = re.match(r"^(RF-\S+) ausente de matriz", h["hallazgo"])
            rid = mm.group(2) if mm else (m2.group(1) if m2 else None)
            if not rid or rid not in st["rf"]:
                continue
            v4s = as_list(st["rf"][rid]["fm"].get("v4"))
            if not v4s:
                h["clase"] = "C3"; continue
            accs = [mm.group(1)] if mm else st["rf"][rid]["acc"]
            for a in accs:
                for v in v4s:
                    row = {mc["v4"]: str(v), mc["rf"]: rid, mc["acc"]: a}
                    if row not in matrix_rows_add:
                        matrix_rows_add.append(row); note(cor, st["matrix_path"], None, row, h)
        elif cor == "COR-05" and cid in st["cu_spec"]:
            mm = re.search(r"no traza (ACC-\S+)", h["hallazgo"])
            s = st["cu_spec"][cid]
            sec = re.search(r"(?im)^##\s+[^\n]*trazabilidad[^\n]*\n", s["body"])
            if not sec:
                h["clase"] = "C3"; continue  # sin seccion destino no se altera la estructura de 20 secciones
            line = f"- {mm.group(1)} — trazado por F1-PRO-06 (COR-05) desde la especificacion RF.\n"
            s["body"] = s["body"][:sec.end()] + line + s["body"][sec.end():]
            s["acc"].add(mm.group(1)); w_spec(cid); note(cor, s["path"], None, line.strip(), h)
        elif cor == "COR-07":
            mm = re.search(r"usa '(.+?)' en lugar (?:del termino canonico|de) '(.+?)'", h["hallazgo"])
            target = Path(h["ubicacion"])
            if mm and target.exists():
                txt = target.read_text(encoding="utf-8")
                fm, body = split_frontmatter(txt)
                nb = re.sub(rf"\b{re.escape(mm.group(1))}\b", mm.group(2), body, flags=re.I)
                if nb != body:
                    target.write_text(join_frontmatter(fm, nb) if fm else nb, encoding="utf-8")
                    for coll in (st["cu_spec"], st["rf"]):  # mantener coherente el estado en memoria
                        for v in coll.values():
                            if Path(v["path"]) == target:
                                v["body"] = nb
                    mod.add(target); note(cor, target, mm.group(1), mm.group(2), h)
    if dict_dirty:
        st["dict"]["casos_uso"] = list(st["cu_dict"].values())
        st["dict_path"].write_text(yaml.safe_dump(st["dict"], allow_unicode=True, sort_keys=False), encoding="utf-8")
        mod.add(st["dict_path"])
    if matrix_rows_add:
        fields = list(st["matrix"][0].keys()) if st["matrix"] else [mc["v4"], mc["rf"], mc["acc"]]
        with open(st["matrix_path"], "a", newline="", encoding="utf-8") as f:
            wr = csv.DictWriter(f, fieldnames=fields)
            for r in matrix_rows_add:
                wr.writerow({k: r.get(k, "") for k in fields})
        mod.add(st["matrix_path"])
    return mod


def reseal_manifest(cfg, rf_pk: Path, modified, log, it):
    """COR-08: re-sella solo archivos de PK modificados por el corrector (nunca desajustes originales)."""
    pkm = rf_pk / cfg["layout"]["pk_manifest"]
    touched = [p for p in modified if rf_pk in p.parents]
    if not touched or not pkm.exists():
        return
    script = rf_pk / "empaquetar_pk_v5.py"
    man = yaml.safe_load(pkm.read_text(encoding="utf-8")) or {}
    for it_ in as_list(man.get("files") or man.get("archivos")):
        p = rf_pk / str(it_.get("path"))
        if p in touched:
            old = it_.get("sha256"); it_["sha256"] = sha256(p)
            log.append({"iteracion": it, "correccion": "COR-08", "hallazgo": "-", "regla": "REG-015",
                        "archivo": str(pkm), "antes": json.dumps({str(it_['path']): old}),
                        "despues": json.dumps({str(it_['path']): it_['sha256']})})
    man["sello_f1_pro_06"] = {"reseal": True, "nota": "Re-sellado por F1-PRO-06; re-ejecutar empaquetar_pk_v5.py al congelar."
                              + ("" if not script.exists() else " (script detectado en el paquete)")}
    pkm.write_text(yaml.safe_dump(man, allow_unicode=True, sort_keys=False), encoding="utf-8")


# ------------------------------------------------------------------- salida
def write_outputs(out: Path, rep: Report, label: str, log=None, extra=None):
    out.mkdir(parents=True, exist_ok=True)
    verdict = rep.verdict()
    data = {"artefacto": "DICTAMEN-F1-06", "etiqueta": label, "gate_verdict": verdict, "gates": rep.gates,
            "cobertura_parcial": rep.coverage, "violations": rep.findings, **(extra or {})}
    (out / f"dictamen-{label}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    with open(out / f"hallazgos-{label}.csv", "w", newline="", encoding="utf-8") as f:
        cols = ["id", "gate", "nivel", "regla", "hallazgo", "ubicacion", "evidencia", "correccion", "clase"]
        wr = csv.DictWriter(f, fieldnames=cols); wr.writeheader(); wr.writerows(rep.findings)
    if log is not None:
        with open(out / "correcciones-aplicadas.csv", "w", newline="", encoding="utf-8") as f:
            cols = ["iteracion", "correccion", "hallazgo", "regla", "archivo", "antes", "despues"]
            wr = csv.DictWriter(f, fieldnames=cols); wr.writeheader(); wr.writerows(log)
    lines = [f"# DICTAMEN-F1-06 ({label})", "", f"**gate_verdict:** `{verdict}`", "",
             "| Gate | Resultado |", "| :--- | :--- |"]
    lines += [f"| {g} | `{v}` |" for g, v in rep.gates.items()]
    if rep.coverage:
        lines += ["", "**Cobertura parcial:**"] + [f"- {c}" for c in rep.coverage]
    lines += ["", f"Hallazgos: {len(rep.findings)} (FAIL {sum(f['nivel']=='FAIL' for f in rep.findings)}, "
                  f"WARN {sum(f['nivel']=='WARN' for f in rep.findings)}). Detalle en hallazgos-{label}.csv."]
    if extra:
        lines += ["", "```json", json.dumps(extra, ensure_ascii=False, indent=2), "```"]
    (out / f"DICTAMEN-F1-06-{label}.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return verdict


def main():
    ap = argparse.ArgumentParser(description="F1-PRO-06 verificador/corrector RF<->CU")
    ap.add_argument("mode", choices=["audit", "fix"])
    ap.add_argument("--config", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--max-iter", type=int, default=3)
    a = ap.parse_args()
    cfg = load_config(Path(a.config).resolve())
    out = Path(a.out).resolve()
    roots = {k: cfg[k] for k in ("rf_pk", "cu_mod", "cu_spec")}
    for k, v in roots.items():
        if not Path(v).is_dir():
            print(f"ERR_INPUT_MISSING: {k} no es un directorio: {v}", file=sys.stderr); sys.exit(2)
        if out == Path(v) or Path(v) in out.parents:
            print(f"ERR_OUT_INSIDE_FROZEN: --out no puede estar dentro de {k}", file=sys.stderr); sys.exit(2)
    hash_orig = check_hashes(cfg, Path(roots["rf_pk"]))
    st, rep = run_audit(cfg, roots, hash_orig)
    v0 = write_outputs(out, rep, "inicial")
    if a.mode == "audit":
        print(f"gate_verdict={v0}"); sys.exit(EXIT[v0])
    # fix: copias de trabajo
    work = out / "work"
    if work.exists():
        shutil.rmtree(work)
    wroots = {}
    for k in ("rf_pk", "cu_mod", "cu_spec"):
        dst = work / k
        shutil.copytree(roots[k], dst); wroots[k] = str(dst)
    log, it, v = [], 0, v0
    while it < a.max_iter:
        it += 1
        st, rep = run_audit(cfg, wroots, hash_orig)
        corr = [f for f in rep.findings if f["correccion"] and f["clase"] in ("C1", "C2")]
        if not corr:
            break
        modified = apply_corrections(cfg, st, rep, log, it)
        if not modified:
            break
        reseal_manifest(cfg, Path(wroots["rf_pk"]), modified, log, it)
    st, rep = run_audit(cfg, wroots, hash_orig)
    esc = [f for f in rep.findings if f["nivel"] == "FAIL"]
    v = write_outputs(out, rep, "final", log=log, extra={
        "iteraciones": it, "correcciones_aplicadas": len(log), "veredicto_inicial": v0,
        "escalamientos_C3": [f["id"] + " " + f["hallazgo"] for f in esc],
        "copias_corregidas": wroots,
        "nota": "Ramas originales intactas. Las copias corregidas requieren re-congelamiento (G1/G2/PK) por el orquestador."})
    print(f"inicial={v0} final={v} correcciones={len(log)} iteraciones={it}")
    sys.exit(EXIT[v])


if __name__ == "__main__":
    main()
