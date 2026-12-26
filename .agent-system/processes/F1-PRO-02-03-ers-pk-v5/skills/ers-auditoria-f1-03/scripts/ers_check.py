#!/usr/bin/env python3
"""
ers_check.py — Validación estructural y métricas del gate F1-PRO-03 (skill ers-auditoria-f1-03).

Subcomandos:
  validar  --especificaciones DIR --lista lista-v4.csv [--salida informe.md]
           Código 0 = sin ERROR; 1 = con ERROR.
  metricas --especificaciones DIR --lista lista-v4.csv --hallazgos hallazgos.csv
           --salida-json metricas.json [--salida-md metricas.md]
           Calcula IC_V4, ICE, TAL, ICRE, IV, DDE y la decisión del gate.
           Código 0 = APROBADO o APROBADO CON OBSERVACIONES; 1 = RECHAZADO.

Solo biblioteca estándar. No emite juicio semántico: consistencia y atomicidad real las decide el auditor.
"""
import argparse
import csv
import json
import re
import sys
from pathlib import Path

RE_CODIGO = re.compile(r"^RF-[A-Z]{3}-[A-Z]{2,3}-\d{3}$")
FRONTMATTER = ["codigo", "nombre", "version", "estado", "prioridad", "nivel", "origen_v4",
               "altera_datos", "sistemas_externos", "lote", "iteracion", "generado_por", "paquete"]
SECCIONES = {1: "Identificación", 2: "Contexto", 3: "Condiciones", 4: "Especificación",
             5: "Rutas", 6: "Verificación"}
CAMPOS = {
    1: ["Código", "Nombre", "Versión y Estado", "Prioridad"],
    2: ["Origen / Trazabilidad", "Pretexto / Justificación", "Actores"],
    3: ["Prerrequisitos (Precondiciones)", "Disparador (Trigger)", "Postcondiciones"],
    4: ["Descripción Formal", "Entradas y Salidas", "Reglas de Negocio"],
    6: ["Criterios de Aceptación", "Dependencias"],
}
CRITICOS = {"Código", "Nombre", "Descripción Formal", "Disparador (Trigger)", "Criterios de Aceptación"}
PENDIENTE = "PENDIENTE DE VALIDACIÓN"
VAGAS = ["rápido", "rápida", "rápidamente", "fácil", "fácilmente", "amigable", "adecuado", "adecuada",
         "adecuadamente", "etc", "aproximadamente", "generalmente", "minimizar", "maximizar",
         "intuitivo", "intuitiva", "suficiente", "flexible", "eficiente", "óptimo", "óptima"]
CUANTIFICABLES = {"minimizar", "maximizar"}  # permitidas solo con un parámetro numérico en la misma frase
EARS = [
    re.compile(r"^CUANDO\s.+,\s*el\s.+\bDEBERÁ\b", re.I),
    re.compile(r"^MIENTRAS\s.+,\s*el\s.+\bDEBERÁ\b", re.I),
    re.compile(r"^SI\s.+,\s*ENTONCES\s+el\s.+\bDEBERÁ\b", re.I),
    re.compile(r"^DONDE\s.+,\s*el\s.+\bDEBERÁ\b", re.I),
    re.compile(r"^El\s.+\bDEBERÁ\b", re.I),
]
TIPOS_RUTA = {
    "principal": "Principal", "alternativa": "Alternativa", "datos": "Excepción (Datos)",
    "seguridad": "Excepción (Seguridad)", "técnica": "Excepción (Técnica)",
}
RE_ACC = re.compile(r"ACC-[A-Z]{3}-[A-Z]{2,3}-\d{3}-\d{2}.*\bDADO\b.+\bCUANDO\b.+\bENTONCES\b", re.I)
NIVELES = {"crítica", "alta", "media", "baja"}
MOSCOW = {"must", "should", "could", "won't"}


def palabra(texto, p):
    return re.search(r"(?<![\wáéíóúñ])" + re.escape(p) + r"(?![\wáéíóúñ])", texto, re.I) is not None


