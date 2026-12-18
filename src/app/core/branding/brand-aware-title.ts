/**
 * `Title` que sustituye «KONTI» por el nombre de la marca blanca activa.
 *
 * Rutas y páginas siguen escribiendo «… · KONTI»; esta subclase hace el
 * reemplazo en un solo lugar y vuelve a pintar el título cuando cambia la
 * marca (login, cambio de negocio, guardar marca).
 *
 * Relacionados: `BrandThemeService`, `KontiTitleStrategy`.
 */
import { DOCUMENT, Injectable, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { BrandThemeService } from './brand-theme.service';

@Injectable()
export class BrandAwareTitle extends Title {
  private readonly brand = inject(BrandThemeService);
  private rawTitle: string | null = null;

  constructor() {
    super(inject(DOCUMENT));
    effect(() => {
      const name = this.brand.identity()?.name ?? null;
      if (this.rawTitle !== null) {
        super.setTitle(withBrand(this.rawTitle, name));
      }
    });
  }

  override setTitle(newTitle: string): void {
    this.rawTitle = newTitle;
    super.setTitle(withBrand(newTitle, this.brand.identity()?.name ?? null));
  }
}

export function withBrand(title: string, brandName: string | null): string {
  return brandName ? title.replace(/\bKONTI\b/g, brandName) : title;
}
