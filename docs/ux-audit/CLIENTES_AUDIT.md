# Clientes — Auditoría UX/UI profesional (2026-12-05)

> **Alcance:** módulo Clientes únicamente. **Modo:** inspección live (Chrome MCP) + tokens/código.
>
> Complementa (no sustituye) `design-system/screens/customers/CUSTOMERS_CRUD_AUDIT.md` (2026-10-27). Donde haya divergencia de estado visual, **prevalece esta re-auditoría**.
>
> **Implementación (2026-12-05):** autorizada y aplicada — ver [CLIENTES_IMPLEMENTATION.md](./CLIENTES_IMPLEMENTATION.md). Gate post-fix: **PASS WITH MINOR FOLLOW-UPS** (CL-L1/L2/D1/V1 pendientes de pulido, no bloqueantes).

**Método:** Angular shell + design tokens → Chrome DevTools MCP (DOM, estilos calculados, capturas) → clasificación P0–P3.  
**Demo:** `admin@fleet.local` / `demo123` · mocks (`useHttpBackend: false`).  
**Consola:** sin errores JS en las pantallas inspeccionadas.

---

## 1. Resumen ejecutivo

El módulo Clientes es **funcionalmente maduro y visualmente coherente con la identidad KONTI** en desktop: listado con filtros/tabla compartidos, alta/edición en página (no modal), detalle con vehículos relacionados, confirmaciones tipadas (`fleet-confirm-dialog`) y protección de descarte.

**No se halló P0.** El camino feliz es comprensible y profesional.

Los riesgos principales son de **experiencia densa en viewport estrecho** (tabla con scroll horizontal que oculta Estado/Acciones), **inconsistencia de controles de formulario** frente a Vehículos / regla `formularios-fleet.mdc` (inputs nativos vs `mat-form-field`), y **jerarquía tipográfica demasiado agresiva en H1** (32px fijo) para una cabina SaaS.

**Gate propuesto:** `PASS WITH ISSUES` — apto para operación; no requiere rediseño; sí un lote acotado de refinamiento tipográfico, responsive de tablas y alineación de controles/modales.

---

## 2. Pantallas inspeccionadas

| Pantalla               | Ruta                      | Interacciones                                        |
| ---------------------- | ------------------------- | ---------------------------------------------------- |
| Listado                | `/app/customers`          | Carga, conteo, sort headers, menú ⋮                  |
| Búsqueda               | `?q=ABC`                  | Debounce, «1 cliente», «Limpiar filtros»             |
| Menú de fila           | overlay                   | Ver detalle / Editar / Inactivar                     |
| Confirmación inactivar | dialog                    | Overlay, Escape, Cancelar                            |
| Alta Persona           | `/app/customers/new`      | Cards tipo, campos, sticky actions                   |
| Alta Empresa           | mismo                     | Cambio de campos dinámicos                           |
| Validación             | mismo                     | Submit vacío → errores + foco                        |
| Descarte               | dialog                    | Cancelar / breadcrumb → «¿Descartar cambios?»        |
| Detalle empresa        | `/app/customers/cust-002` | Badge, Inactivar/Editar, dl, vehículos               |
| Shell                  | sidenav                   | Colapsado 72px / expandido 260px; hamburger ≤ tablet |

Estados no forzados en esta sesión (código/spec conocidos): vacío global, error de red, 404 detalle, Activar desde inactivo, diálogo `result` post-guardar.

---

## 3. Viewports evaluados

| Viewport     | Resultado breve                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1440×900** | Layout de referencia. Cabina limpia, tabla legible, form en 2 columnas.                                                                                                                         |
| **1366×768** | Equivalente; sin overflow de documento. H1 sigue en 32px.                                                                                                                                       |
| **768×1024** | Sidebar → hamburger. Filtros en una fila (placeholder truncado). **Tabla ~880px con scrollbar horizontal**; columnas Estado/Acciones parcialmente ocultas.                                      |
| **390×844**  | Header apilado, filtros en columna (bien). Bloque filtros ~294px de alto. **Tabla solo muestra Nombre + Tipo** sin scroll consciente. Formulario se apila bien; acciones sticky 50/50. H1 32px. |

