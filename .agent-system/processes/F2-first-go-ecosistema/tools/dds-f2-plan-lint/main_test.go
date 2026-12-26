package main

import (
	"os"
	"strings"
	"testing"
)

func load(t *testing.T, plan string) (*Plan, *F1Index) {
	t.Helper()
	var p Plan
	var i F1Index
	if err := readYAML("testdata/good/inputs/f1-index.yaml", &i); err != nil {
		t.Fatal(err)
	}
	b, err := os.ReadFile("testdata/good/implementation-plan.yaml")
	if err != nil {
		t.Fatal(err)
	}
	s := string(b)
	if plan != "" {
		s = plan
	}
	f, _ := os.CreateTemp(t.TempDir(), "plan*.yaml")
	f.WriteString(s)
	f.Close()
	if err := readYAML(f.Name(), &p); err != nil {
		t.Fatal(err)
	}
	return &p, &i
}

func goodPlan(t *testing.T) string {
	b, _ := os.ReadFile("testdata/good/implementation-plan.yaml")
	return string(b)
}

func hasFail(r *Report, id string) bool {
	for _, f := range r.F {
		if f.Status == "FAIL" && f.ID == id {
			return true
		}
	}
	return false
}

func TestGoodPlanPasses(t *testing.T) {
	p, i := load(t, "")
	if r := lintPlan(p, i, "testdata/good"); r.failed() {
		r.print("text")
		t.Fatal("el plan valido debe pasar")
	}
}

func TestNegativeCases(t *testing.T) {
	cases := []struct{ name, from, to, check string }{
		{"python sin ADR (REG-100)", `wp_id: "WP-W2-001", title: "inventory domain", module_id: "inventory", dag_level: 0, layer_target: "domain", language_target: "go", rf_refs: ["RF-010","RF-011"], cu_refs: ["CU-010","CU-011"], adr_refs: []`, `wp_id: "WP-W2-001", title: "inventory domain", module_id: "inventory", dag_level: 0, layer_target: "domain", language_target: "python", rf_refs: ["RF-010","RF-011"], cu_refs: ["CU-010","CU-011"], adr_refs: []`, "L07"},
		{"mezcla de modulos (REG-098)", `title: "inventory domain", module_id: "inventory"`, `title: "inventory domain", module_id: "inventory,sales"`, "L11"},
		{"plan_id invalido (REG-103)", `plan_id: "PLN-F2-001"`, `plan_id: "PLAN-1"`, "L02"},
		{"estado no certificado (REG-085)", `state: "READY_FOR_PHASE_2"`, `state: "IN_REVIEW"`, "L03"},
		{"sin arch_tests en W0 (REG-093)", `layer_target: "arch_tests"`, `layer_target: "platform"`, "L12"},
		{"capa fuera de ola (REG-096)", `title: "sales domain", module_id: "sales", dag_level: 1, layer_target: "domain"`, `title: "sales domain", module_id: "sales", dag_level: 1, layer_target: "e2e"`, "L11"},
		{"dependencia hacia WP posterior (REG-103)", `depends_on_wp: ["WP-W1-001"], deliverables: ["internal/modules/inventory/domain/"]`, `depends_on_wp: ["WP-W2-004"], deliverables: ["internal/modules/inventory/domain/"]`, "L10"},
		{"CU sin asignar (REG-119)", `cu_refs: ["CU-020"], adr_refs: [], depends_on_wp: ["WP-W3-001"]`, `cu_refs: ["CU-021"], adr_refs: [], depends_on_wp: ["WP-W3-001"]`, "L17"},
		{"nivel DAG erroneo (REG-095)", `title: "sales domain", module_id: "sales", dag_level: 1`, `title: "sales domain", module_id: "sales", dag_level: 0`, "L13"},
		{"falta exit_gate (CHK-07)", `exit_gate: "go test -race ./internal/modules/inventory/... && go test ./tests/arch/..."`, `exit_gate: ""`, "L05"},
		{"sin verification_cmd (REG-113)", `verification_cmd: "go test -tags=e2e ./tests/e2e/..."`, `verification_cmd: ""`, "L18"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			src := goodPlan(t)
			if !strings.Contains(src, c.from) {
				t.Fatalf("fixture no contiene el fragmento a mutar")
			}
			p, i := load(t, strings.Replace(src, c.from, c.to, 1))
			r := lintPlan(p, i, "")
			if !hasFail(r, c.check) {
				r.print("text")
				t.Fatalf("se esperaba FAIL en %s", c.check)
			}
		})
	}
}

func TestCycleDetected(t *testing.T) {
	idx := &F1Index{Modules: []F1Module{
		{ModuleID: "aaa", OutboundDependencies: []string{"bbb/public"}},
		{ModuleID: "bbb", OutboundDependencies: []string{"aaa/public"}},
	}}
	if _, err := computeDAG(idx); err == nil || !strings.HasPrefix(err.Error(), "ERR_CYCLIC_DAG") {
		t.Fatalf("se esperaba ERR_CYCLIC_DAG, obtenido %v", err)
	}
}

func TestDAGLevelsAndTieBreak(t *testing.T) {
	idx := &F1Index{Modules: []F1Module{
		{ModuleID: "sales", OutboundDependencies: []string{"inventory/public", "identity"}},
		{ModuleID: "inventory"}, {ModuleID: "identity"},
		{ModuleID: "reports", OutboundDependencies: []string{"sales/public"}},
	}}
	res, err := computeDAG(idx)
	if err != nil {
		t.Fatal(err)
	}
	got := strings.Join(res.Order, ",")
	if got != "identity,inventory,sales,reports" {
		t.Fatalf("orden inesperado %s", got)
	}
	if res.Levels["reports"] != 2 {
		t.Fatalf("nivel de reports = %d", res.Levels["reports"])
	}
}

func TestFase1CanonicalIDsAccepted(t *testing.T) {
	for _, rf := range []string{"RF-010", "RF-03-011.1", "RF-INV-STK-001", "RF-INV-STK-001.2"} {
		if !reRF.MatchString(rf) {
			t.Fatalf("reRF rechazo ID canonico de Fase 1: %s", rf)
		}
	}
	for _, cu := range []string{"CU-010", "CU-INV-001"} {
		if !reCU.MatchString(cu) {
			t.Fatalf("reCU rechazo ID canonico de Fase 1: %s", cu)
		}
	}
	for _, adr := range []string{"ADR-001", "ADR-0007", "ADR-SAT-001"} {
		if !reADR.MatchString(adr) {
			t.Fatalf("reADR rechazo ID canonico de Fase 1: %s", adr)
		}
	}
}
