/**
 * Alta y edición de un rol: datos + matriz Ver / Editar por módulo.
 *
 * El código se genera del nombre en alta (mismo patrón que valida el API) y no
 * cambia en edición. ADMIN conserva siempre ver/editar en Usuarios, Roles y
 * Marca. Un rol debe dar acceso al menos a un módulo.
 *
 * Feedback: error del API en línea (con foco), diálogo de resultado al guardar
 * y guardia de cambios sin guardar. El payload sale de `role-form-payload`.
 */
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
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
import { normalizeRequiredText } from '../../../shared/forms/fleet-form-normalize';
import { requiredTrimmed } from '../../../shared/forms/fleet-form-validators';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { ROLE_MODULE_DEFINITIONS, RoleModuleDefinition } from './constants/role-modules';
import {
  buildRoleFieldsPayload,
  hasRoleFormChanges,
  ROLE_DESCRIPTION_MAX_LENGTH,
  ROLE_FORM_INITIAL_VALUE,
  ROLE_NAME_MAX_LENGTH,
  RoleFieldsPayload,
} from './utils/role-form-payload';
import {
  applyMatrixToggle,
  grantedModuleCount,
  isAdminLocked,
  matrixFromCodes,
  ROLE_CODE_PATTERN,
  RoleMatrixState,
  roleCodeFromName,
} from './utils/role-permission-matrix';

const DISCARD = {
  title: '¿Descartar cambios?',
  message: 'Se perderán los permisos y el nombre que aún no guardas.',
  confirmLabel: 'Descartar',
  tone: 'danger' as const,
};

/** En alta, el nombre debe producir un código que el API acepte. */
function roleNameYieldsCode(control: AbstractControl): ValidationErrors | null {
  const name = normalizeRequiredText(String(control.value ?? ''));
  if (!name) {
    return null;
  }
  return ROLE_CODE_PATTERN.test(roleCodeFromName(name)) ? null : { roleCode: true };
}

