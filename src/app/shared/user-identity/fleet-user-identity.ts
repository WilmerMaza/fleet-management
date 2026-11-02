/**
 * Identidad del usuario autenticado: avatar con iniciales, nombre, rol y,
 * opcionalmente, correo.
 *
 * Componente presentacional (sin servicios): el contenedor le pasa los datos
 * ya resueltos. El avatar es decorativo (`aria-hidden`) porque el nombre
 * visible ya identifica al usuario. Dos variantes:
 * - Compacta (topbar): avatar de 32 px, nombre y rol truncados con elipsis
 *   (texto completo en `title`); por debajo de 640 px el texto se oculta solo
 *   visualmente y queda el avatar.
 * - Detallada (`detailed`, cabecera del menú de usuario): avatar de 40 px y
 *   nombre, correo y rol siempre visibles.
 *
 * Relacionados: core/layout/admin-shell.html, APP_SHELL_SPEC.md (Topbar),
 * DECISIONS.md n.º 9 y n.º 10.
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { userInitials } from './user-initials';

@Component({
  selector: 'fleet-user-identity',
  templateUrl: './fleet-user-identity.html',
  styleUrl: './fleet-user-identity.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.is-detailed]': 'detailed()' },
})
export class FleetUserIdentityComponent {
  readonly fullName = input<string>('');
  readonly roleLabel = input<string>('');
  readonly email = input<string>('');
  readonly detailed = input(false);

  readonly initials = computed(() => userInitials(this.fullName()));
}