def frontmatter(texto):
    l = texto.splitlines()
    if not l or l[0].strip() != "---":
        return None, texto
    for i in range(1, len(l)):
        if l[i].strip() == "---":
            d = {}
            for x in l[1:i]:
                m = re.match(r"^([A-Za-z_]\w*)\s*:\s*(.*)$", x)
                if m:
                    d[m.group(1)] = m.group(2).strip().strip('"').strip("'")
            return d, "\n".join(l[i + 1:])
    return None, texto


def secciones(cuerpo):
    out, actual, buf = {}, None, []
    for x in cuerpo.splitlines():
        m = re.match(r"^##\s+(\d+)\.\s+(.*)$", x)
        if m:
            if actual is not None:
                out[actual] = "\n".join(buf)
            actual, buf = int(m.group(1)), []
        elif actual is not None:
            buf.append(x)
    if actual is not None:
        out[actual] = "\n".join(buf)
    return out


def tabla(texto):
    filas = []
    for x in texto.splitlines():
        s = x.strip()
        if s.startswith("|") and not re.match(r"^\|\s*:?-{2,}", s):
            filas.append([c.strip().strip("`").replace("**", "").strip() for c in s.strip("|").split("|")])
    return filas[1:] if filas else []


def campos(texto):
    return {f[0]: f[1] if len(f) > 1 else "" for f in tabla(texto) if f}


def lexico(texto):
    hits = []
    for frase in re.split(r"(?<=[.;])\s+|\n", texto):
        for p in VAGAS:
            if palabra(frase, p):
                if p in CUANTIFICABLES and re.search(r"\d", frase):
                    continue
                hits.append(p)
    return sorted(set(hits))


