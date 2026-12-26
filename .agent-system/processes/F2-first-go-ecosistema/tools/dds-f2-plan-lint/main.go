// Command dds-f2-plan-lint: herramienta determinista del ecosistema F2-FIRSTGO.
//
// Subcomandos:
//
//	handoff  Verifica el sello F1-GATE-EXIT (REG-085, REG-086 parcial, REG-123, SUP-001..003).
//	dag      Calcula el orden topologico (Kahn por niveles) desde f1-index.yaml (REG-009, REG-095, REG-105, REG-110, REG-111).
//	lint     Valida implementation-plan.yaml contra FAS-003 / FAS-002 (REG-087..REG-119).
//
// Codigos de salida: 0 PASS · 1 FAIL de reglas · 2 error de uso/lectura · 3 ERR_CYCLIC_DAG · 4 BLOCKED_INVALID_HANDOFF.
package main

import (
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"gopkg.in/yaml.v3"
)

// ---------- modelos ----------

type F1Index struct {
	SchemaVersion string     `yaml:"schema_version"`
	Modules       []F1Module `yaml:"modules"`
	ADRs          []string   `yaml:"adrs"`
}

type F1Module struct {
	ModuleID             string   `yaml:"module_id"`
	DBSchema             string   `yaml:"db_schema"`
	OutboundDependencies []string `yaml:"outbound_dependencies"`
	RFIDs                []string `yaml:"rf_ids"`
	CU                   []F1CU   `yaml:"cu"`
}

type F1CU struct {
	CUID  string `yaml:"cu_id"`
	Type  string `yaml:"type"`
	RFRef string `yaml:"rf_ref"`
}

type Plan struct {
	SchemaVersion string `yaml:"schema_version"`
	PlanID        string `yaml:"plan_id"`
	SourceHandoff struct {
		File        string `yaml:"file"`
		AuditScript string `yaml:"audit_script"`
		AuditResult string `yaml:"audit_result"`
		State       string `yaml:"state"`
		Artefacts   struct {
			RFPackage string `yaml:"rf_package"`
			CUPackage string `yaml:"cu_package"`
		} `yaml:"artefacts"`
	} `yaml:"source_handoff"`
	ArchitectureTarget struct {
		Standard       string `yaml:"standard"`
		MaturityLevel  string `yaml:"maturity_level"`
		LanguagePolicy string `yaml:"language_policy"`
	} `yaml:"architecture_target"`
	Waves []Wave `yaml:"waves"`
}

type Wave struct {
	WaveID       string `yaml:"wave_id"`
	Name         string `yaml:"name"`
	ExitGate     string `yaml:"exit_gate"`
	WorkPackages []WP   `yaml:"work_packages"`
}

type WP struct {
	WPID            string   `yaml:"wp_id"`
	Title           string   `yaml:"title"`
	ModuleID        string   `yaml:"module_id"`
	DAGLevel        *int     `yaml:"dag_level"`
	LayerTarget     string   `yaml:"layer_target"`
	LanguageTarget  string   `yaml:"language_target"`
	RFRefs          []string `yaml:"rf_refs"`
	CURefs          []string `yaml:"cu_refs"`
	ADRRefs         []string `yaml:"adr_refs"`
	DependsOnWP     []string `yaml:"depends_on_wp"`
	Deliverables    []string `yaml:"deliverables"`
	VerificationCmd string   `yaml:"verification_cmd"`
}

// ---------- informe ----------

type Finding struct {
	ID, Status, REG, Msg string
}

type Report struct{ F []Finding }

