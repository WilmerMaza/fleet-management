export const environment = {
  production: false,
  /** Runtime canónico: HTTP. Sin mocks — apunta a API Vercel. */
  useMocks: false,
  useHttpBackend: true,
  /** API Nest en Vercel (mismo rewrite que prod). */
  apiBaseUrl: 'https://back-fleet-management.vercel.app/api/v1',
  appName: 'KONTI',
  /**
   * Client ID de Google Identity Services (audience del ID token).
   * Vacío ⇒ el botón Google muestra aviso de configuración.
   */
  googleClientId: '552521889264-rf3ess0vm04aaomn0lgjbee9a4fg6hcs.apps.googleusercontent.com',
};
