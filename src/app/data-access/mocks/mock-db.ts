/**
 * Estado en memoria del frontend cuando `useMocks` está activo.
 *
 * Incluye **dos tenants**: Taller Demo Fleet (`biz-001`) y Lubricantes del
 * Norte (`biz-002`). El operador demo tiene membresía en ambos.
 *
 * Incluye usuarios de demo para resolver nombres de auditoría en la hoja de
 * vida y semilla de `audit_logs` de la orden 000124.
 *
 * Relacionados: docs/api-contracts/07-audit.md.
 */
import { stockAfterMovement } from '../suggestions/inventory-stock';
import {
  Attachment,
  AuditLog,
  AuditLogMetadata,
  Business,
  Customer,
  Fleet,
  FleetVehicle,
  InventoryMovement,
  MaintenanceSchedule,
  AppNotification,
  Product,
  Role,
  UserBusinessMembership,
  ServiceAuthorization,
  Sale,
  SalePayment,
  ServiceOrder,
  ServiceProductSuggestion,
  ServiceProductVehicleRule,
  ServiceType,
  User,
  Vehicle,
  VehicleDocument,
  VehicleMileageLog,
} from '../models';
import {
  NORTE_BUSINESS_ID,
  norteAdmin,
  norteBusiness,
  norteCustomers,
  norteProducts,
  norteServiceTypes,
  norteVehicles,
} from './tenant-seed';

const now = () => new Date().toISOString();
const BUSINESS_ID = 'biz-001';

/** ~80 flotas para ejercitar paginación, búsqueda y orden en el mock. */
function buildDemoFleets(): Fleet[] {
  const stamp = now();
  const cities = ['Barranquilla', 'Santa Marta', 'Valledupar', 'Sincelejo', 'Montería', 'Riohacha'];
  const first: Fleet = {
    id: 'fleet-001',
    businessId: BUSINESS_ID,
    customerId: 'cust-002',
    name: 'Flota Cartagena',
    description: 'Operación costa',
    status: 'ACTIVE',
    createdAt: stamp,
    updatedAt: stamp,
  };
  const rest: Fleet[] = [];
  for (let i = 2; i <= 80; i += 1) {
    const city = cities[i % cities.length];
    rest.push({
      id: `fleet-${String(i).padStart(3, '0')}`,
      businessId: BUSINESS_ID,
      customerId: i % 3 === 0 ? 'cust-003' : 'cust-002',
      name: i % 11 === 0 ? `Ruta ${city} ${i}` : `Flota ${city} ${i}`,
      status: i % 8 === 0 ? 'INACTIVE' : 'ACTIVE',
      createdAt: stamp,
      updatedAt: stamp,
    });
  }
  return [first, ...rest];
}

const STATUSES: ServiceOrder['status'][] = [
  'OPEN',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'DRAFT',
  'OPEN',
];