---

## 4. Capturas de evidencia

Directorio: `docs/ux-audit/evidence/clientes/`

| Archivo                                  | Contenido                     |
| ---------------------------------------- | ----------------------------- |
| `01-listado-1440.png`                    | Listado desktop               |
| `02-menu-acciones-1440.png`              | Menú de fila                  |
| `03-modal-inactivar-1440.png`            | Confirmación inactivar        |
| `04-alta-persona-1440.png`               | Formulario Persona            |
| `05-alta-empresa-1440.png`               | Formulario Empresa            |
| `06-validacion-errores-1440.png`         | Errores de validación         |
| `07-modal-descartar-1440.png`            | Descarte de cambios           |
| `08-busqueda-sidebar-expandido-1440.png` | Búsqueda + sidenav 260px      |
| `09-detalle-empresa-1440.png`            | Detalle ABC Flotas            |
| `10-listado-1366.png`                    | Listado laptop                |
| `11-listado-768.png`                     | Listado tablet + scroll tabla |
| `12-listado-390.png`                     | Listado mobile                |
| `13-alta-390.png`                        | Alta mobile + sticky          |

---

## 5. Hallazgos clasificados

Leyenda: **Confirmado** = medido en Chrome + código. **Oportunidad** = mejora justificada, no defectuosa.

### P0 — Crítico

_Ninguno._

### P1 — Alto

#### CL-R1 — Tabla del listado no usable en tablet/mobile — **SOLUCIONADO**

- **Módulo / pantalla / componente:** Clientes · Listado · `fleet-table`
- **Problema:** En 768 y 390 la tabla mide ~880px de ancho con scrollbar horizontal. En 390 solo se ven con claridad Nombre y Tipo; Documento, Contacto, Estado y Acciones quedan fuera del primer viewport.
- **Evidencia:** `11-listado-768.png`, `12-listado-390.png`; `tableW/scrollWidth ≈ 880`.
- **Impacto:** Impide consultar estado o actuar sobre una fila sin descubrir el scroll; patrón frágil en operación móvil.
- **Severidad:** P1
- **Tipo:** Problema comprobado
- **Recomendación:** Definir patrón responsive canónico para `fleet-table` (prioridad de columnas + scroll con affordance, o cards/lista en `< tablet`). No dejar 6 columnas obligatorias en 390px.
- **Criterio de aceptación:** En 390, sin scroll horizontal “ciego”, el usuario ve nombre + estado + acceso a acciones en el primer pantallazo (o equivalente explícito).
- **Fix 2026-12-05:** cards mobile (`card: title|badge`) + hint/affordance tablet · `after-05` / `after-06`.

#### CL-M1 — Confirmación «Inactivar» sin estilo destructivo — **SOLUCIONADO**

- **Componente:** `FleetConfirmDialog` vía `CustomerActionsService.changeStatus`
- **Problema:** `danger: false` → botón «Inactivar» en Verde Petrol (`#0F5B5B`), igual que CTAs creativos. «Descartar» sí usa `danger: true` (rojo).
- **Evidencia:** `03-modal-inactivar-1440.png` vs `07-modal-descartar-1440.png`; código `danger: false` en `customer-actions.service.ts`.
- **Impacto:** Jerarquía semántica confusa: una acción irreversible de estado se viste como acción primaria de marca.
- **Severidad:** P1 (usabilidad / consistencia de riesgo)
- **Recomendación:** Tratar inactivar como confirmación de riesgo (`danger: true`) **o** documentar excepción de producto si se considera reversible y no destructiva; unificar criterio en todos los módulos.
- **Criterio de aceptación:** Acciones que cambian estado de forma significativa comparten el mismo tono visual acordado (peligro vs primaria).
- **Fix 2026-12-05:** semántica `tone: 'warning' | 'danger' | 'primary'` · Inactivar=warning · Descartar=danger · `after-02` / `after-04`.

#### CL-F1 — «Tipo de documento» es texto libre — **SOLUCIONADO**

