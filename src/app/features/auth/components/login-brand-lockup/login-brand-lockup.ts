/**
 * Lockup de marca KONTI del Login (símbolo + wordmark + tagline).
 *
 * Variante `on-dark` sobre la foto del hero (desktop y móvil) y `on-light`
 * dentro de la card desktop. Unifica en un solo componente el markup que
 * antes estaba duplicado en la página.
 *
 * `decorative` lo oculta a lectores de pantalla cuando la marca ya está
 * anunciada en otro punto (caso de la card).
 *
 * Relacionados: login-brand-lockup.models.ts, login-brand-lockup.constants.ts.
 */
import { booleanAttribute, Component, computed, input } from '@angular/core';
import { LOGIN_BRAND_LOCKUP_SYMBOL_SRC } from './login-brand-lockup.constants';
import { LoginBrandLockupVariant } from './login-brand-lockup.models';

@Component({
  selector: 'app-login-brand-lockup',
  templateUrl: './login-brand-lockup.html',
  styleUrl: './login-brand-lockup.scss',
  host: {
    '[class.is-on-dark]': "variant() === 'on-dark'",
    '[class.is-on-light]': "variant() === 'on-light'",
    '[attr.role]': "decorative() ? null : 'img'",
    '[attr.aria-label]': "decorative() ? null : 'KONTI — Más que mantenimiento. Es continuidad.'",
    '[attr.aria-hidden]': "decorative() ? 'true' : null",
  },
})
export class LoginBrandLockupComponent {
  readonly variant = input<LoginBrandLockupVariant>('on-dark');
  readonly decorative = input(false, { transform: booleanAttribute });

  readonly symbolSrc = computed(() => LOGIN_BRAND_LOCKUP_SYMBOL_SRC[this.variant()]);
}