def validar_spec(ruta, v4_validos):
    r = {"archivo": ruta.name, "errores": [], "avisos": [], "completa": True, "ambigua": False,
         "verificable": False, "re_requerida": False, "re_presente": False, "nivel": "", "codigo": ruta.stem}
    E, A = r["errores"], r["avisos"]
    fm, cuerpo = frontmatter(ruta.read_text(encoding="utf-8"))
    if fm is None:
        E.append("Sin frontmatter YAML."); r["completa"] = False
        return r
    for k in FRONTMATTER:
        if not fm.get(k):
            E.append(f"Frontmatter: falta `{k}`.")
    cod = fm.get("codigo", "")
    r["codigo"] = cod or ruta.stem
    if not RE_CODIGO.match(cod):
        E.append(f"Código '{cod}' no cumple RF-[MOD]-[SUB]-[NNN] (REG-004).")
    if cod and ruta.stem != cod:
        E.append(f"El archivo {ruta.name} no coincide con el código {cod}.")
    if fm.get("origen_v4") and fm["origen_v4"] not in v4_validos:
        E.append(f"origen_v4 {fm['origen_v4']} no existe como ítem incluido en la Lista V4 (REG-013).")
    nivel = fm.get("nivel", "").lower()
    r["nivel"] = nivel
    if nivel not in NIVELES:
        E.append(f"nivel '{fm.get('nivel')}' ∉ Crítica/Alta/Media/Baja.")
    if fm.get("prioridad", "").lower() not in MOSCOW:
        E.append(f"prioridad '{fm.get('prioridad')}' ∉ Must/Should/Could/Won't.")
    r["re_requerida"] = fm.get("altera_datos", "").lower() == "si" or fm.get("sistemas_externos", "").lower() == "si"

    sec = secciones(cuerpo)
    for n, nombre in SECCIONES.items():
        if n not in sec:
            E.append(f"Falta la sección `## {n}. {nombre}…` (REG-010).")
    for n, lista in CAMPOS.items():
        if n not in sec:
            continue
        c = campos(sec[n])
        for campo in lista:
            v = c.get(campo, "").strip()
            if not v:
                E.append(f"Campo vacío o ausente: {campo} (REG-010)."); r["completa"] = False
            elif PENDIENTE in v.upper():
                r["completa"] = False
                if campo in CRITICOS:
                    E.append(f"Campo crítico {campo} en PENDIENTE DE VALIDACIÓN (REG-031).")
                else:
                    A.append(f"{campo} en PENDIENTE DE VALIDACIÓN (cuenta contra ICE).")
    c1 = campos(sec.get(1, ""))
    if c1.get("Código") and c1["Código"] != cod:
        E.append("El Código de la sección 1 difiere del frontmatter.")
    nombre = c1.get("Nombre", "")
    if nombre and not re.match(r"^[A-Za-zÁÉÍÓÚáéíóúñÑ]+(ar|er|ir)\b", nombre):
        A.append(f"Nombre '{nombre}' no empieza con verbo en infinitivo (REG-008).")
    c2 = campos(sec.get(2, ""))
    if fm.get("origen_v4") and fm["origen_v4"] not in c2.get("Origen / Trazabilidad", ""):
        E.append("Origen / Trazabilidad no contiene el ID V4 del frontmatter (REG-013).")

    c4 = campos(sec.get(4, ""))
    desc = c4.get("Descripción Formal", "")
    if desc and PENDIENTE not in desc.upper():
        if not any(p.search(desc) for p in EARS):
            E.append("Descripción Formal no sigue ninguno de los 5 patrones EARS (REG-015).")
        tras = desc.split("DEBERÁ", 1)[1] if "DEBERÁ" in desc else desc
        if re.search(r"\s(y|e|además)\s", tras, re.I):
            A.append("Descripción Formal con conjunción tras DEBERÁ: confirmar atomicidad (REG-033).")

    texto_lex = " ".join([desc, c4.get("Reglas de Negocio", ""), sec.get(5, ""), sec.get(6, "")])
    vagas = lexico(texto_lex)
    if vagas:
        E.append(f"Términos vagos sin parámetro cuantitativo: {', '.join(vagas)} (REG-021).")
        r["ambigua"] = True

    s5 = sec.get(5, "")
    if not re.search(r"RP-01", s5) or not re.search(r"^\s*1\.\s", s5, re.M):
        E.append("Ruta Principal RP-01 ausente o sin pasos numerados (REG-024).")
    filas = [f for f in tabla(s5) if f and re.match(r"^R[PAE]-\d{2}$", f[0])]
    tipos = " ".join(f[1].lower() for f in filas if len(f) > 1)
    for clave, nombre in TIPOS_RUTA.items():
        if clave not in tipos:
            E.append(f"Matriz de rutas sin fila de tipo {nombre} (usar 'No aplica: motivo' si procede) (REG-026).")
    for f in filas:
        if len(f) < 5:
            E.append(f"{f[0]}: la fila de rutas necesita 5 columnas (REG-026)."); continue
        if f[0].startswith("RE-") and not f[3].lower().startswith("no aplica"):
            r["re_presente"] = True
            if not re.search(r"\bSI\b.+\bENTONCES\b.+\bDEBERÁ\b", f[3]):
                E.append(f"{f[0]}: el comportamiento no sigue el patrón EARS SI…ENTONCES…DEBERÁ (REG-016).")
            if not f[4] or f[4] == "-":
                E.append(f"{f[0]}: sin código de error o salida (REG-026).")
    if r["re_requerida"] and not r["re_presente"]:
        E.append("Altera datos o usa sistemas externos y no define rutas de excepción (REG-037, crítico).")

    accs = [x for x in sec.get(6, "").splitlines() if RE_ACC.search(x)]
    r["verificable"] = bool(accs)
    if not accs:
        E.append("Sin criterio de aceptación ACC-…-NN en formato DADO/CUANDO/ENTONCES (REG-028).")
    return r


def leer_lista(ruta):
    with Path(ruta).open(encoding="utf-8", newline="") as fh:
        filas = list(csv.DictReader(fh))
    for col in ("v4_id", "estado", "rf_codigos"):
        if filas and col not in filas[0]:
            raise ValueError(f"lista-v4.csv sin columna `{col}`.")
    return filas


def validar_todo(dir_specs, lista):
    incluidos = [f for f in lista if f["estado"].strip().lower() == "incluido"]
    v4_validos = {f["v4_id"] for f in incluidos}
    esperados = {c.strip() for f in incluidos for c in f["rf_codigos"].split(";") if c.strip()}
    archivos = {p.stem: p for p in sorted(Path(dir_specs).glob("RF-*.md"))}
    globales = []
    if esperados - set(archivos):
        globales.append(f"Faltan especificaciones: {', '.join(sorted(esperados - set(archivos)))} (REG-041).")
    if set(archivos) - esperados:
        globales.append(f"Especificaciones sin ítem V4 vigente: {', '.join(sorted(set(archivos) - esperados))} (REG-013).")
    res = [validar_spec(archivos[k], v4_validos) for k in sorted(archivos)]
    return globales, res, esperados