- **Componente:** `customer-form` · campo `documentType`
- **Problema:** Catálogo operativo (CC, CE, …) se captura en `<input type="text">` prellenado con `CC`, no en select/search-select.
- **Evidencia:** Snapshot a11y (`textbox "Tipo de documento"`); `customer-form.constants.ts` sin opciones de catálogo UI.
- **Impacto:** Errores de tipeo, inconsistencia de datos, fricción vs expectativa SaaS colombiana.
- **Severidad:** P1 (usabilidad / calidad de datos)
- **Recomendación:** `mat-select` o `fleet-search-select` con valores canónicos; mantener normalización en payload.
- **Criterio de aceptación:** El usuario solo puede elegir valores del catálogo (o «otro» explícito si negocio lo pide).
- **Fix 2026-12-05:** `shared/forms/document-types.ts` + `mat-select` · `after-03` / `after-07`.

#### CL-C1 — Doble sistema de controles: Clientes nativo vs Vehículos Material — **SOLUCIONADO**

- **Componente:** `customer-form` vs `vehicle-form` / `fleet-filters`
- **Problema:** Clientes usa inputs nativos + mixin `control-field` (decisión DX-9 histórica). Vehículos y filtros usan `mat-form-field.fleet-field` (regla vigente `formularios-fleet.mdc`).
- **Evidencia:** `customer-form.html` sin `mat-form-field`; `vehicle-form.html` con Material; filtros del listado con `mat-form-field`.
- **Impacto:** Inconsistencia visual y de interacción entre módulos hermanos; coste de mantenimiento del design system.
- **Severidad:** P1 (consistencia de sistema)
- **Recomendación:** Decidir en comité: (A) migrar Clientes a Material como Vehículos, o (B) formalizar excepción documentada y alinear tokens visuales al 100%. No dejar ambos “oficiales”.
- **Criterio de aceptación:** Un solo patrón de control en formularios de producto, reflejado en la regla y en código.
- **Fix 2026-12-05:** migración a Material en Clientes · `after-03`.

### P2 — Medio

#### CL-T1 — H1 de página fijo a 32px (sin escala responsive) — **SOLUCIONADO**

- **Medida:** `h1` → Inter 700 / **32px** / lh 40 en 1440, 1366, 768 y 390.
- **Problema:** Escala `$font-size-3xl` pensada como H1 de marca, aplicada a **todas** las páginas operativas. En mobile compite con el contenido y alarga el header.
- **Evidencia:** medidas MCP; `fleet-page-header.ts` sin `clamp` ni downscale.
- **Impacto:** Jerarquía “marketing” en cabina administrativa; menos densidad útil.
- **Recomendación:** Escala operativa p. ej. 28–24px desktop / 22–20px mobile para H1 de shell; reservar 32px a superficies hero si aplica.
- **Criterio de aceptación:** H1 ≤ 24px en ≤768px; desktop acordado (p. ej. 24–28px) sin perder escaneo.
- **Fix 2026-12-05:** mixin `fleet-page-title` → 28 / 24 / 22 · verificado MCP.

#### CL-T2 — Salto tipográfico H1 → títulos de sección — **SOLUCIONADO (Clientes)**

- **Medida:** H1 32/700 · sección form/detail Identificación **16/600** · Vehículos en detalle **18/600**.
- **Problema:** Escalón brusco; además inconsistencia interna en el detalle (Identificación 16 vs Vehículos 18).
- **Recomendación:** Unificar títulos de sección a un escalón (p. ej. 18 semibold) y bajar H1 (CL-T1).
- **Criterio de aceptación:** Misma clase/token de “section title” en form y detail.
- **Fix 2026-12-05:** `fleet-section-title` 18/600 en form y detail Clientes; otros módulos pueden adoptar el mixin.

#### CL-L1 — Bloque de filtros demasiado alto en mobile

- **Medida:** `fleet-filters` height ≈ **294px** en 390 antes de la tabla.
- **Problema:** Tres controles apilados + padding de card retrasan el acceso a datos.
- **Recomendación:** Compactar gaps, o colapsar filtros secundarios tras “Filtros”, manteniendo búsqueda siempre visible.
- **Criterio de aceptación:** En 390, al menos 1–2 filas de datos visibles sin scroll (con 3 registros demo).

