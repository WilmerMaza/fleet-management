/**
 * Política de View Transitions del router (KMDS, patrón Navigation).
 *
 * `onKontiViewTransitionCreated` se registra en `withViewTransitions` y decide,
 * por cada navegación, si la transición corre y con qué variante:
 * - `skip`: mismo path (solo query params o fragment: filtros, paginación,
 *   anclas), reduced motion activo o drawer móvil abierto o cerrándose →
 *   `skipTransition()`.
 * - `forward` / `back`: misma sección (`app/<feature>`) hacia un nivel más
 *   profundo o menos profundo (lista ↔ detalle).
 * - `module`: cambio de sección o rutas sin shell.
 *
 * La variante se publica en `html[data-konti-nav]` para los estilos
 * `::view-transition-*` de `styles/_motion-primitives.scss`, y se retira al
 * terminar solo si sigue siendo la transición vigente (navegación rápida).
 *
 * Angular crea la transición después de guards, resolvers y lazy loading, y
 * la aborta si otra navegación la sustituye: el comportamiento funcional del
 * router no cambia. Sin `document.startViewTransition` no se llama nunca
 * (fallback: navegación sin animación).
 *
 * Fuente: design-system/motion/MOTION-IMPLEMENTATION.md §4
 */
import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

export type KontiNavigationKind = 'skip' | 'module' | 'forward' | 'back';

/** Atributo de `<html>` que leen los estilos de la transición. */
export const KONTI_NAV_ATTRIBUTE = 'data-konti-nav';

/** Clase que `AdminShell` pone en `<body>` con el drawer móvil abierto. */
export const NAV_DRAWER_OPEN_CLASS = 'nav-drawer-open';

/**
 * Sidebar de `AdminShell`. Al elegir un enlace del drawer, el shell lo cierra en
 * el mismo clic: cuando el router crea la transición la clase ya no está, pero
 * el drawer sigue deslizándose y el snapshot lo congelaría a medio camino.
 */
export const NAV_DRAWER_SELECTOR = '[data-konti-drawer]';

/** Segmentos que identifican la sección: `app/<feature>`. */
const SECTION_DEPTH = 2;

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Path de la ruta activada como lista de segmentos (sin query ni fragment). */
export function snapshotSegments(root: ActivatedRouteSnapshot): string[] {
  const segments: string[] = [];
  let node: ActivatedRouteSnapshot | null = root;
  while (node) {
    segments.push(...node.url.map((segment) => segment.path));
    node = node.firstChild;
  }
  return segments.filter((path) => path.length > 0);
}

export function resolveNavigationKind(
  from: readonly string[],
  to: readonly string[],
): KontiNavigationKind {
  if (from.length === to.length && from.every((segment, i) => segment === to[i])) {
    return 'skip';
  }
  const sameSection =
    from.length >= SECTION_DEPTH &&
    to.length >= SECTION_DEPTH &&
    from.slice(0, SECTION_DEPTH).every((segment, i) => segment === to[i]);
  if (!sameSection || from.length === to.length) {
    return 'module';
  }
  return to.length > from.length ? 'forward' : 'back';
}

function isDrawerAnimating(doc: Document): boolean {
  const drawer = doc.querySelector<HTMLElement>(NAV_DRAWER_SELECTOR);
  return drawer?.getAnimations?.().some((animation) => animation.playState === 'running') ?? false;
}

let activeTransitionToken = 0;

export function onKontiViewTransitionCreated({ transition, from, to }: ViewTransitionInfo): void {
  const doc = inject(DOCUMENT);
  const reducedMotion = doc.defaultView?.matchMedia?.(REDUCED_MOTION_QUERY).matches ?? false;
  const drawerBusy = doc.body.classList.contains(NAV_DRAWER_OPEN_CLASS) || isDrawerAnimating(doc);
  const kind = resolveNavigationKind(snapshotSegments(from), snapshotSegments(to));

  if (reducedMotion || drawerBusy || kind === 'skip') {
    transition.skipTransition();
    return;
  }

  const token = ++activeTransitionToken;
  const html = doc.documentElement;
  html.setAttribute(KONTI_NAV_ATTRIBUTE, kind);
  transition.finished
    .catch(() => undefined)
    .finally(() => {
      if (token === activeTransitionToken) {
        html.removeAttribute(KONTI_NAV_ATTRIBUTE);
      }
    });
}
