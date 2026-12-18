/**
 * Alta y edición de un rol: nombre + matriz Ver / Editar / Eliminar por módulo.
 *
 * El código se genera del nombre en alta y no cambia en edición. ADMIN no
 * puede quitarse ver/editar en Usuarios ni en Roles.
 */
import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map, startWith } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../../core/navigation/breadcrumb.service';
import { APP_ROUTES } from '../../../core/navigation/routes';
import { PermissionService } from '../../../core/permissions/permission.service';
import { Role } from '../../../data-access/models';
import { ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import { ROLE_MODULE_DEFINITIONS, RoleModuleDefinition } from './constants/role-modules';
import {
  applyMatrixToggle,
  codesFromMatrix,
  isAdminLocked,
  matrixFromCodes,
  RoleMatrixState,
  roleCodeFromName,
} from './utils/role-permission-matrix';

const DISCARD = {
  title: '¿Descartar cambios?',
  message: 'Se perderán los permisos y el nombre que aún no guardas.',
  confirmLabel: 'Descartar',
  tone: 'danger' as const,
};

function roleModuleIdToBusinessModule(id: string): string | null {
  if (id === 'dashboard') return null;
  if (id === 'service-catalog') return 'service_catalog';
  if (id === 'users' || id === 'roles') return 'users_roles';
  return id;
}

@Component({
  selector: 'app-role-form-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './role-form.page.html',
  styleUrl: './role-form.page.scss',
})
export class RoleFormPage implements UnsavedChangesAware {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(ROLE_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly toast = inject(FleetToastService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly roleId = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private leavePrompt$: Observable<boolean> | null = null;
  private leaveAllowed = false;
  private originalCodes: readonly string[] = [];
  private savedSnapshot = '';

  readonly editing = this.roleId !== null;
  readonly modules = ROLE_MODULE_DEFINITIONS.filter((item) => {
    const moduleCode = roleModuleIdToBusinessModule(item.id);
    return moduleCode === null || this.permissions.isModuleEnabled(moduleCode);
  });
  readonly sections = [...new Set(this.modules.map((item) => item.section))];

  readonly role = signal<Role | null>(null);
  readonly loading = signal(this.editing);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly matrix = signal<RoleMatrixState>(matrixFromCodes([]));

  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
  });
  private readonly nameValue = toSignal(
    this.form.controls.name.valueChanges.pipe(startWith(this.form.controls.name.value)),
    { initialValue: '' },
  );

  readonly title = computed(() =>
    this.editing ? `Editar ${this.role()?.name ?? 'rol'}` : 'Nuevo rol',
  );
  readonly generatedCode = computed(() =>
    this.editing ? (this.role()?.code ?? '') : roleCodeFromName(this.nameValue()),
  );
  readonly description = computed(() =>
    this.editing
      ? 'Marca Ver para el menú, Editar para alta y cambios, Eliminar para borrar registros.'
      : 'El código se genera a partir del nombre. Luego puedes ajustar la matriz.',
  );

  constructor() {
    if (this.roleId) {
      this.load(this.roleId);
    } else {
      this.savedSnapshot = this.snapshot();
    }
  }

  modulesOf(section: string): RoleModuleDefinition[] {
    return ROLE_MODULE_DEFINITIONS.filter((item) => item.section === section);
  }

  isLocked(module: RoleModuleDefinition): boolean {
    return isAdminLocked(module, this.role()?.code ?? '');
  }

  toggle(
    module: RoleModuleDefinition,
    action: 'view' | 'edit' | 'delete' | string,
    event: Event,
  ): void {
    if (this.isLocked(module) && (action === 'view' || action === 'edit')) {
      (event.target as HTMLInputElement).checked = true;
      return;
    }
    const checked = (event.target as HTMLInputElement).checked;
    this.matrix.update((state) => applyMatrixToggle(state, module, action, checked));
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
    this.leavePrompt$ ??= this.dialogs.confirm(DISCARD).pipe(
      map((discard) => discard === true),
      finalize(() => (this.leavePrompt$ = null)),
    );
    return this.leavePrompt$;
  }

  cancel(): void {
    void this.router.navigateByUrl(APP_ROUTES.roles);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const name = this.form.controls.name.value.trim();
    const description = this.form.controls.description.value.trim();
    const permissionCodes = codesFromMatrix(this.matrix(), this.originalCodes);
    this.saving.set(true);
    this.serverError.set(null);
    const businessId = this.auth.businessId();
    const request$ = this.editing
      ? this.repo.update(businessId, this.roleId!, {
          name,
          description: description || null,
          permissionCodes,
        })
      : this.repo.create(businessId, {
          name,
          code: roleCodeFromName(name),
          description: description || undefined,
          permissionCodes,
        });
    request$.subscribe({
      next: (role) => {
        this.leaveAllowed = true;
        this.permissions.reload(businessId);
        this.toast.success(this.editing ? `Se actualizó ${role.name}.` : `Se creó ${role.name}.`);
        void this.router.navigateByUrl(APP_ROUTES.roles);
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.serverError.set(err.message || 'No se pudo guardar el rol.');
      },
    });
  }

  retry(): void {
    if (this.roleId) {
      this.load(this.roleId);
    }
  }

  private load(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.getById(this.auth.businessId(), id).subscribe({
      next: (role) => {
        this.role.set(role);
        this.originalCodes = role.permissionCodes;
        this.form.setValue({
          name: role.name,
          description: role.description ?? '',
        });
        this.matrix.set(matrixFromCodes(role.permissionCodes));
        this.savedSnapshot = this.snapshot();
        this.breadcrumbs.setCurrentLabel(role.name);
        this.documentTitle.setTitle(`${role.name} · KONTI`);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudo cargar el rol.');
        this.loading.set(false);
      },
    });
  }

  private hasUnsavedChanges(): boolean {
    return !this.leaveAllowed && this.snapshot() !== this.savedSnapshot;
  }

  private snapshot(): string {
    return JSON.stringify({
      name: this.form.controls.name.value.trim(),
      description: this.form.controls.description.value.trim(),
      codes: codesFromMatrix(this.matrix(), this.originalCodes),
    });
  }
}
