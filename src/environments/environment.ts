export const environment = {
  production: false,
  useMocks: true,
  /** Login e inventario hablan con Nest. El resto sigue en mock. */
  useHttpBackend: true,
  apiBaseUrl: 'http://localhost:3000/api/v1',
  appName: 'KONTI',
};
