/**
 * Plan estratégico de KONTI embebido para la consola SUPER_ADMIN.
 *
 * Fuente: `docs/estrategia/01-vision-y-lineas-de-negocio.md`.
 * Solo lectura en esta entrega; editar estados/decisiones queda para un corte posterior.
 */

import { FleetBadgeTone } from '../../../shared/status/fleet-status-labels';

export type StrategyEvolutionStatus =
  'VISION' | 'PLANNED' | 'EVALUATION' | 'IN_DEVELOPMENT' | 'AVAILABLE' | 'SUSPENDED';

export type StrategyPriority = 'HIGH' | 'MEDIUM' | 'MEDIUM_LOW' | 'LOW';

export interface StrategyCapabilityGroup {
  area: string;
  items: string[];
}

export interface BusinessLineStrategy {
  id: string;
  name: string;
  shortName: string;
  description: string;
  strategicGoal: string;
  valueProposition: string;
  targetAudience: string;
  commercialModel: string;
  dependencies: string[];
  status: StrategyEvolutionStatus;
  priority: StrategyPriority;
  notes: string;
  capabilityGroups: StrategyCapabilityGroup[];
}

export interface CommercialOfferItem {
  id: string;
  name: string;
  role: string;
  lineId: string;
}

export interface StrategyPrinciple {
  order: number;
  text: string;
}

export const STRATEGY_SNAPSHOT = {
  updatedAt: '2026-11-15',
  tagline: 'Un ecosistema, múltiples capacidades, una sola operación empresarial.',
  principle:
    'Una empresa, una fuente de verdad, un inventario y múltiples canales de operación y comercialización.',
  verticalNote:
    'El vertical de gestión y trazabilidad vehicular es el primer caso de profundidad de KONTI Gestión; no sustituye la visión del ecosistema.',
} as const;

export const STRATEGY_STATUS_LABEL: Record<StrategyEvolutionStatus, string> = {
  VISION: 'Visión',
  PLANNED: 'Planeada',
  EVALUATION: 'En evaluación',
  IN_DEVELOPMENT: 'En desarrollo',
  AVAILABLE: 'Disponible',
  SUSPENDED: 'Suspendida',
};

export const STRATEGY_STATUS_TONE: Record<StrategyEvolutionStatus, FleetBadgeTone> = {
  VISION: 'info',
  PLANNED: 'neutral',
  EVALUATION: 'warn',
  IN_DEVELOPMENT: 'warn',
  AVAILABLE: 'ok',
  SUSPENDED: 'danger',
};

export const STRATEGY_PRIORITY_LABEL: Record<StrategyPriority, string> = {
  HIGH: 'Alta',
  MEDIUM: 'Media',
  MEDIUM_LOW: 'Media-baja',
  LOW: 'Baja',
};

export const BUSINESS_LINES: readonly BusinessLineStrategy[] = [
  {
    id: 'gestion',
    name: 'KONTI Gestión',
    shortName: 'Gestión',
    description:
      'Núcleo principal de la plataforma. Fuente de verdad de la información operativa de cada empresa.',
    strategicGoal:
      'Proveer herramientas para administrar integralmente la operación de cada Business (tenant).',
    valueProposition:
      'Operación, inventario, clientes y ventas en un solo sistema multiempresa, sin silos por canal.',
    targetAudience:
      'Talleres, redes de lubricantes, flotas y empresas que digitalizan su operación.',
    commercialModel: 'Servicio principal / suscripción base de la plataforma.',
    dependencies: ['Identidad', 'Tenancy', 'Inventario', 'RBAC'],
    status: 'IN_DEVELOPMENT',
    priority: 'HIGH',
    notes:
      'Vertical vehicular/taller en ejecución según el plan de producto. Compras, multi-sucursal y finanzas avanzadas pueden seguir en visión.',
    capabilityGroups: [
      {
        area: 'Organización',
        items: ['Empresas y sucursales', 'Usuarios, roles y permisos'],
      },
      {
        area: 'Catálogo y stock',
        items: [
          'Productos y servicios',
          'Inventario y movimientos',
          'Gestión de almacenes',
          'Control de precios y costos',
        ],
      },
      {
        area: 'Comercial operativo',
        items: ['Ventas y clientes', 'Compras y proveedores'],
      },
      {
        area: 'Gobierno',
        items: [
          'Gestión financiera y administrativa (evolución)',
          'Reportes y analítica empresarial',
          'Preparación para facturación electrónica',
        ],
      },
    ],
  },
  {
    id: 'comercio',
    name: 'KONTI Comercio',
    shortName: 'Comercio',
    description:
      'Presencia digital y comercio electrónico administrados desde KONTI, sin segundo inventario.',
    strategicGoal:
      'Que cada empresa publique sitio, catálogo y tienda en línea consumiendo la fuente de verdad de Gestión.',
    valueProposition: 'Canal digital propio sin duplicar productos, SKU, precios ni existencias.',
    targetAudience: 'Empresas con KONTI Gestión que necesitan vitrina o venta en línea.',
    commercialModel: 'Complemento contratable sobre Gestión (presencia digital + e-commerce).',
    dependencies: ['KONTI Gestión (catálogo, precios, stock, ventas)', 'Almacenamiento de objetos'],
    status: 'VISION',
    priority: 'MEDIUM',
    notes:
      'La tienda consume Gestión. Pedidos web entran por APIs y TX controladas. Medios en object storage; KONTI guarda metadatos.',
    capabilityGroups: [
      {
        area: 'Sitio web',
        items: [
          'Identidad visual y plantillas',
          'Dominios y subdominios',
          'Páginas institucionales',
          'Contacto y ubicación',
        ],
      },
      {
        area: 'Catálogo digital',
        items: [
          'Publicación de productos de Gestión',
          'Imágenes, SEO y URLs amigables',
          'Categorías, destacados y visibilidad',
        ],
      },
      {
        area: 'Tienda en línea',
        items: [
          'Carrito y pedidos',
          'Pasarelas de pago y envíos',
          'Disponibilidad alineada al inventario',
          'Integración con ventas de Gestión',
        ],
      },
      {
        area: 'Analítica digital',
        items: ['Visitas', 'Conversión', 'Ventas por canal'],
      },
    ],
  },
  {
    id: 'conecta',
    name: 'KONTI Conecta',
    shortName: 'Conecta',
    description: 'Ecosistema de integraciones con servicios externos y APIs.',
    strategicGoal: 'Conectar la operación KONTI con el ecosistema empresarial del cliente.',
    valueProposition: 'Integraciones contratables sin acoplar motores de terceros al núcleo.',
    targetAudience: 'Empresas que necesitan pasarelas, FE, logística, WhatsApp o marketplaces.',
    commercialModel: 'Add-on de integraciones adicionales.',
    dependencies: ['KONTI Gestión', 'Preparación FE documentada (sin motor DIAN aún)'],
    status: 'VISION',
    priority: 'MEDIUM_LOW',
    notes:
      'La preparación de datos para FE Colombia no equivale a Conecta implementado. Cada conector requiere evaluación propia.',
    capabilityGroups: [
      {
        area: 'Integraciones',
        items: [
          'Pasarelas de pago',
          'Facturación electrónica',
          'Servicios logísticos',
          'WhatsApp Business',
          'Marketplaces',
          'Servicios contables y APIs externas',
        ],
      },
    ],
  },
  {
    id: 'inteligencia',
    name: 'KONTI Inteligencia',
    shortName: 'Inteligencia',
    description: 'Analítica y automatización sobre los datos empresariales de KONTI.',
    strategicGoal: 'Transformar datos operativos en decisiones y automatizaciones útiles.',
    valueProposition:
      'Indicadores, predicción y asistentes sin un data warehouse paralelo al inventario.',
    targetAudience: 'Dirección y operaciones que ya usan Gestión (y opcionalmente Comercio).',
    commercialModel: 'Add-on de analítica y automatización avanzada.',
    dependencies: ['Datos de KONTI Gestión', 'Opcional: KONTI Comercio'],
    status: 'VISION',
    priority: 'LOW',
    notes: 'Oportunidad estratégica; sin compromiso de implementación hasta evaluación formal.',
    capabilityGroups: [
      {
        area: 'Analítica',
        items: ['Indicadores y tableros', 'Análisis de ventas', 'Predicción de demanda'],
      },
      {
        area: 'Automatización',
        items: ['Alertas inteligentes', 'Automatización de procesos', 'Asistentes empresariales'],
      },
    ],
  },
];

