"""Genera un fixture sintético válido (3 RF, 2 CU, 2 módulos) para probar f1sub03_check.py.
Uso: cd <carpeta vacía> && python3 generar_fixture.py && python3 -I ../scripts/f1sub03_check.py entradas --raiz in --salida r/e.json
"""
import os, json, yaml, pathlib as P
R=P.Path("in"); 
def w(p,t): p=P.Path(p); p.parent.mkdir(parents=True,exist_ok=True); p.write_text(t)
w(R/"F1-ART-05-ALINEACION/DICTAMEN-F1-06.md","# Dictamen\n**Veredicto:** PASS\n")
pk=R/"F1-ART-03-PK-V5"
rfs=["RF-INV-STK-001","RF-INV-STK-002","RF-SAL-ORD-001"]
for r in rfs: w(pk/"especificaciones"/f"{r}.md","# "+r)
w(pk/"_estado/cola.csv","id,estado\n"+"\n".join(f"{r},TERMINADO" for r in rfs))
w(R/"dds-f1-cu-modularizacion/agrupacion.csv","cu,rf\n")
for c in ["CU-010","CU-020"]: w(R/"dds-f1-cu-especificacion"/f"{c}.md","# "+c)
w(R/"domain-manifest.yaml",yaml.safe_dump({"modules":[{"module_id":"inventory","code":"INV","submodules":[{"submodule_id":"stock","code":"STK"}]},{"module_id":"sales","code":"SAL","submodules":[{"submodule_id":"orders","code":"ORD"}]}]}))
w(R/"EXC-wont-have.yaml","items: [RF-XXX-YYY-999]\n")
# salidas
a6=P.Path("out/F1-ART-06-GO-FIRST")
for f in ["00_INDICE_F1_PRO_07.md","estandares-implementacion-go-first.md"]: w(a6/f,"x")
for r in rfs: w(a6/"rf"/f"GO-{r}.md","x")
for c in ["CU-010","CU-020"]: w(a6/"cu"/f"GO-{c}.md","x")
w(a6/"adr-satelites/ADR-SAT-001-rag.md","x")
cat={"schema_version":"1.0.0","proceso":"F1-PRO-07","entregable":"F1-E-13",
 "resumen":{"total_rf":3,"total_cu":2,"total_documentos_individuales":5,"distribucion_lenguaje":{"go_only":4,"go_plus_python":1,"go_plus_rust":0,"go_plus_python_rust":0}},
 "items_rf":[{"id":"RF-INV-STK-001","module_id":"inventory","submodule_id":"stock","lenguaje":"GO_ONLY","archivo_md":"rf/GO-RF-INV-STK-001.md","cu_refs":["CU-010"]},
  {"id":"RF-INV-STK-002","module_id":"inventory","submodule_id":"stock","lenguaje":"GO_PLUS_PYTHON","adr_refs":["ADR-SAT-001"],"archivo_md":"rf/GO-RF-INV-STK-002.md","cu_refs":["CU-010"],
   "componentes":[{"nombre":"StockRules","capa":"domain","lenguaje":"GO"},{"nombre":"DemandForecaster","capa":"satelite","lenguaje":"PYTHON","adr":"ADR-SAT-001","persistencia_bd_negocio":False}]},
  {"id":"RF-SAL-ORD-001","module_id":"sales","submodule_id":"orders","lenguaje":"GO_ONLY","archivo_md":"rf/GO-RF-SAL-ORD-001.md","cu_refs":["CU-020"]}],
 "items_cu":[{"id":"CU-010","module_id":"inventory","tipo_cqrs":"query","lenguaje":"GO_ONLY","archivo_md":"cu/GO-CU-010.md","rf_refs":["RF-INV-STK-001","RF-INV-STK-002"]},
  {"id":"CU-020","module_id":"sales","tipo_cqrs":"command","lenguaje":"GO_ONLY","archivo_md":"cu/GO-CU-020.md","rf_refs":["RF-SAL-ORD-001"]}]}
w(a6/"catalogo-decisiones.yaml",yaml.safe_dump(cat,allow_unicode=True,sort_keys=False)); w(a6/"catalogo-decisiones.json",json.dumps(cat,indent=2))
a7=P.Path("out/F1-ART-07-PLAN-IMPLEMENTACION")
for r in rfs: w(a7/"rf"/f"IMP-{r}.md","SELECT * FROM inventory.products" if "INV" in r else "INSERT INTO sales.orders")
w(a7/"cu/IMP-CU-010.md","ok"); w(a7/"cu/IMP-CU-020.md","llama inventory/public")
for m in ["inventory","sales"]: w(a7/"modulos"/f"PLAN-MOD-{m}.md","x")
w(a7/"plan-maestro-modulos.yaml",yaml.safe_dump({"modulos":[{"module_id":"inventory","depends_on":[]},{"module_id":"sales","depends_on":["inventory"]}],"orden_topologico":["inventory","sales"]}))
w(a7/"matriz-desafios-riesgos.csv","desafio_id,origen,categoria,severidad,mitigacion\nDES-001,CU-020,concurrencia,Alto,lock optimista\n")
a8=P.Path("out/F1-ART-08-ARQUITECTURA")
for f in ["00_INDICE_ARQUITECTURA.md","01_ARQUITECTURA_ACTUAL.md","02_ARQUITECTURA_FUTURA.md"]: w(a8/f,"x")
for m in ["inventory","sales"]: w(a8/"por-parte"/f"ARQ-PARTE-{m}.md","x")
hdr="v4_id,rf_id,cu_id,module_id,submodule_id,decision_lenguaje,artefacto_go_first,artefacto_imp,plan_mod,arq_parte\n"
rows=[("V4-1","RF-INV-STK-001","CU-010","inventory"),("V4-2","RF-INV-STK-002","CU-010","inventory"),("V4-3","RF-SAL-ORD-001","CU-020","sales")]
w(a8/"03_MATRIZ_TRAZABILIDAD_FINAL.csv",hdr+"".join(f"{v},{r},{c},{m},s,GO_ONLY,GO-{r}.md,IMP-{r}.md,PLAN-MOD-{m}.md,ARQ-PARTE-{m}.md\n" for v,r,c,m in rows))
def spec(m,rf,uc,deps,pc):
  return {"module_spec":{"module_id":m,"maturity_level":"L2_EXTRACTION_READY","db_schema":m,"contract_version":"v1","transport_mode":"in_process","timeout_ms":3000,"rf_ids":rf,"use_cases":uc,"public_contracts":pc,"outbound_dependencies":deps}}
man={"modulos":[spec("inventory",["RF-INV-STK-001","RF-INV-STK-002"],[{"cu_id":"CU-010","type":"query","rf_ref":"RF-INV-STK-001"}],[],[{"interface_name":"InventoryContractV1","methods":["CheckAvailability(ctx context.Context, req CheckAvailabilityReq) (CheckAvailabilityRes, error)"]}]),
 spec("sales",["RF-SAL-ORD-001"],[{"cu_id":"CU-020","type":"command","rf_ref":"RF-SAL-ORD-001"}],["inventory/public"],[])]}
w(a8/"contratos/architecture-manifest.yaml",yaml.safe_dump(man))
w(a8/"contratos/public-contracts-registry.yaml",yaml.safe_dump({"contratos":[{"module_id":"inventory","interface_name":"InventoryContractV1"}]}))
