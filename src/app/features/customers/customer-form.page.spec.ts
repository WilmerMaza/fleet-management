/**
 * Pruebas de las páginas de alta y edición de clientes (AU-T1).
 *
 * Cubren la navegación al detalle tras crear, el PATCH omitido si no hay
 * cambios, la protección al salir con datos pendientes y la conservación de
 * valores al cancelar el descarte.
 *
 * Relacionados: customer-form.page.ts, unsaved-changes.guard.ts.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { customerDetailPath } from '../../core/navigation/routes';
import { Customer } from '../../data-access/models';
import { CUSTOMER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { CustomerFormPage } from './customer-form.page';
import { CustomerActionsService } from './services/customer-actions.service';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';

const BUSINESS_ID = 'biz-test';

const EXISTING: Customer = {
  id: 'cust-1',
  businessId: BUSINESS_ID,
  type: 'COMPANY',
  status: 'ACTIVE',
  legalName: 'Transportes SAS',
  nit: '900123',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('CustomerFormPage', () => {
  let fixture: ComponentFixture<CustomerFormPage>;
  let host: HTMLElement;
  let save: ReturnType<typeof vi.fn>;
  let confirm: ReturnType<typeof vi.fn>;
  let getById: ReturnType<typeof vi.fn>;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  async function createPage(
    id: string | null = null,
    getByIdImpl: () => Observable<Customer> = () => of(EXISTING),
  ): Promise<CustomerFormPage> {
    save = vi.fn();
    confirm = vi.fn();
    getById = vi.fn(getByIdImpl);

    await TestBed.configureTestingModule({
      imports: [CustomerFormPage],
      providers: [
        provideRouter([]),
        { provide: CUSTOMER_REPOSITORY, useValue: { getById } },
        { provide: CustomerActionsService, useValue: { save } },
        { provide: FleetDialogService, useValue: { confirm, result: () => of(true) } },
        {
          provide: AuthService,
          useValue: { businessId: () => BUSINESS_ID, user: () => ({ id: 'user-1' }) },
        },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(id ? { id } : {}) },
          },
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(CustomerFormPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  const input = (name: string) => host.querySelector<HTMLInputElement>(`#cf-${name}`)!;
  const fill = (name: string, value: string) => {
    const el = input(name);
    el.value = value;
    el.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const submit = () => {
    host.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };

  it('navega al detalle tras crear', async () => {
    await createPage();
    const created = { ...EXISTING, id: 'cust-new', type: 'PERSON' as const, firstName: 'Laura' };
    save.mockReturnValue(of(created));

    fill('firstName', 'Laura');
    fill('documentNumber', '999');
    submit();
    await fixture.whenStable();

    expect(save).toHaveBeenCalled();
    expect(navigateByUrl).toHaveBeenCalledWith(customerDetailPath('cust-new'), {
      replaceUrl: true,
    });
  });

  it('edición sin cambios no llama a save y vuelve al detalle', async () => {
    await createPage('cust-1');
    submit();
    await fixture.whenStable();

    expect(save).not.toHaveBeenCalled();
    expect(navigateByUrl).toHaveBeenCalledWith(customerDetailPath('cust-1'));
  });

  it('sin cambios canLeave es true y no abre diálogo', async () => {
    const page = await createPage();
    expect(page.canLeave()).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('con cambios pendientes canLeave pregunta y conservar valores si se cancela el descarte', async () => {
    const page = await createPage();
    fill('firstName', 'Laura');
    confirm.mockReturnValue(of(false));

    const allowed = await firstValueFrom(page.canLeave() as Observable<boolean>);

    expect(confirm).toHaveBeenCalled();
    expect(allowed).toBe(false);
    expect(input('firstName').value).toBe('Laura');
  });

  it('cliente de edición inexistente muestra el estado de página', async () => {
    await createPage('missing', () => throwError(() => new Error('Cliente no encontrado')));

    expect(host.querySelector('h1')!.textContent).toContain('Cliente no disponible');
    expect(host.textContent).toContain('Cliente no encontrado');
  });
});
