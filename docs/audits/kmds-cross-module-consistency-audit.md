# KONTI — Auditoría de consistencia KMDS entre módulos

| Campo             | Valor                                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------- |
| Tipo              | Auditoría (sin cambios de código de producción)                                                                 |
| Estándar auditado | KMDS-001…017, §8, §9 (`design-system/motion/MOTION-DESIGN-SYSTEM.md`), `motion-fleet.mdc`                       |
| Stack verificado  | Angular 22.2.1 · Angular Material 22.2.1 (`package.json` / `node_modules`)                                      |
| Corte de código   | `qa@3fe3a31` + árbol de trabajo con 94 cambios previos sin commit                                               |
| Entorno           | `ng serve` local (`localhost:4200`) contra API de producción con **fixtures que bloquean toda petición no-GET** |
| Cuenta            | `aleja13258@gmail.com` (negocio postobom, rol ADMIN) — sin escrituras                                           |
| Fecha             | 2026-12-22                                                                                                      |

---

## 1. Resumen ejecutivo

La implementación de movimiento es **mayoritariamente conforme** al estándar KMDS en los 24 módulos de features:

- Cero `transition: all`, cero `will-change`, cero `@angular/animations` en código, cero duraciones literales en `transition`/`animation`.
- Los 25 archivos con movimiento propio tienen bloque `prefers-reduced-motion`; la simulación de movimiento reducido confirma que tokens, distancias y escala de _press_ se neutralizan.
- Pestañas (5 implementaciones) comparten `tablistKeyTarget` + roving tabindex + `fleet-motion-tab-panel`.
- Sin desbordamiento horizontal en 47 rutas × 4 viewports, salvo `/app/plan` en móvil.

Las desviaciones se concentran en **tres áreas**:

1. **Sistema global de toasts** (no modificado en esta fase): pérdida de foco al cerrar con teclado y toques que atraviesan el toast y cierran diálogos con backdrop en táctil.
2. **Órdenes de servicio**: clase `.fleet-press` duplicada localmente que suma un segundo _press_ (≈0,96 con duraciones mezcladas) sobre los botones contorneados.
3. **Puntuales de layout/táctil**: `/app/plan` desborda a 360/390 px; `.cat-toggle` de categorías mide 24×24 en táctil; cabecera del panel expandible de hoja de vida 40 px.

Ningún hallazgo es P0/P1. **Veredicto: APROBADO CON OBSERVACIONES** (ver §14). La auditoría **no** es completa en portal cliente, autenticación, plataforma (SUPER_ADMIN), cámara/escáner y mantenimiento (ver §2 y §13).

| Prioridad | Cantidad                             |
| --------- | ------------------------------------ |
| P0 / P1   | 0                                    |
| P2        | 6 (incluye 1 fuera del alcance KMDS) |
| P3        | 8                                    |
| INFO      | 7                                    |

---

## 2. Alcance y limitaciones

**Incluido**

- Inventario estático de 24 módulos (`src/app/features/**`) y shared (`toast`, `dialogs`, `fleet-table`, `fleet-skeleton`, `a11y/tablist-keyboard`, `forms`).
- Barrido en navegador de **47 rutas** (listados, detalles, formularios `/new`, ajustes, cuenta, placeholders) en 1440×900 (fino), 834×1112 (táctil), 390×844 (táctil) y 360×740 (táctil).
- Pruebas manuales de teclado/foco y toast + backdrop en 360 (táctil) y 1440 (fino).
- Simulación de `prefers-reduced-motion: reduce` (reglas `@media` reinyectadas al final de `<head>` + `matchMedia` sobrescrito).
- Validación técnica completa (§10).

**Limitaciones**

| Área                                                 | Motivo                                                                                                                                         |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Portal cliente (`/portal/*`)                         | Requiere sesión de portal (login por POST bloqueado por fixtures). Solo auditoría estática.                                                    |
| Auth (`/login`, `/register`, onboarding, invitación) | Flujo POST; solo estática + verificación de excepciones §9.                                                                                    |
| `admin/businesses*`, `admin/strategy`                | Requieren SUPER_ADMIN; la cuenta redirige a dashboard.                                                                                         |
| `/app/maintenance`                                   | Dispara `POST …/maintenance-schedules/evaluate` al cargar; con fixtures muestra estado de error.                                               |
| Detalle de venta                                     | `/app/sales` sin datos en postobom: no hay ruta de detalle navegable.                                                                          |
| Cámara y escáner QR                                  | Prohibido activarlos; solo auditoría estática.                                                                                                 |
| `loyalty-card-qr-dialog.{ts,html,scss}`              | **Modificados por terceros durante la auditoría** (10:39–10:40); provocaron recargas del servidor. Quedan fuera del corte y deben reauditarse. |
| Lectores de pantalla y dispositivos reales           | No disponibles; se usó el árbol de accesibilidad de Chrome.                                                                                    |
| Reduced motion de Material en runtime                | Material cachea `matchMedia` al iniciar; solo verificado en fuente.                                                                            |

