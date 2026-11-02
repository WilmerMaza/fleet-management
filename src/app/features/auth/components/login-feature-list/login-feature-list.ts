/**
 * Lista de beneficios del hero del Login (icono outline + título + detalle).
 *
 * Los iconos son SVG propios registrados en `MatIconRegistry`
 * (ver icons/login-icons.ts) y se pintan con `mat-icon` en `currentColor`.
 * El nombre calificado de cada icono se resuelve una vez en el view-model,
 * no en la plantilla.
 *
 * Por decisión de producto (2026-10-11) los iconos no llevan círculo
 * contenedor: el glifo ocupa ese espacio, alineado con el mockup.
 *
 * Relacionados: login-feature-list.models.ts, login-feature-list.constants.ts.
 */
import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { loginSvgIcon, registerLoginIcons } from '../../icons/login-icons';
import { LOGIN_FEATURES } from './login-feature-list.constants';
import { LoginFeatureView } from './login-feature-list.models';

@Component({
  selector: 'app-login-feature-list',
  imports: [MatIconModule],
  templateUrl: './login-feature-list.html',
  styleUrl: './login-feature-list.scss',
})
export class LoginFeatureListComponent {
  protected readonly features: readonly LoginFeatureView[] = LOGIN_FEATURES.map((feature) => ({
    ...feature,
    svgIcon: loginSvgIcon(feature.icon),
  }));

  constructor() {
    registerLoginIcons();
  }
}