#### CL-D1 — Densidad de tabla “comfortable” en desktop

- **Medida:** fila ≈ **49px**; th 12/500; td 16/400; padding ~8.8px.
- **Problema:** Aceptable con 3 filas; con decenas de clientes la densidad puede sentirse holgada para operación rápida.
- **Tipo:** Oportunidad / P2 ligero
- **Recomendación:** Token de densidad (default comfortable + compact opcional) sin rediseñar columnas.

#### CL-T3 — Familia de H1 vs títulos de modal

- **Medida:** H1 página = **Inter**; título modal = **Manrope** 18/600.
- **Problema menor:** Manual KONTI asigna Manrope a marca; la cabina usa Inter en H1. No es error grave si es decisión consciente, pero conviene explicitarla.
- **Tipo:** Oportunidad de consistencia de marca

### P3 — Bajo

#### CL-L2 — Contador «N clientes» poco anclado

- Alineado al bloque de filtros, no al encabezado de tabla; en mobile queda lejos de los datos.
- **Tipo:** Pulido

#### CL-V1 — Kilometraje alineado a la izquierda en vehículos del detalle

- Convención SaaS: números a la derecha / `tabular-nums` (ya usado en fechas).
- **Tipo:** Pulido

#### CL-S1 — Sidenav colapsado solo iconos

- Activo legible (fondo `#0F5B5B`). Depende de tooltips para descubrimiento; patrón aceptable si tooltips son fiables.

---

## 6. Auditoría tipográfica

### Escala observada (Clientes)

| Elemento            | Familia | Tamaño | Peso    | Color approx. | Valoración                               |
| ------------------- | ------- | ------ | ------- | ------------- | ---------------------------------------- |
| H1 página           | Inter   | 32px   | 700     | Ink `#0F172A` | Grande para cabina; fijo en todos los VP |
| Descripción página  | Inter   | 16px   | 400     | slate         | Correcta                                 |
| Breadcrumb          | Inter   | 14px   | 400/600 | secondary/ink | Correcta                                 |
| Label filtro/form   | Inter   | 12px   | 500     | secondary     | Correcta SaaS                            |
| Input / celda       | Inter   | 16px   | 400     | ink           | Correcta; controles 40px                 |
| Th tabla            | Inter   | 12px   | 500     | muted         | OK densidad; contraste a vigilar         |
| Título sección form | Inter   | 16px   | 600     | ink           | Bajo vs H1                               |
| Título modal        | Manrope | 18px   | 600     | ink           | Bueno                                    |
| Cuerpo modal        | Inter   | 14px   | 400     | secondary     | Bueno                                    |
| Botón               | Inter   | 14px   | 600     | —             | Bueno                                    |
| Nav sidenav         | Inter   | 14px   | 500/600 | slate/white   | Bueno                                    |
| Section nav         | Inter   | 12px   | 600     | slate         | Bueno                                    |

### Veredicto tipográfico

- **Sí hay escala de tokens** (`_typography.scss`), y Clientes la consume.
- **El problema no es “todo está grande”**: labels 12px, th 12px, botones 14px y controles 40px son adecuados.
- **El ajuste prioritario es el H1 operativo (32→24–28)** y **homogeneizar section titles**, no reducir el cuerpo de tabla/inputs.
- Contraste marca vs éxito: badges «Activo» en verde semántico ≠ Verde Petrol — correcto según design system.

---

## 7. Auditoría de modales

### Inventario en Clientes

| Tipo                   | Implementación                         | Ancho medido | Evaluación                                                           |
| ---------------------- | -------------------------------------- | ------------ | -------------------------------------------------------------------- |
| Confirmación inactivar | `fleet-confirm-dialog`                 | 384×158      | Copy claro; **CTA sin danger** (CL-M1)                               |
| Descarte de formulario | `fleet-confirm-dialog`                 | 384×138      | **Excelente:** título, mensaje, «Seguir editando» / «Descartar» rojo |
| Resultado post-guardar | `CUSTOMER_SAVE_RESULT` + result dialog | (código)     | Patrón alineado a formularios-fleet; no re-capturado en esta sesión  |
| Alta/edición           | **Página**, no modal                   | —            | Decisión correcta para este CRUD                                     |

