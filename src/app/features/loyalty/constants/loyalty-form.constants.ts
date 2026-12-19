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
  'stampIcon',
  'backgroundColor',
  'labelColor',
  'foregroundColor',
] as const;

/** Plantillas de marca blanca. El negocio puede ajustar colores e icono después. */
export const LOYALTY_CARD_PRESETS = [
  {
    id: 'konti',
    label: 'KONTI',
    hint: 'Círculo con check. Verde petróleo y acento.',
    stampIcon: 'check',
    backgroundColor: '#0F5B5B',
    labelColor: '#19C3B1',
    foregroundColor: '#FFFFFF',
  },
  {
    id: 'lubricantes',
    label: 'Lubricantes',
    hint: 'Gota de aceite. Negro y oro de Lubricantes KSC.',
    stampIcon: 'oil_drop',
    backgroundColor: '#0F1115',
    labelColor: '#F5CE68',
    foregroundColor: '#0F1115',
  },
] as const;

export type LoyaltyProgramFormFieldName = (typeof LOYALTY_PROGRAM_FORM_FIELDS)[number];

/** Foto de fondo del hero de sellos: mismas reglas que valida el API (contrato 26). */
export const LOYALTY_STAMP_BACKGROUND = {
  accept: 'image/png,image/jpeg,image/webp',
  types: ['image/png', 'image/jpeg', 'image/webp'],
  maxBytes: 2 * 1024 * 1024,
  /** Opacidad del velo del color de fondo sobre la foto (igual que el hero de Wallet). */
  scrimOpacity: 0.45,
  hint: 'Se recorta a lo ancho de la tarjeta. PNG, JPG o WebP · máx. 2 MB.',
  invalidType: 'Formato no admitido. Usa PNG, JPG o WebP.',
  tooLarge: 'La imagen supera el máximo de 2 MB.',
} as const;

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
