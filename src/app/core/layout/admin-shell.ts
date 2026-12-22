/**
 * Shell admin autenticado: sidebar con la navegación filtrada por permisos,
 * topbar con la identidad del usuario y el outlet de las features.
 *
 * La navegación sale de `NAVIGATION_CONFIG` (taller) o
 * `PLATFORM_NAVIGATION_CONFIG` (SUPER_ADMIN sin tenant), filtrada por
 * `PermissionService`: lista principal agrupada en secciones con encabezado
 * y grupo plegable "Próximamente", que se despliega solo cuando la ruta activa
 * pertenece a él.
 *
 * En escritorio el sidebar tiene dos estados explícitos (`sidebarState`:
 * expandido/colapsado) y solo los cambia el `mat-icon-button` de la cabecera
 * del sidebar (preferencia en `localStorage`). Los enlaces no tienen ningún
 * manejador sobre ese estado y no hay hover que expanda: en el rail siguen
 * navegando directamente, con `aria-label` y `matTooltip` no interactivo. En
 * móvil no hay rail: el control es el botón de menú del topbar que abre el
 * drawer modal, independiente del de escritorio.
 *
 * Topbar (de izquierda a derecha): toggle del drawer (solo móvil) · campana
 * de notificaciones (solo con `NavNotifications`; enlaza al módulo existente,
 * sin contador porque no hay datos reales) · botón de usuario con
 * `MatMenuTrigger` (avatar, nombre, rol y chevron). El menú muestra la
 * identidad con correo, accesos a cuenta (perfil, seguridad, notificaciones)
 * y "Cerrar sesión" (logout real).
 *
 * Los breadcrumbs (`BreadcrumbService`, declarados en `data.breadcrumbs` de
 * cada ruta) se pintan una sola vez aquí, al inicio de `main` y antes del
 * título de cada página, alineados con el contenido. El topbar reserva el
 * lugar de búsqueda global y notificaciones, que no se renderizan hasta tener
 * contrato (APP_SHELL_SPEC.md → "Capacidades futuras").
 *
 * En escritorio el sidebar y el topbar quedan fijos (sticky) mientras el
 * contenido se desplaza. Por debajo de `MOBILE_MQ` el sidebar actúa como
 * drawer modal: cerrado queda `inert` (ningún enlace oculto recibe foco);
 * abierto atrapa el foco con `@angular/cdk/a11y`, enfoca el primer ítem y,
 * al cerrarse, devuelve el foco al toggle (Escape/backdrop) o a
 * `#main-content` (tras navegar).
 *
 * El umbral de 900 px se mantiene hasta resolver D5-b y debe coincidir con
 * el `@media` de `admin-shell.scss`.
 *
 * Relacionados: design-system/screens/app-shell/APP_SHELL_SPEC.md,
 * core/navigation/navigation.config.ts.
 */
import { FocusTrap, FocusTrapFactory } from '@angular/cdk/a11y';
import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  Injector,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import {
  MAT_TOOLTIP_DEFAULT_OPTIONS,
  MatTooltipDefaultOptions,
  MatTooltipModule,
} from '@angular/material/tooltip';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { BrandThemeService } from '../branding/brand-theme.service';
import { ROLE_LABEL_SEPARATOR, ROLE_LABELS } from '../auth/role-labels.constants';
import { BreadcrumbService } from '../navigation/breadcrumb.service';
import { NAVIGATION_CONFIG, NAVIGATION_SECTIONS } from '../navigation/navigation.config';
import {
  PLATFORM_NAVIGATION_CONFIG,
  PLATFORM_NAVIGATION_SECTIONS,
} from '../navigation/platform-navigation.config';
import { APP_ROUTES } from '../navigation/routes';
import { PermissionService } from '../permissions/permission.service';
import { FleetPermission } from '../permissions/permissions';
import { FleetBreadcrumbsComponent } from '../../shared/breadcrumbs/fleet-breadcrumbs';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetUserIdentityComponent } from '../../shared/user-identity/fleet-user-identity';

const MOBILE_MQ = '(max-width: 900px)';
const NAV_BODY_CLASS = 'nav-drawer-open';
const FIRST_NAV_LINK_SELECTOR = '.sidebar-nav a[href]';
const SIDEBAR_STATE_KEY = 'konti.sidebarState';

/** Destino del foco al cerrar el drawer. */
type DrawerFocusTarget = 'toggle' | 'main' | 'none';

/** Estados del sidebar de escritorio. */
type SidebarState = 'expanded' | 'collapsed';

