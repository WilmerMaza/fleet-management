/**
 * Mensajes propios del formulario de acceso del Login.
 *
 * Copy de validación local (formulario incompleto, correo inválido,
 * contraseña obligatoria) y etiqueta del CTA mientras se autentica.
 *
 * Solo los muestra `login-form`; los mensajes que decide la página
 * (fallback de autenticación, avisos) viven en constants/login.constants.ts.
 * Copy en español según LOGIN_SPEC.md.
 *
 * Relacionados: login-form.ts.
 */

export const LOGIN_FORM_MESSAGES = {
  invalidForm: 'Revisa correo y contraseña.',
  invalidEmail: 'Ingresa un correo válido.',
  passwordRequired: 'La contraseña es obligatoria.',
  submitting: 'Entrando…',
  selectBusiness: 'Esta cuenta opera en más de un negocio. Elige a cuál entrar.',
} as const;
