/**
 * Tipos propios de la lista de beneficios del hero del Login.
 *
 * `LoginFeature` describe cada beneficio estático; `LoginFeatureView` le
 * añade el nombre calificado del icono que consume `mat-icon`.
 *
 * El view-model separa el dato de catálogo de su forma de presentación, así
 * la plantilla no concatena el namespace del registro de iconos.
 *
 * Relacionados: login-feature-list.constants.ts, icons/login-icons.ts.
 */
import { LoginSvgIcon } from '../../icons/login-icons';

export interface LoginFeature {
  readonly icon: LoginSvgIcon;
  readonly label: string;
  readonly detail: string;
}

export interface LoginFeatureView extends LoginFeature {
  /** Nombre `namespace:icono` para `[svgIcon]`. */
  readonly svgIcon: string;
}
