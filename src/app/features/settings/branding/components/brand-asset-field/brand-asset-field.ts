/**
 * Casilla de un archivo de marca (logotipo o isotipo): vista previa,
 * subir/cambiar y quitar.
 *
 * Presentacional: la página valida, sube y muestra errores. El
 * `input type="file"` va oculto y lo abre el botón Material (único control
 * nativo justificado: no hay equivalente Material para elegir archivos).
 */
import { Component, ElementRef, computed, input, output, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { BrandAssetKind } from '../../../../../data-access/models';
import { BRAND_ASSET_ACCEPT, BRAND_ASSET_COPY } from '../../constants/branding-form.constants';

@Component({
  selector: 'app-brand-asset-field',
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './brand-asset-field.html',
  styleUrl: './brand-asset-field.scss',
})
export class BrandAssetFieldComponent {
  readonly kind = input.required<BrandAssetKind>();
  readonly url = input<string | null>(null);
  readonly busy = input(false);
  readonly disabled = input(false);
  readonly error = input<string | null>(null);

  readonly fileSelected = output<File>();
  readonly removeRequested = output<void>();

  readonly accept = BRAND_ASSET_ACCEPT;
  readonly copy = computed(() => BRAND_ASSET_COPY[this.kind()]);
  readonly titleId = computed(() => `brand-asset-${this.kind()}-title`);
  readonly hintId = computed(() => `brand-asset-${this.kind()}-hint`);
  readonly errorId = computed(() => `brand-asset-${this.kind()}-error`);

  private readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');

  openPicker(): void {
    this.picker().nativeElement.click();
  }

  onPick(event: Event): void {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    target.value = '';
    if (file) {
      this.fileSelected.emit(file);
    }
  }
}
