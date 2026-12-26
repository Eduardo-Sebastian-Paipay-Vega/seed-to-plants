# Herramientas deterministas del ecosistema F2-FIRSTGO

Ambas están escritas en Go (Gate de lenguaje, REG-037). Colócalas fuera del código productivo (p. ej. `.dds/tools/`), porque el chequeo de "cero código previo" ignora `.dds/`.

## `dds-f2-plan-lint`
```bash
cd tools/dds-f2-plan-lint && go mod tidy && go build -o dds-f2-plan-lint . && go test ./...
./dds-f2-plan-lint handoff -handoff dds-f1-sub03/handoff-first-go.yaml -index dds-f1-sub03/00_INDICE_SUB03.md -art05 <ruta> -art06 <ruta> -repo . -format md
./dds-f2-plan-lint dag  -index dds-f2-plan/inputs/f1-index.yaml > dds-f2-plan/dag-execution-order.yaml
./dds-f2-plan-lint lint -plan dds-f2-plan/implementation-plan.yaml -index dds-f2-plan/inputs/f1-index.yaml -dir dds-f2-plan -format md
```
Códigos de salida: `0` PASS · `1` FAIL de reglas · `2` error de uso/lectura · `3` `ERR_CYCLIC_DAG` · `4` `BLOCKED_INVALID_HANDOFF`.
Dependencia única: `gopkg.in/yaml.v3` (ejecutar `go mod tidy` para descargarla y generar `go.sum`).
`testdata/good/` contiene un plan mínimo válido de dos módulos (inventory → sales) que sirve de ejemplo de formato; `main_test.go` incluye 11 casos negativos (uno por regla clave).

| Check | REG |
| --- | --- |
| H01–H07 sello, índice, artefactos, cero código | REG-085, 086, 123 |
| L01 estructura `dds-f2-plan/` | REG-102 |
| L02–L04 cabecera, sello, objetivo L2/GO_FIRST | REG-103, 104, 085, 020 |
| L05 olas W0..W4 + exit_gate | REG-087, 116 |
| L06–L10 IDs, campos, enums, refs, dependencias previas | REG-103, 104, 097, 100, 107 |
| L11 capas por ola, sin mezcla | REG-096, 098, 108 |
| L12 tests/arch en W0 | REG-093 |
| L13 niveles DAG y orden | REG-090, 091, 095, 110 |
| L14 Inside-Out por módulo | REG-096, 023 |
| L15 un WP public por módulo | REG-117 |
| L17 cobertura RF/CU/ADR, CU 1:1 | REG-094, 119, 002, 112 |
| L18 verification_cmd | REG-101, 113 |

## `reference/tests_arch/arch_test.go`
Copiar a `<repo>/tests/arch/arch_test.go`; solo biblioteca estándar. Verificado en este paquete contra un repositorio de ejemplo válido (PASS) y uno con 6 tipos de violación (FAIL en cada uno).
