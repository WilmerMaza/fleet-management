/**
 * Roadmap embebido del plan de ejecución KONTI.
 *
 * Refleja el avance FE+mocks (no backend). Snapshot alineado con
 * `docs/PLAN_EJECUCION_COMPLETO.md` §2 (2026-10-27).
 *
 * Relacionados: plan.page.ts, docs/PLAN_EJECUCION_COMPLETO.md.
 */

export type PhaseStatus = 'done' | 'partial' | 'planned';
export type PhaseMvp = 'MVP1' | 'MVP2' | 'MVP3' | 'EXPANSION' | 'BASE';

export interface PlanPhase {
  id: string;
  order: number;
  title: string;
  mvp: PhaseMvp;
  status: PhaseStatus;
  /** Avance estimado del frontend con mocks (0–100). */
  fePct: number;
  frontend: string[];
  backend: string[];
  route?: string | null;
  contractDoc?: string | null;
}

export interface PlanDecision {
  label: string;
  value: string;
}

/** Snapshot de avance global (FE mocks + BE). Actualizar con el plan. */
export const PLAN_SNAPSHOT = {
  updatedAt: '2026-10-27',
  frontendMvp1: 70,
  frontendMvp2: 6,
  frontendMvp3: 2,
  frontendExpansion: 1,
  frontendOverall: 34,
  backendContracts: 95,
  backendImpl: 0,
  platform: 19,
} as const;

export const PLAN_DECISIONS: PlanDecision[] = [
  {
    label: 'Ubicación',
    value: 'Proyecto nuevo en /wilmer/fleet-management (no reutilizar legal_angular).',
  },
  {
    label: 'Frontend',
    value: 'Angular latest (standalone + lazy routes por dominio) + Design System KONTI.',
  },
  {
    label: 'Backend ahora',
    value: 'No implementado. Mocks + interfaces de repositorio + contratos en docs/api-contracts.',
  },
  {
    label: 'Backend futuro',
    value: 'Cada fase define contrato API (entidades, endpoints, reglas, auditoría, efectos).',
  },
];

export const PLAN_PRINCIPLES: string[] = [
  'Núcleo genérico: service_types / service_orders / service_order_items (no oil_changes).',
  'Multiempresa desde día 1: todo operativo lleva businessId.',
  'Evidencias transversales (polimórficas por entidad).',
  'Mantenimiento por reglas (km / tiempo / lo que ocurra primero).',
  'Auditoría de acciones importantes.',
];

export const PLAN_FLOW = [
  'Cliente',
  'Vehículo / Flota',
  'Orden / Servicio',
  'Evidencias',
  'Historial',
  'Alertas',
];

export const PLAN_SUCCESS_CRITERIA = [
  'Login negocio → Cliente → Vehículo → Orden CAMBIO_ACEITE',
  'Productos → Evidencias → Cerrar orden',
  'Historial + próximo mantenimiento visibles en hoja de vida',
  'Backend futuro puede reemplazar mocks sin reescribir pantallas',
];