/** ~60 órdenes para paginación, búsqueda por placa y estados mixtos. */
function buildDemoOrders(): ServiceOrder[] {
  const vehicles = [
    { id: 'veh-001', customerId: 'cust-001', currentMileage: 85430 },
    { id: 'veh-002', customerId: 'cust-002', currentMileage: 120200 },
    { id: 'veh-003', customerId: 'cust-002', currentMileage: 64310 },
    { id: 'veh-004', customerId: 'cust-002', currentMileage: 28100 },
    { id: 'veh-005', customerId: 'cust-002', currentMileage: 91000 },
  ];
  const types = [
    {
      id: 'st-oil',
      code: 'CAMBIO_ACEITE',
      name: 'Cambio de aceite',
    },
    {
      id: 'st-filter',
      code: 'CAMBIO_FILTRO',
      name: 'Cambio de filtro',
    },
    {
      id: 'st-brakes',
      code: 'REVISION_FRENOS',
      name: 'Revisión de frenos',
    },
  ];
  const first: ServiceOrder = {
    id: 'ord-001',
    businessId: BUSINESS_ID,
    orderNumber: '000124',
    customerId: 'cust-001',
    vehicleId: 'veh-001',
    status: 'COMPLETED',
    openedAt: '2026-10-12T14:00:00.000Z',
    closedAt: '2026-10-12T16:30:00.000Z',
    mileage: 84200,
    technicianUserId: 'user-tech',
    operatorUserId: 'user-operator',
    closedByUserId: 'user-operator',
    observations: 'Cambio de aceite y filtro.',
    items: [
      {
        id: 'oi-001',
        serviceTypeId: 'st-oil',
        serviceTypeCode: 'CAMBIO_ACEITE',
        serviceTypeName: 'Cambio de aceite',
        productUsages: [
          {
            productId: 'prod-001',
            productName: 'Aceite 5W30',
            sku: 'OIL-5W30',
            quantity: 4,
            unit: 'L',
          },
        ],
      },
    ],
    nextMaintenanceMileage: 94200,
    nextMaintenanceDate: '2026-04-12',
    maintenanceRule: 'WHICHEVER_FIRST',
    createdAt: '2026-10-12T14:00:00.000Z',
    updatedAt: '2026-10-12T16:30:00.000Z',
    createdBy: 'user-operator',
    updatedBy: 'user-operator',
  };
  const rest: ServiceOrder[] = [];
  for (let i = 2; i <= 60; i += 1) {
    const vehicle = vehicles[i % vehicles.length];
    const status = STATUSES[i % STATUSES.length];
    const typeA = types[i % types.length];
    const typeB = types[(i + 1) % types.length];
    const multi = i % 5 === 0;
    const day = String((i % 27) + 1).padStart(2, '0');
    const openedAt = `2026-09-${day}T10:00:00.000Z`;
    const closed = status === 'COMPLETED' || status === 'CANCELLED';
    rest.push({
      id: `ord-${String(i).padStart(3, '0')}`,
      businessId: BUSINESS_ID,
      orderNumber: String(123 + i).padStart(6, '0'),
      customerId: vehicle.customerId,
      vehicleId: vehicle.id,
      status,
      openedAt,
      closedAt: closed ? `2026-09-${day}T16:00:00.000Z` : null,
      mileage: vehicle.currentMileage,
      technicianUserId: 'user-tech',
      operatorUserId: 'user-operator',
      closedByUserId: closed && status === 'COMPLETED' ? 'user-operator' : undefined,
      observations: i % 4 === 0 ? 'Observación de taller.' : undefined,
      items: multi
        ? [
            {
              id: `oi-${i}-a`,
              serviceTypeId: typeA.id,
              serviceTypeCode: typeA.code,
              serviceTypeName: typeA.name,
              notes: i % 7 === 0 ? 'Revisar nivel.' : undefined,
              productUsages: [],
            },
            {
              id: `oi-${i}-b`,
              serviceTypeId: typeB.id,
              serviceTypeCode: typeB.code,
              serviceTypeName: typeB.name,
              productUsages: [],
            },
          ]
        : [
            {
              id: `oi-${i}`,
              serviceTypeId: typeA.id,
              serviceTypeCode: typeA.code,
              serviceTypeName: typeA.name,
              productUsages:
                typeA.code === 'CAMBIO_ACEITE'
                  ? [
                      {
                        productId: 'prod-001',
                        productName: 'Aceite 5W30',
                        sku: 'OIL-5W30',
                        quantity: 4,
                        unit: 'L',
                      },
                    ]
                  : [],
            },
          ],
      createdAt: openedAt,
      updatedAt: openedAt,
      createdBy: 'user-operator',
      updatedBy: 'user-operator',
    });
  }
  return [first, ...rest];
}

