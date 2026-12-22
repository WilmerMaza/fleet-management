/**
 * Detalle de un programa de fidelización con pestañas (sin modal).
 *
 * Resumen · Reglas · Recompensa · Diseño · Publicación. La pestaña activa
 * vive en `?tab=` para poder enlazarla (alta → Diseño, `/edit` → Reglas).
 * Las pestañas visitadas se conservan montadas (`hidden`) para no perder
 * cambios al moverse entre ellas; `canLeave` revisa todas.
 *
 * Publicar es un flujo explícito y único (lo piden Diseño y Publicación):
 * confirmación con impacto → publicar revisión → sincronizar pendientes →
 * diálogo de resultado. Los errores quedan en línea.
 *
 * El H1 es shared element con el nombre del listado (KMDS-006).
 *
 * Relacionados: services/loyalty-program-detail.store.ts, components/*.
 */
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { Observable, filter, finalize, map, of, shareReplay, switchMap, tap } from 'rxjs';
import { UnsavedChangesAware } from '../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { LoyaltyProgramStatus } from '../../data-access/models';
import { tablistKeyTarget } from '../../shared/a11y/tablist-keyboard';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  entityTransitionName,
  injectEntityPreview,
} from '../../shared/motion/fleet-entity-preview';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { LoyaltyProgramDesignComponent } from './components/loyalty-program-design/loyalty-program-design';
import { LoyaltyProgramOverviewComponent } from './components/loyalty-program-overview/loyalty-program-overview';
import { LoyaltyProgramPublicationComponent } from './components/loyalty-program-publication/loyalty-program-publication';
import { LoyaltyProgramRulesComponent } from './components/loyalty-program-rules/loyalty-program-rules';
import { openPublishChangesDialog } from './components/publish-changes-dialog/publish-changes-dialog';
import {
  LOYALTY_DETAIL_TABS,
  LOYALTY_PAGE_COPY,
  LOYALTY_STATUS_LABEL,
  LOYALTY_STATUS_TONE,
  LoyaltyDetailTab,
} from './constants/loyalty-form.constants';
import {
  LoyaltyProgramDetailStore,
  LoyaltyPublishOutcome,
} from './services/loyalty-program-detail.store';

const STATUS_ACTIONS: readonly {
  to: LoyaltyProgramStatus;
  label: string;
  icon: string;
  from: readonly LoyaltyProgramStatus[];
  danger?: boolean;
}[] = [
  {
    to: 'ACTIVE',
    label: 'Activar programa',
    icon: 'play_circle',
    from: ['DRAFT', 'PAUSED', 'ARCHIVED'],
  },
  { to: 'PAUSED', label: 'Pausar programa', icon: 'pause_circle', from: ['ACTIVE'] },
  {
    to: 'ARCHIVED',
    label: 'Archivar programa',
    icon: 'archive',
    from: ['DRAFT', 'ACTIVE', 'PAUSED'],
    danger: true,
  },
];

function isTab(value: string | null): value is LoyaltyDetailTab {
  return LOYALTY_DETAIL_TABS.some((tab) => tab.id === value);
}

/** En móvil la barra de pestañas se desplaza en horizontal; solo mueve esa barra, no la página. */
function revealTabHorizontally(tab: LoyaltyDetailTab): void {
  const button = document.getElementById(`loyalty-tab-${tab}`);
  const bar = button?.parentElement;
  if (!button || !bar || bar.scrollWidth <= bar.clientWidth) {
    return;
  }
  const start = button.offsetLeft - bar.offsetLeft;
  const end = start + button.offsetWidth;
  if (start < bar.scrollLeft) {
    bar.scrollLeft = start;
  } else if (end > bar.scrollLeft + bar.clientWidth) {
    bar.scrollLeft = end - bar.clientWidth;
  }
}

function revealElement(el: HTMLElement): void {
  el.focus({ preventScroll: true });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
}