export const COMMERCIAL_OFFER: readonly CommercialOfferItem[] = [
  {
    id: 'offer-gestion',
    name: 'KONTI Gestión',
    role: 'Servicio principal',
    lineId: 'gestion',
  },
  {
    id: 'offer-comercio',
    name: 'KONTI Comercio',
    role: 'Complemento de presencia digital',
    lineId: 'comercio',
  },
  {
    id: 'offer-ecommerce',
    name: 'KONTI E-commerce',
    role: 'Capacidades avanzadas de venta en línea',
    lineId: 'comercio',
  },
  {
    id: 'offer-conecta',
    name: 'KONTI Conecta',
    role: 'Integraciones adicionales',
    lineId: 'conecta',
  },
  {
    id: 'offer-inteligencia',
    name: 'KONTI Inteligencia',
    role: 'Analítica y automatización avanzada',
    lineId: 'inteligencia',
  },
];

export const STRATEGY_PRINCIPLES: readonly StrategyPrinciple[] = [
  { order: 1, text: 'Arquitectura multi-tenant con aislamiento de datos.' },
  { order: 2, text: 'Modularidad y separación de responsabilidades.' },
  { order: 3, text: 'Fuente única de verdad para los datos empresariales.' },
  { order: 4, text: 'Inventario centralizado y compartido entre canales.' },
  { order: 5, text: 'APIs para integraciones y comunicación entre módulos.' },
  { order: 6, text: 'Seguridad basada en roles, permisos y contexto empresarial.' },
  { order: 7, text: 'Escalabilidad progresiva sin microservicios prematuros.' },
  { order: 8, text: 'Separación entre información operativa y presentación comercial.' },
  { order: 9, text: 'Preparación para integraciones externas.' },
  { order: 10, text: 'Trazabilidad de operaciones y decisiones.' },
  { order: 11, text: 'Observabilidad y control del consumo de recursos.' },
  { order: 12, text: 'Evolución tecnológica sin comprometer los módulos existentes.' },
];

export const STRATEGY_GOVERNANCE_GATES: readonly string[] = [
  'Evaluación de valor de negocio',
  'Análisis de impacto arquitectónico',
  'Identificación de dependencias',
  'Definición de alcance',
  'Priorización',
  'Estimación de esfuerzo',
  'Aprobación explícita para desarrollo',
];

export function strategyStatusCounts(
  lines: readonly BusinessLineStrategy[] = BUSINESS_LINES,
): Record<StrategyEvolutionStatus, number> {
  const counts: Record<StrategyEvolutionStatus, number> = {
    VISION: 0,
    PLANNED: 0,
    EVALUATION: 0,
    IN_DEVELOPMENT: 0,
    AVAILABLE: 0,
    SUSPENDED: 0,
  };
  for (const line of lines) {
    counts[line.status] += 1;
  }
  return counts;
}
