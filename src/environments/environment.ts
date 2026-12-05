export const environment = {
  production: false,
  /** Flag legado; la capa mock ya no existe. Todo va por HTTP. */
  useMocks: false,
  useHttpBackend: true,
  /** API Nest local → PostgreSQL real (`DATABASE_URL` del backend). */
  apiBaseUrl: 'http://localhost:3000/api/v1',
  appName: 'KONTI',
  /**
   * Client ID de Google Identity Services (audience del ID token).
   * Vacío ⇒ el botón Google muestra aviso de configuración.
   */
  googleClientId: '552521889264-rf3ess0vm04aaomn0lgjbee9a4fg6hcs.apps.googleusercontent.com',
};
