/**
 * Títulos de documento a partir de `Route.title`, con respaldo de marca.
 *
 * Angular ya aporta `DefaultTitleStrategy`; esta subclase solo evita dejar el
 * título de una pantalla con `title` pegado al navegar a otra que no lo
 * declara (p. ej. salir de Clientes hacia Vehículos). Las rutas de Clientes
 * fijan el texto; el detalle sustituye el nombre con `Title` tras cargar.
 *
 * Relacionados: app.routes.ts, app.config.ts.
 */
import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const KONTI_DEFAULT_DOCUMENT_TITLE = 'KONTI — Gestión y trazabilidad vehicular';

@Injectable()
export class KontiTitleStrategy extends TitleStrategy {
  private readonly documentTitle = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot);
    this.documentTitle.setTitle(title ?? KONTI_DEFAULT_DOCUMENT_TITLE);
  }
}