---

## 3. Inventario

Leyenda: número de archivos que contienen el patrón; `-` = ausente. _press_ = uso de la clase `.fleet-press`.

| Módulo              | Estado                           | Arch. | Tabla | Skeleton | Empty | Error | Tabs | Menú | Diálogos | Form | Toast | _press_ | VT  | Collapsible | Tab-panel | Keyframes locales | Responsive | Coarse |
| ------------------- | -------------------------------- | ----- | ----- | -------- | ----- | ----- | ---- | ---- | -------- | ---- | ----- | ------- | --- | ----------- | --------- | ----------------- | ---------- | ------ |
| account             | Funcional                        | 9     | -     | 6        | -     | 6     | -    | -    | -        | 3    | 3     | -       | -   | -           | -         | -                 | -          | -      |
| admin/dashboard     | Funcional                        | 3     | 1     | 2        | -     | 2     | -    | -    | -        | -    | -     | -       | -   | -           | -         | -                 | 1          | -      |
| admin/roles         | Funcional                        | 8     | 2     | 4        | 2     | 4     | -    | -    | 2        | 1    | 2     | 1       | -   | -           | -         | -                 | -          | -      |
| admin/users         | Funcional                        | 6     | 1     | 4        | 2     | 4     | -    | -    | 2        | 1    | 2     | 1       | -   | -           | -         | -                 | -          | -      |
| auth                | No verificable en runtime        | 42    | -     | 4        | -     | 7     | -    | -    | -        | 2    | 1     | -       | -   | -           | -         | 2                 | 6          | -      |
| customers           | Funcional                        | 22    | 2     | 6        | 4     | 6     | -    | -    | 2        | 2    | 2     | -       | 3   | -           | -         | -                 | 2          | -      |
| documents           | Placeholder                      | 1     | -     | -        | -     | -     | -    | -    | -        | -    | -     | -       | -   | -           | -         | -                 | -          | -      |
| fleets              | Funcional                        | 21    | 2     | 6        | 4     | 6     | -    | -    | 2        | 2    | 1     | 6       | 3   | -           | -         | -                 | 3          | -      |
| inventory           | Funcional                        | 43    | 2     | 14       | 6     | 14    | 1    | 2    | 6        | 5    | 4     | 8       | 2   | -           | 1         | -                 | 6          | -      |
| loyalty             | Funcional (QR en edición)        | 58    | 2     | 4        | 2     | 15    | 1    | 1    | 7        | 6    | 1     | 4       | 2   | 3           | 1         | 2                 | 14         | 3      |
| maintenance         | No verificable (POST al cargar)  | 3     | 1     | 2        | 2     | 2     | -    | -    | -        | -    | -     | -       | 1   | -           | -         | -                 | -          | -      |
| notifications       | Placeholder                      | 1     | -     | -        | -     | -     | -    | -    | -        | -    | -     | -       | -   | -           | -         | -                 | -          | -      |
| plan                | Funcional (informativo)          | 4     | -     | -        | -     | -     | -    | -    | -        | -    | -     | -       | -   | -           | -         | -                 | -          | -      |
| platform/businesses | Sin acceso                       | 11    | 2     | 4        | 4     | 5     | -    | -    | 1        | 2    | 1     | 1       | 2   | -           | -         | -                 | 1          | -      |
| platform/strategy   | Sin acceso                       | 4     | 1     | -        | -     | -     | -    | -    | -        | -    | -     | -       | -   | -           | -         | -                 | 1          | -      |
| portal-customer     | No verificable en runtime        | 12    | -     | 3        | -     | 3     | 1    | -    | -        | 1    | -     | -       | -   | -           | 1         | -                 | 1          | -      |
| portal-fleet        | Placeholder                      | 1     | -     | -        | -     | -     | -    | -    | -        | -    | -     | -       | -   | -           | -         | -                 | -          | -      |
| reports             | Placeholder                      | 1     | -     | -        | -     | -     | -    | -    | -        | -    | -     | -       | -   | -           | -         | -                 | -          | -      |
| sales               | Funcional (sin datos de detalle) | 11    | 1     | 6        | 2     | 5     | -    | -    | -        | 2    | -     | 1       | 2   | -           | -         | -                 | 3          | -      |
| service-catalog     | Funcional                        | 8     | 1     | 4        | 4     | 4     | -    | -    | 1        | 1    | 1     | 1       | -   | -           | -         | 1                 | 2          | -      |
| service-orders      | Funcional (cámara no activada)   | 27    | 1     | 6        | 2     | 7     | 2    | 1    | 5        | 3    | 2     | 6       | 2   | -           | 1         | 1                 | 6          | -      |
| settings            | Funcional                        | 12    | -     | 2        | -     | 3     | -    | -    | 1        | 1    | -     | 1       | -   | -           | -         | -                 | 3          | -      |
| suppliers           | Funcional                        | 8     | 1     | 4        | 2     | 4     | -    | -    | 2        | 1    | 1     | 1       | -   | -           | -         | -                 | 1          | -      |
| vehicles            | Funcional                        | 20    | 1     | 6        | 2     | 4     | -    | -    | 2        | 2    | 2     | -       | 3   | -           | -         | -                 | 2          | -      |

