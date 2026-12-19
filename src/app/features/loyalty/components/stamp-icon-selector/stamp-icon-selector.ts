/**
 * Selector del icono de sello (6 opciones) como `radiogroup` accesible.
 *
 * `ControlValueAccessor`: se usa con `formControlName="stampIcon"`.
 * Teclado según el patrón ARIA de radios: Tab entra al seleccionado y las
 * flechas mueven y seleccionan. Cada mosaico dibuja el mismo trazo que el
 * renderizador de Wallet con los colores elegidos.
 */
import { Component, ElementRef, forwardRef, input, signal, viewChildren } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { LoyaltyStampIcon } from '../../../../data-access/models';
import { LOYALTY_STAMP_ICONS } from '../../constants/loyalty-form.constants';
import { stampIconPath } from '../../utils/stamp-icon-path';

@Component({
  selector: 'app-stamp-icon-selector',
  imports: [MatIconModule],
  templateUrl: './stamp-icon-selector.html',
  styleUrl: './stamp-icon-selector.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => StampIconSelectorComponent),
      multi: true,
    },
  ],
})
export class StampIconSelectorComponent implements ControlValueAccessor {
  readonly labelledBy = input.required<string>();
  readonly describedBy = input<string>('');
  readonly fillColor = input('#0F5B5B');

  readonly icons = LOYALTY_STAMP_ICONS.map((icon) => ({
    ...icon,
    path: stampIconPath(icon.id, 10),
  }));
  readonly value = signal<LoyaltyStampIcon>('circle');
  readonly disabled = signal(false);

  private readonly tiles = viewChildren<ElementRef<HTMLButtonElement>>('tile');
  private onChange: (value: LoyaltyStampIcon) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: LoyaltyStampIcon | null): void {
    this.value.set(value ?? 'circle');
  }

  registerOnChange(fn: (value: LoyaltyStampIcon) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  select(icon: LoyaltyStampIcon): void {
    if (this.disabled() || icon === this.value()) {
      return;
    }
    this.value.set(icon);
    this.onChange(icon);
  }

  onKeydown(event: KeyboardEvent, index: number): void {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (step === 0) {
      return;
    }
    event.preventDefault();
    const next = (index + step + this.icons.length) % this.icons.length;
    this.select(this.icons[next].id);
    this.tiles()[next]?.nativeElement.focus();
  }

  blur(): void {
    this.onTouched();
  }
}
