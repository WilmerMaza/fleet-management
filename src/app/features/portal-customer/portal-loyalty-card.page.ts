/**
 * Ficha digital pública al escanear el QR de registro de tarjeta.
 */
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { catchError, finalize, of } from 'rxjs';
import { BrandThemeService } from '../../core/branding/brand-theme.service';
import { BusinessBranding } from '../../data-access/models';
import { environment } from '../../../environments/environment';

interface PublicLoyaltyCardDesign {
  backgroundColor: string;
  foregroundColor: string;
  labelColor: string;
  logoUrl: string | null;
}

interface PublicLoyaltyCard {
  businessName: string;
  branding?: BusinessBranding | null;
  cardDesign?: PublicLoyaltyCardDesign | null;
  programName: string;
  rewardTitle: string | null;
  rewardDescription: string | null;
  status: string;
  currentCycle: number;
  visitsInCycle: number;
  visitsRequired: number;
  visitsNeeded: number;
  totalVisits: number;
  lastVisitAt: string | null;
}

@Component({
  selector: 'app-portal-loyalty-card-page',
  imports: [MatProgressSpinnerModule],
  templateUrl: './portal-loyalty-card.page.html',
  styleUrl: './portal-loyalty-card.page.scss',
})
export class PortalLoyaltyCardPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);
  private readonly brandTheme = inject(BrandThemeService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly card = signal<PublicLoyaltyCard | null>(null);

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    const b = q.get('b');
    const c = q.get('c');
    const e = q.get('e');
    const s = q.get('s');
    if (!b || !c || !e || !s) {
      this.loading.set(false);
      this.error.set('Link de tarjeta incompleto o inválido.');
      return;
    }

    this.http
      .get<PublicLoyaltyCard>(`${environment.apiBaseUrl}/public/loyalty/card`, {
        params: { b, c, e, s },
      })
      .pipe(
        catchError((err: { error?: { message?: string }; message?: string }) => {
          this.error.set(err?.error?.message || err?.message || 'No se pudo abrir la tarjeta.');
          return of(null);
        }),
        finalize(() => this.loading.set(false)),
      )
      .subscribe((data) => {
        if (data) {
          this.card.set(data);
          this.brandTheme.applyBranding(data.branding ?? null, data.businessName);
        }
      });
  }
}
