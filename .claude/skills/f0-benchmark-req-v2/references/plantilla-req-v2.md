# Plantillas Obligatorias — `ART-BMK-RF-001` (`V.2` y Extracción `V.3`)

## 1. Registro de Competidores (`docs/fase-0/benchmark/competidores.yaml`)

```yaml
version: "2.0"
bloques:
  nacional: # 3 a 5 referencias
    - codigo: NAC-A
      nombre: ""
      perfil: "lider_consolidado | emergente_saas | legacy_estatal"
      url: ""
      objetivo: "Normativa y estándar mínimo local"
  internacional: # 3 a 5 referencias
    - codigo: INT-A
      nombre: ""
      perfil: "lider_global_saas | open_source | nicho"
      url: ""
      objetivo: "Best-in-class en UX y automatización"
```

## 2. Bitácora + Gap Analysis (`docs/fase-0/benchmark/bench_software.csv`)

```csv
id_rf,modulo,eje_critico,estado_v1,nac_a,nac_b,nac_c,int_a,int_b,bolsa,tipo_hallazgo,evidencia_id,pricing_docs_ux_reviews,moscow,impacto_esfuerzo,decision_v2
RF-01,Core Operativo,Fricción / UX,Definido,✅,✅,🟡,⭐,✅,3. Mitigación,Mitigación,EV-USU-004,"Reviews 2★: lento exportar",Must,Alto / Bajo,Refinar CA + RNF
RF-NEW-01,Automatización,Automatización,No tiene,❌,❌,❌,⭐,✅,4. Innovación,Innovación,EV-SW-007,"Plan Pro INT-A",Could,Alto / Alto,Backlog Fase 2
```

Leyenda obligatoria: `✅ Completo` · `🟡 Parcial/Manual` · `❌ No tiene` · `⭐ Destacado`.

## 3. Mitigaciones y Control de Bucle `R2` (`docs/fase-0/requisitos/req-v2-mitigaciones.yaml`)

```yaml
version: "2.0"
etapa: "F0-PRO-13"
iteracion_r2: 1 # máximo 3
gate_entrada: "G1_APROBADO"
gate_salida: "G2_PENDIENTE" # G2_PENDIENTE | G2_APROBADO
bolsas:
  paridad: []      # Bolsa 1: RF obligatorios
  ventaja: []      # Bolsa 2: proteger en MVP
  mitigacion: []   # Bolsa 3: refinar CA / crear RNF (NO inflar RF)
  innovacion: []   # Bolsa 4: arbitraje Int -> Nac (MoSCoW)
mitigaciones:
  - id: MIT-001
    gap_id: GAP-001
    bolsa: mitigacion
    origen_evidencia: ["EV-USU-004"]
    afecta_v1: ["RF-01"]
    accion: "Refinar CA + agregar RNF de latencia"
    metrica_cierre: "p95 <= 300 ms"
    moscow: "Must"
    impacto_esfuerzo: "Alto / Bajo"
    estado: "cerrado" # en_revision | cerrado | riesgo_aceptado
wont_have_descartados: []
```

## 4. Extracción `V.3` Pre-empaquetado (`docs/fase-0/requisitos/req-v3-catalogo.yaml`)

```yaml
version: "3.0"
etapa: "F0-PRO-14"
gate_entrada: "G2_APROBADO"
bloqueo_siguiente: "PK-V3 requiere F5 (F0-PRO-15)"
incluidos_v3:
  rf: []   # solo Must / Should / Could aprobados
  rnf: []  # incluye mejoras de Bolsa 3 con métrica
  cu: []   # casos de uso trazados a V.1/V.2
  rn: []   # reglas de negocio y cumplimiento local (Bloque Nacional)
excluidos_wont_have: [] # preservados con motivo explícito
```

## 5. Trazabilidad `V.1 → V.2 → V.3` (`docs/fase-0/requisitos/req-v3-matriz.csv`)

```csv
id_v1,id_v2,id_v3,tipo,bolsa,moscow,impacto_esfuerzo,evidencia_id,decision_final
RF-01,RF-01,RF-01,RF,3. Mitigación,Must,Alto / Bajo,EV-USU-004,Incluido con RNF-01
RF-NEW-01,RF-NEW-01,N/A,RF,4. Innovación,Won't,Bajo / Alto,EV-SW-007,Excluido anti-feature creep
```
