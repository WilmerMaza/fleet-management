export const environment = {
  production: true,
  useMocks: false,
  useHttpBackend: true,
  apiBaseUrl: '/api/v1',
  appName: 'KONTI',
  /**
   * Client ID de Google Identity Services (mismo OAuth web que local).
   * En Google Cloud → Orígenes JS autorizados: localhost:4200 + dominio Vercel.
   */
  googleClientId: '552521889264-rf3ess0vm04aaomn0lgjbee9a4fg6hcs.apps.googleusercontent.com',
};
