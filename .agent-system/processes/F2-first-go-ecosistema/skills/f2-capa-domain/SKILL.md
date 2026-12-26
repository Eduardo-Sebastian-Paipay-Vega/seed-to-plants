---
name: f2-capa-domain
description: "Paso A Inside-Out de un módulo Go hexagonal en Fase 2: implementa domain/ (entidades, agregados, Value Objects que validan invariantes al construirse, servicios y errores de dominio puros, submódulos domain/<sub>/) solo con biblioteca estándar, más pruebas unitarias puras. Úsala para cualquier WP con layer_target domain o cuando haya que modelar reglas de negocio."
---

# Paso A — Capa `domain/`

**ID:** SKL-F2-009 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-05 §2.2 Paso A; IN-03 R-07; IN-04 Paso 3, §5 · **Necesidades:** NEC-008, NEC-010

## Propósito y función
Implementa el núcleo de negocio puro: las funciones internas `layer: domain` del blueprint, con sus invariantes, sin ninguna tecnología externa. Es lo primero que se construye dentro de un módulo (REG-096).

## Cuándo usarla / cuándo no
- **Usar:** WP `layer_target: domain` en W2/W3.
- **No usar:** para orquestación, autorización o persistencia (→ `f2-capa-application`, `f2-capa-outbound`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| `internal_functions` con `layer: domain` + responsabilidades (D2, D3) | YAML | blueprint aprobado | Sí |
| `public/` del módulo congelado | Go | W1 | Sí (solo como referencia; `domain/` **no** lo importa) |

## Procedimiento
1. Crear el scaffolding completo del módulo si no existe: `domain/`, `application/{commands,queries,ports}/`, `adapters/{inbound,outbound}/` (con `doc.go` en carpetas aún vacías) — activa el test de estructura (REG-001, REG-023, SUP-008).
2. **Value Objects** con constructor `NewX(...) (X, error)` que valida la invariante (p. ej. `PositiveQuantity > 0`, `Money` no negativo, `Email` bien formado) y campos no exportados; imposible construir un estado inválido (REG-057).
3. **Entidades/agregados**: métodos que aplican reglas y transiciones legales; devuelven errores de dominio; registran eventos de dominio en memoria (no publican).
4. **Errores de dominio** puros en `domain/errors.go` (`var ErrInsufficientStock = errors.New(...)`).
5. **Submódulos** (si el blueprint los declara): `domain/<sub>/`, mismo esquema y transacción del padre, sin `public/` propio (REG-048).
6. **Pruebas unitarias puras** `*_test.go`: cada función interna, cada invariante (casos válidos e inválidos), cada transición; sin BD, sin HTTP, sin contenedores (REG-078). Cobertura del paquete ≥ 80 % (rec. 90 %) (REG-109).
7. **Verificar**: `go test -race -cover ./internal/modules/<m>/domain/... && go test ./tests/arch/...`.

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-007 | `FAS002/R-07`: `domain/` no importa `database/sql`, `pgx`, ORMs, `net/http`, `gin`, `fiber`, `echo`, `adapters/`, `platform/`; solo stdlib. | OBL | TestDomainOnlyStdlib |
| REG-029 | `domain/` nunca importa contratos de otro módulo (ni el `public/` propio). | OBL | TestCrossModuleOnlyPublic + revisión |
| REG-057 | VO validan invariantes al construirse; errores de dominio puros. | OBL | Pruebas de constructores |
| REG-048 | Submódulo en `domain/<sub>/` sin `public/` propio. | OBL | Árbol |
| REG-001 / REG-023 | Scaffolding completo del módulo al iniciar `domain/`. | OBL | TestStructureOfStartedModules |
| REG-053 | Respetar `depends_on` del blueprint (sin ciclos entre funciones). | OBL | Revisión |
| REG-078 | Pruebas unitarias en memoria de cada función, invariante y regla. | OBL | `go test` |
| REG-109 | Cobertura ≥ 80 % (rec. 90 %). | OBL | `-cover` |
| REG-096 | Paso A antes que B/C/D. | OBL | Ledger |
| REG-098 | El WP no toca infraestructura ni otro módulo. | OBL | Diff |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-DOM-01 | `internal/modules/<m>/domain/**.go` + `_test.go` | Código + pruebas | Go | Paso B |
| OUT-DOM-02 | `reports/subagents/<TASK-ID>.md` con mapa función-blueprint → archivo → prueba | Informe | MD | Orquestador, QA |

```go
// Plantilla de Value Object
package domain

import "errors"

var ErrInvalidQuantity = errors.New("quantity must be greater than zero")

type PositiveQuantity struct{ v int32 }

func NewPositiveQuantity(v int32) (PositiveQuantity, error) {
	if v <= 0 {
		return PositiveQuantity{}, ErrInvalidQuantity
	}
	return PositiveQuantity{v: v}, nil
}

func (q PositiveQuantity) Int32() int32 { return q.v }
```

## Verificación
- [ ] CHK-01 (REG-007): 0 imports no-stdlib en `domain/`.
- [ ] CHK-02 (REG-057): todo VO con constructor validante y prueba de caso inválido.
- [ ] CHK-03 (REG-078, REG-109): pruebas verdes, cobertura ≥ 80 %.
- [ ] CHK-04 (REG-001): estructura completa del módulo creada.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Dominio anémico (reglas en application) | Reglas en métodos de entidad/VO | Regla de negocio fuera de `domain/` → corregir |
| Tags JSON/DB en entidades | Prohibido; el mapeo vive en adaptadores | Detectado → eliminar |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/blueprints/inventory.module_blueprint.yaml` (funciones `layer: domain`, con frontmatter/dependencias `depends_on`) y `dds-f2-plan/implementation-plan.yaml` → Salida paquetes puros en `internal/modules/<m>/domain/` y reporte trazable `reports/subagents/WP-W2-001.md`.
- **Reglas RFC 2119:** El paquete `domain/` DEBE compilar exclusivamente con la biblioteca estándar de Go (`0` imports externos, cobertura `>= 80 %`) y validar invariantes en constructores `NewX`. `domain/` NO DEBE importar `database/sql`, `net/http`, `pgx`, `platform/`, `adapters/` ni ningún paquete `public/`.
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | Se requiere tiempo actual o UUID en dominio | Llamar `time.Now()` no determinista o importar SDK externo en `domain/` | Recibir el valor validado como parámetro desde `application/` (`Clock`/generador en puerto) |
  | Submódulo interno declarado en blueprint | Crearle carpeta `public/` propia | Ubicarlo en `domain/<sub>/` bajo el mismo agregado/esquema del padre (`REG-048`) |
- **Trío de ejemplos:**
  - *Caso válido:* `PositiveQuantity` con campo privado, `NewPositiveQuantity` que rechaza `<= 0`, pruebas en memoria al `92 %` de cobertura y `TestDomainOnlyStdlib` en `PASS`.
  - *Caso borde:* Submódulo `domain/discounts/` importado por el paquete `domain` raíz del mismo módulo sin ningún import externo.
  - *Caso inválido:* Entidad de `domain/` con etiquetas `json:"id"`/`db:"id"` o importando `github.com/jackc/pgx/v5` → `FAIL` inmediato en `tests/arch`.

## Trazabilidad
Origen: IN-05 Paso A, IN-03 R-07, IN-04 Paso 3 · REG-001, 007, 023, 029, 048, 053, 057, 078, 096, 098, 109 · **Handoff y siguiente paso:** tras aprobar `QA` + `ARCH`, alimenta el Paso B en `f2-capa-application`.
