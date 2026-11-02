/**
 * Pruebas del catálogo de servicios (SERVICE_CATALOG_SPEC.md).
 *
 * El alta sigue en la página. No hay acciones ni filas clicables.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { ServiceType } from '../../data-access/models';
import { SERVICE_CATALOG_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { CUSTOMER_DISCARD_CONFIRM } from '../customers/constants/customer-form.constants';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { ServiceCatalogPage } from './service-catalog.page';

const BUSINESS_ID = 'biz-test';

function serviceType(index: number): ServiceType {
  return {
    id: `s-${index}`,
    businessId: BUSINESS_ID,
    code: `TIPO_${index}`,
    name: `Tipo ${index}`,
    category: 'MANTENIMIENTO',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

describe('ServiceCatalogPage', () => {
  let fixture: ComponentFixture<ServiceCatalogPage>;
  let host: HTMLElement;
  let create: ReturnType<typeof vi.fn>;
  let confirm: ReturnType<typeof vi.fn>;
  let toastSuccess: ReturnType<typeof vi.fn>;

  async function setup(canWrite = true, count = 1): Promise<void> {
    create = vi.fn(() => of(serviceType(99)));
    confirm = vi.fn(() => of(true));
    toastSuccess = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ServiceCatalogPage],
      providers: [
        provideRouter([]),
        {
          provide: SERVICE_CATALOG_REPOSITORY,
          useValue: {
            list: () => of(Array.from({ length: count }, (_, i) => serviceType(i + 1))),
            create,
          },
        },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: PermissionService, useValue: { can: () => canWrite } },
        { provide: FleetDialogService, useValue: { confirm } },
        { provide: FleetToastService, useValue: { success: toastSuccess, error: vi.fn() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ServiceCatalogPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const buttonText = (button: HTMLElement) => {
    const clone = button.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
    return clone.textContent?.trim();
  };
  const buttonByText = (text: string) =>
    [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => buttonText(b) === text);

  it('resumen, CTA y enlace a productos sugeridos; sin menú de acciones', async () => {
    await setup(true, 2);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('2 tipos');
    expect(buttonByText('Nuevo tipo')?.querySelector('mat-icon')?.textContent?.trim()).toBe('add');
    expect(host.querySelector('td.actions-cell')).toBeNull();
    expect(host.querySelector('a.cell-link')?.textContent?.trim()).toBe('Productos');
  });

  it('sin permiso no hay CTA', async () => {
    await setup(false);
    expect(buttonByText('Nuevo tipo')).toBeUndefined();
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('1 tipo');
  });

  it('alta inválida no crea; válida envía ACTIVE y avisa', async () => {
    await setup();
    buttonByText('Nuevo tipo')!.click();
    fixture.detectChanges();
    buttonByText('Guardar')!.click();
    fixture.detectChanges();
    expect(create).not.toHaveBeenCalled();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'Código y nombre son obligatorios.',
    );

    const code = host.querySelector<HTMLInputElement>('#service-code')!;
    code.value = 'REVISION_FRENOS';
    code.dispatchEvent(new Event('input'));
    const name = host.querySelector<HTMLInputElement>('#service-name')!;
    name.value = 'Revisión de frenos';
    name.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    buttonByText('Guardar')!.click();
    fixture.detectChanges();
    expect(create).toHaveBeenCalledWith(
      BUSINESS_ID,
      expect.objectContaining({
        code: 'REVISION_FRENOS',
        name: 'Revisión de frenos',
        status: 'ACTIVE',
      }),
    );
    expect(toastSuccess).toHaveBeenCalledWith('Tipo de servicio creado');
  });

  it('descarte solo con cambios', async () => {
    await setup();
    buttonByText('Nuevo tipo')!.click();
    fixture.detectChanges();
    buttonByText('Cancelar')!.click();
    fixture.detectChanges();
    expect(confirm).not.toHaveBeenCalled();

    buttonByText('Nuevo tipo')!.click();
    fixture.detectChanges();
    const code = host.querySelector<HTMLInputElement>('#service-code')!;
    code.value = 'X';
    code.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    buttonByText('Cancelar')!.click();
    fixture.detectChanges();
    expect(confirm).toHaveBeenCalledWith(CUSTOMER_DISCARD_CONFIRM);
    expect(create).not.toHaveBeenCalled();
  });
});
