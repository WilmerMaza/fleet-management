/**
 * Registro de los iconos SVG propios del Login.
 *
 * Registra cada archivo de `LOGIN_SVG_ICONS` en `MatIconRegistry` bajo el
 * namespace `LOGIN_ICON_NAMESPACE`, para usarlos como
 * `<mat-icon svgIcon="login:car">` sin SVG embebido en las plantillas.
 * `loginSvgIcon()` construye ese nombre calificado fuera de la plantilla.
 *
 * `registerLoginIcons()` debe llamarse dentro de un contexto de inyección
 * (constructor o campo). Es idempotente por registro: un `WeakSet` recuerda
 * qué `MatIconRegistry` ya recibió los iconos, así instanciar el componente
 * varias veces no vuelve a registrarlos.
 *
 * Relacionados: components/login-feature-list/login-feature-list.ts.
 */
import { inject } from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

/** Iconos SVG propios del Login registrados en `MatIconRegistry`. */
export type LoginSvgIcon = 'car' | 'document' | 'fleet' | 'bell';

/** Namespace de `MatIconRegistry`: se usa como `svgIcon="login:car"`. */
export const LOGIN_ICON_NAMESPACE = 'login';

export const LOGIN_SVG_ICONS: Readonly<Record<LoginSvgIcon, string>> = {
  car: '/icons/login/car.svg',
  document: '/icons/login/document.svg',
  fleet: '/icons/login/fleet.svg',
  bell: '/icons/login/bell.svg',
};

const registriesWithLoginIcons = new WeakSet<MatIconRegistry>();

export function loginSvgIcon(name: LoginSvgIcon): string {
  return `${LOGIN_ICON_NAMESPACE}:${name}`;
}

export function registerLoginIcons(): void {
  const registry = inject(MatIconRegistry);
  if (registriesWithLoginIcons.has(registry)) {
    return;
  }
  const sanitizer = inject(DomSanitizer);

  for (const [name, url] of Object.entries(LOGIN_SVG_ICONS)) {
    registry.addSvgIconInNamespace(
      LOGIN_ICON_NAMESPACE,
      name,
      sanitizer.bypassSecurityTrustResourceUrl(url),
    );
  }
  registriesWithLoginIcons.add(registry);
}
