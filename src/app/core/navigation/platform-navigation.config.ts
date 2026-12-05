/**
 * Navegación de la consola de plataforma (SUPER_ADMIN).
 *
 * Distinta del menú operativo del taller: solo módulos globales KONTI.
 */
import { FleetPermission } from '../permissions/permissions';
import { APP_ROUTES } from './routes';
import { NavigationItem, NavigationSection } from './navigation.types';

export const PLATFORM_NAVIGATION_SECTIONS: readonly NavigationSection[] = [
  { id: 'platform', label: 'Plataforma' },
];

export const PLATFORM_NAVIGATION_CONFIG: readonly NavigationItem[] = [
  {
    id: 'platform-businesses',
    label: 'Empresas',
    route: APP_ROUTES.adminBusinesses,
    group: 'primary',
    section: 'platform',
    icon: 'business',
    permissions: [FleetPermission.NavPlatformBusinesses],
  },
  {
    id: 'platform-strategy',
    label: 'Estrategia',
    route: APP_ROUTES.adminStrategy,
    group: 'primary',
    section: 'platform',
    icon: 'account_tree',
    permissions: [FleetPermission.NavPlatformStrategy],
  },
];