func (r *Report) add(id, status, reg, format string, a ...any) {
	r.F = append(r.F, Finding{id, status, reg, fmt.Sprintf(format, a...)})
}
func (r *Report) fail(id, reg, format string, a ...any) { r.add(id, "FAIL", reg, format, a...) }
func (r *Report) warn(id, reg, format string, a ...any) { r.add(id, "WARN", reg, format, a...) }
func (r *Report) pass(id, reg, format string, a ...any) { r.add(id, "PASS", reg, format, a...) }
func (r *Report) failed() bool {
	for _, f := range r.F {
		if f.Status == "FAIL" {
			return true
		}
	}
	return false
}
func (r *Report) print(format string) {
	if format == "md" {
		fmt.Println("| Check | Estado | REG | Detalle |")
		fmt.Println("| --- | --- | --- | --- |")
		for _, f := range r.F {
			fmt.Printf("| %s | %s | %s | %s |\n", f.ID, f.Status, f.REG, strings.ReplaceAll(f.Msg, "|", "\\|"))
		}
	} else {
		for _, f := range r.F {
			fmt.Printf("[%s] %s (%s) %s\n", f.Status, f.ID, f.REG, f.Msg)
		}
	}
	verdict := "PASS"
	if r.failed() {
		verdict = "FAIL"
	}
	fmt.Printf("\nVEREDICTO: %s\n", verdict)
}

// ---------- expresiones (REG-017, REG-103) ----------

var (
	reModuleID = regexp.MustCompile(`^[a-z][a-z0-9_]{2,31}$`)
	rePlanID   = regexp.MustCompile(`^PLN-F2-[0-9]{3}$`)
	reWPID     = regexp.MustCompile(`^WP-W([0-4])-[0-9]{3}$`)
	reRF       = regexp.MustCompile(`^RF-(?:[0-9]{2,4}|[0-9]{2}-[0-9]{3}(?:\.[0-9]+)?|[A-Z0-9]+-[A-Z0-9]+-[0-9]{3,}(?:\.[0-9]+)?)$`)
	reCU       = regexp.MustCompile(`^CU-(?:[0-9]{2,4}|[A-Z0-9]+-[0-9]{3,})$`)
	reADR      = regexp.MustCompile(`^ADR-(?:SAT-)?[0-9]{3,4}$`)
)

var layers = map[string]bool{"platform": true, "arch_tests": true, "public": true, "domain": true,
	"application": true, "outbound": true, "inbound": true, "bootstrap": true, "e2e": true}

var allowedLayersByWave = map[string]map[string]bool{
	"W0": {"platform": true, "arch_tests": true, "bootstrap": true},
	"W1": {"public": true},
	"W2": {"domain": true, "application": true, "outbound": true, "inbound": true},
	"W3": {"domain": true, "application": true, "outbound": true, "inbound": true},
	"W4": {"bootstrap": true, "e2e": true, "platform": true},
}

var insideOut = map[string]int{"domain": 0, "application": 1, "outbound": 2, "inbound": 3}

// ---------- main ----------

func main() {
	if len(os.Args) < 2 {
		usage()
		os.Exit(2)
	}
	switch os.Args[1] {
	case "handoff":
		os.Exit(cmdHandoff(os.Args[2:]))
	case "dag":
		os.Exit(cmdDAG(os.Args[2:]))
	case "lint":
		os.Exit(cmdLint(os.Args[2:]))
	default:
		usage()
		os.Exit(2)
	}
}

func usage() {
	fmt.Fprintln(os.Stderr, `uso:
  dds-f2-plan-lint handoff -handoff dds-f1-sub03/handoff-first-go.yaml -index dds-f1-sub03/00_INDICE_SUB03.md [-art05 RUTA] [-art06 RUTA] [-repo RUTA] [-format md]
  dds-f2-plan-lint dag -index dds-f2-plan/inputs/f1-index.yaml
  dds-f2-plan-lint lint -plan dds-f2-plan/implementation-plan.yaml -index dds-f2-plan/inputs/f1-index.yaml [-dir dds-f2-plan] [-format md]`)
}

func readYAML(path string, out any) error {
	b, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	return yaml.Unmarshal(b, out)
}

// ---------- handoff ----------

// findKey busca recursivamente la primera clave cuyo nombre esta en keys y devuelve su valor escalar.
func findKey(n any, keys map[string]bool) (string, bool) {
	switch v := n.(type) {
	case map[string]any:
		names := make([]string, 0, len(v))
		for k := range v {
			names = append(names, k)
		}
		sort.Strings(names)
		for _, k := range names {
			if keys[k] {
				if s, ok := v[k].(string); ok {
					return s, true
				}
			}
		}
		for _, k := range names {
			if s, ok := findKey(v[k], keys); ok {
				return s, true
			}
		}
	case []any:
		for _, e := range v {
			if s, ok := findKey(e, keys); ok {
				return s, true
			}
		}
	}
	return "", false
}

