# KMDS — Guía de implementación

Stack: Angular 22.2 standalone + SCSS + Angular Material 22. Tecnología principal: **CSS nativo** (KMDS-003).

## 1. Elegir la herramienta

| Necesidad                                                | Herramienta                                                      |
| -------------------------------------------------------- | ---------------------------------------------------------------- |
| Cambio de estado en sitio (hover, foco, abierto/cerrado) | CSS `transition` con tokens                                      |
| Elemento que entra o sale del DOM (`@if`, `@for`)        | `animate.enter` / `animate.leave` + clases `fleet-motion-*`      |
| Animación con fotogramas (pulso, sacudida)               | `@keyframes` (preferir los globales `fleet-motion-*`)            |
| Cambio de ruta                                           | View Transition API vía `withViewTransitions` (ya configurado)   |
| Identidad compartida entre rutas                         | `[fleetViewTransitionName]`                                      |
| Reordenar / FLIP / valores calculados en runtime         | Web Animations API (`element.animate`) con cancelación y cleanup |
| `@angular/animations` (`trigger`, `state`)               | **Prohibido en código nuevo** (KMDS-004)                         |

## 2. CSS transitions y mixins

```scss
@use 'styles/motion' as *;

.row-action {
  @include motion-transition((background-color, color), $motion-duration-fast);
  @include motion-press; // scale-press en :active, sin escala en reduced motion
}

.preview-card {
  @include motion-hover-lift; // solo (hover: hover) and (pointer: fine)
}

.panel {
  transition: transform $motion-duration-moderate $motion-easing-enter;
  @include motion-reduced {
    transition: none;
  }
}
```

Mixins disponibles en `src/styles/_motion.scss` (no emiten CSS por sí mismos, seguros en estilos encapsulados). `_motion-primitives.scss` **no** se importa desde componentes: emite las clases y keyframes globales y se carga una sola vez al final de `styles.scss` con `meta.load-css`.

| Mixin                                                           | Qué hace                                                                                      |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `motion-transition($props, $duration: fast, $easing: standard)` | `transition` sobre una lista de propiedades (nunca `all`)                                     |
| `motion-reduced { … }`                                          | Envuelve en `@media (prefers-reduced-motion: reduce)`                                         |
| `motion-hover { … }`                                            | Envuelve en `@media (hover: hover) and (pointer: fine)`                                       |
| `motion-coarse { … }`                                           | Envuelve en `@media (pointer: coarse)`                                                        |
| `motion-press`                                                  | Escala `scale-press` en `:active` (no usar en botones con degradado: halo, ver `styles.scss`) |
| `motion-hover-lift`                                             | Magnification `scale-hover` con puntero fino                                                  |
| `motion-focus`                                                  | Transición de `box-shadow`/`outline-color` solo al salir del foco                             |

## 3. `animate.enter` / `animate.leave` (Angular ≥ 20.2)

```html
@if (saved()) {
<p
  class="inline-success"
  animate.enter="fleet-motion-enter-fade-down"
  animate.leave="fleet-motion-leave-fade"
>
  Cambios guardados
</p>
} @for (line of lines(); track line.id; let i = $index) {
<li
  class="fleet-motion-stagger"
  [style.--fleet-motion-index]="i"
  animate.enter="fleet-motion-enter-fade-up"
>
  …
</li>
}
```

- Angular añade la clase al insertar y la quita al terminar la animación; en `leave` espera a que terminen las animaciones antes de quitar el nodo.
- Las clases son **globales** (`styles.scss`), así que funcionan desde componentes encapsulados.
- Clases disponibles: `fleet-motion-enter-fade`, `-enter-fade-up`, `-enter-fade-down`, `-enter-scale`, `-enter-blur`, `fleet-motion-leave-fade`, `-leave-fade-down`, `-leave-scale`, modificadores `fleet-motion-spring`, `fleet-motion-stagger` (+ `--fleet-motion-index`), `fleet-motion-tab-panel`, `fleet-motion-shake`, contenedores `fleet-motion-collapsible` (+ `.is-open`) y `fleet-motion-crossfade`.
- En reduced motion todas pasan a un fundido breve (o nada) automáticamente.
- **Fill mode:** las entradas y `fleet-motion-tab-panel` usan `backwards` (estado inicial durante el delay del stagger, nada retenido al terminar). Con `both` el elemento conservaría `transform: matrix(...)`, lo que crea un contexto de apilamiento y un bloque contenedor para hijos `position: fixed`. Las salidas sí usan `both`: el nodo se retira al terminar.
- **No** usar `animate.leave` en elementos que deban desaparecer de inmediato por accesibilidad (p. ej. mensajes de error reemplazados).
- **`fleet-motion-collapsible`:** el hijo directo no puede tener padding ni borde (la fila `0fr` no los recorta y deja una franja visible al cerrar). Envolver el contenido en un nieto con el padding (ej. `.block__clip > .block__body` en `loyalty-card-design-editor`).
- **`[hidden]`:** `styles.scss` declara `[hidden] { display: none !important; }`. Sin esa regla, un `display: grid|flex` del componente gana al atributo y el panel "oculto" sigue visible (fue la causa de los acordeones rotos del diseño de tarjeta).