export class MockDb {
  businesses: Business[] = [
    {
      id: BUSINESS_ID,
      name: 'Taller Demo Fleet',
      nit: '900123456-1',
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    norteBusiness,
  ];

  /** Primer tenant (compatibilidad de specs que leen `mockDb.business`). */
  get business(): Business {
    return this.businesses[0];
  }

  roles: Role[] = [];
  /** Contraseñas de demo; no viajan en `User`. Semilla: `demo123`. */
  userPasswords: Record<string, string> = {};

  memberships: UserBusinessMembership[] = [
    { userId: 'user-admin', businessId: BUSINESS_ID, roleCodes: ['ADMIN'], status: 'ACTIVE' },
    { userId: 'user-operator', businessId: BUSINESS_ID, roleCodes: ['OPERATOR'], status: 'ACTIVE' },
    { userId: 'user-tech', businessId: BUSINESS_ID, roleCodes: ['TECHNICIAN'], status: 'ACTIVE' },
    {
      userId: 'user-norte-admin',
      businessId: NORTE_BUSINESS_ID,
      roleCodes: ['ADMIN'],
      status: 'ACTIVE',
    },
    {
      userId: 'user-operator',
      businessId: NORTE_BUSINESS_ID,
      roleCodes: ['OPERATOR'],
      status: 'ACTIVE',
    },
  ];

  users: User[] = [
    {
      id: 'user-admin',
      businessId: BUSINESS_ID,
      email: 'admin@fleet.local',
      fullName: 'Admin Demo',
      phone: '3000000001',
      status: 'ACTIVE',
      roleCodes: ['ADMIN'],
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'user-operator',
      businessId: BUSINESS_ID,
      email: 'operador@fleet.local',
      fullName: 'Operador Demo',
      status: 'ACTIVE',
      roleCodes: ['OPERATOR'],
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'user-tech',
      businessId: BUSINESS_ID,
      email: 'tecnico@fleet.local',
      fullName: 'Carlos Pérez',
      status: 'ACTIVE',
      roleCodes: ['TECHNICIAN'],
      createdAt: now(),
      updatedAt: now(),
    },
    norteAdmin,
  ];

  customers: Customer[] = [
    {
      id: 'cust-001',
      businessId: BUSINESS_ID,
      type: 'PERSON',
      status: 'ACTIVE',
      documentType: 'CC',
      documentNumber: '1234567890',
      firstName: 'Juan',
      lastName: 'Pérez',
      phone: '3001112233',
      email: 'juan@example.com',
      address: 'Cartagena',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'cust-002',
      businessId: BUSINESS_ID,
      type: 'COMPANY',
      status: 'ACTIVE',
      nit: '800999888-1',
      legalName: 'Transportes ABC S.A.S.',
      tradeName: 'ABC Flotas',
      contactName: 'María López',
      phone: '3002223344',
      email: 'flotas@abc.com',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'cust-003',
      businessId: BUSINESS_ID,
      type: 'COMPANY',
      status: 'ACTIVE',
      nit: '901222333-4',
      legalName: 'Logística Magdalena S.A.S.',
      tradeName: 'Magdalena Cargo',
      contactName: 'Ana Ruiz',
      phone: '3003334455',
      email: 'ops@magdalena.local',
      createdAt: now(),
      updatedAt: now(),
    },
    ...norteCustomers,
  ];

  fleets: Fleet[] = buildDemoFleets();

  fleetVehicles: FleetVehicle[] = [
    {
      id: 'fv-001',
      businessId: BUSINESS_ID,
      fleetId: 'fleet-001',
      vehicleId: 'veh-002',
      assignedAt: now(),
    },
    {
      id: 'fv-002',
      businessId: BUSINESS_ID,
      fleetId: 'fleet-001',
      vehicleId: 'veh-003',
      assignedAt: now(),
    },
    {
      id: 'fv-003',
      businessId: BUSINESS_ID,
      fleetId: 'fleet-001',
      vehicleId: 'veh-004',
      assignedAt: now(),
    },
  ];

  vehicles: Vehicle[] = [
    {
      id: 'veh-001',
      businessId: BUSINESS_ID,
      customerId: 'cust-001',
      fleetId: null,
      plate: 'ABC123',
      vin: 'JTDBR32E720000001',
      brand: 'Toyota',
      line: 'Corolla',
      model: 'Corolla',
      year: 2020,
      vehicleType: 'SEDAN',
      color: 'Blanco',
      fuelType: 'GASOLINA',
      engineCapacity: '1.8',
      currentMileage: 85430,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'veh-002',
      businessId: BUSINESS_ID,
      customerId: 'cust-002',
      fleetId: 'fleet-001',
      plate: 'XYZ456',
      brand: 'Chevrolet',
      line: 'N300',
      year: 2019,
      vehicleType: 'VAN',
      color: 'Gris',
      fuelType: 'GASOLINA',
      currentMileage: 120200,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'veh-003',
      businessId: BUSINESS_ID,
      customerId: 'cust-002',
      fleetId: 'fleet-001',
      plate: 'KLM789',
      brand: 'Chevrolet',
      line: 'NPR',
      year: 2021,
      vehicleType: 'CAMION',
      color: 'Blanco',
      fuelType: 'DIESEL',
      currentMileage: 64310,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'veh-004',
      businessId: BUSINESS_ID,
      customerId: 'cust-002',
      fleetId: 'fleet-001',
      plate: 'QWE321',
      brand: 'Foton',
      line: 'Aumark',
      year: 2022,
      vehicleType: 'CAMION',
      color: 'Rojo',
      fuelType: 'DIESEL',
      currentMileage: 28100,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'veh-005',
      businessId: BUSINESS_ID,
      customerId: 'cust-002',
      fleetId: null,
      plate: 'RST654',
      brand: 'Renault',
      line: 'Master',
      year: 2020,
      vehicleType: 'VAN',
      color: 'Azul',
      fuelType: 'DIESEL',
      currentMileage: 91000,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    ...norteVehicles,
  ];

  mileageLogs: VehicleMileageLog[] = [
    {
      id: 'ml-000',
      businessId: BUSINESS_ID,
      vehicleId: 'veh-001',
      mileage: 84200,
      recordedAt: '2026-10-12T16:30:00.000Z',
      source: 'SERVICE_ORDER',
      recordedBy: 'user-operator',
      sourceId: 'ord-001',
    },
    {
      id: 'ml-001',
      businessId: BUSINESS_ID,
      vehicleId: 'veh-001',
      mileage: 85430,
      recordedAt: now(),
      source: 'MANUAL',
      recordedBy: 'user-admin',
    },
  ];

  serviceTypes: ServiceType[] = [
    {
      id: 'st-oil',
      businessId: BUSINESS_ID,
      code: 'CAMBIO_ACEITE',
      name: 'Cambio de aceite',
      category: 'MANTENIMIENTO',
      status: 'ACTIVE',
      parameters: { defaultEveryKm: 10000, defaultEveryMonths: 6 },
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'st-filter',
      businessId: BUSINESS_ID,
      code: 'CAMBIO_FILTRO',
      name: 'Cambio de filtro',
      category: 'MANTENIMIENTO',
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'st-brakes',
      businessId: BUSINESS_ID,
      code: 'REVISION_FRENOS',
      name: 'Revisión de frenos',
      category: 'MANTENIMIENTO',
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    ...norteServiceTypes,
  ];

  products: Product[] = [
    {
      id: 'prod-001',
      businessId: BUSINESS_ID,
      sku: 'OIL-5W30',
      name: 'Aceite 5W30',
      category: 'ACEITES',
      brand: 'Mobil',
      unit: 'L',
      stock: 80,
      minStock: 20,
      cost: 18000,
      price: 28000,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'prod-002',
      businessId: BUSINESS_ID,
      sku: 'FILT-OIL-TOY',
      name: 'Filtro de aceite Toyota',
      category: 'FILTROS',
      brand: 'Toyota',
      unit: 'UND',
      stock: 25,
      minStock: 5,
      cost: 25000,
      price: 45000,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'prod-003',
      businessId: BUSINESS_ID,
      sku: 'OIL-0W20',
      name: 'Aceite 0W20',
      category: 'ACEITES',
      brand: 'Mobil',
      unit: 'L',
      stock: 40,
      minStock: 8,
      cost: 22000,
      price: 36000,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'prod-004',
      businessId: BUSINESS_ID,
      sku: 'OIL-OLD',
      name: 'Aceite fuera de catálogo',
      category: 'ACEITES',
      unit: 'L',
      stock: 3,
      minStock: 0,
      cost: 8000,
      price: 10000,
      status: 'INACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    ...norteProducts,
  ];

  serviceSuggestions: ServiceProductSuggestion[] = [
    {
      id: 'sug-oil',
      businessId: BUSINESS_ID,
      serviceTypeId: 'st-oil',
      productId: 'prod-001',
      defaultQuantity: 4,
      unit: 'L',
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'sug-filter',
      businessId: BUSINESS_ID,
      serviceTypeId: 'st-filter',
      productId: 'prod-002',
      defaultQuantity: 1,
      unit: 'UND',
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'sug-brakes',
      businessId: BUSINESS_ID,
      serviceTypeId: 'st-brakes',
      productId: 'prod-002',
      defaultQuantity: 2,
      unit: 'UND',
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
  ];

  serviceProductRules: ServiceProductVehicleRule[] = [
    {
      id: 'rule-toyota',
      businessId: BUSINESS_ID,
      suggestionId: 'sug-oil',
      serviceTypeId: 'st-oil',
      brand: 'Toyota',
      effect: 'ADJUST_QUANTITY',
      quantity: 6,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'rule-corolla',
      businessId: BUSINESS_ID,
      suggestionId: 'sug-oil',
      serviceTypeId: 'st-oil',
      brand: 'Toyota',
      line: 'Corolla',
      year: 2020,
      engineCapacity: '1.8',
      effect: 'ADJUST_QUANTITY',
      quantity: 5,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'rule-n300',
      businessId: BUSINESS_ID,
      suggestionId: 'sug-oil',
      serviceTypeId: 'st-oil',
      brand: 'Chevrolet',
      line: 'N300',
      effect: 'SUBSTITUTE',
      substituteProductId: 'prod-003',
      quantity: 3,
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
  ];

  serviceAuthorizations: ServiceAuthorization[] = [];

  inventoryMovements: InventoryMovement[] = [];
  /** Moneda por defecto de la empresa. Cada venta copia el código; no queda fijo en la pantalla. */
  commercialCurrency: { code: string; scale: number } = { code: 'COP', scale: 0 };
  sales: Sale[] = [];
  salePayments: SalePayment[] = [];
  nextSaleNumber = 1;
  serviceOrders: ServiceOrder[] = buildDemoOrders();
  attachments: Attachment[] = [
    {
      id: 'att-ord-1',
      businessId: BUSINESS_ID,
      entityType: 'SERVICE_ORDER',
      entityId: 'ord-001',
      fileName: 'tablero.svg',
      mimeType: 'image/svg+xml',
      sizeBytes: 1200,
      url: '/mock/evidence-board.svg',
      uploadedAt: '2026-10-12T16:28:00.000Z',
      uploadedBy: 'user-tech',
      uploadedByName: 'Carlos Pérez',
      label: 'Tablero al cierre',
    },
    {
      id: 'att-ord-2',
      businessId: BUSINESS_ID,
      entityType: 'SERVICE_ORDER',
      entityId: 'ord-001',
      fileName: 'remision.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 8400,
      url: '/mock/evidence-note.svg',
      uploadedAt: '2026-10-12T16:29:00.000Z',
      uploadedBy: 'user-tech',
      uploadedByName: 'Carlos Pérez',
      label: 'Remisión',
    },
  ];
  maintenanceSchedules: MaintenanceSchedule[] = [
    {
      id: 'ms-001',
      businessId: BUSINESS_ID,
      vehicleId: 'veh-001',
      serviceTypeId: 'st-oil',
      serviceTypeCode: 'CAMBIO_ACEITE',
      ruleType: 'WHICHEVER_FIRST',
      everyKm: 10000,
      everyMonths: 6,
      nextDueMileage: 94200,
      nextDueDate: '2026-04-12',
      lastServiceMileage: 84200,
      lastServiceDate: '2026-10-12',
      status: 'SCHEDULED',
      sourceOrderId: 'ord-001',
      createdAt: '2026-10-12T16:30:00.000Z',
      updatedAt: '2026-10-12T16:30:00.000Z',
    },
    {
      id: 'ms-002',
      businessId: BUSINESS_ID,
      vehicleId: 'veh-002',
      serviceTypeId: 'st-oil',
      serviceTypeCode: 'CAMBIO_ACEITE',
      ruleType: 'WHICHEVER_FIRST',
      everyKm: 10000,
      everyMonths: 6,
      nextDueMileage: 118000,
      nextDueDate: '2026-09-01',
      lastServiceMileage: 108000,
      lastServiceDate: '2026-03-01',
      status: 'OVERDUE',
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: 'ms-003',
      businessId: BUSINESS_ID,
      vehicleId: 'veh-003',
      serviceTypeId: 'st-filter',
      serviceTypeCode: 'CAMBIO_FILTRO',
      ruleType: 'WHICHEVER_FIRST',
      everyKm: 15000,
      everyMonths: 8,
      nextDueMileage: 72000,
      nextDueDate: '2026-11-15',
      lastServiceMileage: 57000,
      lastServiceDate: '2026-06-01',
      status: 'UPCOMING',
      createdAt: now(),
      updatedAt: now(),
    },
  ];
  notifications: AppNotification[] = [];
  documents: VehicleDocument[] = [];
  auditLogs: AuditLog[] = [
    {
      id: 'audit-att-2',
      businessId: BUSINESS_ID,
      actorUserId: 'user-tech',
      action: 'ATTACHMENT_UPLOADED',
      entityType: 'ATTACHMENT',
      entityId: 'att-ord-2',
      metadata: {
        parentEntityType: 'SERVICE_ORDER',
        parentEntityId: 'ord-001',
        fileName: 'remision.pdf',
        mimeType: 'application/pdf',
        uploadedByName: 'Carlos Pérez',
      },
      createdAt: '2026-10-12T16:29:00.000Z',
    },
    {
      id: 'audit-att-1',
      businessId: BUSINESS_ID,
      actorUserId: 'user-tech',
      action: 'ATTACHMENT_UPLOADED',
      entityType: 'ATTACHMENT',
      entityId: 'att-ord-1',
      metadata: {
        parentEntityType: 'SERVICE_ORDER',
        parentEntityId: 'ord-001',
        fileName: 'tablero.svg',
        mimeType: 'image/svg+xml',
        uploadedByName: 'Carlos Pérez',
      },
      createdAt: '2026-10-12T16:28:00.000Z',
    },
    {
      id: 'audit-ord-complete',
      businessId: BUSINESS_ID,
      actorUserId: 'user-operator',
      action: 'SERVICE_ORDER_COMPLETED',
      entityType: 'SERVICE_ORDER',
      entityId: 'ord-001',
      metadata: {
        orderNumber: '000124',
        vehicleId: 'veh-001',
        mileage: 84200,
        closedAt: '2026-10-12T16:30:00.000Z',
        fromStatus: 'IN_PROGRESS',
        operatorUserId: 'user-operator',
        operatorName: 'Operador Demo',
        technicianUserId: 'user-tech',
        technicianName: 'Carlos Pérez',
        closedByUserId: 'user-operator',
        closedByName: 'Operador Demo',
      },
      createdAt: '2026-10-12T16:30:00.000Z',
    },
    {
      id: 'audit-ord-create',
      businessId: BUSINESS_ID,
      actorUserId: 'user-operator',
      action: 'SERVICE_ORDER_CREATED',
      entityType: 'SERVICE_ORDER',
      entityId: 'ord-001',
      metadata: {
        orderNumber: '000124',
        vehicleId: 'veh-001',
        customerId: 'cust-001',
        mileage: 84200,
        openedAt: '2026-10-12T14:00:00.000Z',
        createdByUserId: 'user-operator',
        createdByName: 'Operador Demo',
        operatorUserId: 'user-operator',
        operatorName: 'Operador Demo',
        technicianUserId: 'user-tech',
        technicianName: 'Carlos Pérez',
      },
      createdAt: '2026-10-12T14:00:00.000Z',
    },
  ];

  nextOrderNumber = 184;

  id(prefix: string): string {
    return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
  }

  stamp(): string {
    return now();
  }

  /**
   * Único escritor de stock del mock. El cierre de una orden también pasa
   * por aquí para no descontar por otro camino.
   */
  applyInventoryMovement(
    businessId: string,
    payload: Omit<InventoryMovement, 'id' | 'businessId' | 'balanceAfter' | 'createdAt'>,
  ): InventoryMovement {
    if (payload.operationKey) {
      const existing = this.inventoryMovements.find(
        (item) => item.businessId === businessId && item.operationKey === payload.operationKey,
      );
      if (existing) {
        return existing;
      }
    }
    const product = this.products.find(
      (item) => item.id === payload.productId && item.businessId === businessId,
    );
    if (!product) {
      throw new Error('Producto no encontrado');
    }
    const nextStock = stockAfterMovement(product.stock, payload.type, payload.quantity);
    const stamp = this.stamp();
    product.stock = nextStock;
    product.updatedAt = stamp;
    const movement: InventoryMovement = {
      ...payload,
      id: this.id('im'),
      businessId,
      balanceAfter: nextStock,
      createdAt: stamp,
    };
    this.inventoryMovements.unshift(movement);
    this.writeAudit({
      businessId,
      actorUserId: payload.createdBy || 'user-admin',
      action: 'INVENTORY_MOVEMENT_CREATED',
      entityType: 'INVENTORY_MOVEMENT',
      entityId: movement.id,
      createdAt: stamp,
      metadata: {
        productId: product.id,
        productName: product.name,
        relatedEntityType: payload.relatedEntityType,
        relatedEntityId: payload.relatedEntityId,
      },
    });
    return movement;
  }

  userName(userId?: string | null): string | undefined {
    if (!userId) {
      return undefined;
    }
    return this.users.find((user) => user.id === userId)?.fullName;
  }

  businessById(id: string): Business | undefined {
    return this.businesses.find((item) => item.id === id);
  }

  writeAudit(entry: {
    businessId: string;
    actorUserId: string;
    action: AuditLog['action'];
    entityType: string;
    entityId: string;
    metadata?: AuditLogMetadata;
    createdAt?: string;
  }): void {
    this.auditLogs.unshift({
      id: this.id('audit'),
      businessId: entry.businessId,
      actorUserId: entry.actorUserId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      metadata: entry.metadata,
      createdAt: entry.createdAt ?? this.stamp(),
    });
  }
}

export const mockDb = new MockDb();
