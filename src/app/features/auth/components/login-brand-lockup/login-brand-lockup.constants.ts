/**
 * Assets del lockup de marca del Login.
 *
 * Asocia cada variante del lockup con el PNG del símbolo KONTI que le
 * corresponde (versión clara sobre foto, versión de color sobre superficie).
 *
 * El mapa tipado por variante obliga a declarar el asset de cualquier
 * variante nueva y evita condicionales en el componente.
 *
 * Relacionados: login-brand-lockup.models.ts, login-brand-lockup.ts.
 */
import { LoginBrandLockupVariant } from './login-brand-lockup.models';

export const LOGIN_BRAND_LOCKUP_SYMBOL_SRC: Readonly<Record<LoginBrandLockupVariant, string>> = {
  'on-dark': '/brand/konti-symbol-on-dark.png',
  'on-light': '/brand/konti-symbol.png',
};