## 4. View Transition API (navegación)

Configuración: `src/app/app.config.ts`

```ts
provideRouter(
  routes,
  withRouterConfig({ canceledNavigationResolution: 'computed' }),
  withViewTransitions({
    skipInitialTransition: true,
    onViewTransitionCreated: onKontiViewTransitionCreated,
  }),
);
```

`src/app/core/navigation/view-transition.ts`:

- `resolveNavigationKind(fromSegments, toSegments)` → `'skip' | 'module' | 'forward' | 'back'` (función pura).
  - `skip`: mismo path (solo query params / fragment: filtros, paginación, anclas).
  - `forward`: misma sección (`app/<feature>`) y destino más profundo (lista → detalle).
  - `back`: misma sección y destino menos profundo.
  - `module`: cambio de sección o de nivel raíz.
- `onKontiViewTransitionCreated(info)` (contexto de inyección):
  1. `skipTransition()` si `prefers-reduced-motion: reduce`, si el drawer móvil está abierto (`body.nav-drawer-open`) o todavía cerrándose (animación en curso en `[data-konti-drawer]`), o si el tipo es `skip`.
  2. Marca `html[data-konti-nav="module|forward|back"]` y la limpia al terminar **solo si sigue siendo la transición vigente** (navegación rápida/consecutiva).
- Angular crea la transición **después** de guards, resolvers y lazy loading; una navegación cancelada o sustituida aborta la transición en curso. El comportamiento funcional del router no cambia.
- **Fallback:** sin `document.startViewTransition`, Angular navega sin animación.

Alcance del snapshot (`_motion-primitives.scss`):

- `#main-content` → `view-transition-name: konti-main` (contenido + breadcrumbs).
- `fleet-toast-host` → `konti-toast` sin animación (no participa del crossfade).
- `root` (sidebar, topbar, rutas sin shell) → crossfade `fast`. El grupo `konti-main` no morfa tamaño: las imágenes se alinean arriba y se funden.
- **Fade-through entre módulos:** `old(konti-main)` sale en `micro` · `exit` y `new(konti-main)` entra en `normal` · `standard` con delay `micro` y fill `backwards` (total 300 ms). Secuenciar evita que el título anterior y el nuevo —en la misma posición— se monten durante el crossfade simultáneo. `forward`/`back` conservan su desplazamiento vertical.
- `::view-transition { pointer-events: none; }` → la página sigue recibiendo clics durante la transición (KMDS-010).

### Shared elements

```html
<!-- Listado: columna con viewTransitionName (solo la fila activada recibe el nombre) -->
{ key: 'plate', link: (v) => vehicleLifePath(v.id), viewTransitionName: (v) =>
vehicleTransitionName(v.id) }

<!-- Detalle -->
<fleet-page-header [title]="…" [titleTransitionName]="vehicleTransitionName(vehicle.id)" />

<!-- Cualquier otro elemento -->
<img [fleetViewTransitionName]="'product-' + product.id" … />
```

Reglas (KMDS-006):

- El nombre se sanitiza (`[^A-Za-z0-9_-]` → `-`, prefijo si empieza por dígito o es palabra reservada) y se registra en `FleetViewTransitionRegistry`: el último elemento que lo reclama lo conserva y el anterior lo pierde. Nunca hay dos elementos con el mismo nombre (la transición no se aborta), sin importar el orden en que el router destruye y crea las vistas.
- El nombre se retira al destruir el elemento o al cambiar el input.
- En tablas, **nunca** nombrar todas las filas: `fleet-table` asigna el nombre solo a la fila activada.
- La directiva añade `view-transition-class: fleet-shared` para estilos (morph `slow` · `emphasized`; en `pointer: coarse` el mismo morph acortado a `moderate`, KMDS-017; sin animación en reduced motion).
- El morph solo ocurre si el destino ya tiene el elemento al capturar el estado nuevo. Con datos HTTP, el origen envía una **vista previa** por el estado de navegación y el destino pinta el elemento mientras carga:
  - `FleetTableColumn.linkState: (row) => state` → `routerLink [state]` en la celda enlace (la navegación por fila o acción pasa el mismo `state` a `navigateByUrl`).
  - El destino lee `router.currentNavigation()?.extras.state ?? location.getState()`, valida el id contra la ruta y pinta `fleet-page-header` con `titleTransitionName` sobre un skeleton reducido. La vista previa se descarta al llegar los datos.
  - Helper genérico: `shared/motion/fleet-entity-preview.ts`. `entityPreviewState(kind, id, title)` en el origen, `injectEntityPreview(kind, id)` en el destino (devuelve `null` si el id no coincide) y `entityTransitionName(kind, id)` → `<kind>-<id>`. Tipos: `vehicle`, `customer`, `fleet`, `order`, `sale`, `product`, `loyaltyProgram`, `business`. Solo presentación: no cachea ni sustituye datos del repositorio.
  - Aplicado en Vehículos (wrapper `vehicle-life-preview.ts`, clave `vehiclePreview`), Clientes (y cliente → vehículo), Flotas (y flota → vehículo), Órdenes, Ventas, Inventario, Fidelización (programas), Plataforma (empresas) y Mantenimiento → vehículo.
  - Las páginas que reutilizan la instancia al cambiar `:id` descartan la vista previa si el id nuevo no coincide.
  - El regreso detalle → lista no hace morph inverso (la fila ya no está marcada): `konti-main` entra con `fade-down`.
