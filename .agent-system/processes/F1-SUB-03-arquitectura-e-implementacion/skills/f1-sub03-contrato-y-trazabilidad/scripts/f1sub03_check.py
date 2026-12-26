#!/usr/bin/env python3
"""f1sub03_check.py — Herramienta determinista de F1-SUB-03 (HER-01).

Subcomandos:
  entradas  Resuelve y valida las entradas de F1-SUB-02 (gate G-00).
  g07       Verificación automática del gate G-07 (F1-ART-06-GO-FIRST).
  g08       Verificación automática del gate G-08 (F1-ART-07-PLAN-IMPLEMENTACION).
  g09       Verificación automática del gate G-09 (F1-ART-08-ARQUITECTURA).

Códigos de salida: 0 = todas las comprobaciones OK · 1 = hay comprobaciones fallidas
                   2 = BLOQUEADO (DICTAMEN-F1-06 = FAIL) · 3 = entrada faltante o ilegible.
Solo lee archivos; la única escritura es el JSON indicado en --salida.
Requiere Python >= 3.9 y PyYAML.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import sys
from pathlib import Path

try:
    import yaml
except ImportError:  # pragma: no cover
    print("ERROR: falta PyYAML (pip install pyyaml)", file=sys.stderr)
    sys.exit(3)

# --- Patrones normativos (REG-025, REG-027, REG-028, REG-030b, REG-031b) ---
RE_RF = re.compile(r"^RF-[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-[0-9]{3,4}$")
RE_CU = re.compile(r"^CU-[0-9]{3,4}$")
RE_MODULE = re.compile(r"^[a-z][a-z0-9_]{2,31}$")
RE_CONTRACT = re.compile(r"^v[1-9][0-9]*$")
LENGUAJES = {"GO_ONLY", "GO_PLUS_PYTHON", "GO_PLUS_RUST", "GO_PLUS_PYTHON_RUST"}
DIST_KEYS = {"GO_ONLY": "go_only", "GO_PLUS_PYTHON": "go_plus_python",
             "GO_PLUS_RUST": "go_plus_rust", "GO_PLUS_PYTHON_RUST": "go_plus_python_rust"}
MATURITY = {"L1_ENCAPSULATED", "L2_EXTRACTION_READY", "L3_MICROSERVICE"}
TRANSPORT = {"in_process", "http_rest", "grpc", "async_event"}
SEVERIDADES_MITIGACION = {"critico", "crítico", "alto"}


class Informe:
    def __init__(self, gate: str):
        self.gate = gate
        self.checks: list[dict] = []
        self.datos: dict = {}

    def add(self, cid: str, ok: bool, detalle: str = "", evidencia=None):
        item = {"id": cid, "ok": bool(ok), "detalle": detalle}
        if evidencia:
            item["evidencia"] = evidencia[:50] if isinstance(evidencia, list) else evidencia
        self.checks.append(item)

    @property
    def ok(self) -> bool:
        return all(c["ok"] for c in self.checks)

    def volcar(self, salida: str | None) -> int:
        doc = {"gate": self.gate, "resultado": "PASS" if self.ok else "FAIL",
               "checks": self.checks, "datos": self.datos}
        texto = json.dumps(doc, ensure_ascii=False, indent=2)
        if salida:
            Path(salida).parent.mkdir(parents=True, exist_ok=True)
            Path(salida).write_text(texto, encoding="utf-8")
        print(texto)
        return 0 if self.ok else 1


def leer_yaml(p: Path):
    with p.open(encoding="utf-8") as f:
        return yaml.safe_load(f)


def buscar(raiz: Path, nombre: str, dirs: bool = True):
    """Primer directorio (o archivo) llamado `nombre` bajo raiz; None si no existe."""
    if (raiz / nombre).exists():
        return raiz / nombre
    for p in sorted(raiz.rglob(nombre)):
        if p.is_dir() == dirs:
            return p
    return None


def cargar_manifest_dominio(p: Path):
    """SUP-001: modules[].{module_id, code?, submodules[].{submodule_id, code?}}.
    Admite también claves en español (modulos / submodulos)."""
    data = leer_yaml(p) or {}
    mods = data.get("modules") or data.get("modulos") or []
    modulos, codigo_a_modulo, sub_por_modulo = [], {}, {}
    for m in mods:
        if isinstance(m, str):
            mid, code, subs = m, None, []
        else:
            mid = m.get("module_id") or m.get("id")
            code = m.get("code") or m.get("codigo")
            subs = m.get("submodules") or m.get("submodulos") or []
        if not mid:
            continue
        modulos.append(mid)
        codigo_a_modulo[(code or mid).upper()] = mid
        codigo_a_modulo[mid.upper()] = mid
        sub_ids = []
        for s in subs:
            sid = s if isinstance(s, str) else (s.get("submodule_id") or s.get("id"))
            scode = None if isinstance(s, str) else (s.get("code") or s.get("codigo"))
            if sid:
                sub_ids.append({"submodule_id": sid, "code": (scode or sid).upper()})
        sub_por_modulo[mid] = sub_ids
    return modulos, codigo_a_modulo, sub_por_modulo


def veredicto_dictamen(p: Path) -> str | None:
    texto = p.read_text(encoding="utf-8", errors="replace")
    for linea in texto.splitlines():
        if "veredicto" in linea.lower() or "resultado" in linea.lower():
            m = re.search(r"\b(FAIL|WARN|PASS)\b", linea)
            if m:
                return m.group(1)
    tokens = set(re.findall(r"\b(FAIL|WARN|PASS)\b", texto))
    for v in ("FAIL", "WARN", "PASS"):  # precedencia FAIL > WARN > PASS
        if v in tokens:
            return v
    return None


def filas_csv(p: Path) -> list[dict]:
    with p.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


# ---------------------------------------------------------------- entradas (G-00)
def cmd_entradas(a) -> int:
    inf = Informe("G-00")
    raiz = Path(a.raiz).resolve()
    if not raiz.is_dir():
        print(f"ERROR: no existe la raíz {raiz}", file=sys.stderr)
        return 3

    alin = buscar(raiz, "F1-ART-05-ALINEACION")
    dictamen = (alin / "DICTAMEN-F1-06.md") if alin else None
    if not dictamen or not dictamen.exists():
        inf.add("G00-01", False, "No se encontró F1-ART-05-ALINEACION/DICTAMEN-F1-06.md")
        inf.volcar(a.salida)
        return 3
    ver = veredicto_dictamen(dictamen)
    inf.add("G00-01", ver in {"PASS", "WARN"}, f"Veredicto F1-PRO-06: {ver}")
    if ver == "FAIL" or ver is None:
        inf.datos["escenario"] = "BLOQUEADO"
        inf.volcar(a.salida)
        return 2

    log_cor = alin / "correccion" / "correcciones-aplicadas.csv"
    con_correcciones = log_cor.exists() and len(filas_csv(log_cor)) > 0
    work = alin / "correccion" / "work"
    if con_correcciones:
        escenario = "PASS_WARN_CON_CORRECCIONES"
        pk = work / "PK-V5.1"
        lt5 = work / "Lt-V5.1"
        lt6 = work / "Lt-V6.1"
    else:
        escenario = "PASS_SIN_CORRECCIONES"
        if ver == "WARN":
            inf.add("G00-02", False, "WARN sin correcciones-aplicadas.csv: escenario no previsto por la tabla de entrada")
        pk = buscar(raiz, "F1-ART-03-PK-V5")
        lt5 = buscar(raiz, "dds-f1-cu-modularizacion")
        lt6 = buscar(raiz, "dds-f1-cu-especificacion")
    inf.datos["escenario"] = escenario
    for cid, nombre, p in (("G00-03", "PK", pk), ("G00-04", "Lt-V5", lt5), ("G00-05", "Lt-V6", lt6)):
        inf.add(cid, bool(p and p.is_dir()), f"Paquete {nombre}: {p}")
    dman = buscar(raiz, "domain-manifest.yaml", dirs=False)
    exc = buscar(raiz, "EXC-wont-have.yaml", dirs=False)
    inf.add("G00-06", bool(dman), f"domain-manifest.yaml: {dman}")
    inf.add("G00-07", bool(exc), f"EXC-wont-have.yaml: {exc}")
    if not (pk and pk.is_dir() and lt6 and lt6.is_dir() and dman):
        inf.volcar(a.salida)
        return 3

    # Cardinalidad N y M (REG-009)
    rf_files = sorted((pk / "especificaciones").glob("RF-*.md")) if (pk / "especificaciones").is_dir() else []
    rf_ids = [f.stem for f in rf_files]
    cu_ids = sorted({f.stem for f in lt6.rglob("CU-*.md")})
    malos_rf = [r for r in rf_ids if not RE_RF.match(r)]
    malos_cu = [c for c in cu_ids if not RE_CU.match(c)]
    inf.add("G00-08", len(rf_ids) > 0 and not malos_rf, f"N = {len(rf_ids)} RF; IDs no conformes: {len(malos_rf)}", malos_rf)
    inf.add("G00-09", len(cu_ids) > 0 and not malos_cu, f"M = {len(cu_ids)} CU; IDs no conformes: {len(malos_cu)}", malos_cu)

    # Estado de la cola de PK (REG-006)
    cola = pk / "_estado" / "cola.csv"
    if cola.exists():
        filas = filas_csv(cola)
        estados = {(r.get("estado") or r.get("status") or "").strip().upper() for r in filas}
        no_term = [r for r in filas if (r.get("estado") or r.get("status") or "").strip().upper() not in {"TERMINADO", ""}]
        inf.add("G00-10", not no_term, f"cola.csv: estados {sorted(estados)}; no terminales: {len(no_term)}")
    else:
        inf.add("G00-10", False, "Falta PK/_estado/cola.csv")

    # Sellos SHA-256 (REG-008, recomendada)
    man = pk / "manifest-pk-v5.yaml"
    if man.exists():
        malos = []
        data = leer_yaml(man) or {}
        entradas = data.get("artefactos") or data.get("artifacts") or data.get("files") or []
        for e in entradas if isinstance(entradas, list) else []:
            ruta, sello = e.get("path") or e.get("ruta"), e.get("sha256")
            if ruta and sello and (pk / ruta).exists():
                if hashlib.sha256((pk / ruta).read_bytes()).hexdigest() != sello:
                    malos.append(ruta)
        inf.add("G00-11", not malos, f"Sellos SHA-256 discrepantes: {len(malos)} (recomendada)", malos)
    else:
        inf.add("G00-11", True, "manifest-pk-v5.yaml no encontrado: verificación de sellos omitida (recomendada) [OBS]")

    modulos, cod2mod, subs = cargar_manifest_dominio(dman)
    inf.add("G00-12", len(modulos) > 0 and all(RE_MODULE.match(m) for m in modulos),
            f"Módulos en domain-manifest: {modulos}")
    sin_modulo = [r for r in rf_ids if r.split("-")[1] not in cod2mod]
    inf.add("G00-13", not sin_modulo, f"RF cuyo código de módulo no está en domain-manifest: {len(sin_modulo)}", sin_modulo)

    # EXC-wont-have (REG-012): ningún RF activo debe figurar como excluido
    excluidos = set()
    if exc:
        texto = exc.read_text(encoding="utf-8", errors="replace")
        excluidos = set(re.findall(r"RF-[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-[0-9]{3,4}", texto))
    choque = sorted(set(rf_ids) & excluidos)
    inf.add("G00-14", not choque, f"RF presentes a la vez en PK y en EXC-wont-have: {len(choque)}", choque)

    inf.datos.update({
        "raiz": str(raiz), "veredicto_f1_06": ver,
        "rutas": {"pk": str(pk), "lt_v5": str(lt5) if lt5 else None, "lt_v6": str(lt6),
                  "dictamen_f1_06": str(dictamen), "correcciones": str(log_cor) if con_correcciones else None,
                  "domain_manifest": str(dman), "exc_wont_have": str(exc) if exc else None,
                  "matriz_v4": str(pk / "trazabilidad" / "matriz-v4-rf-acc.csv")},
        "N": len(rf_ids), "M": len(cu_ids), "rf_ids": rf_ids, "cu_ids": cu_ids,
        "modulos": modulos, "codigo_a_modulo": cod2mod, "submodulos": subs,
    })
    return inf.volcar(a.salida)


def cargar_entradas(p: str) -> dict:
    data = json.loads(Path(p).read_text(encoding="utf-8"))
    return data.get("datos", data)


def cobertura(inf, cid, carpeta: Path, prefijo: str, ids: list[str], etiqueta: str):
    esperados = {f"{prefijo}{i}.md" for i in ids}
    reales = {f.name for f in carpeta.glob("*.md")} if carpeta.is_dir() else set()
    faltan, sobran = sorted(esperados - reales), sorted(reales - esperados)
    inf.add(cid, not faltan and not sobran,
            f"{etiqueta}: esperados {len(esperados)}, presentes {len(reales)}, faltan {len(faltan)}, huérfanos {len(sobran)}",
            faltan + sobran)


def es_dag(nodos: set[str], aristas: list[tuple[str, str]]):
    """Kahn; devuelve (es_dag, orden, nodos_en_ciclo)."""
    grado = {n: 0 for n in nodos}
    ady = {n: [] for n in nodos}
    for o, d in aristas:
        ady.setdefault(o, []).append(d)
        grado.setdefault(d, 0)
        grado.setdefault(o, 0)
        grado[d] += 1
    cola = sorted(n for n, g in grado.items() if g == 0)
    orden = []
    while cola:
        n = cola.pop(0)
        orden.append(n)
        for d in ady.get(n, []):
            grado[d] -= 1
            if grado[d] == 0:
                cola.append(d)
    ciclo = sorted(n for n, g in grado.items() if g > 0)
    return not ciclo, orden, ciclo


# ---------------------------------------------------------------- G-07
def cmd_g07(a) -> int:
    inf = Informe("G-07")
    e = cargar_entradas(a.entradas)
    art = Path(a.art06)
    cobertura(inf, "G07-01a", art / "rf", "GO-", e["rf_ids"], "rf/GO-RF-*.md")
    cobertura(inf, "G07-01b", art / "cu", "GO-", e["cu_ids"], "cu/GO-CU-*.md")
    for f in ("00_INDICE_F1_PRO_07.md", "estandares-implementacion-go-first.md",
              "catalogo-decisiones.yaml", "catalogo-decisiones.json"):
        inf.add(f"G07-00:{f}", (art / f).exists(), f"Artefacto integral {f}")
    cy, cj = art / "catalogo-decisiones.yaml", art / "catalogo-decisiones.json"
    if not (cy.exists() and cj.exists()):
        return inf.volcar(a.salida)
    y = leer_yaml(cy) or {}
    j = json.loads(cj.read_text(encoding="utf-8"))
    inf.add("G07-04a", y == j, "catalogo-decisiones.yaml y .json son idénticos tras parseo")
    items_rf, items_cu = y.get("items_rf") or [], y.get("items_cu") or []
    res = y.get("resumen") or {}
    inf.add("G07-04b", res.get("total_rf") == len(e["rf_ids"]) == len(items_rf)
            and res.get("total_cu") == len(e["cu_ids"]) == len(items_cu)
            and res.get("total_documentos_individuales") == len(e["rf_ids"]) + len(e["cu_ids"]),
            f"Totales: resumen={res.get('total_rf')}/{res.get('total_cu')}, items={len(items_rf)}/{len(items_cu)}, "
            f"entrada={len(e['rf_ids'])}/{len(e['cu_ids'])}")
    inf.add("G07-04c", {i.get("id") for i in items_rf} == set(e["rf_ids"])
            and {i.get("id") for i in items_cu} == set(e["cu_ids"]), "IDs del catálogo = IDs de entrada (S3-R05)")
    todos = items_rf + items_cu
    sin_md = [i.get("id") for i in todos if not (art / str(i.get("archivo_md", ""))).exists()]
    inf.add("G07-04d", not sin_md, "Todo archivo_md del catálogo existe", sin_md)
    mods = set(e["modulos"])
    fuera = [i.get("id") for i in todos if i.get("module_id") not in mods]
    inf.add("G07-02", not fuera, "Todo module_id pertenece a domain-manifest.yaml", fuera)
    leng_mal = [i.get("id") for i in todos if i.get("lenguaje") not in LENGUAJES]
    inf.add("G07-03a", not leng_mal, f"lenguaje ∈ {sorted(LENGUAJES)}", leng_mal)
    sin_adr = []
    adr_dir = art / "adr-satelites"
    adrs = {f.stem for f in adr_dir.glob("ADR-SAT-*.md")} if adr_dir.is_dir() else set()
    for i in todos:
        if i.get("lenguaje") != "GO_ONLY":
            refs = i.get("adr_refs") or []
            if not refs or any(r not in adrs and not any(x.startswith(r) for x in adrs) for r in refs):
                sin_adr.append(i.get("id"))
        for c in i.get("componentes") or []:
            if c.get("lenguaje") in {"PYTHON", "RUST"} and not c.get("adr"):
                sin_adr.append(f"{i.get('id')}:{c.get('nombre')}")
    inf.add("G07-03b", not sin_adr, "Toda delegación a Python/Rust tiene ADR-SAT existente", sorted(set(sin_adr)))
    orq = [i.get("id") for i in todos for c in (i.get("componentes") or [])
           if c.get("lenguaje") in {"PYTHON", "RUST"} and c.get("persistencia_bd_negocio")]
    inf.add("G07-03c", not orq, "Ningún componente Python/Rust escribe en la BD de negocio (S3-R03)", orq)
    dist = res.get("distribucion_lenguaje") or {}
    conteo = {v: 0 for v in DIST_KEYS.values()}
    for i in todos:
        if i.get("lenguaje") in DIST_KEYS:
            conteo[DIST_KEYS[i["lenguaje"]]] += 1
    inf.add("G07-04e", all(dist.get(k, 0) == v for k, v in conteo.items()),
            f"distribucion_lenguaje declarada {dist} vs calculada {conteo}")
    tipo_mal = [i.get("id") for i in items_cu if i.get("tipo_cqrs") not in {"command", "query"}]
    inf.add("G07-05", not tipo_mal, "Todo CU declara tipo_cqrs command|query", tipo_mal)
    rf_set = set(e["rf_ids"])
    cu_rf_mal = [i.get("id") for i in items_cu if not set(i.get("rf_refs") or []) <= rf_set or not i.get("rf_refs")]
    inf.add("G07-06", not cu_rf_mal, "rf_refs de cada CU no vacío y ⊆ RF de entrada", cu_rf_mal)
    rf_cubiertos = {r for i in items_cu for r in (i.get("rf_refs") or [])}
    huerf = sorted(rf_set - rf_cubiertos)
    inf.add("G07-07", not huerf, "Todo RF está agrupado en ≥1 CU (sin huérfanos; CON-003)", huerf)
    return inf.volcar(a.salida)


# ---------------------------------------------------------------- utilidades G-08/G-09
SQL_REF = re.compile(r"\b(?:FROM|JOIN|INTO|UPDATE|TABLE)\s+\"?([a-z][a-z0-9_]*)\"?\.\"?[a-z_][a-z0-9_]*", re.I)
IMPORT_INT = re.compile(r"internal/modules/([a-z][a-z0-9_]*)/(domain|application|adapters)\b")


def violaciones_fas002(texto: str, propio: str, modulos: set[str]) -> list[str]:
    v = []
    for m in SQL_REF.finditer(texto):
        esquema = m.group(1).lower()
        if esquema == "public":
            v.append(f"uso del esquema public: '{m.group(0)}'")
        elif esquema in modulos and esquema != propio:
            v.append(f"SQL cruzado hacia esquema '{esquema}': '{m.group(0)}'")
    for m in IMPORT_INT.finditer(texto):
        if m.group(1) != propio:
            v.append(f"acceso a internos de '{m.group(1)}': '{m.group(0)}'")
    return v


def modulo_de(meta_id: str, cat: dict) -> str | None:
    for i in (cat.get("items_rf") or []) + (cat.get("items_cu") or []):
        if i.get("id") == meta_id:
            return i.get("module_id")
    return None


# ---------------------------------------------------------------- G-08
def cmd_g08(a) -> int:
    inf = Informe("G-08")
    e = cargar_entradas(a.entradas)
    art6, art7 = Path(a.art06), Path(a.art07)
    cat = leer_yaml(art6 / "catalogo-decisiones.yaml") or {}
    cobertura(inf, "G08-01a", art7 / "rf", "IMP-", e["rf_ids"], "rf/IMP-RF-*.md")
    cobertura(inf, "G08-01b", art7 / "cu", "IMP-", e["cu_ids"], "cu/IMP-CU-*.md")
    activos = sorted({i.get("module_id") for i in (cat.get("items_rf") or []) + (cat.get("items_cu") or [])} - {None})
    cobertura(inf, "G08-01c", art7 / "modulos", "PLAN-MOD-", activos, "modulos/PLAN-MOD-*.md")
    pm = art7 / "plan-maestro-modulos.yaml"
    if not pm.exists():
        inf.add("G08-02", False, "Falta plan-maestro-modulos.yaml")
        return inf.volcar(a.salida)
    plan = leer_yaml(pm) or {}
    mods = plan.get("modulos") or []
    ids = {m.get("module_id") for m in mods}
    inf.add("G08-02a", ids == set(activos), f"Módulos del plan = módulos activos del catálogo ({sorted(ids)})")
    registrados = set(e["modulos"])
    aristas, desconocidas = [], []
    for m in mods:
        for d in m.get("depends_on") or []:
            if d not in registrados:
                desconocidas.append(f"{m.get('module_id')}->{d}")
            aristas.append((d, m.get("module_id")))  # d se construye antes que m
    inf.add("G08-02b", not desconocidas, "depends_on solo referencia módulos registrados", desconocidas)
    dag, orden, ciclo = es_dag(ids | {d for d, _ in aristas}, aristas)
    inf.add("G08-02c", dag, f"Grafo de módulos es DAG; nodos en ciclo: {ciclo}", ciclo)
    declarado = plan.get("orden_topologico") or []
    pos = {n: k for k, n in enumerate(declarado)}
    orden_ok = set(declarado) == ids and all(pos.get(o, -1) < pos.get(d, -1) for o, d in aristas)
    inf.add("G08-02d", orden_ok, f"orden_topologico declarado respeta las dependencias: {declarado}")
    viol = []
    for f in list((art7 / "rf").glob("*.md")) + list((art7 / "cu").glob("*.md")):
        propio = modulo_de(f.stem.removeprefix("IMP-"), cat)
        for x in violaciones_fas002(f.read_text(encoding="utf-8", errors="replace"), propio, registrados):
            viol.append(f"{f.name}: {x}")
    for f in (art7 / "modulos").glob("PLAN-MOD-*.md"):
        propio = f.stem.removeprefix("PLAN-MOD-")
        for x in violaciones_fas002(f.read_text(encoding="utf-8", errors="replace"), propio, registrados):
            viol.append(f"{f.name}: {x}")
    inf.add("G08-03", not viol, f"Cero violaciones FAS-002 detectables (SQL cruzado, esquema public, internos ajenos): {len(viol)}", viol)
    md = art7 / "matriz-desafios-riesgos.csv"
    if md.exists():
        filas = filas_csv(md)
        sin_mit = [r.get("desafio_id") or r.get("id") for r in filas
                   if (r.get("severidad") or "").strip().lower() in SEVERIDADES_MITIGACION
                   and not (r.get("mitigacion") or "").strip()]
        inf.add("G08-04", not sin_mit, f"Desafíos Crítico/Alto sin mitigación: {len(sin_mit)} de {len(filas)}", sin_mit)
    else:
        inf.add("G08-04", False, "Falta matriz-desafios-riesgos.csv")
    return inf.volcar(a.salida)


# ---------------------------------------------------------------- G-09
def validar_module_spec(s: dict) -> list[str]:
    p = []
    mid = s.get("module_id", "")
    if not RE_MODULE.match(str(mid)):
        p.append("module_id fuera de ^[a-z][a-z0-9_]{2,31}$")
    if s.get("maturity_level") not in MATURITY:
        p.append("maturity_level fuera del enum")
    db = s.get("db_schema")
    if db is not None and (db == "public" or not RE_MODULE.match(str(db))):
        p.append("db_schema inválido o 'public'")
    if not RE_CONTRACT.match(str(s.get("contract_version", ""))):
        p.append("contract_version fuera de ^v[1-9][0-9]*$")
    tm = s.get("transport_mode")
    if tm not in TRANSPORT:
        p.append("transport_mode fuera del enum")
    if s.get("maturity_level") == "L3_MICROSERVICE" and tm == "in_process":
        p.append("L3_MICROSERVICE con in_process")
    t = s.get("timeout_ms")
    if not isinstance(t, int) or not 100 <= t <= 30000:
        p.append("timeout_ms fuera de 100..30000")
    if not s.get("rf_ids"):
        p.append("rf_ids vacío (mínimo 1)")
    uc = s.get("use_cases") or []
    if not 1 <= len(uc) <= 50:
        p.append(f"use_cases = {len(uc)} (rango 1..50)")
    for u in uc:
        if u.get("type") not in {"command", "query"} or not u.get("rf_ref"):
            p.append(f"use_case {u.get('cu_id')} sin type válido o sin rf_ref")
    for c in s.get("public_contracts") or []:
        mets = c.get("methods") or []
        if not 1 <= len(mets) <= 20:
            p.append(f"{c.get('interface_name')}: {len(mets)} métodos (rango 1..20)")
        for mt in mets:
            if "(ctx context.Context" not in mt.replace(" ", " "):
                p.append(f"{c.get('interface_name')}: método sin context.Context como 1er parámetro: {mt}")
    for d in s.get("outbound_dependencies") or []:
        if not str(d).endswith("/public"):
            p.append(f"outbound_dependency no apunta a /public: {d}")
    return p


def cmd_g09(a) -> int:
    inf = Informe("G-09")
    e = cargar_entradas(a.entradas)
    art6, art7, art8 = Path(a.art06), Path(a.art07), Path(a.art08)
    for f in ("00_INDICE_ARQUITECTURA.md", "01_ARQUITECTURA_ACTUAL.md", "02_ARQUITECTURA_FUTURA.md",
              "03_MATRIZ_TRAZABILIDAD_FINAL.csv", "contratos/architecture-manifest.yaml",
              "contratos/public-contracts-registry.yaml"):
        inf.add(f"G09-00:{f}", (art8 / f).exists(), f"Artefacto {f}")
    mt = art8 / "03_MATRIZ_TRAZABILIDAD_FINAL.csv"
    if mt.exists():
        filas = filas_csv(mt)
        rf_m = {r.get("rf_id") for r in filas} - {None, ""}
        cu_m = {r.get("cu_id") for r in filas} - {None, ""}
        falt_rf, falt_cu = sorted(set(e["rf_ids"]) - rf_m), sorted(set(e["cu_ids"]) - cu_m)
        incompletas = [f"{r.get('rf_id')}/{r.get('cu_id')}" for r in filas
                       if not all((r.get(k) or "").strip() for k in
                                  ("rf_id", "cu_id", "module_id", "decision_lenguaje", "artefacto_go_first",
                                   "artefacto_imp", "plan_mod", "arq_parte"))]
        inf.add("G09-01a", not falt_rf and not falt_cu, f"RF perdidos: {len(falt_rf)}, CU perdidos: {len(falt_cu)}", falt_rf + falt_cu)
        inf.add("G09-01b", not incompletas, f"Filas con celdas de trazabilidad vacías: {len(incompletas)}", incompletas)
    manifest_p = art8 / "contratos" / "architecture-manifest.yaml"
    if not manifest_p.exists():
        return inf.volcar(a.salida)
    man = leer_yaml(manifest_p) or {}
    specs = [m.get("module_spec", m) for m in (man.get("modulos") or [])]
    ids_man = {s.get("module_id") for s in specs}
    plan = leer_yaml(art7 / "plan-maestro-modulos.yaml") or {}
    ids_plan = {m.get("module_id") for m in plan.get("modulos") or []}
    partes = {f.stem.removeprefix("ARQ-PARTE-") for f in (art8 / "por-parte").glob("ARQ-PARTE-*.md")}
    inf.add("G09-02a", ids_man == ids_plan == partes,
            f"Módulos manifest={sorted(ids_man)} plan={sorted(ids_plan)} por-parte={sorted(partes)}")
    probs = []
    for s in specs:
        probs += [f"{s.get('module_id')}: {x}" for x in validar_module_spec(s)]
    inf.add("G09-03a", not probs, "module_spec conforme a FAS-002 §3.4 (CHK-03/CHK-04 en diseño)", probs)
    aristas = []
    for s in specs:
        for d in s.get("outbound_dependencies") or []:
            aristas.append((s.get("module_id"), str(d).split("/")[0]))
    dag, _, ciclo = es_dag(ids_man | {d for _, d in aristas}, aristas)
    inf.add("G09-03b", dag, f"Dependencias del manifest sin ciclos (R-09); en ciclo: {ciclo}", ciclo)
    cu_man = {u.get("cu_id") for s in specs for u in s.get("use_cases") or []}
    rf_man = {r for s in specs for r in s.get("rf_ids") or []}
    inf.add("G09-02b", cu_man == set(e["cu_ids"]) and rf_man == set(e["rf_ids"]),
            f"RF/CU del manifest = entrada (S3-R05): RF {len(rf_man)}/{len(e['rf_ids'])}, CU {len(cu_man)}/{len(e['cu_ids'])}")
    shared = [s.get("module_id") for s in specs if s.get("module_id") in {"shared", "core", "common"}]
    inf.add("G09-03c", not shared, "Sin módulos shared/core/common (CHK-06)", shared)
    reg_p = art8 / "contratos" / "public-contracts-registry.yaml"
    if reg_p.exists():
        reg = leer_yaml(reg_p) or {}
        en_reg = {(c.get("module_id"), c.get("interface_name")) for c in reg.get("contratos") or []}
        en_man = {(s.get("module_id"), c.get("interface_name")) for s in specs for c in s.get("public_contracts") or []}
        inf.add("G09-02c", en_reg == en_man, f"Registro de contratos = contratos del manifest ({len(en_reg)}/{len(en_man)})")
    viol = []
    for f in (art8 / "por-parte").glob("ARQ-PARTE-*.md"):
        propio = f.stem.removeprefix("ARQ-PARTE-")
        viol += [f"{f.name}: {x}" for x in violaciones_fas002(f.read_text(encoding="utf-8", errors="replace"), propio, set(e["modulos"]))]
    inf.add("G09-03d", not viol, f"Sin SQL cruzado / esquema public / internos ajenos en por-parte: {len(viol)}", viol)
    return inf.volcar(a.salida)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    p0 = sp.add_parser("entradas"); p0.add_argument("--raiz", required=True); p0.add_argument("--salida")
    p7 = sp.add_parser("g07"); p7.add_argument("--entradas", required=True); p7.add_argument("--art06", required=True); p7.add_argument("--salida")
    p8 = sp.add_parser("g08")
    for k in ("--entradas", "--art06", "--art07"):
        p8.add_argument(k, required=True)
    p8.add_argument("--salida")
    p9 = sp.add_parser("g09")
    for k in ("--entradas", "--art06", "--art07", "--art08"):
        p9.add_argument(k, required=True)
    p9.add_argument("--salida")
    a = ap.parse_args()
    return {"entradas": cmd_entradas, "g07": cmd_g07, "g08": cmd_g08, "g09": cmd_g09}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
