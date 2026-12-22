/**
 * Ficha de orden: transiciones, evidencias e historial persistido.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { Attachment, AuditLog, ServiceOrder, Vehicle } from '../../data-access/models';
import {
  ATTACHMENT_REPOSITORY,
  CUSTOMER_REPOSITORY,
  INVENTORY_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  SERVICE_SUGGESTION_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { OrderDetailPage } from './order-detail.page';

const BUSINESS_ID = 'biz-test';

const openOrder: ServiceOrder = {
  id: 'ord-open',
  businessId: BUSINESS_ID,
  orderNumber: '000200',
  customerId: 'c-1',
  vehicleId: 'v-1',
  status: 'OPEN',
  openedAt: '2026-03-01T15:00:00Z',
  mileage: 12000,
  customerName: 'Juan Pérez',
  vehicleLabel: 'ABC123 · Toyota Corolla',
  technicianName: 'Carlos Pérez',
  items: [
    {
      id: 'i-1',
      serviceTypeId: 'st-oil',
      serviceTypeCode: 'CAMBIO_ACEITE',
      serviceTypeName: 'Cambio de aceite',
      productUsages: [],
    },
    {
      id: 'i-2',
      serviceTypeId: 'st-brakes',
      serviceTypeCode: 'REVISION_FRENOS',
      serviceTypeName: 'Revisión de frenos',
      notes: 'Chirrido',
      productUsages: [],
    },
  ],
  createdAt: '2026-03-01T15:00:00Z',
  updatedAt: '2026-03-01T15:00:00Z',
};

const vehicle: Vehicle = {
  id: 'v-1',
  businessId: BUSINESS_ID,
  customerId: 'c-1',
  plate: 'ABC123',
  brand: 'Toyota',
  line: 'Corolla',
  currentMileage: 15000,
  status: 'ACTIVE',
  createdAt: '2026-03-01T15:00:00Z',
  updatedAt: '2026-03-01T15:00:00Z',
};

describe('OrderDetailPage', () => {
  let fixture: ComponentFixture<OrderDetailPage>;
  let host: HTMLElement;
  let changeStatus: ReturnType<typeof vi.fn>;
  let complete: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let confirm: ReturnType<typeof vi.fn>;

  async function setup(
    order: ServiceOrder = openOrder,
    can: Partial<Record<FleetPermission, boolean>> = {},
  ): Promise<void> {
    changeStatus = vi.fn(() => of({ ...order, status: 'IN_PROGRESS' as const }));
    complete = vi.fn(() => of({ ...order, status: 'COMPLETED' as const }));
    update = vi.fn((_b: string, _id: string, payload: Partial<ServiceOrder>) =>
      of({ ...order, ...payload }),
    );
    confirm = vi.fn(() => of(true));
    const params = convertToParamMap({ id: order.id });
    await TestBed.configureTestingModule({
      imports: [OrderDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: SERVICE_ORDER_REPOSITORY,
          useValue: {
            getById: () => of(order),
            update,
            changeStatus,
            complete,
            listAuthorizations: () => of([]),
            listActivity: () =>
              of([
                {
                  id: 'a1',
                  businessId: BUSINESS_ID,
                  actorUserId: 'u-1',
                  action: 'SERVICE_ORDER_CREATED',
                  entityType: 'SERVICE_ORDER',
                  entityId: order.id,
                  createdAt: order.createdAt,
                  metadata: { createdByName: 'Operador Demo' },
                } satisfies AuditLog,
              ]),
          },
        },
        {
          provide: CUSTOMER_REPOSITORY,
          useValue: {
            getById: () =>
              of({
                id: 'c-1',
                businessId: BUSINESS_ID,
                type: 'PERSON' as const,
                status: 'ACTIVE' as const,
                firstName: 'Juan',
                lastName: 'Pérez',
                createdAt: openOrder.createdAt,
                updatedAt: openOrder.updatedAt,
              }),
          },
        },
        {
          provide: VEHICLE_REPOSITORY,
          useValue: { getById: () => of(vehicle) },
        },
        {
          provide: INVENTORY_REPOSITORY,
          useValue: { listProducts: () => of({ items: [], total: 0, page: 1, pageSize: 20 }) },
        },
        { provide: SERVICE_CATALOG_REPOSITORY, useValue: { list: () => of([]) } },
        { provide: SERVICE_SUGGESTION_REPOSITORY, useValue: { resolve: () => of([]) } },
        {
          provide: MatDialog,
          useValue: { open: () => ({ afterClosed: () => of(16000) }) },
        },
        {
          provide: ATTACHMENT_REPOSITORY,
          useValue: {
            list: () => of([] as Attachment[]),
            upload: vi.fn(),
          },
        },
        {
          provide: AuthService,
          useValue: {
            businessId: () => BUSINESS_ID,
            user: () => ({ id: 'u-1', fullName: 'Admin Demo' }),
            requireUser: () => ({ id: 'u-1', fullName: 'Admin Demo' }),
          },
        },
        {
          provide: PermissionService,
          useValue: { can: (p: FleetPermission) => can[p] ?? true },
        },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
        {
          provide: FleetDialogService,
          useValue: { confirm, result: () => of(true) },
        },
        { provide: FleetToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: params,
              queryParamMap: convertToParamMap({}),
            },
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(OrderDetailPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const buttonText = (button: HTMLElement) => {
    const clone = button.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
    return clone.textContent?.trim();
  };

  it('entra en resumen: servicios visibles, sin captura de evidencias', async () => {
    await setup();
    expect(host.textContent).toContain('Orden #000200');
    expect(host.textContent).toContain('Cambio de aceite');
    expect(host.textContent).toContain('Revisión de frenos');
    expect(host.textContent).toContain('Chirrido');
    expect(host.textContent).toContain('Editar orden');
    expect(host.textContent).toContain('Iniciar ejecución');
    expect(host.querySelector('#order-evidence-label')).toBeNull();
    expect(host.textContent).not.toContain('Tomar evidencia');
    const lifeLink = host.querySelector('a[aria-label="Hoja de vida"]');
    expect(lifeLink).not.toBeNull();
    // Historial está en otra pestaña.
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('button[role="tab"]')];
    const historyTab = tabs.find((b) => buttonText(b).startsWith('Historial'))!;
    historyTab.click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Orden creada');
    expect(host.textContent).toContain('Operador Demo');
    // En resumen no hay «Cancelar» de edición (solo «Cancelar orden» en menú).
    const bareCancel = [...host.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => buttonText(b) === 'Cancelar',
    );
    expect(bareCancel).toBeUndefined();
  });

  it('el encabezado conserva el nombre de transición del listado', async () => {
    await setup();
    const h1 = host.querySelector<HTMLElement>('h1');
    expect(h1?.textContent).toContain('Orden #000200');
    expect(h1?.style.getPropertyValue('view-transition-name')).toBe('order-ord-open');
  });

  it('editar orden habilita captura sin cambiar estado', async () => {
    await setup();
    const enter = [...host.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => buttonText(b) === 'Editar orden',
    )!;
    enter.click();
    fixture.detectChanges();
    const evidenceTab = [...host.querySelectorAll<HTMLButtonElement>('button[role="tab"]')].find(
      (b) => buttonText(b).startsWith('Evidencias'),
    )!;
    evidenceTab.click();
    fixture.detectChanges();
    expect(host.querySelector('#order-evidence-label')).not.toBeNull();
    expect(host.textContent).toContain('Tomar evidencia');
    expect(host.textContent).toContain('Guardar');
    expect(host.textContent).toContain('Cancelar');
    expect(host.textContent).not.toContain('Hoja de vida');
    expect(changeStatus).not.toHaveBeenCalled();
  });

  it('Cancelar con cambios pide descartar', async () => {
    await setup();
    const enter = [...host.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => buttonText(b) === 'Editar orden',
    )!;
    enter.click();
    fixture.detectChanges();

    const page = fixture.componentInstance;
    page.onNotesDraft('nota sin guardar');
    fixture.detectChanges();

    const cancel = [...host.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => buttonText(b) === 'Cancelar',
    )!;
    cancel.click();
    fixture.detectChanges();

    expect(confirm).toHaveBeenCalled();
    const payload = confirm.mock.calls[0][0] as { title?: string };
    expect(payload.title).toBe('¿Descartar cambios?');
  });

  it('Cancelar sin cambios sale sin diálogo', async () => {
    await setup();
    const enter = [...host.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => buttonText(b) === 'Editar orden',
    )!;
    enter.click();
    fixture.detectChanges();

    const cancel = [...host.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => buttonText(b) === 'Cancelar',
    )!;
    cancel.click();
    fixture.detectChanges();

    expect(confirm).not.toHaveBeenCalled();
    expect(host.textContent).toContain('Editar orden');
  });

  it('iniciar ejecución llama changeStatus y pasa a modo trabajo', async () => {
    await setup();
    const start = [...host.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => buttonText(b) === 'Iniciar ejecución',
    )!;
    start.click();
    fixture.detectChanges();
    expect(changeStatus).toHaveBeenCalledWith(BUSINESS_ID, 'ord-open', 'IN_PROGRESS');
    expect(complete).not.toHaveBeenCalled();
    const evidenceTab = [...host.querySelectorAll<HTMLButtonElement>('button[role="tab"]')].find(
      (b) => buttonText(b).startsWith('Evidencias'),
    )!;
    evidenceTab.click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Tomar evidencia');
  });

  it('completar desde el menú pide km y llama complete', async () => {
    await setup();
    expect(host.textContent).toContain('Kilometraje');
    expect(host.textContent).toMatch(/12[.,]000 km/);
    expect(host.textContent).toMatch(/Vehículo 15[.,]000 km/);
    const more = host.querySelector(
      'button[aria-label="Más acciones de la orden"]',
    ) as HTMLButtonElement;
    more.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const done = [...document.querySelectorAll('button[mat-menu-item]')].find(
      (b) => buttonText(b as HTMLElement) === 'Completar',
    ) as HTMLButtonElement;
    expect(done).toBeTruthy();
    done.click();
    fixture.detectChanges();
    expect(update).toHaveBeenCalledWith(BUSINESS_ID, 'ord-open', { mileage: 16000 });
    expect(complete).toHaveBeenCalledWith(BUSINESS_ID, 'ord-open');
  });

  it('sin OrdersWrite no ofrece editar ni ciclo de vida', async () => {
    await setup(openOrder, {
      [FleetPermission.OrdersWrite]: false,
      [FleetPermission.OrdersComplete]: false,
    });
    expect(host.textContent).not.toContain('Iniciar ejecución');
    expect(host.textContent).not.toContain('Completar');
    expect(host.textContent).not.toContain('Editar orden');
  });

  it('una orden completada no ofrece captura de evidencias', async () => {
    await setup({ ...openOrder, status: 'COMPLETED' });
    expect(host.querySelector('#order-evidence-label')).toBeNull();
    expect(host.textContent).not.toContain('Tomar evidencia');
    expect(host.textContent).not.toContain('Editar orden');
  });

  describe('foco al terminar «Completar» (WCAG 2.4.3)', () => {
    const inProgress: ServiceOrder = { ...openOrder, status: 'IN_PROGRESS' };
    const primary = () => host.querySelector<HTMLButtonElement>('.order-primary-action');

    async function startCompletion(): Promise<{
      cta: HTMLButtonElement;
      result: Subject<ServiceOrder>;
    }> {
      await setup(inProgress);
      const result = new Subject<ServiceOrder>();
      complete.mockReturnValue(result);
      const cta = primary()!;
      cta.focus();
      cta.click();
      fixture.detectChanges();
      return { cta, result };
    }

    async function render(): Promise<void> {
      fixture.detectChanges();
      TestBed.tick();
      await fixture.whenStable();
    }

    it('mientras guarda, el CTA sigue enfocable: aria-disabled sin disabled nativo', async () => {
      const { cta } = await startCompletion();
      expect(buttonText(cta)).toBe('Procesando…');
      expect(cta.disabled).toBe(false);
      expect(cta.getAttribute('aria-disabled')).toBe('true');
      expect(document.activeElement).toBe(cta);
    });

    it('error: el foco sigue en «Completar»', async () => {
      const { cta, result } = await startCompletion();
      result.error(new Error('Inventario insuficiente'));
      await render();
      expect(primary()).toBe(cta);
      expect(buttonText(cta)).toBe('Completar');
      expect(document.activeElement).toBe(cta);
    });

    it('error con el foco perdido: vuelve al CTA, nunca a body', async () => {
      const { result } = await startCompletion();
      (document.activeElement as HTMLElement).blur();
      expect(document.activeElement).toBe(document.body);
      result.error(new Error('Inventario insuficiente'));
      await render();
      expect(document.activeElement).toBe(primary());
      expect(document.activeElement).not.toBe(document.body);
    });

    it('éxito: sin CTA (orden completada) el foco va al H1 de la página', async () => {
      const { result } = await startCompletion();
      result.next({ ...inProgress, status: 'COMPLETED' });
      result.complete();
      await render();
      expect(primary()).toBeNull();
      const h1 = host.querySelector<HTMLElement>('fleet-page-header h1')!;
      expect(document.activeElement).toBe(h1);
      expect(h1.tabIndex).toBe(-1);
    });
  });
});
