/**
 * Campo de color KONTI: `matInput` hex + muestra que abre el selector nativo.
 *
 * El texto hex es el control accesible (teclado, lector de pantalla); el
 * `input type="color"` solo es un atajo visual con `tabindex="-1"`, así no
 * hay dos paradas de foco para el mismo dato. Normaliza a `#RRGGBB` al salir
 * del campo.
 *
 * La etiqueta `.fleet-field-label` la pone la página con `for = inputId`.
 */
import { Component, computed, effect, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { normalizeHexColor } from '../../core/branding/brand-palette';

@Component({
  selector: 'fleet-color-field',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule],
  template: `
    <mat-form-field appearance="outline" class="fleet-field" subscriptSizing="dynamic">
      <span
        matIconPrefix
        class="fleet-color-field__trigger"
        [class.is-disabled]="disabled()"
        title="Elegir color"
      >
        <span
          class="fleet-color-field__swatch"
          [style.background-color]="swatch()"
          aria-hidden="true"
        ></span>
        <input
          class="fleet-color-field__native"
          type="color"
          tabindex="-1"
          aria-hidden="true"
          [value]="swatch()"
          [disabled]="disabled()"
          (mousedown)="$event.stopPropagation()"
          (click)="$event.stopPropagation()"
          (input)="onPick($event)"
          (change)="onPick($event)"
        />
      </span>
      <input
        matInput
        [id]="inputId()"
        [formControl]="control()"
        [attr.aria-describedby]="describedBy() || null"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="characters"
        spellcheck="false"
        maxlength="7"
        placeholder="#0F5B5B"
        (blur)="normalize()"
      />
    </mat-form-field>
  `,
  styleUrl: './fleet-color-field.scss',
})
export class FleetColorFieldComponent {
  readonly control = input.required<FormControl<string>>();
  readonly inputId = input.required<string>();
  readonly describedBy = input<string>('');

  private readonly value = signal('');
  readonly disabled = signal(false);

  /** Color válido para la muestra; blanco mientras el hex esté incompleto. */
  readonly swatch = computed(() => normalizeHexColor(this.value())?.toLowerCase() ?? '#ffffff');

  constructor() {
    effect((onCleanup) => {
      const control = this.control();
      this.value.set(control.value);
      this.disabled.set(control.disabled);
      const valSub = control.valueChanges.subscribe((v) => this.value.set(v));
      const statusSub = control.statusChanges.subscribe(() => this.disabled.set(control.disabled));
      onCleanup(() => {
        valSub.unsubscribe();
        statusSub.unsubscribe();
      });
    });
  }

  onPick(event: Event): void {
    const control = this.control();
    if (control.disabled) {
      return;
    }
    const next = (event.target as HTMLInputElement).value.toUpperCase();
    if (next === control.value) {
      return;
    }
    control.setValue(next);
    control.markAsDirty();
  }

  normalize(): void {
    const control = this.control();
    const normalized = normalizeHexColor(control.value);
    if (normalized && normalized !== control.value) {
      control.setValue(normalized);
    }
  }
}
