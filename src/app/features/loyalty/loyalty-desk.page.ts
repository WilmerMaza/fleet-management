/**
 * Escritorio operativo: buscar cliente, afiliar, mostrar QR de tarjeta y registrar visita.
 */
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { forkJoin, of, switchMap } from 'rxjs';
import { catchError, finalize, map } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import {
  Customer,
  LoyaltyCard,
  LoyaltyEnrollment,
  LoyaltyProgram,
  LoyaltyWalletProvider,
  customerDisplayName,
} from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  LOYALTY_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { LOYALTY_PAGE_COPY } from './constants/loyalty-form.constants';
import { LoyaltyCardQrDialogComponent } from './loyalty-card-qr-dialog';

type DeskEnrollmentView = {
  enrollment: LoyaltyEnrollment;
  card: LoyaltyCard | null;
  programName: string;
};

@Component({
  selector: 'app-loyalty-desk-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
  ],
  templateUrl: './loyalty-desk.page.html',
  styleUrl: './loyalty-desk.page.scss',
})
export class LoyaltyDeskPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly customers = inject(CUSTOMER_REPOSITORY);
  private readonly loyalty = inject(LOYALTY_REPOSITORY);
  private readonly toast = inject(FleetToastService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly matDialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly copy = LOYALTY_PAGE_COPY;
  readonly listPath = APP_ROUTES.loyalty;

  readonly searching = signal(false);
  readonly searchError = signal<string | null>(null);
  readonly customer = signal<Customer | null>(null);
  readonly enrollments = signal<DeskEnrollmentView[]>([]);
  readonly activePrograms = signal<LoyaltyProgram[]>([]);
  readonly busy = signal(false);

  readonly searchForm = this.fb.nonNullable.group({
    documentNumber: ['', Validators.required],
  });

  readonly enrollForm = this.fb.nonNullable.group({
    programId: ['', Validators.required],
  });

  readonly visitForm = this.fb.nonNullable.group({
    cardId: ['', Validators.required],
  });

  readonly availablePrograms = computed(() => {
    const enrolledIds = new Set(this.enrollments().map((e) => e.enrollment.programId));
    return this.activePrograms().filter((p) => !enrolledIds.has(p.id));
  });

  ngOnInit(): void {
    this.loyalty
      .listPrograms(this.auth.businessId(), { status: 'ACTIVE' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.activePrograms.set(rows),
        error: () => this.activePrograms.set([]),
      });
  }

  searchCustomer(): void {
    this.searchForm.markAllAsTouched();
    if (this.searchForm.invalid || this.searching()) {
      return;
    }
    const doc = this.searchForm.controls.documentNumber.value.trim();
    if (!doc) {
      return;
    }
    this.searching.set(true);
    this.searchError.set(null);
    this.customer.set(null);
    this.enrollments.set([]);

    this.customers
      .list(this.auth.businessId(), { search: doc, pageSize: 20 })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.searching.set(false)),
      )
      .subscribe({
        next: (page) => {
          const rows = page.items;
          const normalized = doc.replace(/\s+/g, '');
          const match =
            rows.find(
              (c: Customer) =>
                (c.documentNumber ?? '').replace(/\s+/g, '') === normalized ||
                (c.nit ?? '').replace(/\s+/g, '') === normalized,
            ) ?? rows[0];
          if (!match) {
            this.searchError.set('No hay cliente con ese documento. Créalo primero en Clientes.');
            return;
          }
          this.customer.set(match);
          this.loadEnrollments(match.id);
        },
        error: (err: Error) => {
          this.searchError.set(err.message || 'No se pudo buscar el cliente.');
        },
      });
  }

  enroll(): void {
    const customer = this.customer();
    if (!customer || this.busy()) {
      return;
    }
    this.enrollForm.markAllAsTouched();
    if (this.enrollForm.invalid) {
      return;
    }
    const programId = this.enrollForm.controls.programId.value;
    this.busy.set(true);
    const programName = this.activePrograms().find((p) => p.id === programId)?.name ?? 'Programa';
    this.loyalty
      .enroll(this.auth.businessId(), programId, customer.id, 'CABIN')
      .pipe(
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (enrollment) => {
          this.toast.success('Cliente afiliado (sin visita automática)');
          this.enrollForm.reset({ programId: '' });
          this.loadEnrollments(customer.id);
          this.showCardQr(enrollment.cardId, programName, this.customerLabel(customer));
        },
        error: (err: Error) => {
          this.toast.error(err.message || 'No se pudo afiliar.');
        },
      });
  }

  showCardQr(cardId: string, programName: string, customerName: string): void {
    if (this.busy()) {
      return;
    }
    const businessId = this.auth.businessId();
    this.busy.set(true);
    this.loyalty
      .getWalletStatus(businessId)
      .pipe(
        switchMap((status) => {
          const provider = this.pickWalletProvider(status);
          if (!provider) {
            throw new Error(
              'Wallet no configurado. Faltan credenciales Apple PassKit y/o Google Wallet en el API.',
            );
          }
          return this.loyalty.issueWalletPass(businessId, cardId, provider).pipe(
            switchMap((pass) =>
              this.loyalty.getWalletPassQr(businessId, pass.id).pipe(
                map((qr) => ({
                  pass,
                  qr,
                  providerLabel: provider === 'APPLE' ? 'Apple Wallet' : 'Google Wallet',
                })),
              ),
            ),
          );
        }),
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ pass, qr, providerLabel }) => {
          if (!pass.installUrl) {
            this.toast.error('El pase no tiene URL de instalación.');
            return;
          }
          const qrObjectUrl = URL.createObjectURL(qr);
          this.matDialog.open(LoyaltyCardQrDialogComponent, {
            data: {
              programName,
              customerName,
              qrObjectUrl,
              installUrl: pass.installUrl,
              providerLabel,
            },
            width: '26rem',
            autoFocus: 'dialog',
            restoreFocus: true,
            panelClass: 'fleet-result-dialog-panel',
          });
        },
        error: (err: Error) => {
          this.toast.error(err.message || 'No se pudo emitir el pase Wallet.');
        },
      });
  }

  /** Prefer Google (Android frecuente en taller); si no, Apple. */
  private pickWalletProvider(status: {
    apple: boolean;
    google: boolean;
  }): LoyaltyWalletProvider | null {
    if (status.google) return 'GOOGLE';
    if (status.apple) return 'APPLE';
    return null;
  }

  recordVisit(): void {
    if (this.busy()) {
      return;
    }
    this.visitForm.markAllAsTouched();
    if (this.visitForm.invalid) {
      return;
    }
    const cardId = this.visitForm.controls.cardId.value;
    const idempotencyKey = `cabin-${cardId}-${Date.now()}-${crypto.randomUUID()}`;
    this.busy.set(true);
    this.loyalty
      .recordVisit(this.auth.businessId(), cardId, idempotencyKey, 'CABIN')
      .pipe(
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          const progress = `${result.card.visitsInCycle}/${result.card.visitsRequired}`;
          if (result.reward) {
            this.dialogs
              .result({
                title: '¡Recompensa generada!',
                message: `Visita registrada (${progress}). Recompensa: ${result.reward.title}.`,
                confirmLabel: 'Entendido',
              })
              .subscribe();
          } else {
            this.toast.success(`Visita registrada. Progreso: ${progress}`);
          }
          const customer = this.customer();
          if (customer) {
            this.loadEnrollments(customer.id);
          }
        },
        error: (err: Error) => {
          this.toast.error(err.message || 'No se pudo registrar la visita.');
        },
      });
  }

  customerLabel(c: Customer): string {
    return customerDisplayName(c);
  }

  private loadEnrollments(customerId: string): void {
    const businessId = this.auth.businessId();
    this.loyalty
      .listCustomerEnrollments(businessId, customerId)
      .pipe(
        switchMap((rows) => {
          if (!rows.length) {
            return of([] as DeskEnrollmentView[]);
          }
          const programNames = new Map(this.activePrograms().map((p) => [p.id, p.name] as const));
          return forkJoin(
            rows.map((enrollment) =>
              this.loyalty.getCard(businessId, enrollment.cardId).pipe(
                catchError(() => of(null)),
                switchMap((card) =>
                  of({
                    enrollment,
                    card,
                    programName:
                      card?.programName ||
                      programNames.get(enrollment.programId) ||
                      enrollment.programId,
                  } satisfies DeskEnrollmentView),
                ),
              ),
            ),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (views) => {
          this.enrollments.set(views);
          const firstCard = views.find((v) => v.card)?.card?.id;
          if (firstCard) {
            this.visitForm.patchValue({ cardId: firstCard });
          }
        },
        error: (err: Error) => {
          this.toast.error(err.message || 'No se pudieron cargar las afiliaciones.');
        },
      });
  }
}