func cmdHandoff(args []string) int {
	fs := flag.NewFlagSet("handoff", flag.ExitOnError)
	hp := fs.String("handoff", "dds-f1-sub03/handoff-first-go.yaml", "ruta del sello")
	ip := fs.String("index", "dds-f1-sub03/00_INDICE_SUB03.md", "ruta del indice")
	a5 := fs.String("art05", "", "ruta de F1-ART-05 (opcional)")
	a6 := fs.String("art06", "", "ruta de F1-ART-06 (opcional)")
	repo := fs.String("repo", "", "repositorio destino para verificar cero codigo productivo (opcional)")
	format := fs.String("format", "text", "text|md")
	_ = fs.Parse(args)

	r := &Report{}
	var doc any
	if err := readYAML(*hp, &doc); err != nil {
		r.fail("H01", "REG-123", "no se puede leer el sello %s: %v", *hp, err)
	} else {
		r.pass("H01", "REG-123", "sello legible: %s", *hp)
		state, ok := findKey(doc, map[string]bool{"state": true, "status": true, "exit_status": true})
		switch {
		case !ok:
			r.fail("H02", "REG-085/SUP-003", "el sello no declara state/status/exit_status")
		case state != "READY_FOR_PHASE_2":
			r.fail("H02", "REG-085", "estado %q != READY_FOR_PHASE_2", state)
		default:
			r.pass("H02", "REG-085", "estado READY_FOR_PHASE_2")
		}
		res, ok := findKey(doc, map[string]bool{"audit_result": true, "result": true, "blocks_result": true})
		switch {
		case !ok:
			r.fail("H03", "REG-085/SUP-003", "el sello no declara audit_result")
		case strings.TrimSpace(res) != "6/6 PASS":
			r.fail("H03", "REG-085", "audit_result %q != \"6/6 PASS\"", res)
		default:
			r.pass("H03", "REG-085", "audit_result 6/6 PASS")
		}
	}
	if b, err := os.ReadFile(*ip); err != nil {
		r.fail("H04", "REG-123", "no se puede leer el indice %s: %v", *ip, err)
	} else {
		s := string(b)
		if strings.Contains(s, "READY_FOR_PHASE_2") && strings.Contains(s, "6/6 PASS") {
			r.pass("H04", "REG-085/SUP-001", "indice coherente con el sello")
		} else {
			r.fail("H04", "REG-085/SUP-001", "el indice no registra READY_FOR_PHASE_2 y 6/6 PASS")
		}
	}
	for _, p := range []struct{ id, path, name string }{{"H05", *a5, "F1-ART-05"}, {"H06", *a6, "F1-ART-06"}} {
		if p.path == "" {
			r.warn(p.id, "REG-123", "%s no indicado: verificacion de contenido delegada al validador (skill f2-validar-handoff-f1)", p.name)
			continue
		}
		if _, err := os.Stat(p.path); err != nil {
			r.fail(p.id, "REG-123", "%s no existe en %s", p.name, p.path)
		} else {
			r.pass(p.id, "REG-123", "%s presente", p.name)
		}
	}
	if *repo != "" {
		found := zeroCodeScan(*repo)
		if len(found) > 0 {
			r.fail("H07", "REG-086/SUP-002", "codigo productivo previo detectado (%d archivos), p. ej. %s", len(found), found[0])
		} else {
			r.pass("H07", "REG-086/SUP-002", "cero codigo productivo previo")
		}
	}
	r.print(*format)
	if r.failed() {
		fmt.Println("ESTADO: BLOCKED_INVALID_HANDOFF")
		return 4
	}
	fmt.Println("ESTADO: AUTORIZADO_PARA_PLANIFICAR")
	return 0
}

