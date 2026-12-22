/**
 * Formulario de rol: matriz con códigos del API, bloqueo de ADMIN, validación
 * de acceso mínimo y payload de edición.
 */
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { BreadcrumbService } from '../../../core/navigation/breadcrumb.service';
import { PermissionService } from '../../../core/permissions/permission.service';
import { Role } from '../../../data-access/models';
import { ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { RoleFormPage } from './role-form.page';

const adminRole: Role = {
  id: 'role-admin',
  businessId: 'biz-1',
  code: 'ADMIN',
  name: 'Administrador',
  isSystem: true,
  permissionCodes: [
    'users.read',
    'users.admin',
    'roles.read',
    'roles.write',
    'settings.branding',
    'customers.read',
    'sales.read',
  ],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

async function setup(role: Role | null, update = vi.fn(() => of(role!))) {
  await TestBed.configureTestingModule({
    imports: [RoleFormPage],
    providers: [
      provideRouter([{ path: 'app/roles', children: [] }]),
      {
        provide: ROLE_REPOSITORY,
        useValue: { getById: () => of(role), update, create: vi.fn() },
      },
      {
        provide: AuthService,
        useValue: { businessId: () => 'biz-1', user: () => ({ id: 'u-1' }) },
      },
      { provide: PermissionService, useValue: { reload: vi.fn(), isModuleEnabled: () => true } },
      { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
      {
        provide: FleetDialogService,
        useValue: { confirm: () => of(true), result: () => of(true) },
      },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: { get: () => role?.id ?? null } } },
      },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(RoleFormPage);
  fixture.detectChanges();
  return { fixture, update };
}

describe('RoleFormPage', () => {
  it('muestra la matriz sin columna Eliminar y bloquea Usuarios en ADMIN', async () => {
    const { fixture } = await setup(adminRole);
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';
    expect(text).toContain('Acceso por módulo');
    expect(text).toContain('Clientes');
    expect(text).toContain('Siempre activo para Administrador');
    expect(text).not.toContain('Eliminar');
    const locked = [...el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].filter(
      (input) => input.disabled,
    );
    expect(locked.length).toBeGreaterThan(0);
    expect(locked.every((input) => input.checked)).toBe(true);
  });

  it('marca Ver de Clientes a partir de customers.read', async () => {
    const { fixture } = await setup(adminRole);
    expect(fixture.componentInstance.matrix()['customers']?.view).toBe(true);
    expect(fixture.componentInstance.matrix()['customers']?.edit).toBe(false);
  });

  it('sin cambios no guarda; al editar envía códigos del API y conserva los ajenos', async () => {
    const { fixture, update } = await setup(adminRole);
    const page = fixture.componentInstance;
    expect(page.hasChanges()).toBe(false);
    page.save();
    expect(update).not.toHaveBeenCalled();

    const customers = page.modules.find((module) => module.id === 'customers')!;
    const input = document.createElement('input');
    input.checked = true;
    page.toggle(customers, 'edit', { target: input } as unknown as Event);
    page.save();

    expect(update).toHaveBeenCalledTimes(1);
    const payload = (update.mock.calls[0] as unknown[])[2] as { permissionCodes: string[] };
    expect(payload.permissionCodes).toContain('customers.write');
    expect(payload.permissionCodes).toContain('sales.read');
    expect(payload.permissionCodes.some((code) => code.startsWith('nav.'))).toBe(false);
  });

  it('en alta exige al menos un módulo', async () => {
    const { fixture } = await setup(null);
    const page = fixture.componentInstance;
    page.form.setValue({ name: 'Jefe de taller', description: '' });
    page.save();
    fixture.detectChanges();
    expect(page.matrixError()).toContain('al menos un módulo');
    expect(page.generatedCode()).toBe('JEFE_DE_TALLER');
  });

  it('el envío del formulario guarda sin envío nativo (no recarga la página)', async () => {
    const { fixture } = await setup(adminRole);
    const save = vi.spyOn(fixture.componentInstance, 'save').mockImplementation(() => undefined);
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    const event = new SubmitEvent('submit', { cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
  });
});
