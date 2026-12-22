/**
 * Invitación y edición de un miembro del negocio.
 *
 * Alta = invitación por correo con un rol del sistema (el API solo invita con
 * roles base). Edición con API real = roles y estado de la membresía; nombre,
 * correo y teléfono son del propio usuario y se muestran como resumen. En
 * mock se editan además datos y contraseña.
 *
 * Nadie se inactiva ni se quita el rol Administrador a sí mismo (el API lo
 * vuelve a validar, junto con "siempre un ADMIN activo"). Errores del API en
 * línea con foco; éxito con diálogo de resultado.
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
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map, startWith } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../../core/navigation/breadcrumb.service';
import { APP_ROUTES } from '../../../core/navigation/routes';
import { PermissionService } from '../../../core/permissions/permission.service';
import { MemberInviteResult } from '../../../data-access/models/account.model';
import { Role, User } from '../../../data-access/models';
import { AUTH_REPOSITORY, ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import {
  emailWithDomain,
  optionalMinLength,
  requiredTrimmed,
} from '../../../shared/forms/fleet-form-validators';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import {
  buildUserFieldsPayload,
  DEFAULT_INVITE_ROLE,
  hasUserFormChanges,
  USER_EMAIL_MAX_LENGTH,
  USER_FORM_INITIAL_VALUE,
  USER_NAME_MAX_LENGTH,
  USER_PASSWORD_MIN_LENGTH,
  UserFieldsPayload,
  UserFormValue,
} from './utils/user-form-payload';

const DISCARD = {
  title: '¿Descartar cambios?',
  message: 'Se perderán los datos del usuario que aún no guardas.',
  confirmLabel: 'Descartar',
  tone: 'danger' as const,
};

@Component({
  selector: 'app-user-form-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './user-form.page.html',
  styleUrls: ['../../../shared/forms/fleet-form-card.scss', './user-form.page.scss'],
})
export class UserFormPage implements UnsavedChangesAware {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(AUTH_REPOSITORY);
  private readonly rolesRepo = inject(ROLE_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly injector = inject(Injector);
  private readonly userId = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private readonly serverAlert = viewChild<ElementRef<HTMLElement>>('serverAlert');
  private leavePrompt$: Observable<boolean> | null = null;
  private leaveAllowed = false;

  readonly editing = this.userId !== null;
  /** Alta siempre es invitación: el miembro define su nombre y contraseña al aceptar. */
  readonly inviting = !this.editing;
  /** Con API real, nombre/correo/teléfono son del usuario y no se editan aquí. */
  readonly membershipOnly = this.editing && environment.useHttpBackend;
  readonly nameMaxLength = USER_NAME_MAX_LENGTH;
  readonly emailMaxLength = USER_EMAIL_MAX_LENGTH;
  readonly passwordMinLength = USER_PASSWORD_MIN_LENGTH;

  readonly user = signal<User | null>(null);
  private readonly allRoles = signal<Role[]>([]);
  readonly rolesLoading = signal(true);
  readonly rolesLoadError = signal(false);
  readonly loading = signal(this.editing);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly selectedRoles = signal<string[]>([]);
  readonly rolesTouched = signal(false);
  private readonly saved = signal<UserFieldsPayload | null>(null);

  readonly form = new FormGroup({
    fullName: new FormControl(USER_FORM_INITIAL_VALUE.fullName, {
      nonNullable: true,
      validators: this.editing
        ? [requiredTrimmed(2), Validators.maxLength(USER_NAME_MAX_LENGTH)]
        : [],
    }),
    email: new FormControl(USER_FORM_INITIAL_VALUE.email, {
      nonNullable: true,
      validators: [
        Validators.required,
        emailWithDomain(),
        Validators.maxLength(USER_EMAIL_MAX_LENGTH),
      ],
    }),
    phone: new FormControl(USER_FORM_INITIAL_VALUE.phone, {
      nonNullable: true,
      validators: [Validators.maxLength(20)],
    }),
    status: new FormControl(USER_FORM_INITIAL_VALUE.status, { nonNullable: true }),
    password: new FormControl(USER_FORM_INITIAL_VALUE.password, {
      nonNullable: true,
      validators: [optionalMinLength(USER_PASSWORD_MIN_LENGTH)],
    }),
  });

  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      map(() => this.form.getRawValue()),
    ),
    { initialValue: this.form.getRawValue() },
  );

  /** Invitar solo admite roles del sistema; en edición se ven todos. */
  readonly roles = computed(() =>
    this.inviting ? this.allRoles().filter((role) => role.isSystem) : this.allRoles(),
  );
  readonly isSelf = computed(() => this.auth.user()?.id === this.user()?.id);
  readonly title = computed(() =>
    this.editing ? `Editar ${this.user()?.fullName ?? 'usuario'}` : 'Invitar miembro',
  );
  readonly description = computed(() =>
    this.editing
      ? this.membershipOnly
        ? 'Ajusta los roles y el estado de este miembro en tu negocio.'
        : 'Cambia datos, roles o estado. La contraseña solo se actualiza si la escribes.'
      : 'Enviamos una invitación por correo. La persona define su nombre y contraseña al aceptarla.',
  );
  readonly rolesError = computed(() =>
    this.rolesTouched() && this.selectedRoles().length === 0
      ? this.inviting
        ? 'Elige el rol con el que ingresará.'
        : 'Elige al menos un rol.'
      : null,
  );
  private readonly currentPayload = computed(() =>
    buildUserFieldsPayload(this.formValue() as UserFormValue, this.selectedRoles()),
  );
  readonly hasChanges = computed(() => {
    const saved = this.saved();
    return saved === null || hasUserFormChanges(this.currentPayload(), saved);
  });

  constructor() {
    this.loadRoles();
    if (this.userId) {
      this.load(this.userId);
    }
  }

  roleLocked(code: string): boolean {
    return this.isSelf() && code === 'ADMIN' && this.selectedRoles().includes('ADMIN');
  }

  selectInviteRole(code: string): void {
    this.rolesTouched.set(true);
    this.selectedRoles.set([code]);
  }

  toggleRole(code: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.checked && this.roleLocked(code)) {
      input.checked = true;
      return;
    }
    this.rolesTouched.set(true);
    this.selectedRoles.update((codes) =>
      input.checked
        ? codes.includes(code)
          ? codes
          : [...codes, code]
        : codes.filter((item) => item !== code),
    );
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
    void this.router.navigateByUrl(APP_ROUTES.users);
  }

  save(): void {
    this.rolesTouched.set(true);
    const formInvalid = this.inviting ? this.form.controls.email.invalid : this.form.invalid;
    if (formInvalid || !this.selectedRoles().length) {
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
    const onError = (err: Error) => {
      this.saving.set(false);
      this.serverError.set(err.message || 'No se pudo guardar el usuario.');
      this.focusServerAlert();
    };
    const afterSuccess = () => {
      this.permissions.reload(businessId);
      void this.router.navigateByUrl(APP_ROUTES.users);
    };

    if (this.editing) {
      this.repo
        .updateUser(businessId, this.userId!, {
          ...(this.membershipOnly
            ? {}
            : {
                fullName: payload.fullName,
                email: payload.email,
                phone: payload.phone,
                password: payload.password,
              }),
          roleCodes: payload.roleCodes,
          status: this.isSelf() ? 'ACTIVE' : payload.status,
        })
        .subscribe({
          next: (user: User) => {
            this.leaveAllowed = true;
            this.auth.replaceSessionUser(user);
            this.saving.set(false);
            this.dialogs
              .result({
                tone: 'success',
                title: 'Usuario actualizado',
                message: `Se guardaron los cambios de ${user.fullName}.`,
                confirmLabel: 'Volver a usuarios',
              })
              .subscribe(() => afterSuccess());
          },
          error: onError,
        });
      return;
    }

    this.repo
      .createUser(businessId, { email: payload.email, roleCode: payload.roleCodes[0]! })
      .subscribe({
        next: (invite: MemberInviteResult) => {
          this.leaveAllowed = true;
          this.saving.set(false);
          this.dialogs
            .result({
              tone: invite.emailSent ? 'success' : 'info',
              title: invite.emailSent ? 'Invitación enviada' : 'Invitación registrada',
              message: invite.emailSent
                ? `Enviamos la invitación a ${invite.email}.`
                : `La invitación a ${invite.email} quedó registrada, pero el correo no se envió. Puedes reenviarla desde Usuarios.`,
              confirmLabel: 'Volver a usuarios',
            })
            .subscribe(() => afterSuccess());
        },
        error: onError,
      });
  }

  retry(): void {
    if (this.userId) {
      this.load(this.userId);
    }
  }

  reloadRoles(): void {
    this.loadRoles();
  }

  private loadRoles(): void {
    this.rolesLoading.set(true);
    this.rolesLoadError.set(false);
    this.rolesRepo.list(this.auth.businessId()).subscribe({
      next: (roles) => {
        this.allRoles.set(roles);
        this.rolesLoading.set(false);
        if (this.inviting && !this.selectedRoles().length) {
          const candidates = this.roles();
          const preferred =
            candidates.find((role) => role.code === DEFAULT_INVITE_ROLE) ?? candidates[0];
          if (preferred) {
            this.selectedRoles.set([preferred.code]);
          }
          this.saved.set(this.currentPayload());
        }
      },
      error: () => {
        this.allRoles.set([]);
        this.rolesLoading.set(false);
        this.rolesLoadError.set(true);
      },
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.getUser(this.auth.businessId(), id).subscribe({
      next: (user) => {
        this.user.set(user);
        this.selectedRoles.set([...user.roleCodes]);
        this.form.setValue({
          fullName: user.fullName,
          email: user.email,
          phone: user.phone ?? '',
          status: user.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
          password: '',
        });
        if (this.auth.user()?.id === user.id) {
          this.form.controls.status.disable();
        }
        if (this.membershipOnly) {
          this.form.controls.fullName.disable();
          this.form.controls.email.disable();
          this.form.controls.phone.disable();
          this.form.controls.password.disable();
        }
        this.saved.set(this.currentPayload());
        this.breadcrumbs.setCurrentLabel(user.fullName);
        this.documentTitle.setTitle(`${user.fullName} · KONTI`);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudo cargar el usuario.');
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
