/**
 * Rastro de navegación (breadcrumbs) de la ruta activa.
 *
 * Lee `data.breadcrumbs` de la ruta más profunda tras cada `NavigationEnd`,
 * antepone "Inicio" y resuelve cada enlace desde `route` explícita o desde
 * `NAVIGATION_CONFIG` (filtrando por permisos). Un paso sin URL se pinta como
 * texto. El último paso es la página actual y nunca es enlace.
 *
 * Las páginas de detalle llaman a `setCurrentLabel` con el nombre del
 * registro cuando lo cargan. La etiqueta se limpia en `NavigationStart`
 * (antes de crear la página siguiente), así que una carga síncrona durante la
 * activación no se pierde.
 *
 * Relacionados: breadcrumbs.ts, shared/breadcrumbs/fleet-breadcrumbs.ts,
 * layout/admin-shell.html.
 */
import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { PermissionService } from '../permissions/permission.service';
import { BREADCRUMB_DATA_KEY, BreadcrumbDef, HOME_CRUMB } from './breadcrumbs';
import { NAVIGATION_CONFIG } from './navigation.config';
import { PLATFORM_NAVIGATION_CONFIG } from './platform-navigation.config';

export interface FleetBreadcrumb {
  readonly label: string;
  /** Ruta del enlace; `null` = texto (página actual o sin permiso). */
  readonly url: string | null;
}

@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);

  private readonly trail = signal<readonly BreadcrumbDef[]>([]);
  private readonly currentLabel = signal<string | null>(null);

  /** Rastro completo; vacío en Inicio (no hay nada por encima). */
  readonly items = computed<FleetBreadcrumb[]>(() => {
    const defs = this.trail();
    if (!defs.length) {
      return [];
    }
    const steps = [HOME_CRUMB, ...defs];
    const override = this.currentLabel();
    return steps.map((def, index) => {
      const isCurrent = index === steps.length - 1;
      return {
        label: isCurrent && override ? override : def.label,
        url: isCurrent ? null : this.resolveUrl(def),
      };
    });
  });

  constructor() {
    this.trail.set(this.readTrail());
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.currentLabel.set(null);
      } else if (event instanceof NavigationEnd) {
        this.trail.set(this.readTrail());
      }
    });
  }

  /** Sustituye la etiqueta genérica de la página actual (p. ej. el nombre del cliente). */
  setCurrentLabel(label: string | null): void {
    this.currentLabel.set(label?.trim() || null);
  }

  private readTrail(): readonly BreadcrumbDef[] {
    let snapshot = this.router.routerState.snapshot.root;
    let defs: readonly BreadcrumbDef[] = [];
    while (snapshot) {
      const declared = snapshot.data[BREADCRUMB_DATA_KEY] as readonly BreadcrumbDef[] | undefined;
      if (declared) {
        defs = declared;
      }
      if (!snapshot.firstChild) {
        break;
      }
      snapshot = snapshot.firstChild;
    }
    return defs;
  }

  private resolveUrl(def: BreadcrumbDef): string | null {
    if (def.route) {
      return def.route;
    }
    if (!def.navId) {
      return null;
    }
    const item =
      NAVIGATION_CONFIG.find((nav) => nav.id === def.navId) ??
      PLATFORM_NAVIGATION_CONFIG.find((nav) => nav.id === def.navId);
    return item && this.permissions.hasAny([...item.permissions]) ? item.route : null;
  }
}
