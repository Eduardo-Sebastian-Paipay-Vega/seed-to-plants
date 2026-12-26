#!/usr/bin/env python3
"""audit_far04.py — Herramienta determinista de F1-PRO-05 (SKL-F1-CU-001).

Calcula PAR-01..PAR-07 (parte mecánica) y verificaciones estructurales del
paquete F1-ART-04 (Lt-V.5). Solo lectura: no modifica ningún archivo.

Salida: 0 = sin bloqueantes · 1 = con bloqueantes · 2 = error de entrada.
Requiere solo la biblioteca estándar de Python 3.8+.
"""
import argparse
import csv
import json
import os
import re
import sys
from collections import defaultdict

RF_PARENT_RE = re.compile(r"\bRF-\d{3}\b")
RF_ATOM_RE = re.compile(r"\bRF-\d{3}\.\d+\b")
CU_ID_RE = re.compile(r"^CU-(\d{3}|SYS-\d{2})$")
# Verbo en infinitivo (termina en ar/er/ir, opcionalmente con pronombre enclítico) + objeto
NAME_RE = re.compile(r"^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(ar|er|ir)(se|lo|la|los|las)?\s+\S+", re.UNICODE)
FORBIDDEN_NAME_WORDS = ("módulo", "modulo", "pantalla", "formulario", "menú", "menu", "gestión de", "gestion de")

ENUMS = {
    "matriz": {
        "patron": {"DIRECTO", "AGREGACION", "FACTORIZACION", "TRANSVERSAL"},
        "rol_en_cu": {"OBJETIVO", "PASO_PRINCIPAL", "FLUJO_ALTERNO", "EXCEPCION", "REGLA_NEGOCIO",
                      "COMPORTAMIENTO_INCLUIDO", "COMPORTAMIENTO_EXTENSION", "ESPECIALIZACION"},
        "nivel_rf": {"KITE", "SEA", "SUBFUNCTION"},
    },
    "catalogo": {
        "tipo_cu": {"BASE", "INCLUIDO", "EXTENSION", "ESPECIALIZADO"},
        "tipo_operacion": {"command", "query"},
        "ebp_actor_unico": {"SI", "NO", "NA"},
        "ebp_sesion_unica": {"SI", "NO", "NA"},
        "ebp_valor_observable": {"SI", "NO", "NA"},
    },
    "relaciones": {"tipo": {"INCLUDE", "EXTEND", "GENERALIZATION"}},
}
REQUIRED_COLS = {
    "matriz": ["vinculo_id", "rf_id", "cu_id", "patron", "rol_en_cu", "nivel_rf", "justificacion", "reglas_aplicadas"],
    "catalogo": ["cu_id", "nombre", "module_id", "actor_principal", "tipo_cu", "tipo_operacion",
                 "pasos_flujo_principal", "ebp_actor_unico", "ebp_sesion_unica", "ebp_valor_observable"],
    "relaciones": ["rel_id", "origen", "tipo", "destino", "extension_point", "condicion", "justificacion"],
}


class InputError(Exception):
    pass


def read_csv(path, kind):
    if not os.path.isfile(path):
        raise InputError(f"No existe el archivo: {path}")
    with open(path, newline="", encoding="utf-8-sig") as fh:
        reader = csv.DictReader(fh)
        cols = reader.fieldnames or []
        rows = [{k.strip(): (v or "").strip() for k, v in r.items() if k} for r in reader]
    if kind in REQUIRED_COLS:
        missing = [c for c in REQUIRED_COLS[kind] if c not in cols]
        if missing:
            raise InputError(f"{path}: faltan columnas {missing}; encontradas {cols}")
    return rows, cols


def read_text(path):
    if not os.path.isfile(path):
        raise InputError(f"No existe el archivo: {path}")
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def manifest_modules(text):
    mods = re.findall(r"module_id\s*:\s*[\"']?([A-Za-z0-9_.\-]+)", text)
    return sorted(set(mods))


def manifest_dag_validated(text):
    m = re.search(r"dag_validated\s*:\s*(\w+)", text)
    return None if not m else m.group(1).lower() == "true"


