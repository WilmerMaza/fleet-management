/**
 * Vista previa de una entidad que viaja en el estado de navegación (KMDS-006).
 *
 * El listado ya conoce el título de la fila: lo envía como `state` del router
 * para que el detalle pinte su encabezado mientras carga por HTTP. Así el H1
 * existe cuando el router captura la vista nueva y el enlace del listado morfa
 * hacia él (shared element) en lugar de degradarse a un fundido.
 *
 * Es solo presentación: no sustituye ni cachea datos del repositorio. Sin
 * estado (URL directa), con otra entidad o con un id distinto se ignora.
 *
 * Relacionados: fleet-view-transition-name.directive.ts, fleet-table
 * (`linkState` / `viewTransitionName`), fleet-page-header
 * (`titleTransitionName`), design-system/motion/MOTION-IMPLEMENTATION.md §4.
 */
import { Location } from '@angular/common';
import { inject } from '@angular/core';
import { Router } from '@angular/router';

/** Entidades con listado → detalle. El valor forma la clave y el nombre. */
export type FleetEntityKind =
  'vehicle' | 'customer' | 'fleet' | 'order' | 'sale' | 'product' | 'loyaltyProgram' | 'business';

export interface FleetEntityPreview {
  id: string;
  title: string;
}

/** Clave del `state` de navegación: `vehiclePreview`, `customerPreview`, … */
export function entityPreviewStateKey(kind: FleetEntityKind): string {
  return `${kind}Preview`;
}

/** Nombre del shared element compartido por el enlace y el H1 del detalle. */
export function entityTransitionName(kind: FleetEntityKind, id: string): string {
  return `${kind}-${id}`;
}

export function entityPreviewState(
  kind: FleetEntityKind,
  id: string,
  title: string,
): Record<string, unknown> {
  const preview: FleetEntityPreview = { id, title };
  return { [entityPreviewStateKey(kind)]: preview };
}

export function readEntityPreview(
  state: unknown,
  kind: FleetEntityKind,
  id: string | null,
): FleetEntityPreview | null {
  if (!id || !state || typeof state !== 'object') {
    return null;
  }
  const candidate = (state as Record<string, unknown>)[entityPreviewStateKey(kind)];
  if (!candidate || typeof candidate !== 'object') {
    return null;
  }
  const { id: previewId, title } = candidate as Partial<FleetEntityPreview>;
  return previewId === id && typeof title === 'string' && title ? { id, title } : null;
}

/**
 * Lee el preview de la navegación en curso (o del historial al recargar).
 * Requiere contexto de inyección: llamarlo al inicializar un campo.
 */
export function injectEntityPreview(
  kind: FleetEntityKind,
  id: string | null,
): FleetEntityPreview | null {
  const state = inject(Router).currentNavigation()?.extras.state ?? inject(Location).getState();
  return readEntityPreview(state, kind, id);
}