@Component({
  selector: 'app-admin-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    FleetBreadcrumbsComponent,
    FleetUserIdentityComponent,
  ],
  templateUrl: './admin-shell.html',
  styleUrl: './admin-shell.scss',
  // Tooltips no interactivos: nunca retienen el puntero ni tapan el ítem vecino del rail.
  viewProviders: [
    {
      provide: MAT_TOOLTIP_DEFAULT_OPTIONS,
      useValue: {
        disableTooltipInteractivity: true,
        showDelay: 300,
        hideDelay: 0,
        touchendHideDelay: 0,
      } satisfies MatTooltipDefaultOptions,
    },
  ],
})
export class AdminShell implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  readonly breadcrumbs = inject(BreadcrumbService);
  /** Marca blanca activa (`null` = KONTI) para la cabecera del sidebar. */
  readonly brand = inject(BrandThemeService).identity;
  private readonly permissions = inject(PermissionService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly focusTrapFactory = inject(FocusTrapFactory);

  private readonly sidebar = viewChild.required<ElementRef<HTMLElement>>('sidebar');
  private readonly menuToggle = viewChild('menuToggle', { read: ElementRef });
  private readonly mainContent = viewChild.required<ElementRef<HTMLElement>>('mainContent');

  readonly navOpen = signal(false);
  readonly isMobile = signal(false);
  readonly secondaryExpanded = signal(false);
  /**
   * Estado explícito del sidebar de escritorio. Solo `toggleSidebar()` lo
   * cambia: navegar, enfocar o pasar el ratón por la nav nunca lo modifica.
   */
  readonly sidebarState = signal<SidebarState>(this.readSidebarPreference());
  /** Rail efectivo: en móvil manda el drawer y el sidebar siempre va expandido. */
  readonly railCollapsed = computed(() => this.sidebarState() === 'collapsed' && !this.isMobile());

  readonly userEmail = computed(() => this.auth.user()?.email ?? '');
  readonly notificationsRoute = APP_ROUTES.notifications;
  readonly accountProfileRoute = APP_ROUTES.accountProfile;
  readonly accountSecurityRoute = APP_ROUTES.accountSecurity;
  readonly accountNotificationsRoute = APP_ROUTES.accountNotifications;
  /** La campana solo aparece si el rol puede entrar al módulo de notificaciones. */
  readonly canSeeNotifications = computed(() =>
    this.permissions.hasAny([FleetPermission.NavNotifications]),
  );

  /** Drawer visible como diálogo modal (solo en modo móvil). */
  readonly drawerOpen = computed(() => this.isMobile() && this.navOpen());
  /** Drawer fuera de pantalla: el `aside` debe quedar `inert` y oculto a AT. */
  readonly drawerHidden = computed(() => this.isMobile() && !this.navOpen());

  private mq?: MediaQueryList;
  private navSub?: Subscription;
  private focusTrap?: FocusTrap;
  private readonly onMqChange = (e: MediaQueryListEvent) => this.applyMobile(e.matches);

  private readonly isPlatformConsole = computed(
    () => this.auth.user()?.platformRole === 'SUPER_ADMIN' && !this.auth.businessId(),
  );

  readonly navItems = computed(() => {
    const source = this.isPlatformConsole() ? PLATFORM_NAVIGATION_CONFIG : NAVIGATION_CONFIG;
    return source.filter((item) => this.permissions.hasAny([...item.permissions]));
  });

  readonly primaryItems = computed(() => this.navItems().filter((n) => n.group === 'primary'));

  /** Secciones con encabezado; se omiten las que no tienen ítems permitidos. */
  readonly primarySections = computed(() => {
    const sections = this.isPlatformConsole() ? PLATFORM_NAVIGATION_SECTIONS : NAVIGATION_SECTIONS;
    return sections
      .map((section) => ({
        ...section,
        items: this.primaryItems().filter((item) => item.section === section.id),
      }))
      .filter((section) => section.items.length > 0);
  });

  /**
   * Módulos próximos ("Próximamente"): visibles solo para `SUPER_ADMIN` para no
   * exponer placeholders internos a los clientes del taller.
   */
  readonly secondaryItems = computed(() =>
    this.auth.user()?.platformRole === 'SUPER_ADMIN'
      ? this.navItems().filter((n) => n.group === 'upcoming')
      : [],
  );

  readonly roleLabel = computed(() =>
    (this.auth.user()?.roleCodes ?? [])
      .map((code) =>
        Object.hasOwn(ROLE_LABELS, code) ? ROLE_LABELS[code as keyof typeof ROLE_LABELS] : code,
      )
      .join(ROLE_LABEL_SEPARATOR),
  );

  ngOnInit(): void {
    this.mq = window.matchMedia(MOBILE_MQ);
    this.applyMobile(this.mq.matches);
    this.mq.addEventListener('change', this.onMqChange);

    this.expandSecondaryIfActive(this.router.url);
    this.navSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((event) => {
        this.expandSecondaryIfActive(event.urlAfterRedirects);
        if (this.drawerOpen()) {
          this.closeNav('main');
        }
      });
  }

  ngOnDestroy(): void {
    this.mq?.removeEventListener('change', this.onMqChange);
    this.navSub?.unsubscribe();
    this.focusTrap?.destroy();
    this.document.body.classList.remove(NAV_BODY_CLASS);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.drawerOpen()) {
      this.closeNav('toggle');
    }
  }

  toggleNav(): void {
    if (this.navOpen()) {
      this.closeNav('toggle');
    } else {
      this.openNav();
    }
  }

  openNav(): void {
    this.navOpen.set(true);
    this.document.body.classList.add(NAV_BODY_CLASS);
    this.ensureFocusTrap().enabled = true;
    // `inert` se retira en el siguiente render; antes no se puede enfocar.
    afterNextRender(
      () => {
        const firstLink =
          this.sidebar().nativeElement.querySelector<HTMLElement>(FIRST_NAV_LINK_SELECTOR);
        if (firstLink) {
          firstLink.focus();
        } else {
          this.focusTrap?.focusFirstTabbableElement();
        }
      },
      { injector: this.injector },
    );
  }

  closeNav(focusTarget: DrawerFocusTarget = 'none'): void {
    this.navOpen.set(false);
    this.document.body.classList.remove(NAV_BODY_CLASS);
    if (this.focusTrap) {
      this.focusTrap.enabled = false;
    }
    if (focusTarget === 'none') {
      return;
    }
    afterNextRender(
      () => {
        const target =
          focusTarget === 'toggle'
            ? this.menuToggle()?.nativeElement
            : this.mainContent().nativeElement;
        target?.focus();
      },
      { injector: this.injector },
    );
  }

  /**
   * En el drawer, elegir la página actual no dispara `NavigationEnd` (misma
   * URL): se cierra aquí para que cualquier enlace cierre el menú.
   */
  onNavItemClick(): void {
    if (this.drawerOpen()) {
      this.closeNav('main');
    }
  }

  toggleSecondary(): void {
    this.secondaryExpanded.update((v) => !v);
  }

  /** Control de escritorio: contrae/expande dentro del layout (no toca el drawer). */
  toggleSidebar(): void {
    const next: SidebarState = this.sidebarState() === 'collapsed' ? 'expanded' : 'collapsed';
    this.sidebarState.set(next);
    try {
      localStorage.setItem(SIDEBAR_STATE_KEY, next);
    } catch {
      // Sin almacenamiento (modo privado): la preferencia dura la sesión.
    }
  }

  logout(): void {
    this.dialogs
      .confirm({
        title: '¿Cerrar sesión?',
        message: 'Tendrás que iniciar sesión de nuevo para acceder a tu cuenta.',
        confirmLabel: 'Cerrar sesión',
        tone: 'warning',
      })
      .subscribe((ok) => {
        if (ok === true) {
          this.auth.logout();
        }
      });
  }

  readonly otherBusinesses = computed(() => {
    const current = this.auth.businessId();
    return this.auth.availableBusinesses().filter((item) => item.id !== current);
  });

  switchBusiness(businessId: string): void {
    this.auth.switchBusiness(businessId).subscribe({
      next: () => void this.router.navigateByUrl(APP_ROUTES.dashboard),
    });
  }

  /**
   * Con la ruta activa dentro de "Próximamente" el grupo se despliega para que
   * el ítem activo quede visible; el usuario puede volver a plegarlo.
   */
  private expandSecondaryIfActive(url: string): void {
    const path = url.split(/[?#;]/, 1)[0];
    const inSecondary = this.secondaryItems().some(
      (item) => path === item.route || path.startsWith(`${item.route}/`),
    );
    if (inSecondary) {
      this.secondaryExpanded.set(true);
    }
  }

  private readSidebarPreference(): SidebarState {
    try {
      return localStorage.getItem(SIDEBAR_STATE_KEY) === 'collapsed' ? 'collapsed' : 'expanded';
    } catch {
      return 'expanded';
    }
  }

  private ensureFocusTrap(): FocusTrap {
    this.focusTrap ??= this.focusTrapFactory.create(this.sidebar().nativeElement);
    return this.focusTrap;
  }

  private applyMobile(mobile: boolean): void {
    this.isMobile.set(mobile);
    if (!mobile) {
      this.closeNav();
    }
  }
}