### Medidas comunes (confirm)

- Overlay: `rgba(0,0,0,0.32)`
- Ancho panel: `min(24rem, 100vw - 2rem)` — adecuado
- Radio / sombra: tokens `$radius-lg` + `$elevation-2`
- Padding copy: 24/24/20
- Escape: cierra (comprobado)
- Foco inicial: contenedor del dialog (aceptable; mejorar a botón seguro es oportunidad a11y)

### Qué estandarizar

1. **Tono `danger`** según riesgo real (descarte / inactivar / eliminar).
2. Orden de botones: secundaria outlined izquierda, primaria derecha (ya cumple).
3. No abrir formularios CRUD largos en modal (Clientes ya lo hace bien).
4. Result dialog tras save (no toast + navegación brusca) — ya modelado en constantes.

---

## 8. Auditoría de formularios

### Fortalezas (confirmadas)

- Secciones Identificación / Contacto con descripción.
- Selector Persona/Empresa en **cards** con hint — patrón excelente.
- Labels arriba (`.fleet-field-label`), asterisco + `aria-required`.
- Validación: borde danger, mensaje 14px, foco al primer inválido.
- Sticky actions en mobile (botones ~156px cada uno).
- Guard de descarte + copy claro.
- Campos Empresa vs Persona bien diferenciados.

### Debilidades

- CL-F1 tipo documento texto libre.
- CL-C1 nativo vs Material.
- Apellidos opcionales (producto DC-6/7) — OK si es decisión; el asterisco solo en Nombres puede sorprender a usuarios CO (oportunidad de copy, no bug).
- En desktop el cuerpo del form (~832px de grid) deja aire a la derecha dentro de la card — intencional (`max-width`); no es defecto.

### Veredicto creación

El formulario de creación es **de los mejores del módulo**: claro, agrupado, protectivo. Los gaps son de **sistema de controles** y **catálogo de documento**, no de layout general.

---

## 9. Auditoría de tablas

| Aspecto            | Desktop 1440            | ≤768                        |
| ------------------ | ----------------------- | --------------------------- |
| Densidad           | Fila ~49px, comfortable | Igual + scroll X            |
| Links nombre       | Petrol 600 — correctos  | Igual                       |
| Badges tipo/estado | Legibles                | Estado puede quedar fuera   |
| Acciones           | Menú ⋮ con verbos       | Difícil de alcanzar (CL-R1) |
| Sort               | Headers button          | OK                          |
| Empty/error        | Componentes shared      | No re-forzados              |

Detalle → subtabla vehículos: buena; falta alineación numérica (CL-V1).

---

## 10. Auditoría responsive

| Zona          | 1440           | 768                    | 390                            |
| ------------- | -------------- | ---------------------- | ------------------------------ |
| Shell         | Sidenav 72/260 | Hamburger              | Hamburger; user chip compacto  |
| Header página | Inline         | Inline apretado        | Apilado (bien)                 |
| Filtros       | Una fila       | Una fila + truncado    | Columna (bien) / alto excesivo |
| Tabla         | OK             | Scroll X               | Scroll X crítico               |
| Form          | 2 col campos   | (no re-medido a fondo) | 1 col + sticky (bien)          |

**Conclusión:** el formulario escala; **la tabla no**. Prioridad absoluta CL-R1.

---

## 11. Problemas de consistencia

1. Controles form Clientes ≠ Vehículos ≠ filtros listado (CL-C1).
2. `danger` en descarte sí / inactivar no (CL-M1).
3. Section titles 16 vs 18 en el mismo detalle (CL-T2).
4. H1 Inter vs modal Manrope (CL-T3) — menor.
5. Regla viva `formularios-fleet.mdc` vs decisión DX-9 histórica en CUSTOMERS_CRUD_AUDIT.

---

## 12. Recomendaciones de diseño (priorizadas)

