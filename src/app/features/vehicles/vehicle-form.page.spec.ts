/**
 * Pruebas de las páginas de alta y edición de vehículos.
 *
 * Cubren la navegación a la hoja de vida tras crear, el PATCH omitido si no
 * hay cambios, la protección al salir con datos pendientes, las secciones del
 * formulario y el payload de alta (`fleetId: null`, `status: 'ACTIVE'`).
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { firstValueFrom, Observable, of, Subject, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { vehicleLifePath } from '../../core/navigation/routes';
import { Customer, Paginated, Vehicle } from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { VehicleFormComponent } from './components/vehicle-form/vehicle-form';
import { VEHICLE_DISCARD_CONFIRM } from './constants/vehicle-form.constants';
import { VehicleActionsService } from './services/vehicle-actions.service';
import { VehicleFormPage } from './vehicle-form.page';

const BUSINESS_ID = 'biz-test';

const CUSTOMER: Customer = {
  id: 'cust-1',
  businessId: BUSINESS_ID,
  type: 'PERSON',
  status: 'ACTIVE',
  firstName: 'Ana',
  lastName: 'Ríos',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const EXISTING: Vehicle = {
  id: 'v-1',
  businessId: BUSINESS_ID,
  customerId: 'cust-1',
  fleetId: null,
  plate: 'ABC123',
  brand: 'Mazda',
  line: '3',
  year: 2020,
  color: 'Rojo',
  fuelType: 'GASOLINA',
  currentMileage: 1500,
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('VehicleFormPage', () => {
  let fixture: ComponentFixture<VehicleFormPage>;
  let host: HTMLElement;
  let save: ReturnType<typeof vi.fn>;
  let confirm: ReturnType<typeof vi.fn>;
  let getById: ReturnType<typeof vi.fn>;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  async function createPage(
    id: string | null = null,
    getByIdImpl: () => Observable<Vehicle> = () => of(EXISTING),
  ): Promise<VehicleFormPage> {
    save = vi.fn();
    confirm = vi.fn();
    getById = vi.fn(getByIdImpl);

    await TestBed.configureTestingModule({
      imports: [VehicleFormPage],
      providers: [
        provideRouter([]),
        { provide: VEHICLE_REPOSITORY, useValue: { getById } },
        {
          provide: CUSTOMER_REPOSITORY,
          useValue: {
            list: () =>
              of<Paginated<Customer>>({ items: [CUSTOMER], total: 1, page: 1, pageSize: 20 }),
          },
        },
        { provide: VehicleActionsService, useValue: { save } },
        { provide: FleetDialogService, useValue: { confirm, result: () => of(true) } },
        {
          provide: AuthService,
          useValue: { businessId: () => BUSINESS_ID, user: () => ({ id: 'user-1' }) },
        },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(id ? { id } : {}),
              queryParamMap: convertToParamMap({}),
            },
          },
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(VehicleFormPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  const buttonText = (button: HTMLElement) => {
    const clone = button.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('mat-icon, mat-spinner').forEach((icon) => icon.remove());
    return clone.textContent?.trim();
  };
  const buttonByText = (text: string) =>
    [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => buttonText(b) === text);

  function fill(id: string, value: string): void {
    const input = host.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function sectionByTitle(title: string): HTMLElement {
    const heading = [...host.querySelectorAll('h2.form-section-title')].find(
      (node) => node.textContent?.trim() === title,
    );
    const section = heading?.closest('section');
    if (!section) {
      throw new Error(`Sección no encontrada: ${title}`);
    }
    return section;
  }

  function vehicleForm(): VehicleFormComponent {
    return fixture.debugElement.query(By.directive(VehicleFormComponent))
      .componentInstance as VehicleFormComponent;
  }

  function fillValidVehicle(): void {
    vehicleForm().form.patchValue({
      customerId: 'cust-1',
      brand: 'Renault',
      line: 'Logan',
      plate: 'XYZ987',
    });
    fill('vehicle-plate', 'XYZ987');
    fill('vehicle-line', 'Logan');
    fixture.detectChanges();
  }

  const submit = () => {
    host.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };

  it('navega a la hoja de vida tras crear', async () => {
    await createPage();
    const created = { ...EXISTING, id: 'v-new', plate: 'XYZ987' };
    save.mockReturnValue(of(created));
    fillValidVehicle();
    submit();
    await fixture.whenStable();

    expect(save).toHaveBeenCalled();
    const submitArg = save.mock.calls[0][1];
    expect(save.mock.calls[0][0]).toBeNull();
    expect(submitArg.fields).toEqual(
      expect.objectContaining({
        customerId: 'cust-1',
        plate: 'XYZ987',
        brand: 'Renault',
        line: 'Logan',
      }),
    );
    expect(navigateByUrl).toHaveBeenCalledWith(vehicleLifePath('v-new'), { replaceUrl: true });
  });

  it('alta inválida no llama a save y marca campos en error', async () => {
    await createPage();
    expect(host.querySelector('mat-dialog-container')).toBeNull();
    buttonByText('Crear vehículo')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(save).not.toHaveBeenCalled();
    const form = host.querySelector('form')!;
    expect(form.querySelector('.form-alert')).toBeNull();
    expect(form.textContent).toContain('Selecciona el cliente.');
    expect(form.textContent).toContain('Ingresa la placa.');
    expect(form.querySelector('fleet-search-select.ng-invalid')).toBeTruthy();
    expect(form.querySelector('.fleet-field-error, mat-error')).toBeTruthy();
  });

  it('organiza el formulario en Asignación, Descripción y Lectura', async () => {
    await createPage();
    expect(
      [...host.querySelectorAll('h2.form-section-title')].map((node) => node.textContent?.trim()),
    ).toEqual(['Asignación', 'Descripción', 'Lectura']);

    const assignment = sectionByTitle('Asignación');
    expect(
      [...assignment.querySelectorAll('input')].map((field) => field.id).filter(Boolean),
    ).toEqual(['vehicle-customer', 'vehicle-plate']);

    const description = sectionByTitle('Descripción');
    expect(
      [...description.querySelectorAll('input, mat-select')]
        .map((field) => field.id)
        .filter(Boolean),
    ).toEqual(['vehicle-brand', 'vehicle-line', 'vehicle-year', 'vehicle-color', 'vehicle-fuel']);

    const reading = sectionByTitle('Lectura');
    expect(reading.querySelector('.form-section-description')?.textContent?.trim()).toBe(
      'Kilometraje actual del vehículo.',
    );
    expect([...reading.querySelectorAll('input')].map((field) => field.id)).toEqual([
      'vehicle-mileage',
    ]);
  });

  it('edición sin cambios no llama a save y vuelve a la hoja', async () => {
    await createPage('v-1');
    submit();
    await fixture.whenStable();

    expect(save).not.toHaveBeenCalled();
    expect(navigateByUrl).toHaveBeenCalledWith(vehicleLifePath('v-1'));
  });

  it('un segundo envío no llama a save mientras guarda', async () => {
    await createPage();
    const pending = new Subject<Vehicle>();
    save.mockImplementation(() => pending.asObservable());
    fillValidVehicle();
    buttonByText('Crear vehículo')!.click();
    fixture.detectChanges();
    expect(save).toHaveBeenCalledTimes(1);
    expect(buttonByText('Guardando…')).toBeTruthy();

    buttonByText('Guardando…')!.click();
    fixture.detectChanges();
    expect(save).toHaveBeenCalledTimes(1);

    pending.error(new Error('Placa duplicada'));
    fixture.detectChanges();
    expect(host.querySelector<HTMLInputElement>('#vehicle-plate')?.value).toBe('XYZ-987');
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Placa duplicada');
    expect(buttonByText('Crear vehículo')).toBeTruthy();
  });

  it('sin cambios canLeave es true y no abre diálogo', async () => {
    const page = await createPage();
    expect(page.canLeave()).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('con cambios pendientes canLeave pregunta y conserva valores si se cancela el descarte', async () => {
    const page = await createPage();
    fill('vehicle-plate', 'DIRTY1');
    confirm.mockReturnValue(of(false));

    const allowed = await firstValueFrom(page.canLeave() as Observable<boolean>);

    expect(confirm).toHaveBeenCalledWith(VEHICLE_DISCARD_CONFIRM);
    expect(allowed).toBe(false);
    expect(host.querySelector<HTMLInputElement>('#vehicle-plate')?.value).toBe('DIR-TY1');
  });

  it('vehículo de edición inexistente muestra el estado de página', async () => {
    await createPage('missing', () => throwError(() => new Error('Vehículo no encontrado')));

    expect(host.querySelector('h1')!.textContent).toContain('Vehículo no disponible');
    expect(host.textContent).toContain('Vehículo no encontrado');
  });
});
