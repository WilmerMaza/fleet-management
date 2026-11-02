/**
 * Tipos propios del lockup de marca del Login.
 *
 * Define las variantes visuales que acepta `app-login-brand-lockup`.
 *
 * Vive junto al componente porque solo él (y quien le pasa `variant` por
 * atributo en plantilla) lo consume; no es un contrato de la página.
 *
 * Relacionados: login-brand-lockup.constants.ts, login-brand-lockup.ts.
 */

/** `on-dark`: sobre la foto del hero. `on-light`: dentro de la card desktop. */
export type LoginBrandLockupVariant = 'on-dark' | 'on-light';
