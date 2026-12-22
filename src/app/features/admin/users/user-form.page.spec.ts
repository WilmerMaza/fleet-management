/**
 * Formulario de invitación / edición de usuario.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { BreadcrumbService } from '../../../core/navigation/breadcrumb.service';
import { PermissionService } from '../../../core/permissions/permission.service';
import { Role, User } from '../../../data-access/models';
import { AUTH_REPOSITORY, ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { UserFormPage } from './user-form.page';

const role = (code: string, name: string, isSystem: boolean): Role => ({
  id: `role-${code}`,
  businessId: 'biz-1',
  code,
  name,
  isSystem,
  description:
    isSystem && code === 'OPERATOR' ? 'Órdenes, clientes y vehículos del día a día.' : '',
  permissionCodes: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
});

const roles: Role[] = [
  role('ADMIN', 'Administrador', true),
  role('OPERATOR', 'Operador', true),
  role('JEFE_TALLER', 'Jefe de taller', false),
];

const self: User = {
  id: 'u-1',
  businessId: 'biz-1',
  email: 'ana@konti.test',
  fullName: 'Ana Admin',
  status: 'ACTIVE',
  roleCodes: ['ADMIN'],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

async function setup(userId: string | null) {
  const createUser = vi.fn(() =>
    of({
      invitationId: 'inv-1',
      email: 'nuevo@konti.test',
      roleCode: 'OPERATOR',
      expiresAt: '2026-12-12T00:00:00Z',
      emailSent: true,
      emailDeliveryId: null,
    }),
  );
  const updateUser = vi.fn(() => of(self));
  await TestBed.configureTestingModule({
    imports: [UserFormPage],
    providers: [
      provideRouter([{ path: 'app/users', children: [] }]),
      { provide: AUTH_REPOSITORY, useValue: { createUser, updateUser, getUser: () => of(self) } },
      { provide: ROLE_REPOSITORY, useValue: { list: () => of(roles) } },
      {
        provide: AuthService,
        useValue: {
          businessId: () => 'biz-1',
          user: () => ({ id: 'u-1' }),
          replaceSessionUser: vi.fn(),
        },
      },
      { provide: PermissionService, useValue: { reload: vi.fn() } },
      { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
      {
        provide: FleetDialogService,
        useValue: { confirm: () => of(true), result: () => of(true) },
      },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => userId } } } },
    ],
  }).compileComponents();
  const fixture: ComponentFixture<UserFormPage> = TestBed.createComponent(UserFormPage);
  fixture.detectChanges();
  return { fixture, createUser, updateUser };
}

describe('UserFormPage', () => {
  it('en alta por invitación pide correo y rol del sistema, sin contraseña', async () => {
    const { fixture } = await setup(null);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Invitar miembro');
    expect(text).toContain('Operador');
    expect(text).toContain('Órdenes, clientes y vehículos del día a día.');
    expect(text).not.toContain('Jefe de taller');
    expect(text).not.toContain('OPERATOR');
    expect(fixture.nativeElement.querySelector('#user-password')).toBeNull();
    expect(fixture.componentInstance.selectedRoles()).toEqual(['OPERATOR']);
    expect(fixture.componentInstance.hasChanges()).toBe(false);
  });

  it('no invita con un correo sin dominio', async () => {
    const { fixture, createUser } = await setup(null);
    fixture.componentInstance.form.controls.email.setValue('ana@taller');
    fixture.componentInstance.save();
    expect(createUser).not.toHaveBeenCalled();
    expect(fixture.componentInstance.form.controls.email.hasError('email')).toBe(true);
  });

  it('invita con el correo normalizado', async () => {
    const { fixture, createUser } = await setup(null);
    fixture.componentInstance.form.controls.email.setValue('  Nuevo@KONTI.test ');
    fixture.componentInstance.save();
    expect(createUser).toHaveBeenCalledWith('biz-1', {
      email: 'nuevo@konti.test',
      roleCode: 'OPERATOR',
    });
  });

  it('en edición propia bloquea ADMIN y el estado, y no guarda sin cambios', async () => {
    const { fixture, updateUser } = await setup('u-1');
    const page = fixture.componentInstance;
    expect(page.roleLocked('ADMIN')).toBe(true);
    expect(page.form.controls.status.disabled).toBe(true);
    expect(page.roles().map((item) => item.code)).toContain('JEFE_TALLER');
    page.save();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('en edición exige al menos un rol con error en línea', async () => {
    const { fixture, updateUser } = await setup('u-1');
    const page = fixture.componentInstance;
    page.selectedRoles.set([]);
    page.save();
    fixture.detectChanges();
    expect(updateUser).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Elige al menos un rol.');
  });
});