1. **Patrón responsive de `fleet-table`** (beneficio transversal a todos los listados).
2. **Decisión única de controles de formulario** (Material KONTI).
3. **Select de tipo de documento**.
4. **Escala H1 operativa + section titles unificados**.
5. **Política de `danger` en confirms**.
6. Compactación de filtros en mobile.
7. Pulidos: alineación numérica, anclaje del contador.

No se recomienda rediseñar la arquitectura de páginas ni volver el alta a modal.

---

## 13. Propuesta de prioridades

| Lote                  | IDs                                 | Esfuerzo relativo      |
| --------------------- | ----------------------------------- | ---------------------- |
| A — Quick wins        | CL-M1, CL-T2 (unificar 18px), CL-V1 | Bajo                   |
| B — Controles         | CL-C1, CL-F1                        | Medio                  |
| C — Tipografía shell  | CL-T1 (+ token H1 responsive)       | Medio (impacto global) |
| D — Responsive tablas | CL-R1, CL-L1                        | Alto (shared)          |

**Sugerencia:** A → B (Clientes) en paralelo a C/D compartidos, tras aprobación.

---

## 14. Criterios de aceptación (lote Clientes)

- [ ] Inactivar y Descartar siguen la misma política visual de riesgo documentada.
- [ ] Tipo de documento no admite texto libre arbitrario.
- [ ] Controles del form Clientes alineados a la decisión A/B de CL-C1.
- [ ] En 390px: acciones de fila y estado accesibles sin scroll horizontal implícito.
- [ ] H1 y section titles usan tokens de escala operativa acordados.
- [ ] Evidencias nuevas en `evidence/clientes/` tras correcciones.

---

## 15. Decisiones pendientes de aprobación

Antes de corregir código, hace falta tu OK sobre:

1. **¿Migrar `customer-form` a `mat-form-field.fleet-field` (como Vehículos) o mantener nativos como excepción formal?**
2. **¿Inactivar = `danger: true` o mantener tono de marca por ser reversible?**
3. **¿Nueva escala H1 global del shell o solo experimento en Clientes?**
4. **¿Patrón mobile de tablas: cards, columnas prioritarias, o solo scroll con affordance?**
5. **¿Catálogo cerrado de tipos de documento (lista exacta)?**

---

## 16. Archivos / componentes involucrados

| Área                | Rutas                                                                                                                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Listado             | `features/customers/customers.page.{ts,html,scss}`, `constants/customers-list.constants.ts`, `services/customer-list-state.service.ts`                                                                    |
| Form                | `customer-form.page.*`, `components/customer-form/*`, `constants/customer-form.constants.ts`, `utils/customer-form-payload.ts`                                                                            |
| Detalle             | `customer-detail.page.*`                                                                                                                                                                                  |
| Acciones            | `services/customer-actions.service.ts`                                                                                                                                                                    |
| Shared UI           | `shared/page-header/fleet-page-header.ts`, `shared/filters/*`, `shared/table/*`, `shared/dialogs/fleet-confirm-dialog.*`, `fleet-dialog.service.ts`, `fleet-badge`, `fleet-empty-state`, `fleet-skeleton` |
| Tokens              | `src/styles/_{typography,spacing,controls,colors,radius,elevation}.scss`, `styles.scss` (paneles dialog)                                                                                                  |
| Contraste histórico | `design-system/screens/customers/CUSTOMERS_CRUD_AUDIT.md`                                                                                                                                                 |

---

## 17. Comparación con auditoría 2026-10-27

| Tema               | 2026-10                  | 2026-12 (esta)                          |
| ------------------ | ------------------------ | --------------------------------------- |
| P0                 | Ninguno                  | Ninguno                                 |
| Alta en página     | Sí                       | Sí (sigue bien)                         |
| Descarte           | Corregido                | Sigue sólido                            |
| AU-F6 PATCH vacío  | Latente HTTP             | Fuera de alcance visual                 |
| Responsive tabla   | No enfatizado            | **P1 nuevo medido**                     |
| Controles Material | DX-9 nativos OK entonces | **Conflicto con regla/hermanos actual** |
| Tipografía H1      | No priorizado            | **P2 medido 32px fijo**                 |

---

_Fin del informe Clientes. Esperar aprobación antes de auditar el siguiente módulo o iniciar correcciones._
