/**
 * Directiva de máscara monetaria COP (`input[fleetMoney]`).
 *
 * Mientras se escribe: solo dígitos, vista `$ 45.000`. El `FormControl` guarda
 * `number | null` (entero), no el string formateado.
 *
 * Uso: `<input matInput formControlName="price" fleetMoney inputmode="numeric" />`
 */
import { DestroyRef, Directive, ElementRef, HostListener, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { formatMoneyInputDisplay, parseMoneyInput } from './fleet-money';

@Directive({
  selector: 'input[fleetMoney]',
  standalone: true,
})
export class FleetMoneyDirective implements OnInit {
  private readonly el = inject(ElementRef<HTMLInputElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  ngOnInit(): void {
    const control = this.ngControl?.control;
    if (!control) {
      return;
    }
    this.syncDisplay(control.value);
    control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.syncDisplay(value);
    });
  }

  @HostListener('input')
  onInput(): void {
    const parsed = parseMoneyInput(this.el.nativeElement.value);
    const display = formatMoneyInputDisplay(parsed);
    this.el.nativeElement.value = display;
    this.ngControl?.control?.setValue(parsed, { emitEvent: true });
    this.ngControl?.control?.markAsDirty();
  }

  @HostListener('blur')
  onBlur(): void {
    const parsed = parseMoneyInput(this.el.nativeElement.value);
    this.el.nativeElement.value = formatMoneyInputDisplay(parsed);
    this.ngControl?.control?.markAsTouched();
  }

  private syncDisplay(value: unknown): void {
    const numeric =
      value == null || value === ''
        ? null
        : typeof value === 'number'
          ? value
          : parseMoneyInput(String(value));
    const display = formatMoneyInputDisplay(numeric);
    if (this.el.nativeElement.value !== display) {
      this.el.nativeElement.value = display;
    }
  }
}