def informe_validacion(globales, res):
    ne = len(globales) + sum(len(r["errores"]) for r in res)
    na = sum(len(r["avisos"]) for r in res)
    o = ["# Validación estructural ERS (F1-PRO-02 → F1-PRO-03)", "",
         f"- Especificaciones: **{len(res)}** · Errores: **{ne}** · Avisos: **{na}**",
         f"- Resultado: **{'APTA PARA AUDITORÍA' if ne == 0 else 'RETORNAR A F1-PRO-02'}**", ""]
    o += [f"- ERROR GLOBAL: {g}" for g in globales]
    o += ["", "| RF | Errores | Avisos |", "| --- | --- | --- |"] + \
         [f"| {r['codigo']} | {len(r['errores'])} | {len(r['avisos'])} |" for r in res] + [""]
    for r in res:
        if r["errores"] or r["avisos"]:
            o += [f"### {r['codigo']}"] + [f"- ERROR: {e}" for e in r["errores"]] + \
                 [f"- AVISO: {a}" for a in r["avisos"]] + [""]
    return "\n".join(o) + "\n", ne


def pct(a, b):
    return round(100.0 * a / b, 2) if b else 100.0


def cmd_validar(a):
    lista = leer_lista(a.lista)
    globales, res, _ = validar_todo(a.especificaciones, lista)
    txt, ne = informe_validacion(globales, res)
    if a.salida:
        Path(a.salida).parent.mkdir(parents=True, exist_ok=True)
        Path(a.salida).write_text(txt, encoding="utf-8")
    else:
        sys.stdout.write(txt)
    return 1 if ne else 0