@Component({
  selector: 'app-loyalty-program-detail-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    FleetPageHeaderComponent,
    FleetBadgeComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    LoyaltyProgramOverviewComponent,
    LoyaltyProgramRulesComponent,
    LoyaltyProgramDesignComponent,
    LoyaltyProgramPublicationComponent,
  ],
  templateUrl: './loyalty-program-detail.page.html',
  styleUrl: './loyalty-program-detail.page.scss',
  providers: [LoyaltyProgramDetailStore],
})
export class LoyaltyProgramDetailPage implements OnInit, UnsavedChangesAware {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly dialogs = inject(FleetDialogService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly permissions = inject(PermissionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  readonly store = inject(LoyaltyProgramDetailStore);

  private readonly programId = this.route.snapshot.paramMap.get('id') ?? '';
  /** Encabezado provisional enviado por el listado; solo mientras carga (KMDS-006). */
  readonly preview = signal(injectEntityPreview('loyaltyProgram', this.programId));
  readonly transitionName = (id: string) => entityTransitionName('loyaltyProgram', id);
  private leavePrompt$: Observable<boolean> | null = null;

  readonly copy = LOYALTY_PAGE_COPY;
  readonly tabs = LOYALTY_DETAIL_TABS;
  readonly statusLabel = LOYALTY_STATUS_LABEL;
  readonly statusTone = LOYALTY_STATUS_TONE;
  readonly listPath = APP_ROUTES.loyalty;
  readonly deskPath = APP_ROUTES.loyaltyDesk;
  readonly canWrite = computed(() => this.permissions.can(FleetPermission.LoyaltyWrite));

  readonly activeTab = signal<LoyaltyDetailTab>('overview');
  readonly visited = signal<ReadonlySet<LoyaltyDetailTab>>(new Set(['overview']));
  readonly statusBusy = signal(false);
  readonly pageError = signal<string | null>(null);

  readonly statusActions = computed(() => {
    const status = this.store.program()?.status;
    return status ? STATUS_ACTIONS.filter((action) => action.from.includes(status)) : [];
  });

  private readonly rulesTab = viewChild<LoyaltyProgramRulesComponent>('rulesTab');
  private readonly rewardTab = viewChild<LoyaltyProgramRulesComponent>('rewardTab');
  private readonly designTab = viewChild(LoyaltyProgramDesignComponent);
  private readonly pageAlert = viewChild<ElementRef<HTMLElement>>('pageAlert');

  constructor() {
    effect(() => this.applyProgramName(this.store.program()?.name));
    // Publicar se dispara desde la barra inferior: en el teléfono la alerta
    // queda fuera de la vista y la acción parece no haber respondido.
    effect(() => {
      const el = this.pageAlert()?.nativeElement;
      if (el && this.pageError()) {
        revealElement(el);
      }
    });
    effect(() => {
      const tab = this.activeTab();
      if (this.store.program()) {
        afterNextRender(() => revealTabHorizontally(tab), { injector: this.injector });
      }
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const tab = params.get('tab');
      this.showTab(isTab(tab) ? tab : 'overview');
    });
    // Cada cambio de `?tab=` es una navegación: el breadcrumb y el TitleStrategy restauran
    // la etiqueta genérica, y el TitleStrategy escribe justo después de emitir NavigationEnd.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => queueMicrotask(() => this.applyProgramName(this.store.program()?.name)));
    this.load();
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  canLeave(): boolean | Observable<boolean> {
    if (!this.hasUnsavedChanges()) {
      return true;
    }
    if (!this.leavePrompt$) {
      this.leavePrompt$ = this.dialogs
        .confirm({
          title: this.copy.discard.title,
          message: 'Hay cambios sin guardar en este programa. Si sales se pierden.',
          confirmLabel: this.copy.discard.confirmLabel,
          cancelLabel: this.copy.discard.cancelLabel,
          tone: 'danger',
        })
        .pipe(
          map((ok) => !!ok),
          shareReplay(1),
        );
      this.leavePrompt$.subscribe({
        complete: () => {
          this.leavePrompt$ = null;
        },
      });
    }
    return this.leavePrompt$;
  }

  load(): void {
    this.store
      .load(this.programId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }

  private applyProgramName(name: string | undefined): void {
    if (!name) {
      return;
    }
    this.breadcrumbs.setCurrentLabel(name);
    this.documentTitle.setTitle(`${name} · Fidelización · KONTI`);
  }

  selectTab(tab: LoyaltyDetailTab): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: tab === 'overview' ? null : tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  onTabKeydown(event: KeyboardEvent, index: number): void {
    const target = tablistKeyTarget(event.key, index, this.tabs.length);
    if (target === null) {
      return;
    }
    event.preventDefault();
    const next = this.tabs[target];
    this.selectTab(next.id);
    queueMicrotask(() => document.getElementById(`loyalty-tab-${next.id}`)?.focus());
  }

  isVisited(tab: LoyaltyDetailTab): boolean {
    return this.visited().has(tab);
  }

  changeStatus(action: (typeof STATUS_ACTIONS)[number]): void {
    const program = this.store.program();
    if (!program || this.statusBusy()) {
      return;
    }
    const label = this.statusLabel[action.to];
    this.dialogs
      .confirm({
        title: `¿${action.label}?`,
        message:
          action.to === 'ARCHIVED'
            ? `“${program.name}” dejará de aceptar afiliaciones y visitas. Las tarjetas emitidas y su historial se conservan.`
            : `“${program.name}” pasará a estado ${label}.`,
        confirmLabel: action.danger ? 'Archivar' : 'Confirmar',
        cancelLabel: 'Cancelar',
        tone: action.danger ? 'danger' : 'primary',
      })
      .pipe(
        filter((ok) => !!ok),
        switchMap(() => {
          this.statusBusy.set(true);
          this.pageError.set(null);
          return this.store.changeStatus(action.to);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.statusBusy.set(false),
        error: (err: Error) => {
          this.statusBusy.set(false);
          this.pageError.set(err.message || 'No se pudo cambiar el estado del programa.');
        },
      });
  }

  /** Flujo único de publicación (Diseño y Publicación). */
  publish(): void {
    const program = this.store.program();
    const design = this.store.design();
    if (!program || !design || this.store.publishBusy()) {
      return;
    }
    this.pageError.set(null);
    this.store.preparingPublish.set(true);
    const publication$ = this.store.publication()
      ? of(this.store.publication())
      : this.store.fetchPublication();
    publication$
      .pipe(
        switchMap((publication) =>
          openPublishChangesDialog(this.dialog, {
            programName: program.name,
            publication: publication ?? null,
          }),
        ),
        tap(() => this.store.preparingPublish.set(false)),
        filter((ok) => !!ok),
        switchMap(() => this.store.publish(design.revision)),
        finalize(() => this.store.preparingPublish.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (outcome) => this.showPublishResult(outcome),
        error: (err: Error) => {
          this.pageError.set(err.message || 'No se pudo publicar el diseño.');
          this.store.refreshPublication();
        },
      });
  }

  private showPublishResult(outcome: LoyaltyPublishOutcome): void {
    let message = 'Las próximas tarjetas que emitas usarán este diseño.';
    if (outcome.affectedPasses > 0) {
      message = `${outcome.synced} de ${outcome.affectedPasses} tarjetas en Wallet quedaron actualizadas.`;
      if (outcome.failed > 0) {
        message += ` ${outcome.failed} con error: puedes reintentarlas en Publicación.`;
      }
      if (outcome.remaining > 0) {
        message += ` ${outcome.remaining} siguen pendientes: continúa desde Publicación.`;
      }
    }
    this.dialogs
      .result({
        title: 'Diseño publicado',
        message,
        tone: outcome.failed > 0 ? 'info' : 'success',
        confirmLabel: outcome.failed > 0 || outcome.remaining > 0 ? 'Ver publicación' : 'Entendido',
      })
      .subscribe(() => {
        if (outcome.failed > 0 || outcome.remaining > 0) {
          this.selectTab('publication');
        }
      });
  }

  private showTab(tab: LoyaltyDetailTab): void {
    this.activeTab.set(tab);
    this.visited.update((set) => (set.has(tab) ? set : new Set([...set, tab])));
  }

  private hasUnsavedChanges(): boolean {
    return Boolean(
      this.rulesTab()?.hasUnsavedChanges() ||
      this.rewardTab()?.hasUnsavedChanges() ||
      this.designTab()?.hasUnsavedChanges(),
    );
  }
}
