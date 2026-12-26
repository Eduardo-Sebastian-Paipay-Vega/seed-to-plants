---
name: f2-capa-application
description: "Paso B Inside-Out de un módulo Go hexagonal en Fase 2: define application/ports (puertos inbound/outbound con lenguaje del consumidor, incluidos los hacia otros módulos) e implementa 1 archivo por caso de uso en commands/ (escritura) o queries/ (lectura) trazado a CU-XXX/RF-XXX, con autorización RBAC/BOLA antes de mutar estado y pruebas unitarias con fakes. Úsala para cualquier WP con layer_target application."
---

# Paso B — Capa `application/`

**ID:** SKL-F2-010 · **Versión:** 1.0.0 · **Estado:** APROBADO · **Origen:** IN-05 §2.2 Paso B; IN-03 R-02, §7.1; IN-04 Paso 4, §5 · **Necesidades:** NEC-008, NEC-010

## Propósito y función
Orquesta los casos de uso: carga agregados vía puertos, aplica autorización de negocio, invoca el dominio, persiste y encola eventos a través de puertos. Cada `CU` = un archivo (trazabilidad exacta).

## Cuándo usarla / cuándo no
- **Usar:** WP `layer_target: application` (W2/W3), tras `DONE` del Paso A.
- **No usar:** para SQL, HTTP o clientes concretos (→ `f2-capa-outbound` / `f2-capa-inbound`).

## Entradas
| Entrada | Tipo | Origen | Obligatoria |
| --- | --- | --- | --- |
| `functionalities` del blueprint (CU, tipo, funciones `layer: application`) | YAML | blueprint | Sí |
| `domain/` del módulo (`DONE`) | Go | Paso A | Sí |
| `cu_refs` del WP (1..5) | YAML | plan | Sí |

## Procedimiento
1. **Puertos** en `application/ports/`: repositorios (`ProductRepository`), `OutboxPublisher`/`UnitOfWork` (transacción local que agrupa persistencia + outbox), `Clock`, y **puertos hacia otros módulos con lenguaje del consumidor** (p. ej. `StockCheckerPort.Check(ctx, productID, qty) (bool, error)`), nunca tipos de `<otro>/public` (REG-029). Interfaces pequeñas (ISP).
2. **Un archivo por CU**: `commands/cuNNN_<accion>.go` si muta estado o emite eventos; `queries/cuNNN_<accion>.go` si solo lee (REG-002, REG-112). Cabecera con `// CU-NNN · RF-NNN`. Submódulo → `commands/<sub>/` (REG-048).
3. Estructura del handler: `type XHandler struct{ deps }`, `func (h XHandler) Execute(ctx context.Context, cmd XCmd) (XResult, error)`.
4. **Autorización antes de mutar** (REG-058): leer `ActorContext` del `ctx` (inyectado por `platform/security`, REG-072), verificar rol (RBAC) y propiedad del recurso (BOLA/ownership) tras cargar el agregado y **antes** de cualquier cambio; denegar con error de aplicación.
5. **Comandos**: carga → authz → dominio → `UnitOfWork` (persistir agregado + evento `<m>.<evento>.v1` en outbox en la misma transacción, REG-026, REG-031, REG-011). **Queries**: sin efectos; timeouts vía `ctx` (REG-015).
6. **Comunicación con otros módulos**: síncrona solo para `query` vía puerto (profundidad ≤3 saltos, REG-014); reacciones a comandos ajenos se implementan como CU invocados por el listener de eventos (Paso D).
7. **Pruebas unitarias** con fakes/mocks de todos los puertos: caso feliz, cada error de dominio, autorización denegada (rol y ownership), fallo de puerto; sin BD (REG-078). Cobertura ≥ 80 % (REG-109).
8. **Verificar**: `go test -race -cover ./internal/modules/<m>/application/... && go test ./tests/arch/...`.

## Reglas incorporadas
| REG | Regla (forma verificable) | Fuerza | Cómo se verifica |
| --- | --- | --- | --- |
| REG-002 | 1 archivo por CU en `commands/` o `queries/`, trazado `CU-XXX`/`RF-XXX`; sin `ManagerService`. | OBL | Mapa CU→archivo |
| REG-112 | `command` si muta o emite eventos; `query` si solo lee. | OBL | Revisión |
| REG-029 | Puertos hacia otros módulos en `application/ports/` con lenguaje del consumidor. | OBL | TestApplicationIsolation + revisión |
| REG-058 | Authz RBAC + BOLA en `application/` antes de mutar estado. | OBL | Prueba de acceso denegado |
| REG-072 | `ActorContext` se lee del `ctx`; la authz no vive en adaptadores. | OBL | Revisión |
| REG-026 / REG-031 / REG-011 | Persistencia + evento en outbox en la misma transacción local. | OBL/REC | Prueba con fake UoW |
| REG-014 | Profundidad síncrona ≤ 3. | OBL | Revisión |
| REG-015 | Respeto de `ctx` (timeout 100..30000 ms, defecto 3000). | OBL | Prueba de cancelación |
| REG-048 | Submódulos en `commands/<sub>/` (`queries/<sub>/` [INF]). | OBL | Árbol |
| REG-078 | Unitarias con mocks de `ports/`, incluida autorización. | OBL | `go test` |
| REG-109 | Cobertura ≥ 80 %. | OBL | `-cover` |
| REG-096 / REG-098 | Paso B tras A; solo este módulo; sin infraestructura concreta. | OBL | Ledger + diff |
| REG-107 | 1..5 CU en el WP. | OBL | Plan |

