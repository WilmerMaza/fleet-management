/**
 * Copy, campos y reglas del módulo de fidelización.
 *
 * Las medidas y límites de Wallet replican lo que aplica el API (contrato 26)
 * para que la vista previa no prometa nada que el pase real no pueda mostrar.
 */
import { LoyaltyStampIcon } from '../../../data-access/models';

export const LOYALTY_PROGRAM_FORM_FIELDS = [
  'name',
  'description',
  'visitsRequired',
  'repeatable',
  'rewardTitle',
  'rewardDescription',
] as const;

export type LoyaltyProgramFormFieldName = (typeof LOYALTY_PROGRAM_FORM_FIELDS)[number];

/** Longitudes máximas que valida el API (contrato 26). */
export const LOYALTY_FIELD_LIMITS = {
  name: 120,
  description: 500,
  rewardTitle: 180,
  rewardDescription: 500,
  headerText: 60,
  secondaryText: 120,
  organizationName: 60,
  minVisits: 1,
} as const;

/** Visitas de muestra en la vista previa (no cambian datos reales). */
export const LOYALTY_PREVIEW_SAMPLES = [0, 1, 3, 5] as const;

export const LOYALTY_DETAIL_TABS = [
  { id: 'overview', label: 'Resumen', icon: 'dashboard' },
  { id: 'rules', label: 'Reglas', icon: 'rule' },
  { id: 'reward', label: 'Recompensa', icon: 'redeem' },
  { id: 'design', label: 'Diseño', icon: 'palette' },
  { id: 'publication', label: 'Publicación', icon: 'publish' },
] as const;

export type LoyaltyDetailTab = (typeof LOYALTY_DETAIL_TABS)[number]['id'];

export const LOYALTY_STAMP_ICONS: readonly { id: LoyaltyStampIcon; label: string }[] = [
  { id: 'circle', label: 'Círculo' },
  { id: 'drop', label: 'Gota' },
  { id: 'star', label: 'Estrella' },
  { id: 'heart', label: 'Corazón' },
  { id: 'cup', label: 'Taza' },
  { id: 'gift', label: 'Regalo' },
];

/** Plantillas rápidas de color. "Mi marca" se arma con la marca del negocio. */
export const LOYALTY_CARD_PRESETS = [
  {
    id: 'petroleo',
    label: 'Petróleo y turquesa',
    stampIcon: 'circle',
    backgroundColor: '#0F5B5B',
    stampColor: '#19C3B1',
    foregroundColor: '#FFFFFF',
  },
  {
    id: 'lubricantes',
    label: 'Negro y oro',
    stampIcon: 'drop',
    backgroundColor: '#0F1115',
    stampColor: '#F5CE68',
    foregroundColor: '#FFFFFF',
  },
] as const;

/** Foto de fondo de los sellos: mismas reglas que valida el API (contrato 26). */
export const LOYALTY_STAMP_BACKGROUND = {
  accept: 'image/png,image/jpeg,image/webp',
  types: ['image/png', 'image/jpeg', 'image/webp'],
  maxBytes: 2 * 1024 * 1024,
  /** Opacidad del velo del color de fondo sobre la foto (igual que en Wallet). */
  scrimOpacity: 0.45,
  hint: 'PNG, JPG o WebP · máx. 2 MB · mínimo 320 px por lado.',
  invalidType: 'Formato no admitido. Usa PNG, JPG o WebP.',
  tooLarge: 'La imagen supera el máximo de 2 MB.',
} as const;

/** Lo que cada proveedor permite personalizar (verificado con su documentación). */
export const LOYALTY_WALLET_LIMITS = {
  GOOGLE: [
    'Color de fondo de la tarjeta; Google elige el color del texto.',
    'Logo circular: se genera desde tu isotipo (Marca).',
    'Los sellos van en la imagen principal (1032×812).',
    'El nombre del programa puede cortarse después de 20 caracteres.',
  ],
  APPLE: [
    'Fondo, color de texto y de etiquetas.',
    'Logo (hasta 160×50 pt) e icono desde tu Marca.',
    'Los sellos van en la franja bajo el encabezado (375×144 pt).',
    'Tras publicar, el iPhone muestra el cambio al actualizar el pase.',
  ],
} as const;

export const LOYALTY_PAGE_COPY = {
  listTitle: 'Fidelización',
  listDescription:
    'Programas de visitas acumuladas. Busca al cliente existente y registra su visita desde el escritorio.',
  createTitle: 'Nuevo programa',
  createDescription:
    'Define cuántas visitas se necesitan y qué recompensa obtiene el cliente. Luego personalizas la tarjeta.',
  detailDescription: 'Programa de fidelización por visitas',
  submitCreate: 'Crear programa',
  successCreate: 'Programa creado',
  successCreateMessage:
    'Ahora personaliza la tarjeta. Cuando esté lista, actívalo para empezar a afiliar clientes.',
  loadError: 'No se pudo cargar el programa.',
  listLoadError: 'No se pudieron cargar los programas.',
  deskTitle: 'Registrar visita',
  deskDescription:
    'Escanea el QR de la tarjeta o escribe la cédula. Si el cliente tiene una sola tarjeta, la visita queda registrada al leer el código.',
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

export const LOYALTY_STATUS_TONE = {
  DRAFT: 'neutral',
  ACTIVE: 'ok',
  PAUSED: 'warn',
  ARCHIVED: 'muted',
} as const;

export const LOYALTY_PROVIDER_LABEL = {
  GOOGLE: 'Google Wallet',
  APPLE: 'Apple Wallet',
} as const;