/** Roadmap completo del plan, embebido en la app. */
export const PLAN_PHASES: PlanPhase[] = [
  {
    id: 'fase-0',
    order: 0,
    title: 'Arquitectura base',
    mvp: 'BASE',
    status: 'partial',
    fePct: 78,
    route: '/app/plan',
    contractDoc: 'docs/api-contracts/00-architecture.md',
    frontend: [
      'App Angular con core / shared / data-access / features',
      'Layout admin KONTI + routing lazy + breadcrumbs',
      'Modelos Business, User, Role, Permission, AuditLog',
      'Switch mock → http por environment (HttpRepository pendiente)',
      'Mapa de código docs/codebase/',
    ],
    backend: [
      'Multitenancy por businessId',
      'Auth JWT + refresh',
      'RBAC inicial',
      'Storage de archivos con URLs firmadas',
      'Tabla audit_logs',
      'Ambientes DEV / QA / PROD',
    ],
  },
  {
    id: 'fase-1',
    order: 1,
    title: 'Identidad y acceso',
    mvp: 'MVP1',
    status: 'partial',
    fePct: 78,
    route: '/app/users',
    contractDoc: 'docs/api-contracts/00-multitenancy.md',
    frontend: [
      'Login KONTI modular + specs',
      'Guards auth/guest/permission + unsaved-changes',
      'Listado y CRUD usuarios/roles (mock)',
      'Selector de negocio si hay varias membresías',
      'Pendiente: forgot password; CRUD real contra API',
    ],
    backend: [
      'POST /auth/login, /refresh, /forgot-password',
      'CRUD businesses / users',
      'Asignación user ↔ business ↔ roles',
      'Aislamiento total por negocio',
    ],
  },
  {
    id: 'fase-2',
    order: 2,
    title: 'Clientes',
    mvp: 'MVP1',
    status: 'done',
    fePct: 88,
    route: '/app/customers',
    contractDoc: 'docs/api-contracts/02-customers.md',
    frontend: [
      'CRUD persona/empresa + búsqueda',
      'Detalle con vehículos asociados',
      'Validaciones + inactivar/activar',
      'Auditoría visual CUSTOMERS_CRUD_AUDIT',
    ],
    backend: [
      'customers type PERSON | COMPANY',
      'Unique por negocio (documento / NIT)',
      'Soft delete / estado',
    ],
  },
  {
    id: 'fase-3',
    order: 3,
    title: 'Vehículos',
    mvp: 'MVP1',
    status: 'partial',
    fePct: 76,
    route: '/app/vehicles',
    contractDoc: 'docs/api-contracts/03-vehicles.md',
    frontend: [
      'CRUD + búsqueda por placa + km + inactivar',
      'Relación con cliente + hoja de vida',
      'Pendiente: ficha técnica completa (VIN/tipo/capacidad)',
    ],
    backend: [
      'ID interno UUID (placa no es PK)',
      'vehicle_mileage_logs',
      'Relación customerId y fleetId opcional',
    ],
  },
  {
    id: 'fase-4',
    order: 4,
    title: 'Flotas',
    mvp: 'MVP1',
    status: 'done',
    fePct: 90,
    route: '/app/fleets',
    contractDoc: 'docs/api-contracts/04-fleets.md',
    frontend: [
      'Crear/editar flotas + listado',
      'Asignar y desasignar vehículos',
      'Summary al día / próximos / vencidos',
    ],
    backend: ['fleets + fleet_vehicles', 'Consultas agregadas al día / próximos / vencidos'],
  },
  {
    id: 'fase-5',
    order: 5,
    title: 'Catálogo de servicios',
    mvp: 'MVP1',
    status: 'partial',
    fePct: 52,
    route: '/app/service-catalog',
    contractDoc: 'docs/api-contracts/05-service-catalog.md',
    frontend: [
      'Listar/crear tipos (CAMBIO_ACEITE, etc.)',
      'Pendiente: editar everyKm/everyMonths y activar/desactivar UI',
    ],
    backend: ['service_types por negocio', 'Activo/inactivo', 'Parámetros JSON'],
  },
  {
    id: 'fase-6',
    order: 6,
    title: 'Órdenes de servicio',
    mvp: 'MVP1',
    status: 'partial',
    fePct: 72,
    route: '/app/orders',
    contractDoc: 'docs/api-contracts/06-service-orders.md',
    frontend: [
      'Listado, detalle, wizard',
      'Cambio de estado + actividad/auditoría',
      'Pendiente: edición plena y selector de técnico',
    ],
    backend: [
      'service_orders + service_order_items',
      'Estados DRAFT|OPEN|IN_PROGRESS|COMPLETED|CANCELLED',
      'Transiciones validadas + auditoría',
    ],
  },
  {
    id: 'fase-7',
    order: 7,
    title: 'Cambio de aceite (primer caso de uso)',
    mvp: 'MVP1',
    status: 'done',
    fePct: 82,
    route: '/app/orders/new',
    contractDoc: 'docs/api-contracts/06-service-orders.md',
    frontend: [
      'Wizard E2E mock: cliente → vehículo → productos → evidencias → cierre → próximo mantenimiento',
    ],
    backend: [
      'Cerrar orden',
      'Registrar historial del vehículo',
      'Crear/actualizar maintenance_schedules',
      'Generar inventory_movements EXIT',
      'Programar notificación (MVP2)',
    ],
  },
  {
    id: 'fase-8',
    order: 8,
    title: 'Evidencias',
    mvp: 'MVP1',
    status: 'partial',
    fePct: 68,
    route: '/app/orders',
    contractDoc: 'docs/api-contracts/08-attachments.md',
    frontend: [
      'Upload mock + preview en orden',
      'Galería por orden / hoja de vida',
      'Pendiente: eliminar/reordenar + storage real',
    ],
    backend: [
      'attachments polimórficos (entityType, entityId)',
      'Upload multipart o URL firmada',
      'Tipos JPG/PNG/PDF',
    ],
  },
  {
    id: 'fase-9',
    order: 9,
    title: 'Inventario',
    mvp: 'MVP1',
    status: 'partial',
    fePct: 68,
    route: '/app/inventory',
    contractDoc: 'docs/api-contracts/09-inventory.md',
    frontend: [
      'Productos, ENTRY, movimientos, alerta min stock',
      'Descuento al cerrar orden',
      'Pendiente: ajuste / transfer / return UI',
    ],
    backend: [
      'products + inventory_movements',
      'ENTRY|EXIT|ADJUSTMENT|RETURN|TRANSFER',
      'Transacción atómica orden → movimientos → stock',
    ],
  },
  {
    id: 'fase-10',
    order: 10,
    title: 'Hoja de vida del vehículo',
    mvp: 'MVP1',
    status: 'partial',
    fePct: 78,
    route: '/app/vehicles',
    contractDoc: 'docs/api-contracts/03-vehicles.md',
    frontend: [
      'Timeline rediseñado + KPIs + filtro por tipo',
      'Pendiente: documentos/alertas y filtro por año',
    ],
    backend: ['GET /vehicles/{id}/life-history'],
  },
  {
    id: 'fase-11',
    order: 11,
    title: 'Mantenimiento programado',
    mvp: 'MVP1',
    status: 'partial',
    fePct: 58,
    route: '/app/maintenance',
    contractDoc: 'docs/api-contracts/11-maintenance.md',
    frontend: ['Listado + evaluar estados', 'Pendiente: editor de reglas y marcar DONE'],
    backend: ['maintenance_schedules + motor de evaluación', 'Job/cron para recalcular estados'],
  },
  {
    id: 'fase-12',
    order: 12,
    title: 'Notificaciones',
    mvp: 'MVP2',
    status: 'planned',
    fePct: 3,
    route: '/app/notifications',
    contractDoc: 'docs/api-contracts/12-notifications.md',
    frontend: ['Stub — bandeja in-app pendiente'],
    backend: ['Motor de eventos → cola → canales', 'IN_APP primero; email/WhatsApp después'],
  },
  {
    id: 'fase-13',
    order: 13,
    title: 'Portal cliente particular',
    mvp: 'MVP2',
    status: 'planned',
    fePct: 3,
    route: '/app/portal-customer',
    contractDoc: 'docs/api-contracts/13-portal-customer.md',
    frontend: ['Stub — rutas portal y consulta pendientes'],
    backend: ['Scopes de lectura por ownership del customer'],
  },
  {
    id: 'fase-14',
    order: 14,
    title: 'Portal empresarial',
    mvp: 'MVP2',
    status: 'planned',
    fePct: 5,
    route: '/app/portal-fleet',
    contractDoc: 'docs/api-contracts/14-portal-fleet.md',
    frontend: ['Stub — dashboard admin existe aparte; portal fleet pendiente'],
    backend: ['Scopes por empresa cliente y flotas asignadas'],
  },
  {
    id: 'fase-15',
    order: 15,
    title: 'Documentación genérica',
    mvp: 'MVP3',
    status: 'planned',
    fePct: 2,
    route: '/app/documents',
    contractDoc: 'docs/api-contracts/15-documents.md',
    frontend: ['Stub'],
    backend: ['vehicle_documents genérico (sin columnas SOAT en vehicles)'],
  },
  {
    id: 'fase-16',
    order: 16,
    title: 'SOAT',
    mvp: 'MVP3',
    status: 'planned',
    fePct: 0,
    route: '/app/documents',
    contractDoc: 'docs/api-contracts/15-documents.md',
    frontend: ['Registro', 'Vigencia', 'Evidencia', 'Alertas', 'Historial'],
    backend: ['Tipo SOAT sobre vehicle_documents + alertas de vencimiento'],
  },
  {
    id: 'fase-17',
    order: 17,
    title: 'Técnico-mecánica',
    mvp: 'MVP3',
    status: 'planned',
    fePct: 0,
    route: '/app/documents',
    contractDoc: 'docs/api-contracts/15-documents.md',
    frontend: ['Registro', 'Vigencia', 'Resultado', 'Evidencia', 'Alertas'],
    backend: ['Tipo TECNOMECANICA + estado de vigencia'],
  },
  {
    id: 'fase-18',
    order: 18,
    title: 'Seguros',
    mvp: 'MVP3',
    status: 'planned',
    fePct: 0,
    route: '/app/documents',
    contractDoc: 'docs/api-contracts/15-documents.md',
    frontend: ['Pólizas', 'Aseguradoras', 'Vigencias', 'Coberturas', 'Documentos', 'Alertas'],
    backend: ['Tipo SEGURO + metadatos de póliza'],
  },
  {
    id: 'fase-19',
    order: 19,
    title: 'Llantas',
    mvp: 'EXPANSION',
    status: 'planned',
    fePct: 0,
    route: null,
    contractDoc: 'docs/api-contracts/24-expansion.md',
    frontend: ['Inventario por vehículo', 'Posición', 'Instalación/retiro', 'Historial'],
    backend: ['Entidad tires reutilizando órdenes/inventario/evidencias'],
  },
  {
    id: 'fase-20',
    order: 20,
    title: 'Baterías',
    mvp: 'EXPANSION',
    status: 'planned',
    fePct: 0,
    route: null,
    contractDoc: 'docs/api-contracts/24-expansion.md',
    frontend: ['Registro', 'Serial', 'Instalación', 'Garantía', 'Historial'],
    backend: ['Entidad batteries con garantía y trazabilidad'],
  },
  {
    id: 'fase-21',
    order: 21,
    title: 'Planes de mantenimiento',
    mvp: 'EXPANSION',
    status: 'planned',
    fePct: 0,
    route: '/app/maintenance',
    contractDoc: 'docs/api-contracts/11-maintenance.md',
    frontend: ['Plantillas', 'Planes por tipo de vehículo', 'Servicios asociados'],
    backend: ['Templates de reglas km/tiempo por tipo de vehículo'],
  },
  {
    id: 'fase-22',
    order: 22,
    title: 'Reportes avanzados',
    mvp: 'EXPANSION',
    status: 'planned',
    fePct: 1,
    route: '/app/reports',
    contractDoc: 'docs/api-contracts/22-reports.md',
    frontend: ['Stub'],
    backend: ['Agregaciones read-only / vistas materializadas'],
  },
  {
    id: 'fase-23',
    order: 23,
    title: 'Proveedores',
    mvp: 'EXPANSION',
    status: 'planned',
    fePct: 0,
    route: null,
    contractDoc: 'docs/api-contracts/24-expansion.md',
    frontend: ['Proveedores', 'Categorías', 'Contactos', 'Servicios/productos'],
    backend: ['providers multiempresa'],
  },
  {
    id: 'fase-24',
    order: 24,
    title: 'Marketplace / ecosistema',
    mvp: 'EXPANSION',
    status: 'planned',
    fePct: 0,
    route: null,
    contractDoc: 'docs/api-contracts/24-expansion.md',
    frontend: ['Catálogo aliados', 'Cotizaciones', 'Solicitudes de servicio'],
    backend: ['Integraciones externas y posibles comisiones'],
  },
];

export function planStats(phases: PlanPhase[] = PLAN_PHASES) {
  const total = phases.length;
  const done = phases.filter((p) => p.status === 'done').length;
  const partial = phases.filter((p) => p.status === 'partial').length;
  const planned = phases.filter((p) => p.status === 'planned').length;
  /** Peso por estado de fase (compatibilidad con UI previa). */
  const pct = Math.round(((done + partial * 0.5) / total) * 100);
  /** Media de avance FE declarado por fase. */
  const feAvg = Math.round(phases.reduce((sum, p) => sum + p.fePct, 0) / total);
  return {
    total,
    done,
    partial,
    planned,
    pct,
    feAvg,
    platform: PLAN_SNAPSHOT.platform,
    backendImpl: PLAN_SNAPSHOT.backendImpl,
    updatedAt: PLAN_SNAPSHOT.updatedAt,
  };
}
