/**
 * Copy y campos del módulo de fidelización.
 */
export const LOYALTY_PROGRAM_FORM_FIELDS = [
  'name',
  'description',
  'visitsRequired',
  'repeatable',
  'rewardTitle',
  'rewardDescription',
] as const;

export type LoyaltyProgramFormFieldName = (typeof LOYALTY_PROGRAM_FORM_FIELDS)[number];

export const LOYALTY_PAGE_COPY = {
  listTitle: 'Fidelización',
  listDescription:
    'Programas de visitas acumuladas. Busca al cliente existente y registra su visita desde el escritorio.',
  createTitle: 'Nuevo programa',
  editTitle: 'Editar programa',
  createDescription:
    'Define cuántas visitas se necesitan y qué recompensa obtiene el cliente al completar el ciclo.',
  editDescription: 'Actualiza las reglas del programa. El historial de visitas no se pierde.',
  submitCreate: 'Crear programa',
  submitEdit: 'Guardar cambios',
  successCreate: 'Programa creado',
  successEdit: 'Programa actualizado',
  loadError: 'No se pudo cargar el programa.',
  listLoadError: 'No se pudieron cargar los programas.',
  deskTitle: 'Registrar visita',
  deskDescription:
    'Busca al cliente por documento, afilíalo a un programa si hace falta y registra la visita. Sin QR.',
  discard: {
    title: '¿Descartar cambios?',
    message: 'Hay datos sin guardar en este programa.',
    confirmLabel: 'Descartar',
    cancelLabel: 'Seguir editando',
  },
} as const;

export const LOYALTY_STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Borrador',
  ACTIVE: 'Activo',
  PAUSED: 'Pausado',
  ARCHIVED: 'Archivado',
};
