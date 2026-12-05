/**
 * Directiva de máscara de enteros (`input[fleetInteger]`).
 *
 * Mientras se escribe: solo dígitos, vista `45.000` (es-CO). El `FormControl`
 * guarda `number | null`, no el string formateado.
 *
 * Uso: `<input matInput formControlName="currentMileage" fleetInteger inputmode="numeric" />`
 */
import { DestroyRef, Directive, ElementRef, HostListener, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { formatIntegerInputDisplay, parseIntegerInput } from './fleet-integer';

@Directive({
  selector: 'input[fleetInteger]',
  standalone: true,
})
export class FleetIntegerDirective implements OnInit {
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
    const parsed = parseIntegerInput(this.el.nativeElement.value);
    this.el.nativeElement.value = formatIntegerInputDisplay(parsed);
    this.ngControl?.control?.setValue(parsed, { emitEvent: true });
    this.ngControl?.control?.markAsDirty();
  }

  @HostListener('blur')
  onBlur(): void {
    const parsed = parseIntegerInput(this.el.nativeElement.value);
    this.el.nativeElement.value = formatIntegerInputDisplay(parsed);
    this.ngControl?.control?.markAsTouched();
  }

  private syncDisplay(value: unknown): void {
    const numeric =
      value == null || value === ''
        ? null
        : typeof value === 'number'
          ? value
          : parseIntegerInput(String(value));
    const display = formatIntegerInputDisplay(numeric);
    if (this.el.nativeElement.value !== display) {
      this.el.nativeElement.value = display;
    }
  }
}