def atoms_from_fichas(fichas_dir, parents):
    """Devuelve {padre: set(atómicos)} buscando RF-NNN.N en RF-NNN.md (heurística, SUP-003)."""
    atoms = {}
    if not fichas_dir:
        return atoms
    if not os.path.isdir(fichas_dir):
        raise InputError(f"No existe el directorio de fichas: {fichas_dir}")
    for parent in parents:
        path = os.path.join(fichas_dir, f"{parent}.md")
        if os.path.isfile(path):
            found = {a for a in RF_ATOM_RE.findall(read_text(path)) if a.startswith(parent + ".")}
            if found:
                atoms[parent] = found
    return atoms


def longest_include_chain(edges):
    """Arcos include consecutivos máximos (A->B->C = 2). Ignora ciclos (se reportan aparte)."""
    memo = {}

    def depth(node, stack):
        if node in memo:
            return memo[node]
        best = 0
        for nxt in edges.get(node, ()):
            if nxt in stack:
                continue
            best = max(best, 1 + depth(nxt, stack | {nxt}))
        memo[node] = best
        return best

    worst, path_start = 0, None
    for n in list(edges):
        d = depth(n, {n})
        if d > worst:
            worst, path_start = d, n
    return worst, path_start


def find_cycles(graph):
    cycles, color, stack = [], {}, []

    def dfs(u):
        color[u] = 1
        stack.append(u)
        for v in graph.get(u, ()):
            if color.get(v, 0) == 0:
                dfs(v)
            elif color.get(v) == 1:
                cycles.append(stack[stack.index(v):] + [v])
        stack.pop()
        color[u] = 2

    for node in list(graph):
        if color.get(node, 0) == 0:
            dfs(node)
    return cycles


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--far04-dir", required=True)
    ap.add_argument("--inventario", required=True)
    ap.add_argument("--fichas-dir")
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--exclusiones", required=True)
    ap.add_argument("--rf-id-col", default="rf_id")
    ap.add_argument("--estado-col", default="estado")
    ap.add_argument("--estado-incluido", default="incluido")
    ap.add_argument("--core-modules", default="")
    ap.add_argument("--json")
    a = ap.parse_args(argv)

    findings = []  # (id, severidad, regla, detalle)

    def add(fid, sev, reg, detail):
        findings.append({"id": fid, "severidad": sev, "regla": reg, "detalle": detail})

    try:
        matriz, _ = read_csv(os.path.join(a.far04_dir, "far04-matriz-rf-cu.csv"), "matriz")
        catalogo, _ = read_csv(os.path.join(a.far04_dir, "far04-catalogo-cu.csv"), "catalogo")
        relaciones, _ = read_csv(os.path.join(a.far04_dir, "far04-relaciones-uml.csv"), "relaciones")
        inv, inv_cols = read_csv(a.inventario, "inventario")
        for col in (a.rf_id_col, a.estado_col):
            if col not in inv_cols:
                raise InputError(f"{a.inventario}: no existe la columna '{col}'; encontradas {inv_cols}")
        manifest_txt = read_text(a.manifest)
        excl_txt = read_text(a.exclusiones)
    except InputError as exc:
        print(f"ERROR DE ENTRADA: {exc}", file=sys.stderr)
        return 2

    # --- Gate G0 (REG-047)
    dag = manifest_dag_validated(manifest_txt)
    if dag is not True:
        add("G0", "BLOQUEANTE", "REG-047", f"dag_validated = {dag!r} (se exige true)")

    # --- Universo (REG-049, AMB-001/002)
    universe_parents = {r[a.rf_id_col] for r in inv if r[a.estado_col].lower() == a.estado_incluido.lower()}
    out_of_universe = {r[a.rf_id_col] for r in inv} - universe_parents
    atoms = atoms_from_fichas(a.fichas_dir, universe_parents)
    universe_atoms = set()
    for p in universe_parents:
        universe_atoms |= atoms.get(p, {p})  # sin atómicos definidos: el padre es la unidad

    # --- Vocabulario de columnas
    for kind, rows in (("matriz", matriz), ("catalogo", catalogo), ("relaciones", relaciones)):
        for i, r in enumerate(rows, start=2):
            for col, allowed in ENUMS[kind].items():
                if r.get(col, "") not in allowed:
                    add("VOC", "BLOQUEANTE", "REG-016/035", f"{kind} fila {i}: {col}='{r.get(col)}' no ∈ {sorted(allowed)}")

    cu_ids = {r["cu_id"] for r in catalogo}
    cat = {r["cu_id"]: r for r in catalogo}

    # --- IDs de CU y nombres (CHK-A2, REG-028)
    for cid, r in cat.items():
        if not CU_ID_RE.match(cid):
            add("CHK-A2", "BLOQUEANTE", "REG-028", f"{cid}: ID no cumple ^CU-(NNN|SYS-NN)$")
        name = r["nombre"]
        if not NAME_RE.match(name) or any(w in name.lower() for w in FORBIDDEN_NAME_WORDS):
            add("CHK-A2", "BLOQUEANTE", "REG-028", f"{cid} '{name}': no es 'Verbo infinitivo + objeto'")

    # --- Matriz: RF fuera de universo, exclusiones, CU inexistente
    excluded_tokens = set(RF_PARENT_RE.findall(excl_txt)) | set(RF_ATOM_RE.findall(excl_txt))
    rf_to_cu, cu_to_rf = defaultdict(set), defaultdict(set)
    for i, r in enumerate(matriz, start=2):
        rf, cu = r["rf_id"], r["cu_id"]
        parent = rf.split(".")[0] if RF_ATOM_RE.match(rf) else rf
        if cu not in cu_ids:
            add("TRZ", "BLOQUEANTE", "REG-020", f"matriz fila {i}: {cu} no existe en el catálogo")
        if parent not in universe_parents:
            tag = "fuera de universo (excluido/huérfano)" if parent in out_of_universe else "no existe en inventario"
            add("CHK-D3", "BLOQUEANTE", "REG-049", f"matriz fila {i}: {rf} {tag}")
        if rf in excluded_tokens or parent in excluded_tokens:
            add("CHK-D3", "BLOQUEANTE", "REG-048", f"matriz fila {i}: {rf} figura en EXC-wont-have")
        if not r["justificacion"] or not r["reglas_aplicadas"]:
            add("CHK-C4", "BLOQUEANTE", "REG-036", f"matriz fila {i}: {rf}→{cu} sin justificación o sin regla aplicada")
        # Coherencia patrón/nivel (REG-005/007/017)
        if r["patron"] == "DIRECTO" and r["nivel_rf"] != "SEA":
            add("COH", "BLOQUEANTE", "REG-005", f"fila {i}: DIRECTO exige nivel SEA ({rf})")
        if r["patron"] == "FACTORIZACION" and r["nivel_rf"] != "KITE":
            add("COH", "BLOQUEANTE", "REG-007", f"fila {i}: FACTORIZACION exige nivel KITE ({rf})")
        if r["nivel_rf"] == "SUBFUNCTION" and r["rol_en_cu"] == "OBJETIVO":
            add("COH", "BLOQUEANTE", "REG-004/017", f"fila {i}: RF SUBFUNCTION no puede ser OBJETIVO del CU ({rf})")
        rf_to_cu[rf].add(cu)
        cu_to_rf[cu].add(rf)

    for rf, cus in rf_to_cu.items():
        r_pat = {m["patron"] for m in matriz if m["rf_id"] == rf}
        if "FACTORIZACION" in r_pat and len(cus) < 2:
            add("COH", "BLOQUEANTE", "REG-007", f"{rf}: FACTORIZACION con < 2 CU destino")

    # Cobertura atómica: un padre mapeado como tal cubre sus atómicos sólo si no tiene atómicos definidos
    covered_atoms = set()
    for rf in rf_to_cu:
        if RF_ATOM_RE.match(rf):
            covered_atoms.add(rf)
        elif rf not in atoms:
            covered_atoms.add(rf)
        else:
            add("AMB-001", "ADVERTENCIA", "AMB-001", f"{rf} vinculado como padre pero tiene atómicos {sorted(atoms[rf])}: vincule cada atómico")
    orphans = sorted(universe_atoms - covered_atoms)
    total = len(universe_atoms)
    par01 = 100.0 * (total - len(orphans)) / total if total else 0.0
    covered_parents = {u.split(".")[0] for u in covered_atoms}
    par01_parent = 100.0 * len(universe_parents & covered_parents) / len(universe_parents) if universe_parents else 0.0
    if total == 0:
        add("PAR-01", "BLOQUEANTE", "REG-021", "Universo de RF vacío: revise --estado-incluido / columnas")
    if par01 < 100.0:
        add("PAR-01", "BLOQUEANTE", "REG-021", f"Cobertura atómica {par01:.2f}% (< 100%)")
    if orphans:
        add("PAR-02", "BLOQUEANTE", "REG-022", f"{len(orphans)} RF huérfanos: {', '.join(orphans)}")

    # PAR-03 gold plating
    gold = sorted(c for c in cu_ids if not cu_to_rf.get(c))
    if gold:
        add("PAR-03", "BLOQUEANTE", "REG-023", f"{len(gold)} CU sin RF: {', '.join(gold)}")

    # --- Relaciones UML
    include_edges, graph, extend_bases = defaultdict(set), defaultdict(set), defaultdict(set)
    include_in = defaultdict(set)
    for i, r in enumerate(relaciones, start=2):
        o, t, d = r["origen"], r["tipo"], r["destino"]
        for x in (o, d):
            if x not in cu_ids:
                add("CHK-B2", "BLOQUEANTE", "REG-010/013", f"relación fila {i}: {x} no existe en el catálogo")
        if o == d:
            add("CHK-B3", "BLOQUEANTE", "REG-032", f"relación fila {i}: autorrelación {o}")
        if t == "INCLUDE":
            include_edges[o].add(d)
            include_in[d].add(o)
            graph[o].add(d)
            if cat.get(d, {}).get("tipo_cu") != "INCLUIDO":
                add("CHK-B2", "BLOQUEANTE", "REG-010", f"fila {i}: destino de INCLUDE {d} debe ser tipo_cu=INCLUIDO (¿flecha invertida?)")
        elif t == "EXTEND":
            graph[o].add(d)
            extend_bases[o].add(d)
            if not r["extension_point"]:
                add("CHK-B2", "BLOQUEANTE", "REG-013", f"fila {i}: EXTEND {o}→{d} sin extension_point")
            if not r["condicion"]:
                add("CHK-B2", "BLOQUEANTE", "REG-012", f"fila {i}: EXTEND {o}→{d} sin condición")
            if cat.get(o, {}).get("tipo_cu") != "EXTENSION":
                add("CHK-B2", "BLOQUEANTE", "REG-013", f"fila {i}: origen de EXTEND {o} debe ser tipo_cu=EXTENSION (¿flecha invertida?)")
        elif t == "GENERALIZATION":
            graph[o].add(d)
            if cat.get(o, {}).get("tipo_cu") != "ESPECIALIZADO":
                add("UML", "ADVERTENCIA", "REG-014", f"fila {i}: hijo {o} debería tener tipo_cu=ESPECIALIZADO")

    for c, r in cat.items():
        if r["tipo_cu"] == "INCLUIDO" and len(include_in.get(c, ())) < 2:
            add("CHK-B4", "BLOQUEANTE", "REG-009/011", f"{c} incluido por {len(include_in.get(c, ()))} CU base (se exigen ≥ 2)")
        if r["tipo_cu"] == "EXTENSION" and not extend_bases.get(c):
            add("UML", "BLOQUEANTE", "REG-013", f"{c} es EXTENSION pero no extiende a ningún CU")
        if r["tipo_cu"] in ("BASE", "ESPECIALIZADO") and not r["actor_principal"]:
            add("CHK-B1", "BLOQUEANTE", "REG-031", f"{c} sin actor principal")
        if r["tipo_cu"] == "BASE":
            for col, reg in (("ebp_actor_unico", "REG-001"), ("ebp_sesion_unica", "REG-002"), ("ebp_valor_observable", "REG-003")):
                if r[col] != "SI":
                    add("CHK-A1", "BLOQUEANTE", reg, f"{c}: {col}={r[col]}")
            if "," in r["actor_principal"] or ";" in r["actor_principal"]:
                add("CHK-A1", "BLOQUEANTE", "REG-001", f"{c}: más de un actor principal ({r['actor_principal']})")
            rfs = cu_to_rf.get(c, set())
            if rfs and all(m["nivel_rf"] == "SUBFUNCTION" for m in matriz if m["cu_id"] == c):
                add("CHK-A4", "BLOQUEANTE", "REG-004", f"{c}: CU base compuesto solo por RF SUBFUNCTION (CRUD atómico)")

    for cyc in find_cycles(graph):
        add("CHK-B3", "BLOQUEANTE", "REG-032", "Ciclo: " + " → ".join(cyc))

    par04, start = longest_include_chain(include_edges)
    if par04 > 2:
        add("PAR-04", "ADVERTENCIA", "REG-024", f"Profundidad include {par04} (> 2) desde {start}")

    # PAR-05 (bosquejo)
    for c, r in cat.items():
        try:
            n = int(r["pasos_flujo_principal"])
        except ValueError:
            add("PAR-05", "ADVERTENCIA", "REG-025", f"{c}: pasos_flujo_principal no numérico")
            continue
        if not 3 <= n <= 9:
            add("PAR-05", "ADVERTENCIA", "REG-025", f"{c}: {n} pasos (fuera de 3–9)")

    # PAR-06
    sea = [c for c, r in cat.items() if r["tipo_cu"] in ("BASE", "ESPECIALIZADO")]
    dens = [len(cu_to_rf.get(c, ())) for c in sea]
    par06 = sum(dens) / len(dens) if dens else 0.0
    if dens and not 1 <= par06 <= 5:
        add("PAR-06", "INFORMATIVO", "REG-026", f"Densidad promedio {par06:.2f} fuera de 1–5")
    for c in sea:
        if len(cu_to_rf.get(c, ())) > 8:
            add("PAR-06", "INFORMATIVO", "REG-026", f"{c}: {len(cu_to_rf[c])} RF (> 8, posible monolito)")

    # CHK-D1 módulos + PAR-07
    modules = manifest_modules(manifest_txt)
    if not modules:
        add("CHK-D1", "BLOQUEANTE", "REG-040", "No se encontraron module_id en el manifiesto")
    for c, r in cat.items():
        if modules and r["module_id"] not in modules:
            add("CHK-D1", "BLOQUEANTE", "REG-040", f"{c}: module_id '{r['module_id']}' no está en la lista cerrada")
    core = {m.strip() for m in a.core_modules.split(",") if m.strip()} or {
        m for m in modules if re.search(r"core|shared|transversal|common", m, re.I)}
    cross, cross_bad = 0, []
    for r in relaciones:
        if r["tipo"] in ("INCLUDE", "EXTEND") and r["origen"] in cat and r["destino"] in cat:
            mo, md = cat[r["origen"]]["module_id"], cat[r["destino"]]["module_id"]
            if mo != md:
                cross += 1
                target = md if r["tipo"] == "INCLUDE" else mo
                if target not in core:
                    cross_bad.append(f"{r['rel_id']} ({mo}→{md})")
    if cross_bad:
        add("PAR-07", "ADVERTENCIA", "REG-027", f"{len(cross_bad)} relaciones cruzan módulos fuera de Core: {', '.join(cross_bad)}")

    blocking = [f for f in findings if f["severidad"] == "BLOQUEANTE"]
    metrics = {
        "rf_universo_padres": len(universe_parents), "rf_universo_atomicos": total,
        "rf_fuera_de_universo": sorted(out_of_universe), "cu_total": len(cu_ids),
        "PAR-01_atomico_pct": round(par01, 2), "PAR-01_padre_pct": round(par01_parent, 2),
        "PAR-02_huerfanos": len(orphans), "PAR-03_gold_plating": len(gold),
        "PAR-04_profundidad_include": par04, "PAR-06_densidad_promedio": round(par06, 2),
        "PAR-07_relaciones_cruzadas": cross, "PAR-07_fuera_de_core": len(cross_bad),
        "modulos_manifiesto": modules, "modulos_core": sorted(core),
        "bloqueantes": len(blocking),
        "advertencias": sum(f["severidad"] == "ADVERTENCIA" for f in findings),
        "informativos": sum(f["severidad"] == "INFORMATIVO" for f in findings),
    }

    print("# Resultado audit_far04.py (SKL-F1-CU-001)\n")
    print("| Métrica | Valor |\n| :--- | :--- |")
    for k, v in metrics.items():
        print(f"| {k} | {v} |")
    print("\n| # | ID | Severidad | Regla | Detalle |\n| :--- | :--- | :--- | :--- | :--- |")
    for n, f in enumerate(findings, 1):
        print(f"| {n} | {f['id']} | {f['severidad']} | {f['regla']} | {f['detalle']} |")
    print(f"\n**Dictamen mecánico:** {'BLOQUEANTES PRESENTES' if blocking else 'SIN BLOQUEANTES'}")
    if a.json:
        with open(a.json, "w", encoding="utf-8") as fh:
            json.dump({"metricas": metrics, "hallazgos": findings}, fh, ensure_ascii=False, indent=2)
    return 1 if blocking else 0


if __name__ == "__main__":
    sys.exit(main())