def cmd_metricas(a):
    lista = leer_lista(a.lista)
    globales, res, esperados = validar_todo(a.especificaciones, lista)
    hallazgos = []
    if Path(a.hallazgos).exists():
        with Path(a.hallazgos).open(encoding="utf-8", newline="") as fh:
            hallazgos = [h for h in csv.DictReader(fh) if h.get("estado", "").strip().lower() == "abierto"]
    por_rf = {}
    for h in hallazgos:
        por_rf.setdefault(h["rf_codigo"], []).append(h)

    n_rf = len(res)
    total_v4 = len(lista)
    presentes = {r["codigo"] for r in res}
    cubiertos = 0
    for f in lista:
        est = f["estado"].strip().lower()
        cods = {c.strip() for c in f["rf_codigos"].split(";") if c.strip()}
        if est == "descartado" and f.get("justificacion_descarte", "").strip():
            cubiertos += 1
        elif est == "incluido" and cods and cods <= presentes:
            cubiertos += 1

    def con_dim(rf, dim, sev=None):
        return any(h["dimension"] == dim and (sev is None or h["severidad"] == sev) for h in por_rf.get(rf, []))

    ambiguas = [r for r in res if r["ambigua"] or con_dim(r["codigo"], "no_ambiguedad")]
    altas = [r for r in res if r["nivel"] in {"crítica", "alta"}]
    req_re = [r for r in res if r["re_requerida"]]
    m = {
        "IC_V4": pct(cubiertos, total_v4),
        "ICE": pct(sum(1 for r in res if r["completa"]), n_rf),
        "TAL_global": pct(len(ambiguas), n_rf),
        "TAL_critica_alta": pct(sum(1 for r in ambiguas if r["nivel"] in {"crítica", "alta"}), len(altas)) if altas else 0.0,
        "ICRE_transaccional": pct(sum(1 for r in req_re if r["re_presente"]), len(req_re)),
        "ICRE_global": pct(sum(1 for r in res if r["re_presente"]), n_rf),
        "IV": pct(sum(1 for r in res if r["verificable"] and not con_dim(r["codigo"], "verificabilidad", "Critico")), n_rf),
        "DDE": round(len(hallazgos) / n_rf, 4) if n_rf else 0.0,
    }
    criticos = [h for h in hallazgos if h["severidad"] == "Critico"]
    mayores = [h for h in hallazgos if h["severidad"] == "Mayor"]
    errores_estructurales = len(globales) + sum(len(r["errores"]) for r in res)

    umbrales = {
        "IC_V4": (m["IC_V4"] == 100.0, "= 100 %", True),
        "IV": (m["IV"] == 100.0, "= 100 %", True),
        "ICRE_transaccional": (m["ICRE_transaccional"] == 100.0, "= 100 % (RF que alteran datos o usan sistemas externos)", True),
        "TAL_critica_alta": (m["TAL_critica_alta"] == 0.0, "= 0 % en Crítica/Alta", True),
        "ICE": (m["ICE"] >= 98.0, "≥ 98 %", False),
        "TAL_global": (m["TAL_global"] <= 2.0, "≤ 2 %", False),
        "DDE": (m["DDE"] <= 0.10, "≤ 0.10", False),
    }
    falla_bloq = [k for k, (ok, _, b) in umbrales.items() if b and not ok]
    falla_nobloq = [k for k, (ok, _, b) in umbrales.items() if not b and not ok]
    sin_plan = [h["id"] for h in mayores if not h.get("plan_correccion", "").strip()]
    mayores_efectivos = len(mayores) + len(falla_nobloq)

    if errores_estructurales or criticos or falla_bloq:
        decision = "RECHAZADO"
    elif not mayores and not falla_nobloq:
        decision = "APROBADO"
    elif mayores_efectivos <= 2 and not sin_plan:
        decision = "APROBADO CON OBSERVACIONES"
    else:
        decision = "RECHAZADO"

    salida = {
        "n_rf": n_rf, "n_v4": total_v4, "v4_cubiertos": cubiertos, "metricas": m,
        "umbrales": {k: {"cumple": ok, "umbral": u, "bloqueante": b} for k, (ok, u, b) in umbrales.items()},
        "hallazgos_abiertos": {"Critico": len(criticos), "Mayor": len(mayores),
                               "Menor": len(hallazgos) - len(criticos) - len(mayores)},
        "mayores_sin_plan": sin_plan, "errores_estructurales": errores_estructurales,
        "decision_gate_F1_03": decision,
    }
    Path(a.salida_json).parent.mkdir(parents=True, exist_ok=True)
    Path(a.salida_json).write_text(json.dumps(salida, ensure_ascii=False, indent=2), encoding="utf-8")
    if a.salida_md:
        o = ["# Métricas F1-PRO-03", "", f"**Decisión del gate:** {decision}", "",
             "| Métrica | Valor | Umbral | Bloqueante | Cumple |", "| --- | --- | --- | --- | --- |"]
        for k, (ok, u, b) in umbrales.items():
            o.append(f"| {k} | {m[k]} | {u} | {'Sí' if b else 'No'} | {'✔' if ok else '✘'} |")
        o += ["", f"- ICRE global (informativo): {m['ICRE_global']} %",
              f"- Hallazgos abiertos: Críticos {len(criticos)} · Mayores {len(mayores)} · Menores {salida['hallazgos_abiertos']['Menor']}",
              f"- Errores estructurales residuales: {errores_estructurales}",
              f"- Mayores sin plan de corrección: {', '.join(sin_plan) or 'ninguno'}"]
        Path(a.salida_md).write_text("\n".join(o) + "\n", encoding="utf-8")
    print(json.dumps({"decision": decision, "metricas": m}, ensure_ascii=False))
    return 1 if decision == "RECHAZADO" else 0


def main():
    ap = argparse.ArgumentParser(description="Validación y métricas F1-PRO-03")
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("validar")
    p.add_argument("--especificaciones", required=True); p.add_argument("--lista", required=True); p.add_argument("--salida")
    p = sp.add_parser("metricas")
    p.add_argument("--especificaciones", required=True); p.add_argument("--lista", required=True)
    p.add_argument("--hallazgos", required=True); p.add_argument("--salida-json", required=True); p.add_argument("--salida-md")
    a = ap.parse_args()
    try:
        return {"validar": cmd_validar, "metricas": cmd_metricas}[a.cmd](a)
    except ValueError as exc:
        print(f"Error de uso: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
