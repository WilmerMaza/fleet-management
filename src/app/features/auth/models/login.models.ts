/**
 * Contratos del Login que cruzan la frontera página ↔ componentes.
 *
 * Define el valor que emite el formulario hacia la página y la forma de los
 * proveedores sociales que la página entrega a `login-social-providers` y
 * recibe de vuelta en `selected`.
 *
 * Solo viven aquí los tipos compartidos entre la página y sus componentes;
 * los tipos que usa un único componente quedan junto a él (p. ej.
 * `login-brand-lockup.models.ts`, `login-feature-list.models.ts`).
 *
 * Relacionados: constants/login.constants.ts, pages/login/login.page.ts.
 */

export type LoginSocialProviderId = 'google' | 'microsoft';

export interface LoginSocialProvider {
  readonly id: LoginSocialProviderId;
  readonly label: string;
  readonly logoSrc: string;
}

export interface LoginFormValue {
  readonly email: string;
  readonly password: string;
  readonly rememberMe: boolean;
  readonly businessId?: string;
}
