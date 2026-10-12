import {
  Attachment,
  AuditLog,
  Business,
  Customer,
  Fleet,
  FleetVehicle,
  InventoryMovement,
  MaintenanceSchedule,
  AppNotification,
  Product,
  ServiceOrder,
  ServiceType,
  User,
  Vehicle,
  VehicleDocument,
  VehicleMileageLog,
} from '../models';

const now = () => new Date().toISOString();
const BUSINESS_ID = 'biz-001';

export class MockDb {
  business: Business = {
    id: BUSINESS_ID,
    name: 'Taller Demo Fleet',
    nit: '900123456-1',
    status: 'ACTIVE',
    createdAt: now(),
    updatedAt: now(),
  };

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
  ];

  fleets: Fleet[] = [
    {
      id: 'fleet-001',
      businessId: BUSINESS_ID,
      customerId: 'cust-002',
      name: 'Flota Cartagena',
      description: 'Operación costa',
      status: 'ACTIVE',
      createdAt: now(),
      updatedAt: now(),
    },
  ];

  fleetVehicles: FleetVehicle[] = [
    {
      id: 'fv-001',
      businessId: BUSINESS_ID,
      fleetId: 'fleet-001',
      vehicleId: 'veh-002',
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
  ];

  mileageLogs: VehicleMileageLog[] = [
    {
      id: 'ml-001',
      businessId: BUSINESS_ID,
      vehicleId: 'veh-001',
      mileage: 85430,
      recordedAt: now(),
      source: 'MANUAL',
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
  ];

  inventoryMovements: InventoryMovement[] = [];
  serviceOrders: ServiceOrder[] = [];
  attachments: Attachment[] = [];
  maintenanceSchedules: MaintenanceSchedule[] = [];
  notifications: AppNotification[] = [];
  documents: VehicleDocument[] = [];
  auditLogs: AuditLog[] = [];

  nextOrderNumber = 125;

  id(prefix: string): string {
    return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
  }

  stamp(): string {
    return now();
  }
}

export const mockDb = new MockDb();