Shared relevante: `fleet-toast-host` (live regions `alert`/`status`), `FleetDialogService` (`confirm`, `result`), `fleet-table` (zona `.row-action::before` de 48 px), `fleet-filters` (bottom sheet), `fleet-skeleton`, `tablist-keyboard`.

Keyframes locales (todas con bloque reducido): `fleet-result-in`, `loyalty-qr-in`, `scanner-sweep` (§9), `camera-pulse` / `camera-flash` (§9), `login-card-in` / `business-row-in` (§9), `suggestion-in`.

---

## 4. Matriz de cumplimiento

✅ cumple · ⚠️ cumple con observaciones · ❌ requiere intervención · — no aplica · ? no verificable

| Módulo             | Tokens / curvas | Reduced motion | Propiedades (KMDS-016) | _Press_ / hover | Pestañas / foco | Táctil ≥44 | Responsive | Resultado                                              |
| ------------------ | --------------- | -------------- | ---------------------- | --------------- | --------------- | ---------- | ---------- | ------------------------------------------------------ |
| account            | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple**                                             |
| admin/dashboard    | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple**                                             |
| admin/roles        | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple**                                             |
| admin/users        | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple KMDS** (bug funcional U-01, fuera de alcance) |
| auth               | ✅ (§9)         | ✅             | ✅ (§9)                | ✅              | ?               | ?          | ?          | **Parcial** (estática)                                 |
| customers          | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple**                                             |
| vehicles           | ⚠️ V-01         | ✅ (fuente)    | ✅                     | ✅              | —               | ⚠️ V-02    | ✅         | **Cumple con observaciones**                           |
| fleets             | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple**                                             |
| inventory          | ✅              | ✅             | ✅                     | ✅              | ✅              | ❌ I-01    | ✅         | **Requiere intervención**                              |
| loyalty            | ✅              | ✅             | ✅                     | ✅              | ✅              | ✅         | ✅         | **Cumple** (reauditar QR, L-01)                        |
| maintenance        | ✅              | ✅             | ✅                     | ?               | —               | ?          | ✅         | **No verificable** en runtime                          |
| plan               | ✅              | —              | ✅                     | ✅              | —               | ✅         | ❌ P-01    | **Requiere intervención**                              |
| platform/*         | ✅              | ✅             | ✅                     | ?               | —               | ?          | ?          | **No verificable** (acceso)                            |
| portal-customer    | ⚠️ G-07         | ✅             | ✅                     | ?               | ✅ (estática)   | ?          | ?          | **Parcial** (estática)                                 |
| placeholders (4)   | —               | —              | —                      | —               | —               | ✅         | ✅         | **No aplica**                                          |
| sales              | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple** (detalle sin datos)                         |
| service-catalog    | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple**                                             |
| service-orders     | ⚠️ G-07         | ✅             | ⚠️ O-02                | ❌ G-05         | ✅              | ✅         | ✅         | **Requiere intervención**                              |
| settings           | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple**                                             |
| suppliers          | ✅              | ✅             | ✅                     | ✅              | —               | ✅         | ✅         | **Cumple**                                             |
| shared/toast       | ✅              | ✅             | ✅                     | —               | ❌ G-01 G-03    | ❌ G-02    | ✅         | **Requiere intervención** (propuesta)                  |
| shared/skeleton    | ⚠️ G-06         | ✅             | ✅                     | —               | —               | —          | —          | **Cumple con observaciones**                           |
| shared/fleet-table | ✅ (M-07 §9)    | ✅             | ✅                     | ✅              | —               | ✅ (48 px) | ✅         | **Cumple**                                             |
| shared/dialogs     | ✅ (§9)         | ✅             | ✅                     | ✅              | ✅              | ✅         | ✅         | **Cumple**                                             |

---

## 5. Hallazgos por módulo

Formato: ID · módulo · ruta · archivo · regla · evidencia · reproducción · causa · impacto · prioridad · recomendación · riesgo de regresión.

### Service orders

**G-05 — _Press_ duplicado en botones contorneados de órdenes** (se lista aquí por su origen local; el patrón afecta también al catálogo global)

- **Ruta:** `/app/orders`, `/app/orders/:id`
- **Archivo:** `features/service-orders/order-detail.page.scss:14-34`, `features/service-orders/orders.page.scss:7-27`
- **Regla:** KMDS-016 (_press_ = `motion-press`, duración `micro`), regla 1 de `motion-fleet.mdc` (un único patrón por token)
- **Evidencia:** ambos archivos definen `.fleet-press { transition: transform $motion-fast … }` + `:active { transform: scale($motion-scale-press) }`. El global `styles.scss` (~583-590) ya aplica `scale: 0.98` con `micro` a los `mat-stroked-button`. En el detalle de orden (acciones de cabecera, «galería» en la línea 334 del HTML) se suman `scale` (micro, 100 ms) y `transform` (fast, 150 ms) → escala efectiva ≈0,96 con dos duraciones. Los `mat-flat-button` no se ven afectados (el global `transform: none` gana por especificidad). En el resto de módulos `.fleet-press` es una clase marcador sin efecto (fleets 6 archivos, inventory 8, loyalty 4…).
- **Reproducción:** a 1440, en `/app/orders/ea99dba7-…`, mantener pulsado un botón contorneado de cabecera e inspeccionar en DevTools las reglas `:active` aplicadas.
- **Causa:** primitiva local creada antes de que existiera el _press_ global de Material.
- **Impacto:** _press_ más profundo y algo desincronizado solo en órdenes; inconsistencia visual frente al resto de la plataforma.
- **Prioridad:** P2 (órdenes) · P3 (clase marcador muerta en el resto)
- **Recomendación (propuesta):** eliminar las definiciones locales de `.fleet-press` en los dos SCSS de órdenes y decidir si la clase marcador se retira o se documenta como no-op.
- **Riesgo de regresión:** bajo; verificar el _press_ de elementos no-Material que usen `.fleet-press` en órdenes (si los hay, aplicar `motion-press`).

**O-01 — Obturador de cámara anima `inset`**

- **Ruta:** diálogo de cámara (`/app/orders/:id` → evidencias)
- **Archivo:** `features/service-orders/components/order-camera-dialog/order-camera-dialog.scss:388-393`
- **Regla:** KMDS-016 (no animar propiedades de layout)
- **Evidencia:** `.camera-shutter-inner` hace transición de `inset`, `border-radius` y `background-color`.
- **Reproducción:** no ejecutada (cámara prohibida); solo análisis estático.
- **Causa:** el encogimiento del obturador se expresa con `inset` en lugar de `transform: scale`.
- **Impacto:** reflow por fotograma en un elemento pequeño; coste bajo pero contrario al estándar.
- **Prioridad:** P3
- **Recomendación:** sustituir por `transform: scale(...)` con tokens `$motion-scale-*`.
- **Riesgo:** bajo; validar en dispositivo real.

**O-02 — Conmutador de modo de cámara con transición de `box-shadow`**

- **Archivo:** `order-camera-dialog.scss:84-87`
- **Regla:** KMDS-016 (`box-shadow` solo si comunica y nunca en hover/press/filas)
- **Evidencia:** la transición ocurre al cambiar la selección (estado), no en hover/press.
- **Valoración:** comunica un estado de selección → **uso legítimo**.
- **Prioridad:** INFO

**O-03 — Diálogo «Completar orden» bloquea Escape**

- **Archivo:** `order-detail.page.ts:922` (`disableClose: true`)
- **Evidencia:** Escape no cierra; la única salida por teclado es «Cancelar» (alcanzable con Tab).
- **Valoración:** decisión intencional para evitar pérdida de datos; salida accesible existente.
- **Prioridad:** INFO

### Inventory

**I-01 — Botón de expandir categoría de 24×24 en táctil**

- **Ruta:** `/app/inventory/settings/categories`
- **Archivo:** `features/inventory/product-categories.page.scss:114-122` (`.cat-toggle`, `padding: 0`, sin zona ampliada)
- **Regla:** estándar táctil KONTI (`$control-height-touch`, 44–48 px; skill `angular-mobile-ux`). WCAG 2.5.8 AA (24 px) se cumple al límite.
- **Evidencia:** sonda de zona de toque a 390 táctil: 24×24, sin `::before` de ampliación.
- **Reproducción:** emular 390×844 táctil, abrir categorías e inspeccionar el área del chevron.
- **Causa:** botón icono sin `min-width/min-height` táctil ni pseudo-elemento de zona (como `.row-action::before` de `fleet-table`).
- **Impacto:** toques fallidos al expandir/colapsar en móvil.
- **Prioridad:** P2
- **Recomendación:** ampliar la zona de toque bajo `motion-coarse`/`(pointer: coarse)` reutilizando el patrón de `fleet-table.scss:343-347`.
- **Riesgo:** bajo (solo hit-area; sin cambio visual).

### Vehicles (hoja de vida)

**V-01 — `mat-expansion-panel` a 225 ms no cubierto por §9**

- **Ruta:** `/app/vehicles/:id`
- **Evidencia:** en los 4 viewports, transiciones `margin` y `grid-template-rows` a 225 ms (curva de Material), únicas transiciones fuera de tokens detectadas en runtime.
- **Regla:** KMDS-001 (tokens) / §9 (la excepción de Material enumera menús, select, tooltip, autocomplete, bottom sheet y contenedor de diálogo, pero **no** el panel expandible).
- **Causa:** componente Material con su propio motor de animación.
- **Prioridad:** P3 (documental)
- **Recomendación:** decidir en el estándar si se añade `mat-expansion-panel` a §9 o se migra a `.fleet-motion-collapsible`. Material 22.2.1 respeta reduced motion en fuente.
- **Riesgo:** nulo si es solo documental.

**V-02 — Cabecera del panel expandible de 40 px en táctil**

- **Evidencia:** `mat-expansion-panel-header` mide 40 px de alto a 390 táctil.
- **Prioridad:** P3
- **Recomendación:** altura táctil `$control-height-touch` bajo `(pointer: coarse)`.
- **Riesgo:** bajo; revisar densidad de la lista.

### Plan

**P-01 — Desbordamiento horizontal en móvil**

- **Ruta:** `/app/plan`
- **Archivo:** `features/plan/plan.page.{html,scss}`
- **Evidencia:** a 390 y 360 el viewport de layout crece a 463 px; `article.card` mide 447 px (borde derecho en 463). A 834 y 1440, sin desbordamiento.
- **Reproducción:** emular 360×740 → `/app/plan` → `document.documentElement.scrollWidth` = 463.
- **Causa probable:** contenido no divisible dentro de las tarjetas de fase (p. ej. `.phase-foot code` con rutas largas o `.phase-head` sin `min-width: 0`). Pendiente de confirmar al corregir.
- **Impacto:** scroll horizontal de toda la página y zoom desplazado en móvil.
- **Prioridad:** P2
- **Recomendación:** `min-width: 0` en los hijos de grid/flex y `overflow-wrap: anywhere` en `code`.
- **Riesgo:** bajo (página informativa).

### Loyalty

**L-01 — Diálogo QR modificado durante la auditoría**

- `loyalty-card-qr-dialog.{ts,html,scss}` se modificó entre las 10:39 y las 10:40 (≈+119/−53 líneas) por un agente o persona distinta del auditor.
- **Prioridad:** INFO
- **Recomendación:** reauditar ese diálogo (foco, backdrop, `loyalty-qr-in`, reduced motion) cuando el cambio se estabilice.

El resto del módulo cumple: pestañas con roving tabindex y `aria-controls` siempre presentes; único consumidor de `.fleet-motion-collapsible` (primitiva aprobada, anima `grid-template-rows` según MOTION-PATTERNS #9); escáner y cámara cubiertos por §9.

### Maintenance

**M-01 — No verificable con fixtures.** `/app/maintenance` hace `POST …/maintenance-schedules/evaluate` en la carga; el bloqueo de escrituras produce el estado de error. Estructura estática conforme. **INFO**

### Admin / users (fuera del alcance KMDS)

**U-01 — Falso «¿Descartar cambios?» en «Invitar miembro» sin tocar**

- **Ruta:** `/app/users/new`
- **Archivo:** `features/admin/users/user-form.page.ts:125-145, 296-306`
- **Evidencia:** reproducido a 1440, 834, 390 y 360: salir del formulario sin editar muestra el diálogo de cambios sin guardar.
- **Causa:** `savedSnapshot` se toma en el constructor; después el callback de `rolesRepo.list` asigna `selectedRoles([roles[0].code])` y `hasUnsavedChanges()` compara contra la instantánea vieja.
- **Prioridad:** P2 (lógica de negocio; fuera del alcance de esta auditoría)
- **Recomendación (propuesta):** tomar la instantánea tras inicializar el rol por defecto.
- **Riesgo:** bajo; cubrir con spec del guard.

---

## 6. Hallazgos globales

**G-01 — Cerrar un toast con teclado deja el foco en `BODY`**

- **Archivo:** `shared/toast/fleet-toast-host.ts:108` (`(click)="toast.dismiss(t.id)"`)
- **Regla:** WCAG 2.4.3 (orden del foco), KMDS-010 (restauración de foco)
- **Evidencia:** sin diálogo, Tab hasta el «Cerrar» del toast (último en el orden), Enter → `document.activeElement === body`.
- **Impacto:** el usuario de teclado y de lector de pantalla pierde su posición y debe volver a recorrer la página.
- **Prioridad:** P2
- **Recomendación (propuesta, no aplicar en esta fase):** antes de eliminar, mover el foco al toast siguiente o al elemento que lo tenía antes de entrar en el host.
- **Riesgo:** medio (sistema global; probar con diálogos abiertos).

**G-02 — En táctil, tocar el cuerpo del toast cierra diálogos con backdrop**

- **Archivo:** `shared/toast/fleet-toast-host.ts:256-265` (`.fleet-toast { pointer-events: none }`; `auto` solo con `(hover: hover) and (pointer: fine)`)
- **Regla:** KMDS (sin pérdida de contexto por la capa de feedback), WCAG 3.2.2
- **Evidencia:**
  - 360 táctil + confirm con backdrop + toast persistente: tocar el texto del toast → el diálogo se cierra con resultado `undefined` (equivale a cancelar).
  - 360 táctil + «Completar orden» (`disableClose`): el diálogo no se cierra → PASS.
  - 1440 fino + confirm con backdrop: clic en el texto del toast → el diálogo sigue abierto → PASS.
- **Causa:** decisión documentada en el propio host («en táctil el aviso no captura toques»); el toque llega al backdrop del overlay.
- **Diálogos afectados:** `FleetDialogService.confirm`, `result`, cámara, QR de fidelización (escritorio) y publicación de cambios (todos con backdrop activo).
- **Prioridad:** P2
- **Recomendación (propuesta de decisión de arquitectura):** con un overlay modal abierto, el toast captura los toques (o el backdrop ignora los toques dentro del rectángulo del toast). Requiere decisión del dueño del sistema de toasts.
- **Riesgo:** medio; afecta al resto de interacciones táctiles bajo el toast.

**G-03 — Con puntero fino, clicar el toast saca el foco del modal**

- **Evidencia (1440):** con el confirm abierto, clic en el texto del toast → foco en `BODY`; el siguiente Tab enfoca el «Cerrar» del toast, **fuera** de la trampa de foco del diálogo.
- **Regla:** contención de foco de diálogos modales (APG Dialog)
- **Prioridad:** P3
- **Recomendación:** misma propuesta que G-01/G-02 (gestión de foco del host con overlays abiertos).

**G-04 — Toasts inalcanzables por teclado con un modal abierto**

- **Evidencia:** Tab/Shift+Tab solo recorren los controles del diálogo; el toast sigue expuesto (no `aria-hidden`), con «Cerrar» `tabIndex=0`. Tras cerrar el diálogo, el toast es alcanzable al final del orden.
- **Valoración:** el mensaje se anuncia por la live region (`alert`/`status`); no hay pérdida de información.
- **Prioridad:** INFO / P3

**G-06 — `fleet-skeleton` usa la palabra clave `ease-in-out`**

- **Archivo:** `shared/skeleton/fleet-skeleton.scss:27`
- **Regla:** regla 1 de `motion-fleet.mdc` (solo curvas token). El pulso está autorizado por §9, pero la curva no es un token.
- **Prioridad:** P3
- **Recomendación:** `$easing-standard` (u otro token que el estándar designe para bucles).
- **Riesgo:** muy bajo.

**G-07 — `backdrop-filter: blur()` con píxeles literales**

- **Archivos:** `features/service-orders/components/order-camera-dialog/order-camera-dialog.scss:240` (`blur(6px)`), `features/portal-customer/portal-home.page.scss:156` (`blur(8px)`)
- **Regla:** tokens `$motion-blur-*`; el blur está restringido a «con moderación» (MOTION-IMPLEMENTATION:169).
- **Valoración:** blur **estático** (no animado), por lo que no es movimiento; el incumplimiento es de tokenización.
- **Prioridad:** P3
- **Recomendación:** usar un token de blur existente o crear uno de superficie (decisión del dueño de tokens).

**G-08 — Excepción §9 de Material incompleta.** Ver V-01. **P3 documental.**

**G-09 — Contratos que cumplen** (para fijar la línea base):

- Ninguna `transition: all`, `will-change` ni `@angular/animations`.
- Ninguna duración literal en `transition`/`animation`.
- WAAPI solo en `core/navigation/view-transition.ts:78` (`getAnimations`, cancelación).
- `control-field` con transición de `box-shadow` en el foco (`_controls.scss`): uso legítimo (`motion-focus`).
- `login-business-dialog` con `box-shadow` en hover y `fleet-table.scss:171`: excepciones §9 (M-07).

---

## 7. Accesibilidad

| Control                   | Resultado | Evidencia                                                                                                                                                              |
| ------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reduced motion (estático) | ✅        | 25/25 archivos con movimiento tienen bloque reducido (`kmds-rm-scan.mjs`)                                                                                              |
| Reduced motion (runtime)  | ✅        | Tokens: `slow`→150 ms, distancias 0, `scale-press` 1; tab-panel conserva un fundido de 0,2 s sin desplazamiento; _press_ de órdenes 0 s                                |
| Reduced motion Material   | ⚠️        | `_getAnimationsState()` lo respeta en fuente; no verificado en runtime (caché de `matchMedia`)                                                                         |
| Pestañas                  | ✅        | 5 implementaciones con `tablistKeyTarget`, roving tabindex y flechas/Inicio/Fin; `aria-controls` condicional en órdenes, portal y cámara (solo cuando el panel existe) |
| Diálogos                  | ✅        | `confirm`: `autoFocus: 'dialog'` + `restoreFocus`; `result`: `first-tabbable`; trampa de foco verificada en «Completar orden»                                          |
| Toasts                    | ❌        | G-01, G-02, G-03; G-04 INFO                                                                                                                                            |
| Nombres accesibles        | ✅        | 0 controles sin nombre en 47 rutas × 4 viewports                                                                                                                       |
| Objetivos táctiles        | ⚠️        | Menús de fila, ayuda y `.row-action`: 48 px. Fallan `.cat-toggle` (24 px, I-01) y la cabecera del panel (40 px, V-02)                                                  |
| Objetivos de escritorio   | INFO      | Enlaces `a.cell-text`, `col-sort`, enlaces del dashboard y `detail-link` de 20 px de alto, dentro de filas de 48 px (excepción de espaciado WCAG 2.5.8)                |
| Validación de formularios | ✅        | Mensajes en línea con Material; sin modales de error                                                                                                                   |

Falsos positivos descartados: `mat-select` de 24 px dentro de un `mat-form-field` de 48 px.

---

## 8. Responsive

| Viewport | Puntero | Rutas | Desbordamiento      | Transiciones fuera de token  | Observaciones                  |
| -------- | ------- | ----- | ------------------- | ---------------------------- | ------------------------------ |
| 1440×900 | fino    | 47    | 0                   | `mat-expansion-panel` (V-01) | —                              |
| 834×1112 | táctil  | 47    | 0                   | `mat-expansion-panel`        | `/app/plan` sin desbordamiento |
| 390×844  | táctil  | 47    | `/app/plan` +73 px  | `mat-expansion-panel`        | I-01, V-02                     |
| 360×740  | táctil  | 47    | `/app/plan` +103 px | `mat-expansion-panel`        | G-02 reproducido               |

- **Hover en táctil:** `(hover: none)` desactiva las capas de hover de Material; todos los hovers locales pasan por `motion-hover` / `(hover: hover) and (pointer: fine)`.
- **Diálogos:** centrados en escritorio; en móvil, el shell del diálogo ocupa el ancho disponible sin desbordamiento.
- **Filtros:** bottom sheet en móvil (`fleet-filters.ts:100`), excepción §9.
- **SET en táctil (KMDS-017):** duración `moderate` según el token; no se midió una transición de vista completa en táctil (ver §13).
- **Orientación:** no probada en dispositivo real.

---

## 9. Rendimiento

- **Propiedades animadas:** `transform`/`opacity` en primitivas y _press_. Excepciones: `grid-template-rows` (collapsible aprobado y panel Material), `inset` en el obturador (O-01), `box-shadow` de estado legítimo (O-02, foco).
- **Capas:** ningún `will-change`; sin promociones permanentes.
- **Blur:** dos `backdrop-filter` estáticos (G-07); ninguno animado.
- **Simultaneidad / stagger:** keyframes de entrada (`suggestion-in`, `business-row-in`) limitados a listas cortas; no se midió con trazas de rendimiento.
- **Bucles:** solo los autorizados por §9 (skeleton, escáner, cámara).
- **Bundle:** inicial 501,46 kB (presupuesto superado en 1,46 kB, aviso preexistente).

---

## 10. Evidencias

**Validación técnica**

| Comprobación                            | Resultado                                                                                                                                                                                                                                |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ng test`                               | 73 archivos, **485/485** pasan                                                                                                                                                                                                           |
| TypeScript (app + spec)                 | OK                                                                                                                                                                                                                                       |
| Prettier                                | 7 archivos fallan, **todos preexistentes** y no tocados: `data-access/repositories/{attachment,customer,fleet,maintenance,service-catalog}.repository.ts`, `shared/components/module-placeholder/module-placeholder.html`, `src/main.ts` |
| `ng build`                              | OK; avisos preexistentes (presupuesto inicial +1,46 kB, presupuestos SCSS de componentes, NG8011)                                                                                                                                        |
| `code-map:update` + `code-map:validate` | OK, sin errores                                                                                                                                                                                                                          |

**Medición en navegador** (scripts en `/tmp`, no versionados):

- `kmds-install.js`: bloqueo de peticiones no-GET (fixtures).
- `kmds-multi3.js`: barrido de 47 rutas → `/tmp/sweep-{1440,834,390,360}.json` (resumidos con `kmds-sum.py`).
- `kmds-hit.js`: sonda de zonas de toque.
- `kmds-rm.js`: simulación de reduced motion.
- `kmds-rm-scan.mjs` / `kmds-inventory.mjs`: análisis estático.

**Riesgo A (teclado + toasts con modal)**

1. «Completar orden» abierto + toast persistente → Tab/Shift+Tab solo recorren Cancelar, Completar orden y kilometraje.
2. Escape no cierra (O-03).
3. Tras cerrar, Tab desde «Editar orden» alcanza el «Cerrar» del toast.
4. Enter en «Cerrar» → foco en `BODY` (G-01).

**Riesgo B (toast + backdrop)**

| Viewport   | Diálogo                    | Acción                  | Resultado                                                |
| ---------- | -------------------------- | ----------------------- | -------------------------------------------------------- |
| 360 táctil | confirm (backdrop)         | tocar texto del toast   | ❌ diálogo cerrado (`undefined`)                         |
| 360 táctil | completar (`disableClose`) | tocar texto del toast   | ✅ abierto                                               |
| 1440 fino  | confirm (backdrop)         | clic en texto del toast | ✅ abierto; ⚠️ foco a `BODY` y Tab sale del modal (G-03) |

---

## 11. Riesgos de regresión

| Corrección propuesta                          | Riesgo                                            | Mitigación                                                                       |
| --------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------- |
| Gestión de foco/toques del toast (G-01/02/03) | Medio: sistema global usado por todos los módulos | Specs del host + prueba manual con confirm, result, cámara y QR en táctil y fino |
| Retirar `.fleet-press` local (G-05)           | Bajo                                              | Inspeccionar el _press_ de todos los botones de órdenes                          |
| Zona táctil `.cat-toggle` (I-01)              | Bajo                                              | Verificar que no solapa la fila vecina                                           |
| Overflow de `/app/plan` (P-01)                | Bajo                                              | Barrido 360/390                                                                  |
| Token en skeleton / blur (G-06/G-07)          | Muy bajo                                          | Revisión visual                                                                  |
| §9 Material (V-01)                            | Nulo (documental)                                 | —                                                                                |
| `user-form` (U-01)                            | Bajo                                              | Spec del guard de cambios sin guardar                                            |

---

## 12. Plan priorizado (propuesta; no ejecutado)

1. **P2 — Toasts (G-01, G-02, G-03):** decisión de arquitectura del sistema de toasts con overlays abiertos (foco al cerrar y captura de toques). Requiere aprobación porque toca shared.
2. **P2 — Órdenes (G-05):** eliminar la `.fleet-press` local duplicada.
3. **P2 — Inventario (I-01):** zona táctil de `.cat-toggle`.
4. **P2 — Plan (P-01):** contener el desbordamiento en móvil.
5. **P2 — Fuera de alcance (U-01):** instantánea de `user-form` (ticket funcional aparte).
6. **P3 — Lote de higiene:** O-01 (`inset` → `scale`), V-02 (cabecera 40 px), G-06 (curva skeleton), G-07 (blur token), retirar o documentar el marcador `.fleet-press`.
7. **P3 documental:** decidir sobre `mat-expansion-panel` en §9 (V-01/G-08).
8. **Reauditoría:** diálogo QR de fidelización (L-01), portal, auth, plataforma, mantenimiento y cámara con entorno adecuado.

---

## 13. Pruebas no ejecutadas

| Prueba                                                           | Motivo                                                     |
| ---------------------------------------------------------------- | ---------------------------------------------------------- |
| Lectores de pantalla reales (NVDA, VoiceOver, TalkBack)          | No disponibles; se usó el árbol de accesibilidad de Chrome |
| Dispositivos reales y rotación                                   | Solo emulación de DevTools                                 |
| Cámara y escáner QR                                              | Prohibido activarlos                                       |
| Portal cliente y auth en runtime                                 | Requieren POST (bloqueado por fixtures)                    |
| Plataforma (`admin/businesses*`, `admin/strategy`)               | Requiere SUPER_ADMIN                                       |
| Mantenimiento en runtime                                         | POST de evaluación al cargar                               |
| Detalle de venta                                                 | Sin datos en postobom                                      |
| Reduced motion de Material en runtime                            | `matchMedia` cacheado al iniciar                           |
| Trazas de rendimiento (Performance panel)                        | No ejecutadas; análisis por propiedades                    |
| Medición de SET en táctil y conteo de stagger de `suggestion-in` | No ejecutadas                                              |
| Diálogo QR de fidelización                                       | En edición concurrente durante la auditoría                |

---

## 14. Veredicto

**APROBADO CON OBSERVACIONES — cumplimiento mayoritario con intervenciones puntuales.**

- El estándar KMDS se aplica de forma consistente en tokens, reduced motion, propiedades animadas, pestañas y diálogos en los módulos verificables.
- Requieren intervención: **shared/toast** (G-01, G-02), **service-orders** (G-05), **inventory** (I-01) y **plan** (P-01).
- La auditoría **no** se declara completa: portal cliente, auth, plataforma, mantenimiento, cámara/escáner y el diálogo QR quedan pendientes de verificación en runtime.
- Que las pruebas unitarias pasen (485/485) no se ha usado como criterio de aprobación de ningún módulo.
