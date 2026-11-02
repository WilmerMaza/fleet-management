/**
 * Pruebas del directorio de usuarios (USERS_SPEC.md).
 *
 * Solo lectura: resumen, sin CTA, sin acciones y roles como códigos.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { User } from '../../../data-access/models';
import { AUTH_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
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

describe('UsersPage', () => {
  let fixture: ComponentFixture<UsersPage>;
  let host: HTMLElement;

  async function setup(count = 1): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [UsersPage],
      providers: [
        {
          provide: AUTH_REPOSITORY,
          useValue: { listUsers: () => of(Array.from({ length: count }, (_, i) => user(i + 1))) },
        },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(UsersPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  it('muestra el resumen, los códigos de rol y no ofrece alta ni acciones', async () => {
    await setup(1);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('1 usuario');
    expect(host.textContent).toContain('ADMIN, OPERATOR');
    expect(host.querySelector('fleet-page-header button, fleet-page-header a')).toBeNull();
    expect(host.querySelector('td.actions-cell')).toBeNull();
    expect(host.querySelector('a.cell-link')).toBeNull();
    expect(host.querySelector('tr.clickable')).toBeNull();
  });

  it('el paginador de más de 10 filas oculta el tamaño de página', async () => {
    await setup(11);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('11 usuarios');
    expect(host.querySelector('mat-paginator')).not.toBeNull();
    expect(host.querySelector('.mat-mdc-paginator-page-size')).toBeNull();
  });
});
