// Package arch contiene las pruebas de arquitectura de referencia de F2-FIRSTGO (WP-W0-002).
// Copiar a <repo>/tests/arch/arch_test.go. Solo biblioteca estandar (SUP-005).
//
// Reglas verificadas: REG-001/REG-023 (estructura de modulos iniciados), REG-003/REG-016 (contratos),
// REG-005/REG-081 (suite en CI), REG-007 (dominio solo stdlib), REG-008/REG-013 (solo <otro>/public),
// REG-009 (sin ciclos), REG-010 (sin tags db:/gorm: ni dominio en public), REG-025 (platform sin negocio,
// sin shared/domain), REG-029 (application sin adapters ni drivers).
package arch

import (
	"bufio"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"testing"
)

type goFile struct {
	path    string // ruta relativa al repo con '/'
	module  string // modulo de negocio ("" si no esta en internal/modules)
	layer   string // public|domain|application|adapters|""
	imports []string
}

type repo struct {
	root    string
	modPath string
	files   []goFile
	modules []string
}

var forbiddenInfra = []string{"database/sql", "net/http", "github.com/jackc/pgx", "gorm.io", "github.com/gin-gonic",
	"github.com/gofiber", "github.com/labstack/echo", "github.com/jmoiron/sqlx"}

func loadRepo(t *testing.T) *repo {
	t.Helper()
	root := os.Getenv("ARCH_REPO_ROOT")
	if root == "" {
		wd, _ := os.Getwd()
		for d := wd; ; d = filepath.Dir(d) {
			if _, err := os.Stat(filepath.Join(d, "go.mod")); err == nil {
				root = d
				break
			}
			if filepath.Dir(d) == d {
				t.Fatal("no se encontro go.mod")
			}
		}
	}
	r := &repo{root: root, modPath: readModulePath(t, filepath.Join(root, "go.mod"))}
	modsDir := filepath.Join(root, "internal", "modules")
	if entries, err := os.ReadDir(modsDir); err == nil {
		for _, e := range entries {
			if e.IsDir() {
				r.modules = append(r.modules, e.Name())
			}
		}
	}
	sort.Strings(r.modules)
	fset := token.NewFileSet()
	_ = filepath.WalkDir(filepath.Join(root, "internal"), func(p string, d os.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(p, ".go") || strings.HasSuffix(p, "_test.go") {
			return nil
		}
		f, perr := parser.ParseFile(fset, p, nil, parser.ImportsOnly)
		if perr != nil {
			t.Errorf("no se puede analizar %s: %v", p, perr)
			return nil
		}
		rel, _ := filepath.Rel(root, p)
		rel = filepath.ToSlash(rel)
		gf := goFile{path: rel}
		parts := strings.Split(rel, "/")
		if len(parts) >= 4 && parts[0] == "internal" && parts[1] == "modules" {
			gf.module, gf.layer = parts[2], parts[3]
		}
		for _, im := range f.Imports {
			s, _ := strconv.Unquote(im.Path.Value)
			gf.imports = append(gf.imports, s)
		}
		r.files = append(r.files, gf)
		return nil
	})
	return r
}

func readModulePath(t *testing.T, gomod string) string {
	f, err := os.Open(gomod)
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if strings.HasPrefix(line, "module ") {
			return strings.TrimSpace(strings.TrimPrefix(line, "module "))
		}
	}
	t.Fatal("go.mod sin directiva module")
	return ""
}

func isStdlib(imp string) bool { return !strings.Contains(strings.Split(imp, "/")[0], ".") }

// target devuelve (modulo, capa) si el import apunta a internal/modules/<m>/<capa>.
func (r *repo) target(imp string) (string, string, bool) {
	prefix := r.modPath + "/internal/modules/"
	if !strings.HasPrefix(imp, prefix) {
		return "", "", false
	}
	parts := strings.Split(strings.TrimPrefix(imp, prefix), "/")
	layer := ""
	if len(parts) > 1 {
		layer = parts[1]
	}
	return parts[0], layer, true
}

