#!/usr/bin/env python3
"""
validar_fichas.py — Validación determinista de fichas de descomposición de RF (gate G-RF).

Parte de la skill rf-calidad-g-rf (SKL-RF-QUAL-001). Solo biblioteca estándar.

Uso:
    python3 validar_fichas.py --fichas <dir> --inventario <rf-inventario.csv> [--salida informe.md]

Código de salida: 0 sin errores, 1 con errores, 2 por error de uso.
"""
import argparse
import csv
import re
import sys
from pathlib import Path

FRONTMATTER_OBLIGATORIO = [
    "id", "rf_padre", "titulo", "version", "estado_dictamen", "fuente",
    "need", "tecnicas", "n_rf_atomicos", "generado_por", "consumidores",
]
SECCIONES = [
    (1, "Origen"), (2, "Actores"), (3, "Técnicas"), (4, "Requisitos funcionales atómicos"),
    (5, "Cobertura de excepciones"), (6, "Diccionario de datos"), (7, "Criterio de parada"),
    (8, "Evaluación de calidad"), (9, "Supuestos"), (10, "Gate G-RF"), (11, "Trazabilidad"),
]
AMBIGUAS = [
    "rápido", "rápida", "rápidos", "rápidas", "rápidamente", "intuitivo", "intuitiva",
    "intuitivamente", "adecuado", "adecuada", "adecuados", "adecuadas", "adecuadamente",
    "suficiente", "suficientes", "suficientemente", "fácil", "fáciles", "fácilmente",
    "flexible", "flexibles", "amigable", "eficiente", "eficientemente", "óptimo", "óptima",
    "ágil", "robusto", "robusta", "etc",
]
MODALES = ["podría", "podrían", "debería", "deberían", "es deseable", "sería deseable"]
CONJUNCIONES = [" y ", " además ", " o ", " e ", " u "]
METODOS = {"prueba", "inspección", "análisis", "demostración"}
PRIORIDADES = {"alta", "media", "baja"}
RIESGOS = {"alto", "medio", "bajo"}
ESTADOS_CON_FICHA = {"incluido", "huerfano"}
DICTAMENES = {"APROBADO", "APROBADO CON OBSERVACIONES", "REQUIERE CORRECCIÓN", "BLOQUEADO"}


def limpiar(celda: str) -> str:
    return celda.strip().strip("`").strip()


def leer_frontmatter(texto: str):
    lineas = texto.splitlines()
    if not lineas or lineas[0].strip() != "---":
        return None, texto
    for i in range(1, len(lineas)):
        if lineas[i].strip() == "---":
            datos = {}
            for linea in lineas[1:i]:
                m = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$", linea)
                if m:
                    datos[m.group(1)] = m.group(2).strip().strip('"').strip("'")
            return datos, "\n".join(lineas[i + 1:])
    return None, texto


def partir_secciones(cuerpo: str):
    """Devuelve {numero: texto} para encabezados '## N. ...'."""
    secciones, actual, buffer = {}, None, []
    for linea in cuerpo.splitlines():
        m = re.match(r"^##\s+(\d+)\.\s+(.*)$", linea)
        if m:
            if actual is not None:
                secciones[actual[0]] = (actual[1], "\n".join(buffer))
            actual, buffer = (int(m.group(1)), m.group(2)), []
        elif actual is not None:
            buffer.append(linea)
    if actual is not None:
        secciones[actual[0]] = (actual[1], "\n".join(buffer))
    return secciones


def filas_tabla(texto: str):
    filas = []
    for linea in texto.splitlines():
        l = linea.strip()
        if not l.startswith("|") or re.match(r"^\|\s*:?-{2,}", l):
            continue
        celdas = [c for c in l.strip("|").split("|")]
        filas.append([limpiar(c) for c in celdas])
    return filas[1:] if filas else []  # descarta encabezado


def contiene_palabra(texto: str, palabra: str) -> bool:
    return re.search(r"(?<![\wáéíóúñ])" + re.escape(palabra) + r"(?![\wáéíóúñ])", texto) is not None


