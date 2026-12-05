/**
 * Copys, pestañas e iconografía de la hoja de vida en el portal cliente.
 */

export type PortalLifeTab =
  'resumen' | 'servicios' | 'documentos' | 'kilometraje' | 'mantenimientos';

export const PORTAL_LIFE_TABS: { id: PortalLifeTab; label: string }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'servicios', label: 'Servicios' },
  { id: 'documentos', label: 'Documentos' },
  { id: 'kilometraje', label: 'Kilometraje' },
  { id: 'mantenimientos', label: 'Mantenimientos' },
];

export const PORTAL_MAINTENANCE_STATUS_LABEL: Record<string, string> = {
  SCHEDULED: 'Programado',
  UPCOMING: 'Próximo',
  DUE_SOON: 'Próximo',
  OVERDUE: 'Vencido',
  DONE: 'Realizado',
  CANCELLED: 'Cancelado',
};

export const PORTAL_LIFE_EMPTY = {
  services: 'Todavía no hay servicios completados registrados para este vehículo.',
  mileage: 'Sin registros de kilometraje.',
  maintenanceUpcoming: 'No hay mantenimientos programados por ahora.',
  maintenanceDone: 'Aún no hay mantenimientos realizados vinculados a servicios.',
  documentsUnavailable:
    'La gestión de documentos del vehículo (SOAT, revisión técnico-mecánica y similares) aún no está disponible en KONTI.',
  documentsEmpty: 'No hay documentos registrados para este vehículo.',
  evidencesUnavailable: 'Las evidencias fotográficas de este servicio aún no están disponibles.',
  serviceDetailError: 'No se pudo cargar el detalle de este servicio.',
  recentActivity: 'Sin actividad reciente de servicios.',
} as const;