func (r *repo) internalImport(imp string) bool { return strings.HasPrefix(imp, r.modPath+"/") }

// REG-007: domain/ solo importa stdlib o subpaquetes de su propio domain/.
func TestDomainOnlyStdlib(t *testing.T) {
	r := loadRepo(t)
	for _, f := range r.files {
		if f.layer != "domain" {
			continue
		}
		for _, imp := range f.imports {
			if m, l, ok := r.target(imp); ok && m == f.module && l == "domain" {
				continue
			}
			if r.internalImport(imp) || !isStdlib(imp) || imp == "database/sql" || imp == "net/http" {
				t.Errorf("FAS002/R-07 %s importa %q (domain/ solo stdlib)", f.path, imp)
			}
		}
	}
}

// REG-008 / REG-013: entre modulos solo <otro>/public.
func TestCrossModuleOnlyPublic(t *testing.T) {
	r := loadRepo(t)
	for _, f := range r.files {
		for _, imp := range f.imports {
			m, l, ok := r.target(imp)
			if !ok || m == f.module {
				continue
			}
			if l != "public" {
				t.Errorf("FAS002/R-08 %s importa %q (solo %s/public permitido)", f.path, imp, m)
			}
			if f.layer == "domain" {
				t.Errorf("FAS002/R-07 + REG-029 %s (domain) importa contrato ajeno %q", f.path, imp)
			}
		}
	}
}

// REG-010: public/ no importa domain/application/adapters ni platform; solo stdlib o su propio public.
func TestPublicIsClean(t *testing.T) {
	r := loadRepo(t)
	for _, f := range r.files {
		if f.layer != "public" {
			continue
		}
		for _, imp := range f.imports {
			if m, l, ok := r.target(imp); ok && m == f.module && l == "public" {
				continue
			}
			if r.internalImport(imp) || !isStdlib(imp) {
				t.Errorf("FAS002/R-10 %s importa %q (public/ solo stdlib)", f.path, imp)
			}
		}
	}
}

var tagRe = regexp.MustCompile(`(db|gorm|sql):"`)

// REG-010 (tags) + REG-003 + REG-016: contratos con ctx primero y <=20 metodos.
func TestPublicContracts(t *testing.T) {
	r := loadRepo(t)
	fset := token.NewFileSet()
	for _, m := range r.modules {
		dir := filepath.Join(r.root, "internal", "modules", m, "public")
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}
		for _, e := range entries {
			if !strings.HasSuffix(e.Name(), ".go") || strings.HasSuffix(e.Name(), "_test.go") {
				continue
			}
			p := filepath.Join(dir, e.Name())
			src, _ := os.ReadFile(p)
			if tagRe.Match(src) {
				t.Errorf("FAS002/R-10 %s contiene etiquetas db:/gorm:", p)
			}
			f, err := parser.ParseFile(fset, p, src, 0)
			if err != nil {
				t.Errorf("no se puede analizar %s: %v", p, err)
				continue
			}
			ast.Inspect(f, func(n ast.Node) bool {
				ts, ok := n.(*ast.TypeSpec)
				if !ok {
					return true
				}
				it, ok := ts.Type.(*ast.InterfaceType)
				if !ok {
					return true
				}
				if n := len(it.Methods.List); n > 20 {
					t.Errorf("FAS002 limite ISP: %s.%s tiene %d metodos (max 20)", m, ts.Name.Name, n)
				}
				for _, meth := range it.Methods.List {
					ft, ok := meth.Type.(*ast.FuncType)
					if !ok || len(meth.Names) == 0 {
						continue
					}
					if ft.Params == nil || len(ft.Params.List) == 0 || exprString(ft.Params.List[0].Type) != "context.Context" {
						t.Errorf("FAS002/R-03 %s.%s.%s: el primer parametro debe ser context.Context", m, ts.Name.Name, meth.Names[0].Name)
					}
				}
				return true
			})
		}
	}
}

