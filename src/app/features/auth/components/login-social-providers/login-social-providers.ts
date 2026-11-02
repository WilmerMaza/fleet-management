/**
 * Acceso con proveedores externos del Login (divider + Google / Microsoft).
 *
 * Los logos son SVG oficiales servidos desde `public/icons/social/` y se
 * pintan con `<img>` porque son multicolor y el nombre ya es texto visible.
 * La autenticación social es NOT_DEFINED en LOGIN_SPEC: el componente emite
 * `selected` y la página decide qué hacer.
 *
 * `providers` es obligatorio: la página define qué proveedores ofrece.
 *
 * Relacionados: models/login.models.ts, constants/login.constants.ts.
 */
import { Component, input, output } from '@angular/core';
import { LoginSocialProvider } from '../../models/login.models';

@Component({
  selector: 'app-login-social-providers',
  templateUrl: './login-social-providers.html',
  styleUrl: './login-social-providers.scss',
})
export class LoginSocialProvidersComponent {
  readonly providers = input.required<readonly LoginSocialProvider[]>();
  readonly selected = output<LoginSocialProvider>();
}
