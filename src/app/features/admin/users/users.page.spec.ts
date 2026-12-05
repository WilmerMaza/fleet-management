/**
 * Directorio de usuarios: alta visible, roles con nombre y paginador.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import { Role, User } from '../../../data-access/models';
import { AUTH_REPOSITORY, ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import { UsersPage } from './users.page';

const BUSINESS_ID = 'biz-test';

function user(index: number): User {
  return {
    id: `u-${index}`,
    businessId: BUSINESS_ID,
    email: `user${index}@konti.test`,
    fullName: `Usuario ${index}`,
    status: index === 2 ? 'INACTIVE' : 'ACTIVE',
    roleCodes: ['ADMIN', 'OPERATOR'],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

const roles: Role[] = [
  {
    id: 'role-admin',
    businessId: BUSINESS_ID,
    code: 'ADMIN',
    name: 'Administrador',
    isSystem: true,
    permissionCodes: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'role-operator',
    businessId: BUSINESS_ID,
    code: 'OPERATOR',
    name: 'Operador',
    isSystem: true,
    permissionCodes: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

describe('UsersPage', () => {
  let fixture: ComponentFixture<UsersPage>;
  let host: HTMLElement;

  async function setup(count = 1): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [UsersPage],
      providers: [
        provideRouter([]),
        {
          provide: AUTH_REPOSITORY,
          useValue: {
            listUsers: () => of(Array.from({ length: count }, (_, i) => user(i + 1))),
            listInvitations: () => of([]),
          },
        },
        { provide: ROLE_REPOSITORY, useValue: { list: () => of(roles) } },
        {
          provide: AuthService,
          useValue: { businessId: () => BUSINESS_ID, user: () => ({ id: 'self' }) },
        },
        {
          provide: PermissionService,
          useValue: { can: (permission: string) => permission === FleetPermission.UsersAdmin },
        },
        { provide: FleetDialogService, useValue: { confirm: () => of(true) } },
        { provide: FleetToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(UsersPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  it('ofrece alta, muestra nombres de rol y acciones de edición', async () => {
    await setup(1);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('1 usuario');
    expect(host.textContent).toContain('Administrador, Operador');
    expect(host.querySelector('fleet-page-header a')?.textContent).toContain('Invitar miembro');
    expect(host.querySelector('a.cell-link')).not.toBeNull();
  });

  it('el paginador de más de 10 filas oculta el tamaño de página', async () => {
    await setup(11);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('11 usuarios');
    expect(host.querySelector('mat-paginator')).not.toBeNull();
    expect(host.querySelector('.mat-mdc-paginator-page-size')).toBeNull();
  });
});