func zeroCodeScan(root string) []string {
	var found []string
	skip := map[string]bool{".git": true, "node_modules": true, "docs": true, ".dds": true, ".claude": true}
	_ = filepath.WalkDir(root, func(p string, d os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		name := d.Name()
		if d.IsDir() {
			if p != root && (skip[name] || strings.HasPrefix(name, "dds-")) {
				return filepath.SkipDir
			}
			return nil
		}
		if name == "go.mod" || strings.HasSuffix(name, ".go") || strings.HasSuffix(name, ".py") || strings.HasSuffix(name, ".rs") {
			found = append(found, p)
		}
		return nil
	})
	sort.Strings(found)
	return found
}

// ---------- dag ----------

type dagResult struct {
	Levels map[string]int
	Order  []string
	ByLvl  [][]string
}

func normDep(d string) string { return strings.TrimSuffix(strings.TrimSpace(d), "/public") }

func computeDAG(idx *F1Index) (*dagResult, error) {
	mods := map[string]*F1Module{}
	for i := range idx.Modules {
		m := &idx.Modules[i]
		if !reModuleID.MatchString(m.ModuleID) {
			return nil, fmt.Errorf("module_id invalido %q (REG-017)", m.ModuleID)
		}
		if _, dup := mods[m.ModuleID]; dup {
			return nil, fmt.Errorf("module_id duplicado %q (REG-017)", m.ModuleID)
		}
		mods[m.ModuleID] = m
	}
	indeg := map[string]int{}
	users := map[string][]string{}
	for id, m := range mods {
		indeg[id] += 0
		for _, d := range m.OutboundDependencies {
			dep := normDep(d)
			if dep == id {
				return nil, fmt.Errorf("ERR_CYCLIC_DAG: %s depende de si mismo", id)
			}
			if _, ok := mods[dep]; !ok {
				return nil, fmt.Errorf("%s depende de modulo no registrado %q (REG-022)", id, dep)
			}
			indeg[id]++
			users[dep] = append(users[dep], id)
		}
	}
	res := &dagResult{Levels: map[string]int{}}
	var frontier []string
	for id, n := range indeg {
		if n == 0 {
			frontier = append(frontier, id)
		}
	}
	lvl := 0
	for len(frontier) > 0 {
		sort.Strings(frontier) // REG-111: desempate alfabetico
		res.ByLvl = append(res.ByLvl, frontier)
		var next []string
		for _, id := range frontier {
			res.Levels[id] = lvl
			res.Order = append(res.Order, id)
			for _, u := range users[id] {
				indeg[u]--
				if indeg[u] == 0 {
					next = append(next, u)
				}
			}
		}
		frontier = next
		lvl++
	}
	if len(res.Order) != len(mods) {
		var rest []string
		for id := range mods {
			if _, ok := res.Levels[id]; !ok {
				rest = append(rest, id)
			}
		}
		sort.Strings(rest)
		return nil, fmt.Errorf("ERR_CYCLIC_DAG: ciclo entre %v (REG-009, REG-110)", rest)
	}
	if lvl-1 > 10 {
		return nil, fmt.Errorf("dag_level maximo %d > 10 (REG-103)", lvl-1)
	}
	return res, nil
}

func cmdDAG(args []string) int {
	fs := flag.NewFlagSet("dag", flag.ExitOnError)
	ip := fs.String("index", "dds-f2-plan/inputs/f1-index.yaml", "f1-index.yaml")
	_ = fs.Parse(args)
	var idx F1Index
	if err := readYAML(*ip, &idx); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		return 2
	}
	res, err := computeDAG(&idx)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		if strings.HasPrefix(err.Error(), "ERR_CYCLIC_DAG") {
			return 3
		}
		return 1
	}
	fmt.Println(`schema_version: "1.0.0"`)
	fmt.Println(`source: "dds-f2-plan/inputs/f1-index.yaml"`)
	fmt.Println(`algorithm: "kahn-by-levels"`)
	fmt.Println(`tie_break: "alphabetical(module_id)"`)
	fmt.Println("levels:")
	for i, l := range res.ByLvl {
		wave := "W3"
		if i == 0 {
			wave = "W2"
		}
		fmt.Printf("  - dag_level: %d\n    wave: %q\n    modules: [%s]\n", i, wave, quoteJoin(l))
	}
	fmt.Printf("order: [%s]\n", quoteJoin(res.Order))
	return 0
}

