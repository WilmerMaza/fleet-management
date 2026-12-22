/**
 * Formulario de rol: matriz, código generado y bloqueo de ADMIN.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { BreadcrumbService } from '../../../core/navigation/breadcrumb.service';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import { Role } from '../../../data-access/models';
import { ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import { RoleFormPage } from './role-form.page';

const role: Role = {
  id: 'role-admin',
  businessId: 'biz-1',
  code: 'ADMIN',
  name: 'Administrador',
  isSystem: true,
  permissionCodes: [
    FleetPermission.NavUsers,
    FleetPermission.UsersAdmin,
    FleetPermission.NavRoles,
    FleetPermission.RolesWrite,
    FleetPermission.NavCustomers,
  ],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('RoleFormPage', () => {
  let fixture: ComponentFixture<RoleFormPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoleFormPage],
      providers: [
        provideRouter([]),
        { provide: ROLE_REPOSITORY, useValue: { getById: () => of(role), update: () => of(role) } },
        {
          provide: AuthService,
          useValue: { businessId: () => 'biz-1', user: () => ({ id: 'u-1' }) },
        },
        { provide: PermissionService, useValue: { reload: vi.fn(), isModuleEnabled: () => true } },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
        { provide: FleetDialogService, useValue: { confirm: () => of(true) } },
        { provide: FleetToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => role.id } } } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(RoleFormPage);
    fixture.detectChanges();
  });

  it('muestra la matriz y bloquea ver/editar de Usuarios en ADMIN', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Acceso por módulo');
    expect(text).toContain('Clientes');
    expect(text).toContain('Obligatorio en Administrador');
    const usersView = [...fixture.nativeElement.querySelectorAll('input[type="checkbox"]')].find(
      (input: HTMLInputElement) => input.getAttribute('aria-hidden') !== 'true' && input.disabled,
    );
    expect(usersView).toBeTruthy();
  });

  it('el envío del formulario guarda sin envío nativo (no recarga la página)', () => {
    const save = vi.spyOn(fixture.componentInstance, 'save').mockImplementation(() => undefined);
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    const event = new SubmitEvent('submit', { cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
  });
});
