/**
 * Ayuda contextual junto al H1: icono `info` + panel (`mat-menu`).
 *
 * Proyectar con atributo `fleetHeaderMeta` dentro de `fleet-page-header`.
 * El overlay usa la clase global `fleet-page-help-panel` (styles.scss).
 */
import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

@Component({
  selector: 'fleet-page-help',
  imports: [MatButtonModule, MatIconModule, MatMenuModule],
  templateUrl: './fleet-page-help.html',
  styleUrl: './fleet-page-help.scss',
})
export class FleetPageHelpComponent {
  /** Etiqueta del disparador (accesibilidad). */
  readonly label = input('Ayuda sobre esta pantalla');
  /** Título del panel. */
  readonly heading = input.required<string>();
  /** Párrafos introductorios. */
  readonly paragraphs = input<readonly string[]>([]);
  /** Lista de puntos (para qué / cómo / cuándo). */
  readonly bullets = input<readonly string[]>([]);
}
