/**
 * Alta y edición de un usuario: datos, roles y contraseña.
 *
 * En alta la contraseña es obligatoria. En edición, vacía = no cambia. No se
 * puede inactivar la sesión actual ni dejar el negocio sin un ADMIN activo.
 */
import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map } from 'rxjs/operators';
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
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';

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
    MatInputModule,
    MatSelectModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './user-form.page.html',
  styleUrl: './user-form.page.scss',
})
export class UserFormPage implements UnsavedChangesAware {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(AUTH_REPOSITORY);
  private readonly rolesRepo = inject(ROLE_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly toast = inject(FleetToastService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly userId = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private leavePrompt$: Observable<boolean> | null = null;
  private leaveAllowed = false;
  private savedSnapshot = '';

  readonly editing = this.userId !== null;
  readonly user = signal<User | null>(null);
  readonly roles = signal<Role[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly selectedRoles = signal<string[]>([]);

  readonly form = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    phone: new FormControl('', { nonNullable: true }),
    status: new FormControl<'ACTIVE' | 'INACTIVE'>('ACTIVE', { nonNullable: true }),
    password: new FormControl('', {
      nonNullable: true,
      validators: this.editing ? [] : [Validators.required, Validators.minLength(8)],
    }),
  });

  readonly isSelf = computed(() => this.auth.user()?.id === this.user()?.id);
  readonly title = computed(() =>
    this.editing
      ? `Editar ${this.user()?.fullName ?? 'usuario'}`
      : this.inviteMode()
        ? 'Invitar miembro'
        : 'Nuevo usuario',
  );
  readonly description = computed(() =>
    this.editing
      ? environment.useHttpBackend
        ? 'Ajusta roles o estado de la membresía. El alta de credenciales es por invitación.'
        : 'Cambia datos, roles o estado. La contraseña solo se actualiza si la escribes.'
      : 'Enviamos una invitación por correo. El empleado define su acceso al aceptarla.',
  );
  readonly inviteMode = computed(() => !this.editing && environment.useHttpBackend);
  readonly selectedRolesCaption = computed(() => {
    const names = this.roles()
      .filter((role) => this.selectedRoles().includes(role.code))
      .map((role) => role.name);
    if (!names.length) {
      return 'Ningún rol todavía';
    }
    if (names.length === 1) {
      return names[0];
    }
    return names.join(', ');
  });

  roleLocked(code: string): boolean {
    return this.isSelf() && code === 'ADMIN' && this.selectedRoles().includes('ADMIN');
  }

  constructor() {
    const businessId = this.auth.businessId();
    this.rolesRepo.list(businessId).subscribe({
      next: (roles) => {
        this.roles.set(roles);
        if (!this.editing && !this.selectedRoles().length && roles.length) {
          this.selectedRoles.set([roles[0]!.code]);
        }
      },
      error: () => this.roles.set([]),
    });
    if (this.userId) {
      this.load(this.userId);
    } else {
      this.form.controls.fullName.clearValidators();
      this.form.controls.password.clearValidators();
      this.form.controls.fullName.updateValueAndValidity();
      this.form.controls.password.updateValueAndValidity();
      this.loading.set(false);
      this.savedSnapshot = this.snapshot();
    }
  }

  selectInviteRole(code: string): void {
    this.selectedRoles.set([code]);
  }

  toggleRole(code: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.selectedRoles.update((codes) => {
      if (checked) {
        return codes.includes(code) ? codes : [...codes, code];
      }
      if (this.isSelf() && code === 'ADMIN') {
        (event.target as HTMLInputElement).checked = true;
        return codes;
      }
      return codes.filter((item) => item !== code);
    });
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
    if (this.inviteMode()) {
      if (this.form.controls.email.invalid) {
        this.form.controls.email.markAsTouched();
        return;
      }
    } else if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.selectedRoles().length) {
      this.serverError.set('Elige al menos un rol.');
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.serverError.set(null);
    const businessId = this.auth.businessId();
    const onError = (err: Error) => {
      this.saving.set(false);
      this.serverError.set(err.message || 'No se pudo guardar el usuario.');
    };
    const afterSuccess = () => {
      this.leaveAllowed = true;
      this.permissions.reload(businessId);
      void this.router.navigateByUrl(APP_ROUTES.users);
    };

    if (this.editing) {
      this.repo
        .updateUser(businessId, this.userId!, {
          ...(environment.useHttpBackend
            ? {}
            : {
                fullName: value.fullName.trim(),
                email: value.email.trim(),
                phone: value.phone.trim() || null,
                password: value.password.trim() || undefined,
              }),
          roleCodes: this.selectedRoles(),
          status: this.isSelf() ? 'ACTIVE' : value.status,
        })
        .subscribe({
          next: (user: User) => {
            this.auth.replaceSessionUser(user);
            this.toast.success(`Se actualizó ${user.fullName}.`);
            afterSuccess();
          },
          error: onError,
        });
      return;
    }

    const invitePayload = {
      email: value.email.trim(),
      roleCode: this.selectedRoles()[0]!,
    };
    this.repo.createUser(businessId, invitePayload).subscribe({
      next: (invite: MemberInviteResult) => {
        if (invite.emailSent) {
          this.toast.success(`Invitación enviada a ${invite.email}.`);
        } else {
          this.toast.error(
            `La invitación a ${invite.email} quedó registrada, pero el correo no se envió. Reenvíala desde Usuarios.`,
          );
        }
        afterSuccess();
      },
      error: onError,
    });
  }

  retry(): void {
    if (this.userId) {
      this.load(this.userId);
    }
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
          status: user.status,
          password: '',
        });
        if (this.auth.user()?.id === user.id) {
          this.form.controls.status.disable({ emitEvent: false });
        }
        this.savedSnapshot = this.snapshot();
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

  private hasUnsavedChanges(): boolean {
    return !this.leaveAllowed && this.snapshot() !== this.savedSnapshot;
  }

  private snapshot(): string {
    const value = this.form.getRawValue();
    return JSON.stringify({
      ...value,
      password: value.password,
      roles: [...this.selectedRoles()].sort(),
    });
  }
}
