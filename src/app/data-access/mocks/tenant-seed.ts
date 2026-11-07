/**
 * Segundo tenant de demo: prueba de aislamiento multiempresa.
 *
 * “Lubricantes del Norte” es otro cliente de KONTI, no un Customer COMPANY
 * del taller demo. Semilla mínima (admin, un cliente, un vehículo, catálogo).
 */
import { Business, Customer, Product, ServiceType, User, Vehicle } from '../models';

export const NORTE_BUSINESS_ID = 'biz-002';

const stamp = '2026-01-15T08:00:00.000Z';

export const norteBusiness: Business = {
  id: NORTE_BUSINESS_ID,
  name: 'Lubricantes del Norte',
  nit: '901987654-3',
  status: 'ACTIVE',
  createdAt: stamp,
  updatedAt: stamp,
};

export const norteAdmin: User = {
  id: 'user-norte-admin',
  businessId: NORTE_BUSINESS_ID,
  email: 'admin@norte.local',
  fullName: 'Admin Norte',
  phone: '3000000099',
  status: 'ACTIVE',
  roleCodes: ['ADMIN'],
  createdAt: stamp,
  updatedAt: stamp,
};

export const norteCustomers: Customer[] = [
  {
    id: 'cust-norte-001',
    businessId: NORTE_BUSINESS_ID,
    type: 'COMPANY',
    status: 'ACTIVE',
    nit: '890123456-1',
    legalName: 'Rutas de la Guajira S.A.S.',
    tradeName: 'Rutas de la Guajira',
    contactName: 'Elena Díaz',
    phone: '3005550101',
    email: 'ops@guajira.local',
    createdAt: stamp,
    updatedAt: stamp,
  },
];

export const norteVehicles: Vehicle[] = [
  {
    id: 'veh-norte-001',
    businessId: NORTE_BUSINESS_ID,
    customerId: 'cust-norte-001',
    fleetId: null,
    plate: 'NOR321',
    brand: 'Kenworth',
    line: 'T680',
    year: 2021,
    vehicleType: 'CAMION',
    color: 'Blanco',
    fuelType: 'DIESEL',
    currentMileage: 210400,
    status: 'ACTIVE',
    createdAt: stamp,
    updatedAt: stamp,
  },
];

export const norteServiceTypes: ServiceType[] = [
  {
    id: 'st-norte-oil',
    businessId: NORTE_BUSINESS_ID,
    code: 'CAMBIO_ACEITE',
    name: 'Cambio de aceite',
    category: 'MANTENIMIENTO',
    status: 'ACTIVE',
    parameters: { defaultEveryKm: 8000, defaultEveryMonths: 4 },
    createdAt: stamp,
    updatedAt: stamp,
  },
];

export const norteProducts: Product[] = [
  {
    id: 'prod-norte-001',
    businessId: NORTE_BUSINESS_ID,
    sku: 'OIL-15W40',
    name: 'Aceite 15W40 diésel',
    category: 'ACEITES',
    unit: 'L',
    stock: 40,
    minStock: 8,
    cost: 22000,
    price: 35000,
    status: 'ACTIVE',
    createdAt: stamp,
    updatedAt: stamp,
  },
];
