/**
 * Pruebas del catálogo de servicios (create/edit contextual + acciones).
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
import { SERVICE_CATALOG_ROW_ACTIONS } from './constants/service-catalog-form.constants';
import { ServiceCatalogPage } from './service-catalog.page';

const BUSINESS_ID = 'biz-test';

function serviceType(index: number, overrides: Partial<ServiceType> = {}): ServiceType {
  return {
    id: `s-${index}`,
    businessId: BUSINESS_ID,
    code: `TIPO_${index}`,
    name: `Tipo ${index}`,
    category: 'MANTENIMIENTO',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('ServiceCatalogPage', () => {
  let fixture: ComponentFixture<ServiceCatalogPage>;
  let host: HTMLElement;
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let confirm: ReturnType<typeof vi.fn>;
  let toastSuccess: ReturnType<typeof vi.fn>;

  async function setup(canWrite = true, count = 1, items?: ServiceType[]): Promise<void> {
    create = vi.fn(() => of(serviceType(99)));
    update = vi.fn((_biz: string, id: string, payload: Partial<ServiceType>) =>
      of(serviceType(1, { id, ...payload })),
    );
    confirm = vi.fn(() => of(true));
    toastSuccess = vi.fn();
    const listItems = items ?? Array.from({ length: count }, (_, i) => serviceType(i + 1));
    await TestBed.configureTestingModule({
      imports: [ServiceCatalogPage],
      providers: [
        provideRouter([]),
        {
          provide: SERVICE_CATALOG_REPOSITORY,
          useValue: {
            list: () => of(listItems),
            create,
            update,
          },
        },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: PermissionService, useValue: { can: () => canWrite } },
        { provide: FleetDialogService, useValue: { confirm } },
        {
          provide: FleetToastService,
          useValue: { success: toastSuccess, error: vi.fn() },
        },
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

  it('resumen, CTA y enlace a productos sugeridos', async () => {
    await setup(true, 2);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('2 tipos');
    expect(buttonByText('Nuevo tipo')?.querySelector('mat-icon')?.textContent?.trim()).toBe('add');
    expect(host.querySelector('a.cell-link')?.textContent?.trim()).toBe('Productos');
  });

  it('filtra por categoría exacta', async () => {
    await setup(true, 0, [
      serviceType(1, { category: 'MANTENIMIENTO' }),
      serviceType(2, { category: 'INSPECCIÓN', name: 'Inspección visual' }),
      serviceType(3, { category: 'MANTENIMIENTO', name: 'Otro mantenimiento' }),
    ]);
    expect(fixture.componentInstance.categoryOptions()).toEqual([
      { value: 'INSPECCIÓN', label: 'INSPECCIÓN' },
      { value: 'MANTENIMIENTO', label: 'MANTENIMIENTO' },
    ]);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('3 tipos');

    fixture.componentInstance.onFiltersChange({
      search: '',
      category: 'INSPECCIÓN',
      status: '',
    });
    fixture.detectChanges();
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('1 tipo');
    expect(host.querySelector('tr.mat-mdc-row')?.textContent).toContain('Inspección visual');
  });

  it('lista por código ascendente (numérico natural) y permite invertir', async () => {
    await setup(true, 0, [
      serviceType(10, { code: 'TIPO_10', name: 'Diez' }),
      serviceType(2, { code: 'TIPO_2', name: 'Dos' }),
      serviceType(1, { code: 'ABC', name: 'Letras' }),
    ]);
    const codes = () =>
      [...host.querySelectorAll('tr.mat-mdc-row td.cdk-column-code')].map((cell) =>
        cell.textContent?.trim(),
      );
    expect(codes()).toEqual(['ABC', 'TIPO_2', 'TIPO_10']);
    expect(host.querySelector('th .col-sort')).not.toBeNull();

    fixture.componentInstance.onSortChange({ sortBy: 'code', sortDir: 'desc' });
    fixture.detectChanges();
    expect(codes()).toEqual(['TIPO_10', 'TIPO_2', 'ABC']);

    fixture.componentInstance.onSortChange({ sortBy: 'name', sortDir: 'asc' });
    fixture.detectChanges();
    const names = [...host.querySelectorAll('tr.mat-mdc-row td.cdk-column-name')].map((cell) =>
      cell.textContent?.trim(),
    );
    expect(names).toEqual(['Diez', 'Dos', 'Letras']);
  });

  it('sin permiso no hay CTA ni acciones', async () => {
    await setup(false);
    expect(buttonByText('Nuevo tipo')).toBeUndefined();
    expect(fixture.componentInstance.rowActions()).toEqual([]);
  });

  it('alta inválida no crea; válida envía ACTIVE y avisa', async () => {
    await setup();
    buttonByText('Nuevo tipo')!.click();
    fixture.detectChanges();
    expect(host.querySelector('.create-panel-title')?.textContent?.trim()).toBe(
      'Nuevo tipo de servicio',
    );
    buttonByText('Guardar tipo')!.click();
    fixture.detectChanges();
    expect(create).not.toHaveBeenCalled();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'Código y nombre son obligatorios.',
    );

    const code = host.querySelector<HTMLInputElement>('#service-code')!;
    code.value = '  revision  frenos  ';
    code.dispatchEvent(new Event('input'));
    const name = host.querySelector<HTMLInputElement>('#service-name')!;
    name.value = '  Revisión   de frenos ';
    name.dispatchEvent(new Event('input'));
    const category = host.querySelector<HTMLInputElement>('#service-category')!;
    category.value = '   ';
    category.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    buttonByText('Guardar tipo')!.click();
    fixture.detectChanges();
    expect(create).toHaveBeenCalledWith(BUSINESS_ID, {
      code: 'REVISIONFRENOS',
      name: 'REVISIÓN DE FRENOS',
      category: undefined,
      description: undefined,
      status: 'ACTIVE',
    });
    expect(toastSuccess).toHaveBeenCalledWith('Tipo de servicio creado');
  });

  it('edición precarga, bloquea código y actualiza', async () => {
    await setup();
    fixture.componentInstance.onRowAction({
      action: { id: SERVICE_CATALOG_ROW_ACTIONS.edit, label: 'Editar' },
      row: serviceType(1, { description: 'Base' }),
    });
    fixture.detectChanges();
    expect(host.querySelector('.create-panel-title')?.textContent?.trim()).toBe(
      'Editar tipo de servicio',
    );
    expect(host.querySelector<HTMLInputElement>('#service-code')?.disabled).toBe(true);
    const name = host.querySelector<HTMLInputElement>('#service-name')!;
    name.value = 'Tipo actualizado';
    name.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    buttonByText('Guardar tipo')!.click();
    fixture.detectChanges();
    expect(update).toHaveBeenCalledWith(
      BUSINESS_ID,
      's-1',
      expect.objectContaining({ name: 'TIPO ACTUALIZADO' }),
    );
    expect(toastSuccess).toHaveBeenCalledWith('Tipo de servicio actualizado');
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
