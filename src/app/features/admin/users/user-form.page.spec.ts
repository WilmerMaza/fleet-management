/**
 * Formulario de invitación / edición de usuario.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { BreadcrumbService } from '../../../core/navigation/breadcrumb.service';
import { PermissionService } from '../../../core/permissions/permission.service';
import { Role } from '../../../data-access/models';
import { AUTH_REPOSITORY, ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import { UserFormPage } from './user-form.page';

const roles: Role[] = [
  {
    id: 'role-operator',
    businessId: 'biz-1',
    code: 'OPERATOR',
    name: 'Operador',
    isSystem: true,
    description: 'Órdenes, clientes y vehículos del día a día.',
    permissionCodes: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

describe('UserFormPage', () => {
  let fixture: ComponentFixture<UserFormPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserFormPage],
      providers: [
        provideRouter([]),
        {
          provide: AUTH_REPOSITORY,
          useValue: {
            createUser: () =>
              of({
                invitationId: 'inv-1',
                email: 'nuevo@konti.test',
                roleCode: 'OPERATOR',
                expiresAt: '2026-12-12T00:00:00Z',
                emailSent: true,
                emailDeliveryId: null,
              }),
          },
        },
        { provide: ROLE_REPOSITORY, useValue: { list: () => of(roles) } },
        {
          provide: AuthService,
          useValue: { businessId: () => 'biz-1', user: () => ({ id: 'u-1' }) },
        },
        { provide: PermissionService, useValue: { reload: vi.fn() } },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
        { provide: FleetDialogService, useValue: { confirm: () => of(true) } },
        { provide: FleetToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(UserFormPage);
    fixture.detectChanges();
  });

  it('en alta por invitación pide correo y rol, sin contraseña', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Invitar miembro');
    expect(text).toContain('Operador');
    expect(text).toContain('Órdenes, clientes y vehículos del día a día.');
    expect(text).not.toContain('OPERATOR');
    expect(fixture.nativeElement.querySelector('#user-password')).toBeNull();
    expect(fixture.componentInstance.selectedRoles()).toEqual(['OPERATOR']);
  });
});
