/**
 * Alta (`/app/fleets/new`) y edición (`/app/fleets/:id/edit`) de una flota.
 *
 * Alta correcta → detalle. Edición sin cambios no llama a `update`.
 * `unsavedChangesGuard` confirma el descarte. Recarga usa `beforeunload`.
 *
 * Relacionados: components/fleet-form, services/fleet-actions.service.ts.
 */
import {
  Component,
  computed,
  DestroyRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map, shareReplay } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES, fleetDetailPath } from '../../core/navigation/routes';
import { Customer, Fleet } from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  FLEET_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetFormComponent } from './components/fleet-form/fleet-form';
import { FleetLoadErrorComponent } from './components/fleet-load-error';
import {
  FLEET_DISCARD_CONFIRM,
  FLEET_FORM_PAGE_COPY,
  FLEET_LOAD_ERROR,
  FLEET_NOT_FOUND_LABEL,
  FLEET_NOT_FOUND_TITLE,
  FLEET_SAVE_ERROR,
} from './constants/fleet-form.constants';
import { FleetActionsService } from './services/fleet-actions.service';
import { FleetFormSubmit } from './utils/fleet-form-payload';

@Component({
  selector: 'app-fleet-form-page',
  imports: [
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetFormComponent,
    FleetLoadErrorComponent,
  ],
  templateUrl: './fleet-form.page.html',
  styleUrl: './fleet-form.page.scss',
})
export class FleetFormPage implements UnsavedChangesAware {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(FLEET_REPOSITORY);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly actions = inject(FleetActionsService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly form = viewChild(FleetFormComponent);

  private readonly fleetId = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private leaveAllowed = false;
  private leavePrompt$: Observable<boolean> | null = null;

  readonly editing = this.fleetId !== null;
  readonly copy = this.editing ? FLEET_FORM_PAGE_COPY.edit : FLEET_FORM_PAGE_COPY.create;

  readonly fleet = signal<Fleet | null>(null);
  readonly companies = signal<Customer[]>([]);
  readonly loading = signal(this.editing);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly description = computed(() => {
    if (!this.editing) {
      return FLEET_FORM_PAGE_COPY.create.description;
    }
    const fleet = this.fleet();
    return fleet ? (fleet.customerName ?? null) : null;
  });

  constructor() {
    this.customersRepo
      .list(this.auth.businessId(), { page: 1, pageSize: 100, status: 'ACTIVE' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => this.companies.set(page.items.filter((c) => c.type === 'COMPANY')),
        error: () => this.companies.set([]),
      });
    if (this.fleetId) {
      this.load(this.fleetId);
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  canLeave(): boolean | Observable<boolean> {
    if (!this.hasUnsavedChanges() || !this.auth.user()) {
      return true;
    }
    this.leavePrompt$ ??= this.dialogs.confirm(FLEET_DISCARD_CONFIRM).pipe(
      map((discard) => discard === true),
      finalize(() => (this.leavePrompt$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.leavePrompt$;
  }

  retry(): void {
    if (this.fleetId) {
      this.load(this.fleetId);
    }
  }

  onSubmit(submit: FleetFormSubmit): void {
    if (this.saving()) {
      return;
    }
    const current = this.fleet();
    if (current && !submit.changed) {
      void this.router.navigateByUrl(fleetDetailPath(current.id));
      return;
    }

    this.serverError.set(null);
    this.saving.set(true);
    this.actions
      .save(current, submit)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (saved) => {
          this.leaveAllowed = true;
          void this.router
            .navigateByUrl(fleetDetailPath(saved.id), { replaceUrl: true })
            .then((navigated) => {
              if (!navigated) {
                this.saving.set(false);
              }
            });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.serverError.set(
            err instanceof Error && err.message ? err.message : FLEET_SAVE_ERROR,
          );
        },
      });
  }

  cancel(): void {
    const current = this.fleet();
    void this.router.navigateByUrl(current ? fleetDetailPath(current.id) : APP_ROUTES.fleets);
  }

  private hasUnsavedChanges(): boolean {
    return !this.leaveAllowed && (this.form()?.hasChanges() ?? false);
  }

  private load(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .getById(this.auth.businessId(), id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (fleet) => {
          this.fleet.set(fleet);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.loadError.set(err instanceof Error && err.message ? err.message : FLEET_LOAD_ERROR);
          this.breadcrumbs.setCurrentLabel(FLEET_NOT_FOUND_LABEL);
          this.documentTitle.setTitle(FLEET_NOT_FOUND_TITLE);
          this.loading.set(false);
        },
      });
  }
}
