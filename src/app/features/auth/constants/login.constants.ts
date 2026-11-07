/**
 * Configuración estática de la página de Login.
 *
 * Centraliza lo que orquesta la página: proveedores sociales e idioma que
 * entrega a sus componentes, acciones aún sin flujo, mensajes propios de la
 * página, duración del aviso y ruta de destino tras autenticar.
 *
 * Las constantes que consume un único componente viven junto a él (lockup,
 * lista de beneficios, formulario); aquí solo queda configuración de página.
 * Copy en español según LOGIN_SPEC.md.
 *
 * Relacionados: models/login.models.ts, pages/login/login.page.ts.
 */
import { APP_ROUTES } from '../../../core/navigation/routes';
import { LoginSocialProvider } from '../models/login.models';

export const LOGIN_SOCIAL_PROVIDERS: readonly LoginSocialProvider[] = [
  { id: 'google', label: 'Google', logoSrc: '/icons/social/google.svg' },
  { id: 'microsoft', label: 'Microsoft', logoSrc: '/icons/social/microsoft.svg' },
];

export const LOGIN_DEFAULT_LANGUAGE = 'Español';

/** Acciones visibles en el mockup cuyo flujo aún no existe (NOT_DEFINED en spec). */
export const LOGIN_PENDING_ACTIONS = {
  language: 'Selector de idioma',
  forgotPassword: 'Recuperar contraseña',
  contact: 'Contacto',
} as const;

export const LOGIN_PAGE_MESSAGES = {
  authFallback: 'Error de autenticación',
  pendingSuffix: 'próximamente.',
  selectBusiness: 'Tu usuario entra a más de un negocio.',
} as const;

export const LOGIN_NOTICE_DURATION_MS = 2800;

export const LOGIN_REDIRECT_ROUTE = APP_ROUTES.dashboard;
