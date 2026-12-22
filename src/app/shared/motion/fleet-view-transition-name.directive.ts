/**
 * Shared elements de navegación (KMDS-006).
 *
 * `[fleetViewTransitionName]` asigna `view-transition-name` (y la clase
 * `fleet-shared` para los estilos de `::view-transition-group`) a un elemento
 * que representa la misma entidad en dos rutas, p. ej. la placa en el listado
 * y el título de la hoja de vida.
 *
 * Dos elementos visibles con el mismo nombre abortan la transición, así que
 * el nombre se sanitiza y se reclama en `FleetViewTransitionRegistry`: el
 * último elemento que lo reclama lo conserva y el anterior lo pierde. Se
 * libera al cambiar el input o al destruir el elemento.
 *
 * Fuente: design-system/motion/MOTION-IMPLEMENTATION.md §4
 */
import { Directive, effect, ElementRef, inject, Injectable, input } from '@angular/core';
import { entityTransitionName } from './fleet-entity-preview';

/** Clase de transición común a todos los shared elements. */
export const FLEET_SHARED_TRANSITION_CLASS = 'fleet-shared';

const RESERVED_IDENTS = new Set([
  'none',
  'auto',
  'match-element',
  'root',
  'initial',
  'inherit',
  'unset',
]);

/**
 * Convierte un valor libre (p. ej. `vehicle-<uuid>`) en un `<custom-ident>`
 * válido: solo `[A-Za-z0-9_-]`, sin empezar por dígito ni ser palabra reservada.
 */
export function sanitizeViewTransitionName(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return null;
  }
  const ident = trimmed.replace(/[^A-Za-z0-9_-]/g, '-');
  if (/^(\d|-\d|--)/.test(ident) || RESERVED_IDENTS.has(ident.toLowerCase())) {
    return `vt-${ident}`;
  }
  return ident;
}

/** Nombre canónico del shared element de un vehículo (listado ↔ hoja de vida). */
export function vehicleTransitionName(vehicleId: string): string {
  return entityTransitionName('vehicle', vehicleId);
}

interface TransitionNameOwner {
  element: Element;
  detach: () => void;
}

/**
 * Un nombre de transición por elemento a la vez: el último en reclamarlo lo
 * obtiene y el anterior lo pierde. Así el resultado no depende del orden en
 * que el router destruye la vista saliente y crea la entrante.
 */
@Injectable({ providedIn: 'root' })
export class FleetViewTransitionRegistry {
  private readonly owners = new Map<string, TransitionNameOwner>();

  claim(name: string, element: Element, detach: () => void): void {
    const previous = this.owners.get(name);
    if (previous && previous.element !== element) {
      previous.detach();
    }
    this.owners.set(name, { element, detach });
  }

  release(name: string, element: Element): void {
    if (this.owners.get(name)?.element === element) {
      this.owners.delete(name);
    }
  }

  ownerOf(name: string): Element | undefined {
    return this.owners.get(name)?.element;
  }
}

@Directive({
  selector: '[fleetViewTransitionName]',
})
export class FleetViewTransitionNameDirective {
  readonly fleetViewTransitionName = input<string | null | undefined>(null);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly registry = inject(FleetViewTransitionRegistry);

  constructor() {
    effect((onCleanup) => {
      const name = sanitizeViewTransitionName(this.fleetViewTransitionName());
      if (!name) {
        return;
      }
      const style = this.element.style;
      const detach = () => {
        style.removeProperty('view-transition-name');
        style.removeProperty('view-transition-class');
      };
      this.registry.claim(name, this.element, detach);
      style.setProperty('view-transition-name', name);
      style.setProperty('view-transition-class', FLEET_SHARED_TRANSITION_CLASS);
      onCleanup(() => {
        if (this.registry.ownerOf(name) === this.element) {
          detach();
        }
        this.registry.release(name, this.element);
      });
    });
  }
}
