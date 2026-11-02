/**
 * Estado vacío reutilizable con CTA opcional.
 *
 * El CTA es un `mat-flat-button` con los tokens KONTI (petrol, texto blanco,
 * 40 px), idéntico al CTA de cabecera. El icono es decorativo
 * (`aria-hidden`), del set Material Symbols Outlined (n.º 4 A); `icon`
 * permite elegir uno más específico por pantalla.
 */
import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'fleet-empty-state',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './fleet-empty-state.html',
  styleUrl: './fleet-empty-state.scss',
})
export class FleetEmptyStateComponent {
  readonly title = input('Sin resultados');
  readonly description = input('No hay datos para mostrar con los criterios actuales.');
  readonly actionLabel = input<string | null>(null);
  /** Ligature de Material Symbols Outlined. */
  readonly icon = input('inbox');
  readonly action = output<void>();
}