def validar_ficha(ruta: Path):
    errores, avisos = [], []
    texto = ruta.read_text(encoding="utf-8")
    fm, cuerpo = leer_frontmatter(texto)
    if fm is None:
        return None, ["Sin frontmatter YAML delimitado por '---'."], avisos

    for campo in FRONTMATTER_OBLIGATORIO:
        if not fm.get(campo):
            errores.append(f"Frontmatter: falta o está vacío `{campo}` (REG-024/REG-045).")
    rf_padre = fm.get("rf_padre", "")
    dictamen = fm.get("estado_dictamen", "")
    if dictamen and dictamen not in DICTAMENES:
        errores.append(f"`estado_dictamen` inválido: '{dictamen}' (REG-046).")
    if rf_padre and ruta.stem != rf_padre:
        errores.append(f"El nombre de archivo `{ruta.name}` no coincide con `rf_padre` = {rf_padre} (SUP-004).")

    secciones = partir_secciones(cuerpo)
    for num, nombre in SECCIONES:
        if num not in secciones:
            errores.append(f"Falta la sección obligatoria `## {num}. {nombre}…`.")

    # Sección 4: RF atómicos
    if 4 in secciones:
        filas = [f for f in filas_tabla(secciones[4][1]) if f and re.match(r"^RF-", f[0])]
        if not filas:
            errores.append("Sección 4 sin RF atómicos (REG-025).")
        for f in filas:
            rid = f[0]
            if len(f) < 8:
                errores.append(f"{rid}: la fila tiene {len(f)} columnas; se esperan 8 "
                               "(ID, Origen, Actor, Enunciado, ACC, Método, Prioridad, Riesgo) (REG-025).")
                continue
            _, origen, actor, enunciado, acc, metodo, prioridad, riesgo = f[:8]
            if rf_padre and not re.match(r"^" + re.escape(rf_padre) + r"\.\d+$", rid):
                errores.append(f"{rid}: el ID no sigue `{rf_padre}.N` (REG-026).")
            if not actor:
                errores.append(f"{rid}: actor vacío (REG-005).")
            baja = enunciado.lower()
            if not contiene_palabra(baja, "debe"):
                errores.append(f"{rid}: el enunciado no contiene 'debe' (REG-010).")
            for m in MODALES:
                if contiene_palabra(baja, m):
                    errores.append(f"{rid}: modal prohibido '{m}' (REG-010).")
            for p in AMBIGUAS:
                if contiene_palabra(baja, p):
                    errores.append(f"{rid}: palabra ambigua '{p}' (REG-013).")
            tras_debe = baja.split("debe", 1)[1] if "debe" in baja else baja
            encontradas = [c.strip() for c in CONJUNCIONES if c in f" {tras_debe} "]
            if encontradas:
                avisos.append(f"{rid}: conjunción(es) {encontradas} tras 'debe'; confirmar que no es un "
                              "requisito compuesto (REG-012/REG-019).")
            if "ACC-" not in acc:
                errores.append(f"{rid}: sin criterio de aceptación `ACC-…` (REG-014).")
            elif rf_padre and not re.search(r"ACC-" + re.escape(rf_padre[3:]) + r"\.\d+", acc):
                avisos.append(f"{rid}: el ACC no sigue `ACC-{rf_padre[3:]}.N` (REG-026).")
            metodos = {m.strip().lower() for m in metodo.split("/") if m.strip()}
            if not metodos or not metodos <= METODOS:
                errores.append(f"{rid}: método de verificación inválido '{metodo}' (REG-018).")
            if prioridad.lower() not in PRIORIDADES:
                errores.append(f"{rid}: prioridad inválida '{prioridad}' (REG-025).")
            if riesgo.lower() not in RIESGOS:
                errores.append(f"{rid}: riesgo inválido '{riesgo}' (REG-015/SUP-005).")
        n_decl = fm.get("n_rf_atomicos", "")
        if n_decl.isdigit() and int(n_decl) != len(filas):
            errores.append(f"`n_rf_atomicos` = {n_decl}, pero la sección 4 tiene {len(filas)} filas.")

    # Sección 5: excepciones
    if 5 in secciones and not filas_tabla(secciones[5][1]):
        errores.append("Sección 5 sin tabla de cobertura de excepciones (REG-021).")

    # Sección 10: gate
    if 10 in secciones and dictamen == "APROBADO" and "- [ ]" in secciones[10][1]:
        errores.append("Dictamen APROBADO con checks del gate G-RF sin marcar (REG-027).")

    return fm, errores, avisos


def leer_inventario(ruta: Path):
    with ruta.open(encoding="utf-8", newline="") as fh:
        lector = csv.DictReader(fh)
        if not lector.fieldnames or "rf_id" not in lector.fieldnames or "estado" not in lector.fieldnames:
            raise ValueError("El inventario debe tener al menos las columnas `rf_id` y `estado`.")
        return [fila for fila in lector]