- Sin vista previa (URL directa, recarga sin estado), la imagen queda sin pareja (`:only-child`) y sale con el contenido (`fade-out` · `fast`), sin "fantasma".

## 5. Web Animations API

Solo para FLIP/reordenamiento o valores dinámicos:

```ts
const anim = el.animate(keyframes, { duration: 280, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
destroyRef.onDestroy(() => anim.cancel());
```

- Leer los tokens desde CSS: `getComputedStyle(document.documentElement).getPropertyValue('--konti-motion-duration-moderate')`.
- Cancelar la animación previa antes de iniciar otra; cancelar en destroy.
- Respetar `matchMedia('(prefers-reduced-motion: reduce)')`.

## 6. Estados, interrupción y cleanup

- El estado final se aplica por clase/estado, nunca en `animationend` (KMDS-008). Si la animación no corre (jsdom, reduced motion, pestaña oculta), la UI queda correcta.
- Transiciones CSS son interrumpibles por naturaleza; preferirlas a keyframes para estados que alternan rápido (abrir/cerrar).
- Sin `setTimeout` para sincronizar animaciones. Listeners y observers con `DestroyRef`.
- `will-change` solo de forma temporal y localizada; nunca global.

## 7. Performance

- Animar `transform` y `opacity`. `filter`, `backdrop-filter`, `clip-path`: con moderación y en superficies pequeñas.
- Propiedades según KMDS-016: `color` / `background-color` / `border-color` / `outline-color` permitidas como feedback; `box-shadow` solo si comunica algo y nunca en hover, press o filas (excepción M-07: borde de scroll de `fleet-table`); sombras estáticas intactas. No animar `width`, `height`, `top`, `left`, `margin`, `padding` en interacciones frecuentes ni para simular progreso (usar `transform: scaleX()`). Excepción heredada documentada: `grid-template-columns` del rail del shell (una sola transición por acción explícita del usuario).
- Expand/collapse con `grid-template-rows` (0fr ↔ 1fr), no `height`.
- Stagger con tope `$motion-stagger-max` (8).
- Objetivo: 60 fps, CLS 0 por animación, sin tareas largas en el hilo principal.

## 8. Testing (Vitest)

- Probar **resultados funcionales**, no tiempos: el nodo existe/desaparece, clases de estado, atributos ARIA.
- TestBed no ejecuta animaciones de `animate.enter/leave` por defecto: los nodos salen del DOM de inmediato.
- Material: `{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }`.
- View Transitions: probar `resolveNavigationKind` y `onKontiViewTransitionCreated` con un `ViewTransition` falso (`skipTransition` espiado, `finished` como promesa controlada). jsdom no implementa `startViewTransition`, lo que además cubre el fallback.
- Specs de referencia: `src/app/core/navigation/view-transition.spec.ts`, `src/app/shared/motion/fleet-view-transition-name.directive.spec.ts`, `src/app/shared/toast/fleet-toast-host.spec.ts`.

## 9. Compatibilidad

| Capacidad                        | Soporte                                 | Sin soporte                           |
| -------------------------------- | --------------------------------------- | ------------------------------------- |
| View Transitions (same-document) | Chromium 111+, Safari 18+, Firefox 144+ | Navegación inmediata                  |
| `view-transition-class`          | Chromium 125+, Safari 18.2+             | Shared element con estilo por defecto |
| `animate.enter/leave`            | Angular 20.2+                           | —                                     |
| `prefers-reduced-motion`         | Universal                               | Movimiento estándar                   |
