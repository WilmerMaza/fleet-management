/**
 * Directiva de máscara para input de placa (`input[fleetPlate]`).
 *
 * Mientras se escribe: 3 letras + 3 alfanuméricos, guion visual, máximo 6.
 * El `FormControl` guarda el valor normalizado sin guion (`ABC123`).
 *
 * Uso: `<input matInput formControlName="plate" fleetPlate />`
 */
import { DestroyRef, Directive, ElementRef, HostListener, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import {
  formatVehiclePlateDisplay,
  maskVehiclePlateInput,
  normalizeVehiclePlate,
} from './fleet-plate';

@Directive({
  selector: 'input[fleetPlate]',
  standalone: true,
})
export class FleetPlateDirective implements OnInit {
  private readonly el = inject(ElementRef<HTMLInputElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  ngOnInit(): void {
    const control = this.ngControl?.control;
    if (!control) {
      return;
    }
    const initial = control.value;
    if (typeof initial === 'string' && initial) {
      this.el.nativeElement.value = formatVehiclePlateDisplay(initial);
    }
    control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      if (typeof value !== 'string') {
        return;
      }
      const display = formatVehiclePlateDisplay(value);
      if (this.el.nativeElement.value !== display) {
        this.el.nativeElement.value = display;
      }
    });
  }

  @HostListener('input')
  onInput(): void {
    const normalized = maskVehiclePlateInput(this.el.nativeElement.value);
    const display = formatVehiclePlateDisplay(normalized);
    this.el.nativeElement.value = display;
    this.ngControl?.control?.setValue(normalized, { emitEvent: true });
    this.ngControl?.control?.markAsDirty();
  }

  @HostListener('blur')
  onBlur(): void {
    const normalized = normalizeVehiclePlate(this.el.nativeElement.value);
    this.el.nativeElement.value = formatVehiclePlateDisplay(normalized);
    this.ngControl?.control?.setValue(normalized, { emitEvent: true });
    this.ngControl?.control?.markAsTouched();
  }
}