@Component({
  selector: 'app-role-form-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './role-form.page.html',
  styleUrls: ['../../../shared/forms/fleet-form-card.scss', './role-form.page.scss'],
})
export class RoleFormPage implements UnsavedChangesAware {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(ROLE_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly injector = inject(Injector);
  private readonly roleId = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private readonly serverAlert = viewChild<ElementRef<HTMLElement>>('serverAlert');
  private leavePrompt$: Observable<boolean> | null = null;
  private leaveAllowed = false;
  private originalCodes: readonly string[] = [];

  readonly editing = this.roleId !== null;
  readonly nameMaxLength = ROLE_NAME_MAX_LENGTH;
  readonly descriptionMaxLength = ROLE_DESCRIPTION_MAX_LENGTH;
  readonly modules = ROLE_MODULE_DEFINITIONS.filter((item) =>
    this.permissions.isModuleEnabled(item.businessModule),
  );
  readonly sections = [...new Set(this.modules.map((item) => item.section))];

  readonly role = signal<Role | null>(null);
  readonly loading = signal(this.editing);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly matrixTouched = signal(false);
  readonly matrix = signal<RoleMatrixState>(matrixFromCodes([]));
  private readonly saved = signal<RoleFieldsPayload | null>(null);

  readonly form = new FormGroup({
    name: new FormControl(ROLE_FORM_INITIAL_VALUE.name, {
      nonNullable: true,
      validators: [
        requiredTrimmed(2),
        Validators.maxLength(ROLE_NAME_MAX_LENGTH),
        ...(this.editing ? [] : [roleNameYieldsCode]),
      ],
    }),
    description: new FormControl(ROLE_FORM_INITIAL_VALUE.description, {
      nonNullable: true,
      validators: [Validators.maxLength(ROLE_DESCRIPTION_MAX_LENGTH)],
    }),
  });

  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  readonly title = computed(() =>
    this.editing ? `Editar ${this.role()?.name ?? 'rol'}` : 'Nuevo rol',
  );
  readonly description = computed(() =>
    this.editing
      ? 'Ajusta el nombre y a qué módulos accede este rol. Los cambios aplican a todos los usuarios que lo tienen.'
      : 'Define un rol para tu equipo y marca a qué módulos accede.',
  );
  readonly generatedCode = computed(() =>
    this.editing
      ? (this.role()?.code ?? '')
      : roleCodeFromName(normalizeRequiredText(this.formValue().name ?? '')),
  );
  readonly grantedModules = computed(() => grantedModuleCount(this.matrix()));
  readonly matrixError = computed(() =>
    this.matrixTouched() && this.grantedModules() === 0
      ? 'Marca Ver en al menos un módulo para que el rol tenga acceso.'
      : null,
  );

  private readonly currentPayload = computed(() =>
    buildRoleFieldsPayload(
      { name: this.formValue().name ?? '', description: this.formValue().description ?? '' },
      this.matrix(),
      this.originalCodes,
    ),
  );
  readonly hasChanges = computed(() => {
    const saved = this.saved();
    return saved === null || hasRoleFormChanges(this.currentPayload(), saved);
  });

  constructor() {
    if (this.roleId) {
      this.load(this.roleId);
    } else {
      this.saved.set(this.currentPayload());
    }
  }

  modulesOf(section: string): RoleModuleDefinition[] {
    return this.modules.filter((item) => item.section === section);
  }

  isLocked(module: RoleModuleDefinition): boolean {
    return isAdminLocked(module, this.role()?.code ?? '');
  }

  toggle(module: RoleModuleDefinition, action: 'view' | 'edit' | string, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (this.isLocked(module) && (action === 'view' || action === 'edit')) {
      input.checked = true;
      return;
    }
    this.matrixTouched.set(true);
    this.matrix.update((state) => applyMatrixToggle(state, module, action, input.checked));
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
    this.matrixTouched.set(true);
    if (this.form.invalid || this.grantedModules() === 0) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.editing && !this.hasChanges()) {
      return;
    }
    const payload = this.currentPayload();
    this.saving.set(true);
    this.serverError.set(null);
    const businessId = this.auth.businessId();
    const request$ = this.editing
      ? this.repo.update(businessId, this.roleId!, {
          name: payload.name,
          description: payload.description ?? null,
          permissionCodes: payload.permissionCodes,
        })
      : this.repo.create(businessId, {
          name: payload.name,
          code: roleCodeFromName(payload.name),
          description: payload.description,
          permissionCodes: payload.permissionCodes,
        });
    request$.subscribe({
      next: (role) => {
        this.leaveAllowed = true;
        this.saving.set(false);
        this.permissions.reload(businessId);
        this.dialogs
          .result({
            tone: 'success',
            title: this.editing ? 'Rol actualizado' : 'Rol creado',
            message: this.editing
              ? `Se guardaron los cambios de ${role.name}.`
              : `Se creó el rol ${role.name}. Ya puedes asignarlo desde Usuarios.`,
            confirmLabel: 'Volver a roles',
          })
          .subscribe(() => void this.router.navigateByUrl(APP_ROUTES.roles));
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.serverError.set(err.message || 'No se pudo guardar el rol.');
        this.focusServerAlert();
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
        this.form.setValue({ name: role.name, description: role.description ?? '' });
        let matrix = matrixFromCodes(role.permissionCodes);
        for (const module of ROLE_MODULE_DEFINITIONS) {
          if (isAdminLocked(module, role.code)) {
            matrix = applyMatrixToggle(matrix, module, module.edit ? 'edit' : 'view', true);
          }
        }
        this.matrix.set(matrix);
        this.saved.set(
          buildRoleFieldsPayload(
            { name: role.name, description: role.description ?? '' },
            matrix,
            role.permissionCodes,
          ),
        );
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

  private focusServerAlert(): void {
    afterNextRender(
      () => {
        const alert = this.serverAlert()?.nativeElement;
        alert?.scrollIntoView({ block: 'center' });
        alert?.focus();
      },
      { injector: this.injector },
    );
  }

  private hasUnsavedChanges(): boolean {
    return !this.leaveAllowed && this.hasChanges();
  }
}
