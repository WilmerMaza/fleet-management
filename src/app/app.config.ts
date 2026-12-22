/**
 * Configuración raíz de la aplicación.
 *
 * Además de router, HTTP y data-access, fija dos convenciones globales de UI:
 * - `LOCALE_ID` es-CO (DECISIONS.md n.º 21 A): los pipes `date` y `number`
 *   formatean en español de Colombia. No hay pipe `currency` en el proyecto,
 *   por eso no se fija `DEFAULT_CURRENCY_CODE`.
 * - Iconos por ligature en Material Symbols Outlined (n.º 4 A). La hoja de
 *   la fuente se carga en `index.html`.
 *
 * `canceledNavigationResolution: 'computed'`: si un `canDeactivate` cancela
 * un "Atrás" del navegador (formulario con cambios), el router devuelve el
 * historial a la posición previa en lugar de reemplazar la entrada.
 *
 * `KontiTitleStrategy`: usa `Route.title` cuando existe y restaura el título
 * de marca si la ruta no declara uno (AU-N3).
 *
 * `withViewTransitions`: mejora progresiva de la navegación (KMDS); la
 * política de cuándo y cómo transicionar vive en `core/navigation/view-transition.ts`.
 *
 * La marca blanca se aplica al restaurar la sesión (antes del primer render);
 * `BrandAwareTitle` cambia «KONTI» por el nombre de esa marca en el título.
 */
import { registerLocaleData } from '@angular/common';
import localeEsCO from '@angular/common/locales/es-CO';
import {
  ApplicationConfig,
  inject,
  LOCALE_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import {
  provideRouter,
  TitleStrategy,
  withRouterConfig,
  withViewTransitions,
} from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { apiAuthInterceptor } from './core/http/api-auth.interceptor';
import { apiAuthRefreshInterceptor } from './core/http/api-auth-refresh.interceptor';
import { apiCredentialsInterceptor } from './core/http/api-credentials.interceptor';
import { apiCsrfInterceptor } from './core/http/api-csrf.interceptor';
import { AuthService } from './core/auth/auth.service';
import { BrandAwareTitle } from './core/branding/brand-aware-title';
import { routes } from './app.routes';
import { KontiTitleStrategy } from './core/navigation/konti-title.strategy';
import { onKontiViewTransitionCreated } from './core/navigation/view-transition';
import { provideDataAccess } from './data-access/provide-data-access';

const APP_LOCALE = 'es-CO';
/** `mat-ligature-font` conserva el soporte de `fontIcon` de MatIcon. */
const ICON_FONT_SET_CLASSES = ['material-symbols-outlined', 'mat-ligature-font'] as const;

registerLocaleData(localeEsCO, APP_LOCALE);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAnimationsAsync(),
    provideRouter(
      routes,
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: onKontiViewTransitionCreated,
      }),
    ),
    { provide: TitleStrategy, useClass: KontiTitleStrategy },
    { provide: Title, useClass: BrandAwareTitle },
    provideHttpClient(
      withInterceptors([
        apiCredentialsInterceptor,
        apiCsrfInterceptor,
        apiAuthInterceptor,
        apiAuthRefreshInterceptor,
      ]),
    ),
    { provide: LOCALE_ID, useValue: APP_LOCALE },
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass(...ICON_FONT_SET_CLASSES);
    }),
    provideAppInitializer(() => firstValueFrom(inject(AuthService).restoreSession())),
    ...provideDataAccess(),
  ],
};