def main():
    ap = argparse.ArgumentParser(description="Validador determinista de fichas de descomposición de RF (G-RF).")
    ap.add_argument("--fichas", required=True, help="Directorio con <RF>.md")
    ap.add_argument("--inventario", required=True, help="rf-inventario.csv")
    ap.add_argument("--trazabilidad", help="Opcional: trazabilidad-rf.csv (verifica need_ids y obj_ids no vacíos)")
    ap.add_argument("--roles-obsoletos", help="Opcional: roles antiguos separados por coma para alertar en cuerpo")
    ap.add_argument("--salida", help="Ruta del informe .md (por defecto, salida estándar)")
    args = ap.parse_args()

    dir_fichas, ruta_inv = Path(args.fichas), Path(args.inventario)
    if not dir_fichas.is_dir() or not ruta_inv.is_file():
        print("Error de uso: el directorio de fichas o el inventario no existen.", file=sys.stderr)
        return 2

    try:
        inventario = leer_inventario(ruta_inv)
    except ValueError as exc:
        print(f"Error de uso: {exc}", file=sys.stderr)
        return 2

    esperados = {f["rf_id"].strip() for f in inventario if f["estado"].strip().lower() in ESTADOS_CON_FICHA}
    excluidos = [f["rf_id"].strip() for f in inventario if f["estado"].strip().lower() not in ESTADOS_CON_FICHA]
    archivos = {p.stem: p for p in sorted(dir_fichas.glob("*.md")) if not p.name.startswith("00_")}

    globales = []
    faltan = sorted(esperados - set(archivos))
    sobran = sorted(set(archivos) - esperados)
    if faltan:
        globales.append(f"Faltan fichas para {len(faltan)} RF: {', '.join(faltan)} (REG-030/REG-043).")
    if sobran:
        globales.append(f"Fichas sin RF vigente en el inventario: {', '.join(sobran)} (REG-030).")

    resultados = {}
    atomicos_definidos = set()
    textos_ficha = {}
    for rid in sorted(set(archivos) & esperados) + sobran:
        _, errs, avs = validar_ficha(archivos[rid])
        resultados[rid] = (errs, avs)
        txt = archivos[rid].read_text(encoding="utf-8")
        textos_ficha[rid] = txt
        atomicos_definidos.update(re.findall(r"\b(RF-[A-Z0-9-]+?\.\d+)\b", txt))

    # Integridad referencial cruzada: toda referencia RF-XX-YYY.Z citada debe existir
    for rid, txt in textos_ficha.items():
        refs = set(re.findall(r"\b(RF-[A-Z0-9]+-\d+\.\d+)\b", txt))
        inexistentes = sorted(r for r in refs if r not in atomicos_definidos)
        for ref in inexistentes:
            resultados[rid][0].append(f"Referencia rota: `{ref}` no existe en las fichas del lote.")

    # Alerta opcional de roles obsoletos en el texto
    if args.roles_obsoletos:
        obsoletos = [r.strip() for r in args.roles_obsoletos.split(",") if r.strip()]
        for rid, txt in textos_ficha.items():
            for rol in obsoletos:
                if re.search(rf"\b{re.escape(rol)}\b", txt, re.IGNORECASE):
                    resultados[rid][1].append(f"Posible rol obsoleto `{rol}` mencionado en el cuerpo de la ficha.")

    # Chequeo opcional de trazabilidad-rf.csv (need_ids y obj_ids no vacíos)
    if args.trazabilidad:
        ruta_tr = Path(args.trazabilidad)
        if not ruta_tr.is_file():
            globales.append(f"No existe archivo de trazabilidad: {ruta_tr}.")
        else:
            with ruta_tr.open(encoding="utf-8-sig", newline="") as f:
                lector = csv.DictReader(f)
                vacias = 0
                for fila in lector:
                    if not (fila.get("need_ids") or "").strip() or not (fila.get("obj_ids") or "").strip():
                        vacias += 1
                if vacias:
                    globales.append(f"trazabilidad-rf.csv tiene {vacias} fila(s) con `need_ids` u `obj_ids` vacíos.")

    total_err = len(globales) + sum(len(e) for e, _ in resultados.values())
    total_av = sum(len(a) for _, a in resultados.values())

    out = ["# Informe de validación de fichas (G-RF, mecánico)", "",
           f"- Inventario: `{ruta_inv}` · RF con ficha esperada: **{len(esperados)}** · excluidos: {len(excluidos)}",
           f"- Fichas encontradas: **{len(archivos)}**",
           f"- Errores: **{total_err}** · Avisos: **{total_av}**",
           f"- Resultado: **{'APTO PARA REVISIÓN QA' if total_err == 0 else 'REQUIERE CORRECCIÓN'}**", ""]
    if globales:
        out += ["## Errores globales", ""] + [f"- ERROR: {g}" for g in globales] + [""]
    out += ["## Detalle por ficha", "", "| Ficha | Errores | Avisos |", "| --- | --- | --- |"]
    for rid, (errs, avs) in resultados.items():
        out.append(f"| {rid} | {len(errs)} | {len(avs)} |")
    out.append("")
    for rid, (errs, avs) in resultados.items():
        if errs or avs:
            out += [f"### {rid}", ""] + [f"- ERROR: {e}" for e in errs] + [f"- AVISO: {a}" for a in avs] + [""]
    out.append("_El script no emite dictamen de calidad: los AVISO y los criterios ISO 29148 los evalúa AGT-REQ-QA-001._")

    informe = "\n".join(out) + "\n"
    if args.salida:
        Path(args.salida).parent.mkdir(parents=True, exist_ok=True)
        Path(args.salida).write_text(informe, encoding="utf-8")
    else:
        sys.stdout.write(informe)
    return 1 if total_err else 0


if __name__ == "__main__":
    sys.exit(main())
