/**
 * Textos de la página de configuración de marca (`/app/settings/branding`).
 *
 * Centraliza copy y mensajes de contraste para que página y vista previa
 * no repitan literales.
 */
import { BrandContrastIssue } from '../../../../core/branding/brand-palette';
import { BrandAssetKind } from '../../../../data-access/models';

export const BRANDING_DISPLAY_NAME_MAX = 60;

export const BRANDING_PAGE_COPY = {
  title: 'Marca',
  description:
    'Personaliza nombre, colores y logotipo de tu negocio en la aplicación y en el portal del cliente.',
  loadError: 'No se pudo cargar la configuración de marca.',
  saveError: 'No se pudo guardar la marca.',
  resetError: 'No se pudo restaurar la marca KONTI.',
  submit: 'Guardar marca',
  discardChanges: 'Descartar cambios',
  resetKonti: 'Restaurar KONTI',
  success: {
    title: 'Marca actualizada',
    message: 'Tu equipo y tus clientes verán los nuevos colores al iniciar sesión.',
    confirmLabel: 'Listo',
  },
  resetConfirm: {
    title: '¿Restaurar la marca KONTI?',
    message:
      'Se eliminarán el nombre visible, los colores, el logotipo y el isotipo. La aplicación y el portal volverán a la identidad KONTI.',
    confirmLabel: 'Restaurar',
    cancelLabel: 'Cancelar',
  },
  resetSuccess: {
    title: 'Marca KONTI restaurada',
    message: 'La aplicación y el portal vuelven a usar la identidad KONTI.',
    confirmLabel: 'Listo',
  },
  discard: {
    title: '¿Salir sin guardar?',
    message: 'Los cambios de marca que no guardaste se perderán.',
    confirmLabel: 'Salir sin guardar',
    cancelLabel: 'Seguir editando',
  },
} as const;

export const BRANDING_CONTRAST_MESSAGES: Record<BrandContrastIssue, string> = {
  PRIMARY_LOW_CONTRAST:
    'El color primario es muy claro: el texto blanco de botones y menú no se leería bien. Elige un tono más oscuro.',
  ACCENT_LOW_CONTRAST:
    'El color de acento es muy oscuro: el texto sobre él no se leería bien. Elige un tono más claro.',
  SIDEBAR_LOW_CONTRAST:
    'El color de la barra lateral es muy claro: el texto blanco del menú no se leería bien. Elige un tono más oscuro.',
};

export const BRAND_ASSET_MAX_BYTES = 512 * 1024;
export const BRAND_ASSET_ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml';

export const BRAND_ASSET_COPY: Record<
  BrandAssetKind,
  { label: string; hint: string; uploadError: string; removeConfirm: string }
> = {
  logo: {
    label: 'Logotipo',
    hint: 'Horizontal, para el portal del cliente. Se ajusta a 640 × 160 px.',
    uploadError: 'No se pudo subir el logotipo.',
    removeConfirm: 'El portal mostrará el nombre del negocio en lugar del logotipo.',
  },
  symbol: {
    label: 'Isotipo',
    hint: 'Cuadrado, para el menú y el ícono de la pestaña. Se ajusta a 256 × 256 px.',
    uploadError: 'No se pudo subir el isotipo.',
    removeConfirm: 'El menú mostrará la inicial del nombre en lugar del isotipo.',
  },
};

export const BRAND_ASSET_FILE_ERRORS = {
  type: 'Formato no admitido. Usa PNG, JPG, WebP o SVG.',
  size: 'La imagen supera el máximo de 512 KB.',
} as const;

export const BRANDING_INVALID_HEX = 'Escribe un color hex válido, por ejemplo #0F5B5B.';
