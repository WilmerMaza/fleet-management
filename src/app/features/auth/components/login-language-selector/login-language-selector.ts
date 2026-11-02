/**
 * Selector de idioma del Login (chip globo + idioma + chevron).
 *
 * Solo desktop y fuera de la card. El menú de idiomas es NOT_DEFINED en
 * LOGIN_SPEC: el componente emite `opened` y la página decide qué mostrar.
 * El posicionamiento lo controla la página, no este componente.
 *
 * `language` es obligatorio: la página es dueña del idioma activo para que
 * el futuro selector lo cambie sin tocar este componente.
 *
 * Relacionados: pages/login/login.page.ts, constants/login.constants.ts.
 */
import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-login-language-selector',
  imports: [MatIconModule],
  templateUrl: './login-language-selector.html',
  styleUrl: './login-language-selector.scss',
})
export class LoginLanguageSelectorComponent {
  readonly language = input.required<string>();
  readonly opened = output<void>();
}
