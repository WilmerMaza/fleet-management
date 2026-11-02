/**
 * Hero de marketing del Login (Región A de LOGIN_SPEC).
 *
 * Compone el lockup on-dark, el titular con énfasis en acento, el subtítulo
 * y la lista de beneficios sobre la foto. En móvil solo queda el lockup:
 * titular, subtítulo y beneficios se ocultan según el mockup.
 *
 * Es presentacional: no tiene estado ni dependencias de servicios.
 */
import { Component } from '@angular/core';
import { LoginBrandLockupComponent } from '../login-brand-lockup/login-brand-lockup';
import { LoginFeatureListComponent } from '../login-feature-list/login-feature-list';

@Component({
  selector: 'app-login-hero',
  imports: [LoginBrandLockupComponent, LoginFeatureListComponent],
  templateUrl: './login-hero.html',
  styleUrl: './login-hero.scss',
  host: {
    role: 'region',
    'aria-label': 'KONTI',
  },
})
export class LoginHeroComponent {}
