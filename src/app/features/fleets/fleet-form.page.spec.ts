/**
 * Alta y edición de flota: navegación al detalle y protección de cambios.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { firstValueFrom, of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { fleetDetailPath } from '../../core/navigation/routes';
import { Customer, Fleet } from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  FLEET_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetFormComponent } from './components/fleet-form/fleet-form';
import { FLEET_DISCARD_CONFIRM } from './constants/fleet-form.constants';
import { FleetFormPage } from './fleet-form.page';
import { FleetActionsService } from './services/fleet-actions.service';

const BUSINESS_ID = 'biz-test';

const COMPANY: Customer = {
  id: 'co-1',
  businessId: BUSINESS_ID,
  type: 'COMPANY',
  status: 'ACTIVE',
  legalName: 'ABC Flotas',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const EXISTING: Fleet = {
  id: 'fleet-1',
  businessId: BUSINESS_ID,
  customerId: 'co-1',
  name: 'Flota Cartagena',
  status: 'ACTIVE',
  customerName: 'ABC Flotas',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('FleetFormPage', () => {
  let fixture: ComponentFixture<FleetFormPage>;
  let host: HTMLElement;
  let save: ReturnType<typeof vi.fn>;
  let confirm: ReturnType<typeof vi.fn>;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  async function createPage(id: string | null = null): Promise<FleetFormPage> {
    save = vi.fn(() => of({ ...EXISTING, id: 'fleet-99', name: 'Norte' }));
    confirm = vi.fn();
    await TestBed.configureTestingModule({
      imports: [FleetFormPage],
      providers: [
        provideRouter([]),
        {
          provide: CUSTOMER_REPOSITORY,
          useValue: { list: () => of({ items: [COMPANY], total: 1, page: 1, pageSize: 100 }) },
        },
        { provide: FLEET_REPOSITORY, useValue: { getById: () => of(EXISTING) } },
        { provide: FleetActionsService, useValue: { save } },
        { provide: FleetDialogService, useValue: { confirm } },
        {
          provide: AuthService,
          useValue: { businessId: () => BUSINESS_ID, user: () => ({ id: 'user-1' }) },
        },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
        },
      ],
    }).compileComponents();

    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(FleetFormPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  const fleetForm = (): FleetFormComponent =>
    fixture.debugElement.query((el) => el.componentInstance instanceof FleetFormComponent)
      .componentInstance as FleetFormComponent;

  const patchForm = (value: { customerId?: string; name?: string; description?: string }) => {
    fleetForm().form.patchValue(value);
    fixture.detectChanges();
  };

  const submit = () => {
    host.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };

  it('alta inválida no guarda; válida navega al detalle', async () => {
    await createPage();
    submit();
    expect(save).not.toHaveBeenCalled();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'Completa cliente y nombre de la flota.',
    );
    expect(host.querySelector('fleet-search-select')).not.toBeNull();
    expect(host.querySelector('mat-form-field.fleet-field')).not.toBeNull();

    patchForm({ customerId: 'co-1', name: 'Norte' });
    submit();
    await fixture.whenStable();
    expect(save).toHaveBeenCalled();
    expect(navigateByUrl).toHaveBeenCalledWith(fleetDetailPath('fleet-99'), { replaceUrl: true });
  });

  it('edición sin cambios no llama a save', async () => {
    await createPage('fleet-1');
    submit();
    expect(save).not.toHaveBeenCalled();
    expect(navigateByUrl).toHaveBeenCalledWith(fleetDetailPath('fleet-1'));
  });

  it('canLeave pide confirmación solo con cambios', async () => {
    const page = await createPage();
    expect(page.canLeave()).toBe(true);
    patchForm({ name: 'Borrador' });
    confirm.mockReturnValue(of(true));
    const result = page.canLeave();
    expect(result).not.toBe(true);
    await expect(firstValueFrom(result as ReturnType<typeof of>)).resolves.toBe(true);
    expect(confirm).toHaveBeenCalledWith(FLEET_DISCARD_CONFIRM);
  });

  it('error al guardar conserva el valor escrito', async () => {
    await createPage();
    save.mockReturnValue(throwError(() => new Error('Duplicada')));
    patchForm({ customerId: 'co-1', name: 'Norte' });
    submit();
    await fixture.whenStable();
    expect(fleetForm().form.controls.name.value).toBe('Norte');
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Duplicada');
  });
});