## Artefactos de salida
| ID | Nombre | Tipo | Formato | Destino |
| --- | --- | --- | --- | --- |
| OUT-APP-01 | `application/ports/*.go`, `commands/cuNNN_*.go`, `queries/cuNNN_*.go` + pruebas | Código | Go | Pasos C y D |
| OUT-APP-02 | Informe con matriz `CU | RF | archivo | pruebas | authz cubierta` | Informe | MD | Orquestador, QA |

```go
// commands/cu011_reserve_stock.go — plantilla
// CU-011 · RF-011 · ReserveStock (command)
package commands

type ReserveStockHandler struct {
	Products ports.ProductRepository
	UoW      ports.UnitOfWork
}

func (h ReserveStockHandler) Execute(ctx context.Context, cmd ReserveStockCmd) error {
	actor, ok := ports.ActorFrom(ctx)          // ActorContext inyectado por platform/security
	if !ok || !actor.HasRole("inventory:write") { return ErrForbidden }
	qty, err := domain.NewPositiveQuantity(cmd.Quantity)
	if err != nil { return err }
	return h.UoW.Do(ctx, func(tx ports.Tx) error {
		p, err := h.Products.Get(ctx, tx, cmd.ProductID)
		if err != nil { return err }
		if p.TenantID() != actor.TenantID { return ErrForbidden } // BOLA
		ev, err := p.Reserve(qty)
		if err != nil { return err }
		if err := h.Products.Save(ctx, tx, p); err != nil { return err }
		return tx.Outbox().Add(ctx, ev)                      // misma transacción
	})
}
```

## Verificación
- [ ] CHK-01 (REG-002): cada `cu_ref` del WP tiene exactamente un archivo.
- [ ] CHK-02 (REG-058): prueba de rol denegado y de ownership denegado por cada comando.
- [ ] CHK-03 (REG-029): 0 imports de `<otro>/public` o de `adapters/` en `application/`.
- [ ] CHK-04 (REG-078, REG-109): pruebas verdes, cobertura ≥ 80 %.

## Riesgos y mitigaciones
| Riesgo | Mitigación | Condición de parada |
| --- | --- | --- |
| Autorización tras la mutación | Orden fijo: carga → authz → dominio → persistencia | Detectado → `FAIL` |
| Publicación de eventos fuera de la transacción | Solo vía `UnitOfWork`/outbox | Detectado → `FAIL` |

## Contrato DDS, Ambigüedad Cero y Ejemplos
- **Contrato Entrada → Salida:** Entrada `dds-f2-plan/implementation-plan.yaml` (`cu_refs` `1..5`, con frontmatter/dependencias del Paso A `DONE`) y blueprint `.module_blueprint.yaml` → Salida `application/ports/`, archivos `1:1` `commands/cuNNN_*.go` o `queries/cuNNN_*.go` y matriz en `reports/subagents/WP-W2-002.md`.
- **Reglas RFC 2119:** Cada `CU` DEBE residir en su propio archivo `cuNNN_<accion>.go`, verificar RBAC + BOLA (`ActorContext`) antes de mutar estado y persistir agregado + Outbox en la misma `UnitOfWork`. `application/` NO DEBE agrupar múltiples CU en un `ManagerService` ni importar `adapters/` o `<otro>/public` directamente.
- **Tabla de Ambigüedad Cero:**
  | Situación ambigua | Suposición prohibida | Acción obligatoria |
  | --- | --- | --- |
  | `CU` consulta otro módulo de negocio | Importar `<otro>/public` directo en `application/` | Definir puerto local en `application/ports/` con lenguaje del consumidor (`REG-029`) |
  | Comando emite evento de integración | Publicar en bus en memoria fuera de transacción | Registrar evento en `tx.Outbox().Add(...)` dentro de `UnitOfWork` (`REG-031`) |
- **Trío de ejemplos:**
  - *Caso válido:* `commands/cu011_reserve_stock.go` verifica rol y `TenantID` (BOLA), ejecuta `Product.Reserve`, guarda agregado + evento Outbox en `UoW` y supera tests unitarios con fakes (`>= 80 %`).
  - *Caso borde:* `Query` de solo lectura que consume un puerto local hacia otro módulo respetando `ctx` con timeout y profundidad síncrona `<= 3`.
  - *Caso inválido:* `OrderManagerService.go` con `8` métodos de caso de uso o mutación de entidad antes de validar `TenantID` → `FAIL` (`REG-002`/`REG-058`).

## Trazabilidad
Origen: IN-05 Paso B, IN-03, IN-04 · REG-002, 011, 014, 015, 026, 029, 031, 048, 058, 072, 078, 096, 098, 107, 109, 112 · **Handoff y siguiente paso:** alimenta la implementación de infraestructura en `f2-capa-outbound` (Paso C) y `f2-capa-inbound` (Paso D).
