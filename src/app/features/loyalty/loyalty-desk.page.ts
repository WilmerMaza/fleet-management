/**
 * Cabina de fidelización: registrar visitas en segundos desde el celular.
 *
 * Flujo principal: escanear el QR del pase (lleva la cédula / NIT) o escribir el
 * documento → buscar tarjetas activas → registrar. Con escaneo y una sola tarjeta
 * sin visita reciente se registra sola; en otro caso el operador elige con un toque.
 * Tras registrar se puede deshacer (anular) y escanear el siguiente cliente.
 *
 * La decisión vive en `utils/loyalty-scan.ts` (probada sin DOM). Afiliar y
 * "Agregar a Wallet" se conservan para clientes sin tarjeta.
 */
import { NgTemplateOutlet } from '@angular/common';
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
import { filter, map, switchMap } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  LoyaltyCard,
  LoyaltyProgram,
  LoyaltyWalletProvider,
  RecordLoyaltyVisitResult,
} from '../../data-access/models';
import { LOYALTY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { LOYALTY_PAGE_COPY } from './constants/loyalty-form.constants';
import { LoyaltyCardQrDialogComponent } from './loyalty-card-qr-dialog';
import {
  LoyaltyQrScannerDialogComponent,
  LoyaltyQrScannerResult,
} from './loyalty-qr-scanner-dialog';
import {
  RECENT_VISIT_WINDOW_MS,
  SCAN_CODE_MAX_LENGTH,
  ScanCustomer,
  ScanOption,
  decideScanAction,
  maskScanCode,
  normalizeScanCode,
  scanIdempotencyKey,
} from './utils/loyalty-scan';

const VOID_REASON = 'Registrada por error desde cabina';

type DeskStage =
  | { kind: 'idle' }
  | { kind: 'not-found'; code: string }
  | { kind: 'choose'; options: ScanOption[]; fromScan: boolean }
  | { kind: 'no-cards'; customers: ScanCustomer[] }
  | {
      kind: 'done';
      option: ScanOption;
      result: RecordLoyaltyVisitResult;
      voided: boolean;
    };

@Component({
  selector: 'app-loyalty-desk-page',
  imports: [
    NgTemplateOutlet,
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
  private readonly loyalty = inject(LOYALTY_REPOSITORY);
  private readonly toast = inject(FleetToastService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly matDialog = inject(MatDialog);
  private readonly permissions = inject(PermissionService);
  private readonly destroyRef = inject(DestroyRef);

  readonly copy = LOYALTY_PAGE_COPY;
  readonly listPath = APP_ROUTES.loyalty;
  readonly newCustomerPath = APP_ROUTES.customersNew;
  readonly codeMaxLength = SCAN_CODE_MAX_LENGTH;
  readonly maskCode = maskScanCode;
  readonly canVoid = computed(() => this.permissions.can(FleetPermission.LoyaltyVoidVisit));

  readonly stage = signal<DeskStage>({ kind: 'idle' });
  readonly lookingUp = signal(false);
  /** Tarjeta que se está registrando (spinner en su botón). */
  readonly registeringCardId = signal<string | null>(null);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly activePrograms = signal<LoyaltyProgram[]>([]);
  /** Cliente elegido para afiliar cuando el documento no tiene tarjetas usables. */
  readonly enrollCustomerId = signal<string | null>(null);

  private lastCode = '';

  readonly searchForm = this.fb.nonNullable.group({
    document: ['', [Validators.required, Validators.maxLength(SCAN_CODE_MAX_LENGTH)]],
  });

  readonly enrollForm = this.fb.nonNullable.group({
    programId: ['', Validators.required],
  });

  readonly working = computed(() => this.lookingUp() || this.registeringCardId() !== null);

  ngOnInit(): void {
    this.loyalty
      .listPrograms(this.auth.businessId(), { status: 'ACTIVE' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.activePrograms.set(rows),
        error: () => this.activePrograms.set([]),
      });
  }

  openScanner(): void {
    if (this.working()) return;
    this.matDialog
      .open<LoyaltyQrScannerDialogComponent, void, LoyaltyQrScannerResult>(
        LoyaltyQrScannerDialogComponent,
        { panelClass: 'fleet-camera-dialog-panel', autoFocus: 'dialog', restoreFocus: true },
      )
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (!result) return;
        if ('manual' in result) {
          document.getElementById('desk-doc')?.focus();
          return;
        }
        this.searchForm.setValue({ document: result.code });
        this.lookup(result.code, true);
      });
  }

  submitSearch(): void {
    this.searchForm.markAllAsTouched();
    const code = normalizeScanCode(this.searchForm.controls.document.value);
    if (!code || this.working()) {
      if (!code) this.error.set('Escribe la cédula o NIT del cliente.');
      return;
    }
    this.lookup(code, false);
  }

  /** Vuelve al estado inicial listo para el siguiente cliente. */
  reset(scanNext = false): void {
    this.stage.set({ kind: 'idle' });
    this.error.set(null);
    this.enrollCustomerId.set(null);
    this.searchForm.reset({ document: '' });
    this.lastCode = '';
    if (scanNext) {
      this.openScanner();
    }
  }

  register(option: ScanOption, fromScan: boolean): void {
    if (this.working() || this.busy()) return;
    this.registeringCardId.set(option.card.id);
    this.error.set(null);
    this.loyalty
      .recordVisit(
        this.auth.businessId(),
        option.card.id,
        scanIdempotencyKey(option.card.id, fromScan),
        fromScan ? 'QR_SCAN' : 'CABIN',
      )
      .pipe(
        finalize(() => this.registeringCardId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          this.stage.set({
            kind: 'done',
            option: { customer: option.customer, card: result.card },
            result,
            voided: false,
          });
        },
        error: (err: Error) => {
          this.error.set(err.message || 'No se pudo registrar la visita.');
        },
      });
  }

  undo(): void {
    const current = this.stage();
    if (current.kind !== 'done' || current.voided || this.busy()) return;
    const rewardNote = current.result.reward
      ? ' También se cancela la recompensa que generó, si aún no se entregó.'
      : '';
    this.dialogs
      .confirm({
        title: '¿Deshacer la visita?',
        message: `Se anulará la visita de ${current.option.customer.displayName} en ${current.option.card.programName}.${rewardNote}`,
        confirmLabel: 'Deshacer visita',
        cancelLabel: 'Conservar',
        tone: 'warning',
      })
      .pipe(
        filter((ok) => ok === true),
        switchMap(() => {
          this.busy.set(true);
          return this.loyalty
            .voidVisit(this.auth.businessId(), current.result.visit.id, VOID_REASON)
            .pipe(finalize(() => this.busy.set(false)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ card }) => {
          this.stage.set({
            ...current,
            option: { ...current.option, card },
            voided: true,
          });
          this.toast.success('Visita anulada');
        },
        error: (err: Error) => {
          this.toast.error(err.message || 'No se pudo deshacer la visita.');
        },
      });
  }

  chooseEnrollCustomer(customerId: string): void {
    this.enrollCustomerId.set(customerId);
  }

  enroll(): void {
    const customerId = this.enrollCustomerId();
    this.enrollForm.markAllAsTouched();
    if (!customerId || this.enrollForm.invalid || this.busy()) return;
    const programId = this.enrollForm.controls.programId.value;
    const programName = this.activePrograms().find((p) => p.id === programId)?.name ?? 'Programa';
    const customerName =
      this.stageCustomers().find((c) => c.id === customerId)?.displayName ?? 'Cliente';
    this.busy.set(true);
    this.loyalty
      .enroll(this.auth.businessId(), programId, customerId, 'CABIN')
      .pipe(
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (enrollment) => {
          this.toast.success('Cliente afiliado (sin visita automática)');
          this.enrollForm.reset({ programId: '' });
          this.enrollCustomerId.set(null);
          if (this.lastCode) {
            this.lookup(this.lastCode, false);
          }
          this.showCardQr(enrollment.cardId, programName, customerName);
        },
        error: (err: Error) => {
          this.toast.error(err.message || 'No se pudo afiliar.');
        },
      });
  }

  showCardQr(cardId: string, programName: string, customerName: string): void {
    if (this.busy()) return;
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
          this.matDialog.open(LoyaltyCardQrDialogComponent, {
            data: {
              programName,
              customerName,
              qrObjectUrl: URL.createObjectURL(qr),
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

  /** Programas activos a los que aún no pertenece el cliente elegido para afiliar. */
  readonly enrollablePrograms = computed(() => {
    const customerId = this.enrollCustomerId();
    const stage = this.stage();
    const taken = new Set(
      stage.kind === 'choose'
        ? stage.options.filter((o) => o.customer.id === customerId).map((o) => o.card.programId)
        : [],
    );
    return this.activePrograms().filter((p) => !taken.has(p.id));
  });

  /** Clientes del documento buscado (para afiliar desde "sin tarjeta" o "elegir"). */
  readonly stageCustomers = computed<ScanCustomer[]>(() => {
    const stage = this.stage();
    if (stage.kind === 'no-cards') return stage.customers;
    if (stage.kind === 'choose') {
      const seen = new Map(stage.options.map((o) => [o.customer.id, o.customer] as const));
      return [...seen.values()];
    }
    return [];
  });

  readonly multipleCustomers = computed(() => this.stageCustomers().length > 1);

  progressPercent(card: LoyaltyCard): number {
    if (!card.visitsRequired) return 0;
    return Math.min(100, Math.round((card.visitsInCycle / card.visitsRequired) * 100));
  }

  recentVisitLabel(card: LoyaltyCard): string | null {
    if (!card.lastVisitAt) return null;
    const ago = Date.now() - Date.parse(card.lastVisitAt);
    if (!Number.isFinite(ago) || ago < 0 || ago >= RECENT_VISIT_WINDOW_MS) return null;
    const minutes = Math.max(1, Math.round(ago / 60000));
    return `Ya registró visita hace ${minutes} min`;
  }

  documentLabel(customer: ScanCustomer): string {
    const raw = customer.type === 'COMPANY' ? customer.nit : customer.documentNumber;
    const masked = maskScanCode(normalizeScanCode(raw));
    if (!masked) return customer.type === 'COMPANY' ? 'NIT' : 'Documento';
    return customer.type === 'COMPANY'
      ? `NIT ${masked}`
      : `${customer.documentType || 'Doc'} ${masked}`;
  }

  private lookup(code: string, fromScan: boolean): void {
    this.lastCode = code;
    this.lookingUp.set(true);
    this.error.set(null);
    this.enrollCustomerId.set(null);
    this.stage.set({ kind: 'idle' });
    this.loyalty
      .lookupCardsByDocument(this.auth.businessId(), code)
      .pipe(
        finalize(() => this.lookingUp.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (rows) => {
          const decision = decideScanAction(rows, { fromScan });
          switch (decision.kind) {
            case 'not-found':
              this.stage.set({ kind: 'not-found', code });
              break;
            case 'no-cards':
              this.stage.set({ kind: 'no-cards', customers: decision.customers });
              if (decision.customers.length === 1) {
                this.enrollCustomerId.set(decision.customers[0].id);
              }
              break;
            case 'auto':
              this.register(decision.option, true);
              break;
            case 'confirm-recent':
              this.stage.set({ kind: 'choose', options: [decision.option], fromScan });
              break;
            case 'pick':
              this.stage.set({ kind: 'choose', options: decision.options, fromScan });
              break;
          }
        },
        error: (err: Error) => {
          this.error.set(err.message || 'No se pudo buscar el cliente.');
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
}
