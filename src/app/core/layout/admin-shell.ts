/**
 * Shell admin: sidenav canónico filtrado por permisos + outlet de features.
 * En viewport <900px el sidenav se comporta como drawer overlay.
 */
import { DOCUMENT } from '@angular/common';
import {
  Component,
  computed,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { NAVIGATION_CONFIG } from '../navigation/navigation.config';
import { NavigationItem } from '../navigation/navigation.types';
import { PermissionService } from '../permissions/permission.service';
import { FleetToastHostComponent } from '../../shared/toast/fleet-toast-host';

const MOBILE_MQ = '(max-width: 900px)';
const SECONDARY_SECTION = 'Próximamente';

@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FleetToastHostComponent],
  templateUrl: './admin-shell.html',
  styleUrl: './admin-shell.scss',
})
export class AdminShell implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  readonly navOpen = signal(false);
  readonly isMobile = signal(false);
  readonly secondaryExpanded = signal(false);

  private mq?: MediaQueryList;
  private navSub?: Subscription;
  private readonly onMqChange = (e: MediaQueryListEvent) => this.applyMobile(e.matches);

  readonly navItems = computed(() =>
    NAVIGATION_CONFIG.filter((item) => this.permissions.hasAny([...item.permissions])),
  );

  readonly primarySections = computed(() =>
    [...new Set(this.navItems().map((n) => n.section))].filter((s) => s !== SECONDARY_SECTION),
  );

  readonly secondaryItems = computed(() =>
    this.navItems().filter((n) => n.section === SECONDARY_SECTION),
  );

  ngOnInit(): void {
    this.mq = window.matchMedia(MOBILE_MQ);
    this.applyMobile(this.mq.matches);
    this.mq.addEventListener('change', this.onMqChange);

    this.navSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => {
        if (this.isMobile()) {
          this.closeNav();
        }
      });
  }

  ngOnDestroy(): void {
    this.mq?.removeEventListener('change', this.onMqChange);
    this.navSub?.unsubscribe();
    this.document.body.classList.remove('nav-drawer-open');
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.navOpen()) {
      this.closeNav();
    }
  }

  itemsFor(section: string): NavigationItem[] {
    return this.navItems().filter((n) => n.section === section);
  }

  toggleNav(): void {
    if (this.navOpen()) {
      this.closeNav();
    } else {
      this.openNav();
    }
  }

  openNav(): void {
    this.navOpen.set(true);
    this.document.body.classList.add('nav-drawer-open');
  }

  closeNav(): void {
    this.navOpen.set(false);
    this.document.body.classList.remove('nav-drawer-open');
  }

  toggleSecondary(): void {
    this.secondaryExpanded.update((v) => !v);
  }

  logout(): void {
    this.auth.logout();
  }

  private applyMobile(mobile: boolean): void {
    this.isMobile.set(mobile);
    if (!mobile) {
      this.closeNav();
    }
  }
}