func quoteJoin(s []string) string {
	q := make([]string, len(s))
	for i, v := range s {
		q[i] = fmt.Sprintf("%q", v)
	}
	return strings.Join(q, ", ")
}

// ---------- lint ----------

func cmdLint(args []string) int {
	fs := flag.NewFlagSet("lint", flag.ExitOnError)
	pp := fs.String("plan", "dds-f2-plan/implementation-plan.yaml", "plan maestro")
	ip := fs.String("index", "dds-f2-plan/inputs/f1-index.yaml", "indice F1")
	dir := fs.String("dir", "", "carpeta dds-f2-plan para verificar la estructura (opcional)")
	format := fs.String("format", "text", "text|md")
	_ = fs.Parse(args)

	var plan Plan
	var idx F1Index
	if err := readYAML(*pp, &plan); err != nil {
		fmt.Fprintln(os.Stderr, "error leyendo plan:", err)
		return 2
	}
	if err := readYAML(*ip, &idx); err != nil {
		fmt.Fprintln(os.Stderr, "error leyendo indice:", err)
		return 2
	}
	r := lintPlan(&plan, &idx, *dir)
	r.print(*format)
	if r.failed() {
		return 1
	}
	return 0
}

func lintPlan(plan *Plan, idx *F1Index, dir string) *Report {
	r := &Report{}

	// L01 estructura de salida (REG-102)
	if dir != "" {
		req := []string{"00_INDICE_PLAN_F2.md", "implementation-plan.yaml", "dag-execution-order.yaml",
			"waves/W0_fundacion.yaml", "waves/W1_contratos.yaml", "waves/W2_dag_nivel_0.yaml",
			"waves/W3_dag_nivel_1_n.yaml", "waves/W4_integracion_cierre.yaml"}
		miss := []string{}
		for _, f := range req {
			if _, err := os.Stat(filepath.Join(dir, f)); err != nil {
				miss = append(miss, f)
			}
		}
		if len(miss) > 0 {
			r.fail("L01", "REG-102", "faltan archivos del plan: %v", miss)
		} else {
			r.pass("L01", "REG-102", "estructura dds-f2-plan/ completa")
		}
	}

	// L02..L04 cabecera (REG-103, REG-104, REG-085)
	if rePlanID.MatchString(plan.PlanID) {
		r.pass("L02", "REG-103", "plan_id %s", plan.PlanID)
	} else {
		r.fail("L02", "REG-103", "plan_id %q no cumple ^PLN-F2-[0-9]{3}$", plan.PlanID)
	}
	sh := plan.SourceHandoff
	if sh.State == "READY_FOR_PHASE_2" && sh.AuditResult == "6/6 PASS" && sh.File != "" &&
		sh.Artefacts.RFPackage == "F1-ART-05" && sh.Artefacts.CUPackage == "F1-ART-06" {
		r.pass("L03", "REG-085/REG-104", "source_handoff certificado")
	} else {
		r.fail("L03", "REG-085/REG-104", "source_handoff incompleto o no certificado (state=%q audit_result=%q rf=%q cu=%q)",
			sh.State, sh.AuditResult, sh.Artefacts.RFPackage, sh.Artefacts.CUPackage)
	}
	at := plan.ArchitectureTarget
	if at.Standard == "FAS-002" && at.MaturityLevel == "L2_EXTRACTION_READY" && at.LanguagePolicy == "GO_FIRST" {
		r.pass("L04", "REG-104/REG-020", "architecture_target FAS-002 / L2 / GO_FIRST")
	} else {
		r.fail("L04", "REG-104/REG-020", "architecture_target invalido: %+v", at)
	}

	// L05 olas W0..W4 en orden con exit_gate (REG-087, REG-116 CHK-07)
	want := []string{"W0", "W1", "W2", "W3", "W4"}
	okWaves := len(plan.Waves) == 5
	for i := 0; okWaves && i < 5; i++ {
		if plan.Waves[i].WaveID != want[i] {
			okWaves = false
		}
	}
	if okWaves {
		r.pass("L05", "REG-087", "5 olas W0..W4 en orden")
	} else {
		got := []string{}
		for _, w := range plan.Waves {
			got = append(got, w.WaveID)
		}
		r.fail("L05", "REG-087", "olas esperadas W0..W4 en orden; recibidas %v", got)
	}
	for _, w := range plan.Waves {
		if strings.TrimSpace(w.ExitGate) == "" {
			r.fail("L05", "REG-116/CHK-07", "ola %s sin exit_gate", w.WaveID)
		}
	}

	mods := map[string]*F1Module{}
	for i := range idx.Modules {
		mods[idx.Modules[i].ModuleID] = &idx.Modules[i]
	}
	dag, derr := computeDAG(idx)
	if derr != nil {
		r.fail("L13", "REG-110", "%v", derr)
	}

	seen := map[string]int{} // wp_id -> posicion global
	wpByID := map[string]*WP{}
	pos := 0
	rfCov, cuCov, adrCov := map[string]bool{}, map[string]bool{}, map[string]bool{}
	cuAppCount := map[string]int{}
	w1Public := map[string]int{}
	type modLayer struct{ layer string; wp string; pos int }
	modSeq := map[string][]modLayer{}
	lastLevelW3 := -1
	hasArch := false

	for wi := range plan.Waves {
		w := &plan.Waves[wi]
		for pi := range w.WorkPackages {
			wp := &w.WorkPackages[pi]
			id := wp.WPID
			// L06 identificador (REG-103)
			m := reWPID.FindStringSubmatch(id)
			if m == nil {
				r.fail("L06", "REG-103", "wp_id %q no cumple ^WP-W[0-4]-[0-9]{3}$", id)
			} else if "W"+m[1] != w.WaveID {
				r.fail("L06", "REG-103", "%s declarado en ola %s", id, w.WaveID)
			}
			if _, dup := seen[id]; dup {
				r.fail("L06", "REG-103", "wp_id duplicado %s", id)
			}
			// L10 dependencias solo hacia WP previos => aciclico (REG-103, REG-106)
			for _, d := range wp.DependsOnWP {
				if _, ok := seen[d]; !ok {
					r.fail("L10", "REG-103", "%s depende de %s, inexistente o posterior", id, d)
				}
			}
			seen[id] = pos
			wpByID[id] = wp
			pos++

			// L07 campos y enumeraciones
			if wp.Title == "" || wp.ModuleID == "" || wp.LayerTarget == "" || wp.DAGLevel == nil {
				r.fail("L07", "REG-104", "%s: faltan title/module_id/layer_target/dag_level", id)
			}
			if !layers[wp.LayerTarget] {
				r.fail("L07", "REG-103", "%s: layer_target %q fuera del enum", id, wp.LayerTarget)
			} else if al := allowedLayersByWave[w.WaveID]; al != nil && !al[wp.LayerTarget] {
				r.fail("L11", "REG-096/REG-098", "%s: capa %q no permitida en %s", id, wp.LayerTarget, w.WaveID)
			}
			switch wp.LanguageTarget {
			case "go":
			case "python", "rust":
				if len(wp.ADRRefs) == 0 {
					r.fail("L07", "REG-097/REG-100", "%s: language_target %s sin ADR", id, wp.LanguageTarget)
				} else {
					r.warn("L07", "REG-100", "%s: language_target %s con %v: verificar ADR APROBADO con limite medible", id, wp.LanguageTarget, wp.ADRRefs)
				}
			default:
				r.fail("L07", "REG-103", "%s: language_target %q invalido", id, wp.LanguageTarget)
			}
			if len(wp.Deliverables) == 0 {
				r.fail("L07", "REG-104", "%s: sin deliverables", id)
			}
			// L08 modulo y nivel
			if strings.Contains(wp.ModuleID, ",") {
				r.fail("L11", "REG-098/REG-108", "%s: mezcla modulos %q", id, wp.ModuleID)
			}
			isModuleWave := w.WaveID == "W1" || w.WaveID == "W2" || w.WaveID == "W3"
			if wp.ModuleID != "platform" && wp.ModuleID != "bootstrap" {
				if !reModuleID.MatchString(wp.ModuleID) {
					r.fail("L08", "REG-017", "%s: module_id %q invalido", id, wp.ModuleID)
				} else if _, ok := mods[wp.ModuleID]; !ok {
					r.fail("L08", "REG-103", "%s: module_id %q no existe en F1-ART-05", id, wp.ModuleID)
				}
			} else if isModuleWave {
				r.fail("L08", "REG-098", "%s: %s no permitido en %s", id, wp.ModuleID, w.WaveID)
			}
			if wp.DAGLevel != nil && (*wp.DAGLevel < 0 || *wp.DAGLevel > 10) {
				r.fail("L08", "REG-103", "%s: dag_level %d fuera de 0..10", id, *wp.DAGLevel)
			}
			if dag != nil && wp.DAGLevel != nil {
				if lv, ok := dag.Levels[wp.ModuleID]; ok && lv != *wp.DAGLevel {
					r.fail("L13", "REG-095", "%s: dag_level %d != nivel calculado %d", id, *wp.DAGLevel, lv)
				}
			}
			// L09 referencias
			for _, x := range wp.RFRefs {
				if !reRF.MatchString(x) {
					r.fail("L09", "REG-103", "%s: rf_ref %q invalido", id, x)
				}
				rfCov[x] = true
			}
			for _, x := range wp.CURefs {
				if !reCU.MatchString(x) {
					r.fail("L09", "REG-103", "%s: cu_ref %q invalido", id, x)
				}
				cuCov[x] = true
			}
			for _, x := range wp.ADRRefs {
				if !reADR.MatchString(x) {
					r.fail("L09", "REG-103", "%s: adr_ref %q invalido", id, x)
				}
				adrCov[x] = true
			}
			if w.WaveID == "W2" || w.WaveID == "W3" {
				if len(wp.RFRefs) == 0 {
					r.fail("L09", "REG-103/REG-094", "%s: rf_refs vacio en %s", id, w.WaveID)
				}
				if len(wp.CURefs) < 1 || len(wp.CURefs) > 5 {
					r.fail("L09", "REG-107", "%s: %d CU (rango duro 1..5)", id, len(wp.CURefs))
				} else if len(wp.CURefs) > 3 {
					r.warn("L09", "REG-107", "%s: %d CU (recomendado 1..3)", id, len(wp.CURefs))
				}
				if wp.LayerTarget == "application" {
					for _, c := range wp.CURefs {
						cuAppCount[c]++
					}
				}
				if mm, ok := mods[wp.ModuleID]; ok {
					modCU := map[string]bool{}
					for _, c := range mm.CU {
						modCU[c.CUID] = true
					}
					for _, c := range wp.CURefs {
						if !modCU[c] {
							r.fail("L09", "REG-094", "%s: %s no pertenece al modulo %s en F1-ART-06", id, c, wp.ModuleID)
						}
					}
				}
				modSeq[wp.ModuleID] = append(modSeq[wp.ModuleID], modLayer{wp.LayerTarget, id, pos})
				// L13 W2 solo nivel 0, W3 niveles >=1 ascendentes
				if dag != nil {
					lv, ok := dag.Levels[wp.ModuleID]
					if ok && w.WaveID == "W2" && lv != 0 {
						r.fail("L13", "REG-090/REG-095", "%s: modulo %s de nivel %d en W2", id, wp.ModuleID, lv)
					}
					if ok && w.WaveID == "W3" {
						if lv == 0 {
							r.fail("L13", "REG-091", "%s: modulo raiz %s en W3", id, wp.ModuleID)
						}
						if lv < lastLevelW3 {
							r.fail("L13", "REG-095", "%s: nivel %d despues de nivel %d", id, lv, lastLevelW3)
						}
						if lv > lastLevelW3 {
							lastLevelW3 = lv
						}
					}
				}
			}
			if w.WaveID == "W1" && wp.LayerTarget == "public" {
				w1Public[wp.ModuleID]++
			}
			if w.WaveID == "W0" && wp.LayerTarget == "arch_tests" {
				hasArch = true
			}
			// L18 verification_cmd (REG-101, REG-113, CHK-07)
			if strings.TrimSpace(wp.VerificationCmd) == "" {
				r.fail("L18", "REG-113/CHK-07", "%s: sin verification_cmd (por defecto: go test -race ./internal/modules/<module_id>/... && go test ./tests/arch/...)", id)
			} else if isModuleWave && !strings.Contains(wp.VerificationCmd, "./tests/arch/...") {
				r.warn("L18", "REG-101", "%s: verification_cmd no incluye go test ./tests/arch/...; el gate debe ejecutarlo igualmente", id)
			}
		}
	}

	// L12 W0 incluye tests/arch (REG-093)
	if hasArch {
		r.pass("L12", "REG-093", "W0 contiene WP arch_tests")
	} else {
		r.fail("L12", "REG-093", "W0 no contiene WP con layer_target arch_tests")
	}

	// L15 un WP public por modulo (REG-089, REG-117)
	for id := range mods {
		if w1Public[id] != 1 {
			r.fail("L15", "REG-117", "modulo %s tiene %d WP public en W1 (esperado 1)", id, w1Public[id])
		}
	}

	// L14 Inside-Out por modulo (REG-096) y capas obligatorias (REG-023)
	modIDs := make([]string, 0, len(mods))
	for id := range mods {
		modIDs = append(modIDs, id)
	}
	sort.Strings(modIDs)
	for _, id := range modIDs {
		seq := modSeq[id]
		present := map[string]string{}
		prev := -1
		for _, s := range seq {
			o := insideOut[s.layer]
			if o < prev {
				r.fail("L14", "REG-096", "modulo %s: %s (%s) rompe el orden Inside-Out", id, s.wp, s.layer)
			}
			prev = o
			if _, ok := present[s.layer]; !ok {
				present[s.layer] = s.wp
			}
		}
		for _, need := range []string{"domain", "application", "inbound"} {
			if _, ok := present[need]; !ok {
				r.fail("L14", "REG-023/REG-090", "modulo %s sin WP de capa %s en W2/W3", id, need)
			}
		}
		// cada capa posterior depende transitivamente de la anterior
		order := []string{"domain", "application", "outbound", "inbound"}
		last := ""
		for _, l := range order {
			wpid, ok := present[l]
			if !ok {
				continue
			}
			if last != "" && !dependsTransitively(wpByID, wpid, last) {
				r.fail("L14", "REG-096", "modulo %s: %s (%s) no depende de %s", id, wpid, l, last)
			}
			last = wpid
		}
	}

	// L17 cobertura 100 % RF / CU / ADR (REG-094, REG-119) y CU 1:1 en application (REG-002)
	missRF, missCU := []string{}, []string{}
	for _, m := range idx.Modules {
		for _, x := range m.RFIDs {
			if !rfCov[x] {
				missRF = append(missRF, x)
			}
		}
		for _, c := range m.CU {
			if !cuCov[c.CUID] {
				missCU = append(missCU, c.CUID)
			}
			if cuAppCount[c.CUID] != 1 {
				r.fail("L17", "REG-002/REG-094", "%s aparece en %d WP application (esperado 1)", c.CUID, cuAppCount[c.CUID])
			}
			if c.Type != "command" && c.Type != "query" {
				r.fail("L17", "REG-112", "%s sin clasificar command/query", c.CUID)
			}
		}
	}
	missADR := []string{}
	for _, a := range idx.ADRs {
		if !adrCov[a] {
			missADR = append(missADR, a)
		}
	}
	if len(missRF)+len(missCU)+len(missADR) == 0 {
		r.pass("L17", "REG-094/REG-119", "cobertura 100%% de RF, CU y ADR")
	} else {
		r.fail("L17", "REG-094/REG-119", "sin asignar: RF=%v CU=%v ADR=%v", missRF, missCU, missADR)
	}
	return r
}

func dependsTransitively(by map[string]*WP, from, target string) bool {
	seen := map[string]bool{}
	var walk func(string) bool
	walk = func(id string) bool {
		if seen[id] {
			return false
		}
		seen[id] = true
		wp, ok := by[id]
		if !ok {
			return false
		}
		for _, d := range wp.DependsOnWP {
			if d == target || walk(d) {
				return true
			}
		}
		return false
	}
	return walk(from)
}
