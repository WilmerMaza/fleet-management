/**
 * Login del portal cliente: placa + documento (cédula/NIT).
 *
 * Bootstrap de identidad sin cuenta de cabina. Si hay varios talleres,
 * muestra selector antes de emitir sesión.
 */
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { BrandThemeService } from '../../core/branding/brand-theme.service';
import { PortalSessionService } from '../../core/portal/portal-session.service';
import { isPortalSession } from '../../data-access/models/portal.model';
import { FleetPlateDirective } from '../../shared/forms/fleet-plate.directive';
import { normalizeUpperCode } from '../../shared/forms/fleet-form-normalize';
import { normalizeVehiclePlate } from '../../shared/forms/fleet-plate';

@Component({
  selector: 'app-portal-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FleetPlateDirective,
  ],
  templateUrl: './portal-login.page.html',
  styleUrl: './portal-login.page.scss',
})
export class PortalLoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly portal = inject(PortalSessionService);
  private readonly router = inject(Router);

  constructor() {
    // Antes de identificar el vehículo no se conoce el taller: marca KONTI.
    inject(BrandThemeService).reset();
  }

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly matches = this.portal.pendingMatches;

  readonly form = this.fb.nonNullable.group({
    plate: ['', [Validators.required, Validators.minLength(5)]],
    documentNumber: ['', [Validators.required, Validators.minLength(5)]],
  });

  submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }
    const plate = normalizeVehiclePlate(this.form.controls.plate.value);
    const documentNumber = normalizeUpperCode(this.form.controls.documentNumber.value);
    this.loading.set(true);
    this.error.set(null);
    this.portal.login(plate, documentNumber).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (isPortalSession(res)) {
          void this.router.navigateByUrl('/portal/home');
        }
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.error.set(err.message || 'No encontramos un vehículo con esos datos.');
      },
    });
  }

  selectMatch(businessId: string, vehicleId: string): void {
    if (this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.portal.selectMatch(businessId, vehicleId).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigateByUrl('/portal/home');
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.error.set(err.message || 'No encontramos un vehículo con esos datos.');
      },
    });
  }
}