func exprString(e ast.Expr) string {
	if s, ok := e.(*ast.SelectorExpr); ok {
		if id, ok := s.X.(*ast.Ident); ok {
			return id.Name + "." + s.Sel.Name
		}
	}
	return fmt.Sprintf("%T", e)
}

// REG-029: application/ no importa adapters/ ni drivers de infraestructura.
func TestApplicationIsolation(t *testing.T) {
	r := loadRepo(t)
	for _, f := range r.files {
		if f.layer != "application" {
			continue
		}
		for _, imp := range f.imports {
			if m, l, ok := r.target(imp); ok && m == f.module && l == "adapters" {
				t.Errorf("regla de dependencia: %s importa adaptador propio %q", f.path, imp)
			}
			for _, bad := range forbiddenInfra {
				if strings.HasPrefix(imp, bad) {
					t.Errorf("regla de dependencia: %s importa infraestructura %q (usar ports/)", f.path, imp)
				}
			}
		}
	}
}

// REG-025: platform/ no importa modulos; no existe shared/domain, internal/shared ni internal/core.
func TestPlatformAndNoSharedKernel(t *testing.T) {
	r := loadRepo(t)
	for _, f := range r.files {
		if strings.HasPrefix(f.path, "internal/platform/") {
			for _, imp := range f.imports {
				if _, _, ok := r.target(imp); ok {
					t.Errorf("REG-025 %s (platform) importa modulo de negocio %q", f.path, imp)
				}
			}
		}
	}
	for _, bad := range []string{"internal/shared", "internal/core", "internal/shared/domain", "shared/domain"} {
		if st, err := os.Stat(filepath.Join(r.root, bad)); err == nil && st.IsDir() {
			t.Errorf("REG-025 prohibido el paquete %s", bad)
		}
	}
}

// REG-009: grafo de modulos aciclico.
func TestNoModuleCycles(t *testing.T) {
	r := loadRepo(t)
	g := map[string]map[string]bool{}
	for _, f := range r.files {
		if f.module == "" {
			continue
		}
		for _, imp := range f.imports {
			if m, _, ok := r.target(imp); ok && m != f.module {
				if g[f.module] == nil {
					g[f.module] = map[string]bool{}
				}
				g[f.module][m] = true
			}
		}
	}
	state := map[string]int{}
	var stack []string
	var visit func(string) bool
	visit = func(n string) bool {
		state[n] = 1
		stack = append(stack, n)
		keys := make([]string, 0, len(g[n]))
		for k := range g[n] {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, k := range keys {
			if state[k] == 1 {
				t.Errorf("FAS002/R-09 ciclo de modulos: %s -> %s", strings.Join(stack, " -> "), k)
				return true
			}
			if state[k] == 0 && visit(k) {
				return true
			}
		}
		stack = stack[:len(stack)-1]
		state[n] = 2
		return false
	}
	for _, m := range r.modules {
		if state[m] == 0 {
			visit(m)
		}
	}
}

// REG-001 / REG-023 / CON-008: los modulos con domain/ (iniciados) tienen la anatomia completa.
func TestStructureOfStartedModules(t *testing.T) {
	r := loadRepo(t)
	required := []string{"public", "domain", "application/commands", "application/queries", "application/ports",
		"adapters/inbound", "adapters/outbound"}
	for _, m := range r.modules {
		base := filepath.Join(r.root, "internal", "modules", m)
		if _, err := os.Stat(filepath.Join(base, "public")); err != nil {
			t.Errorf("REG-049 modulo %s sin public/", m)
		}
		if _, err := os.Stat(filepath.Join(base, "domain")); err != nil {
			continue // modulo aun en W1 (SUP-008)
		}
		for _, d := range required {
			if st, err := os.Stat(filepath.Join(base, d)); err != nil || !st.IsDir() {
				t.Errorf("FAS002/R-01 modulo %s sin %s/", m, d)
			}
		}
	}
}
