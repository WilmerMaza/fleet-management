/**
 * Diálogo de cierre de orden: pide el kilometraje al completar.
 *
 * `POST .../complete` exige `mileage >= vehicle.currentMileage`. La ficha no
 * edita km; este diálogo lo captura y el padre hace `PATCH` + `complete`.
 *
 * El campo usa `fleetInteger` (texto numérico con miles, `formularios-fleet`):
 * un `type="number"` sin `max` expone en Chromium `aria-valuemax=0`, un máximo
 * que no existe. El mínimo lo valida el `FormControl` (`Validators.min`).
 *
 * Relacionados: order-detail.page.ts, docs/api-contracts/06-service-orders.md.
 */
import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { FleetIntegerDirective } from '../../../../shared/forms/fleet-integer.directive';

export interface OrderCompleteDialogData {
  readonly orderNumber: string;
  readonly orderMileage: number;
  readonly vehicleMileage: number;
  readonly vehicleLabel: string;
}

@Component({
  selector: 'app-order-complete-dialog',
  imports: [
    DecimalPipe,
    MatButtonModule,
    MatDialogModule,
    ReactiveFormsModule,
    FleetIntegerDirective,
  ],
  templateUrl: './order-complete-dialog.html',
  styleUrl: './order-complete-dialog.scss',
})
export class OrderCompleteDialogComponent {
  readonly data = inject<OrderCompleteDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<OrderCompleteDialogComponent, number>);
  private readonly mileageInput = viewChild<ElementRef<HTMLInputElement>>('mileageInput');

  readonly minMileage = this.data.vehicleMileage;
  readonly showsOrderMileage = this.data.orderMileage !== this.minMileage;
  readonly mileage = new FormControl<number | null>(
    Math.max(this.data.orderMileage, this.minMileage),
    {
      nonNullable: false,
      validators: [Validators.required, Validators.min(this.minMileage)],
    },
  );

  get describedBy(): string {
    return this.mileage.invalid && this.mileage.touched
      ? 'complete-mileage-hint complete-mileage-error'
      : 'complete-mileage-hint';
  }

  submit(): void {
    const value = this.mileage.value;
    if (this.mileage.invalid || value == null) {
      this.mileage.markAsTouched();
      this.mileageInput()?.nativeElement.focus();
      return;
    }
    this.ref.close(value);
  }
}
