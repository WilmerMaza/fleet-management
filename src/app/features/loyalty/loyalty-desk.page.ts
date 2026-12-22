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
import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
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
import { filter, firstValueFrom, map, switchMap } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  LoyaltyCard,
  LoyaltyCardLookup,
  LoyaltyProgram,
  LoyaltyWalletProvider,
  RecordLoyaltyVisitResult,
} from '../../data-access/models';
import { LOYALTY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { LOYALTY_PAGE_COPY } from './constants/loyalty-form.constants';
import { LoyaltyCardQrDialogComponent } from './loyalty-card-qr-dialog';
import {
  LoyaltyQrScannerData,
  LoyaltyQrScannerDialogComponent,
  LoyaltyQrScannerResult,
  LoyaltyScanOutcome,
} from './loyalty-qr-scanner-dialog';
import {
  RECENT_VISIT_WINDOW_MS,
  SCAN_CODE_MAX_LENGTH,
  ScanCustomer,
  ScanOption,
  decideScanAction,
  maskScanCode,
  normalizeScanCode,
  orderWalletProviders,
  scanIdempotencyKey,
} from './utils/loyalty-scan';

const VOID_REASON = 'Registrada por error desde cabina';

type ChooseReason = 'recent' | 'multiple' | 'manual';

type DeskStage =
  | { kind: 'idle' }
  | { kind: 'not-found'; code: string; fromScan: boolean }
  | { kind: 'choose'; options: ScanOption[]; fromScan: boolean; reason: ChooseReason }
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
    FleetErrorStateComponent,
  ],
  templateUrl: './loyalty-desk.page.html',
  styleUrl: './loyalty-desk.page.scss',
})
export class LoyaltyDeskPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly loyalty = inject(LOYALTY_REPOSITORY);
  private readonly dialogs = inject(FleetDialogService);
  private readonly toast = inject(FleetToastService);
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
  /** Tarjeta cuyo pase Wallet se está emitiendo (spinner en su botón). */
  readonly walletCardId = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  /** Error de la acción en curso (registrar / afiliar / deshacer): se muestra junto a ella. */
  readonly actionError = signal<string | null>(null);
  readonly programsError = signal(false);
  readonly activePrograms = signal<LoyaltyProgram[]>([]);
  /** Cliente elegido para afiliar cuando el documento no tiene tarjetas usables. */
  readonly enrollCustomerId = signal<string | null>(null);

  private readonly outcomeRef = viewChild<ElementRef<HTMLElement>>('deskOutcome');
  private lastCode = '';

  readonly searchForm = this.fb.nonNullable.group({
    document: ['', [Validators.required, Validators.maxLength(SCAN_CODE_MAX_LENGTH)]],
  });

  readonly enrollForm = this.fb.nonNullable.group({
    programId: ['', Validators.required],
  });

  readonly working = computed(() => this.lookingUp() || this.registeringCardId() !== null);

  constructor() {
    // Al aparecer un resultado nuevo se lleva a la vista: en el teléfono suele
    // quedar bajo el pliegue y sin foco para lectores de pantalla.
    let previous = this.stage().kind;
    effect(() => {
      const kind = this.stage().kind;
      if (kind === previous) {
        return;
      }
      previous = kind;
      if (kind === 'idle') {
        return;
      }
      queueMicrotask(() => this.revealOutcome());
    });
  }

  ngOnInit(): void {
    this.loadActivePrograms();
  }

  loadActivePrograms(): void {
    this.programsError.set(false);
    this.loyalty
      .listPrograms(this.auth.businessId(), { status: 'ACTIVE' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.activePrograms.set(rows),
        error: () => {
          this.activePrograms.set([]);
          this.programsError.set(true);
        },
      });
  }

  openScanner(): void {
    if (this.working()) return;
    this.matDialog
      .open<LoyaltyQrScannerDialogComponent, LoyaltyQrScannerData, LoyaltyQrScannerResult>(
        LoyaltyQrScannerDialogComponent,
        {
          panelClass: 'fleet-camera-dialog-panel',
          autoFocus: 'dialog',
          restoreFocus: true,
          data: { process: (code) => this.processScan(code) },
        },
      )
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result && 'manual' in result) {
          document.getElementById('desk-doc')?.focus();
          return;
        }
        if (result && 'code' in result) {
          this.searchForm.setValue({ document: result.code });
          this.lookup(result.code, true);
          return;
        }
        // El lector ya mostró el resultado; la página lo conserva (con «Deshacer»).
        queueMicrotask(() => this.revealOutcome());
      });
  }

  /**
   * Busca y, si aplica la regla automática, registra la visita de un código
   * leído. Devuelve el resultado que el lector muestra en su propia pantalla y
   * deja la página en el mismo estado (sin avisos duplicados).
   */
  private async processScan(code: string): Promise<LoyaltyScanOutcome> {
    this.searchForm.setValue({ document: code });
    this.lastCode = code;
    this.error.set(null);
    this.actionError.set(null);
    this.enrollCustomerId.set(null);
    this.stage.set({ kind: 'idle' });
    this.lookingUp.set(true);
    let rows: LoyaltyCardLookup[];
    try {
      rows = await firstValueFrom(this.loyalty.lookupCardsByDocument(this.auth.businessId(), code));
    } catch (err) {
      const message = errorMessage(err, 'No se pudo buscar el cliente.');
      this.error.set(message);
      return { kind: 'error', message, retry: () => this.processScan(code) };
    } finally {
      this.lookingUp.set(false);
    }

    const decision = decideScanAction(rows, { fromScan: true });
    switch (decision.kind) {
      case 'not-found':
        this.stage.set({ kind: 'not-found', code, fromScan: true });
        return { kind: 'not-found', maskedCode: maskScanCode(code) };
      case 'no-cards':
        this.stage.set({ kind: 'no-cards', customers: decision.customers });
        if (decision.customers.length === 1) {
          this.enrollCustomerId.set(decision.customers[0].id);
        }
        return { kind: 'handoff' };
      case 'pick':
        this.stage.set({
          kind: 'choose',
          options: decision.options,
          fromScan: true,
          reason: decision.options.length > 1 ? 'multiple' : 'manual',
        });
        return { kind: 'handoff' };
      case 'confirm-recent':
        this.stage.set({
          kind: 'choose',
          options: [decision.option],
          fromScan: true,
          reason: 'recent',
        });
        return {
          kind: 'recent',
          customerName: decision.option.customer.displayName,
          programName: decision.option.card.programName,
          recentLabel:
            this.recentVisitLabel(decision.option.card) ?? 'Ya registró visita hace poco',
          confirm: () => this.registerFromScan(decision.option),
        };
      case 'auto':
        return this.registerFromScan(decision.option);
    }
  }

  private async registerFromScan(option: ScanOption): Promise<LoyaltyScanOutcome> {
    this.registeringCardId.set(option.card.id);
    this.actionError.set(null);
    try {
      const result = await firstValueFrom(
        this.loyalty.recordVisit(
          this.auth.businessId(),
          option.card.id,
          scanIdempotencyKey(option.card.id, true),
          'QR_SCAN',
        ),
      );
      this.stage.set({
        kind: 'done',
        option: { customer: option.customer, card: result.card },
        result,
        voided: false,
      });
      return {
        kind: 'registered',
        customerName: option.customer.displayName,
        programName: result.card.programName,
        visitsInCycle: result.card.visitsInCycle,
        visitsRequired: result.card.visitsRequired,
        timeLabel: this.visitTimeLabel(result, false),
        reward: result.reward?.title ?? null,
        replayed: result.replayed,
      };
    } catch (err) {
      const message = errorMessage(err, 'No se pudo registrar la visita.');
      this.actionError.set(message);
      return { kind: 'error', message, retry: () => this.registerFromScan(option) };
    } finally {
      this.registeringCardId.set(null);
    }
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
    this.actionError.set(null);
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
    this.actionError.set(null);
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
          const progress = `${result.card.visitsInCycle} de ${result.card.visitsRequired}`;
          if (result.replayed) {
            this.toast.show(
              `Esta visita ya estaba registrada · ${option.customer.displayName}.`,
              'info',
            );
          } else if (result.reward) {
            this.toast.success(
              `Visita registrada · ${option.customer.displayName} (${progress}) · Recompensa lista`,
            );
          } else {
            this.toast.success(`Visita registrada · ${option.customer.displayName} (${progress})`);
          }
        },
        error: (err: Error) => {
          const message = err.message || 'No se pudo registrar la visita.';
          this.actionError.set(message);
          this.toast.error(message);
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
          this.actionError.set(null);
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
          this.toast.show(`Visita anulada · ${current.option.customer.displayName}`, 'info');
          // El estado anulado quita «Deshacer», donde el diálogo había restaurado el foco.
          queueMicrotask(() => this.revealOutcome());
        },
        error: (err: Error) => {
          const message = err.message || 'No se pudo deshacer la visita.';
          this.actionError.set(message);
          this.toast.error(message);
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
    this.actionError.set(null);
    this.busy.set(true);
    this.loyalty
      .enroll(this.auth.businessId(), programId, customerId, 'CABIN')
      .pipe(
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (enrollment) => {
          this.enrollForm.reset({ programId: '' });
          this.enrollCustomerId.set(null);
          if (this.lastCode) {
            this.lookup(this.lastCode, false);
          }
          // `finalize` libera `busy` después de `next`; sin esto showCardQr se descarta.
          this.busy.set(false);
          this.showCardQr(enrollment.cardId, programName, customerName);
        },
        error: (err: Error) => {
          this.actionError.set(err.message || 'No se pudo afiliar.');
        },
      });
  }

  showCardQr(cardId: string, programName: string, customerName: string): void {
    if (this.busy()) return;
    // Se guarda el disparador para que el diálogo lo restaure al cerrar aunque el
    // escritorio cambie de estado mientras está abierto.
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const businessId = this.auth.businessId();
    this.actionError.set(null);
    this.busy.set(true);
    this.walletCardId.set(cardId);
    this.loyalty
      .getWalletStatus(businessId)
      .pipe(
        switchMap((status) => {
          const providers = orderWalletProviders(status, prefersAppleWallet());
          if (providers.length === 0) {
            throw new Error(
              'Wallet no configurado. Faltan credenciales Apple PassKit y/o Google Wallet en el API.',
            );
          }
          const [preferred, alternative] = providers;
          return this.issueWalletQr(businessId, cardId, preferred).pipe(
            map((issued) => ({ ...issued, alternative })),
          );
        }),
        finalize(() => {
          this.busy.set(false);
          this.walletCardId.set(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ pass, qrObjectUrl, providerLabel, alternative }) => {
          if (!pass.installUrl) {
            URL.revokeObjectURL(qrObjectUrl);
            this.actionError.set('El pase no tiene URL de instalación.');
            return;
          }
          this.matDialog.open(LoyaltyCardQrDialogComponent, {
            data: {
              programName,
              customerName,
              qrObjectUrl,
              installUrl: pass.installUrl,
              providerLabel,
              alternativeProvider: alternative
                ? {
                    label: alternative === 'APPLE' ? 'Apple Wallet' : 'Google Wallet',
                    load: () =>
                      firstValueFrom(this.issueWalletQr(businessId, cardId, alternative)).then(
                        (issued) => ({
                          qrObjectUrl: issued.qrObjectUrl,
                          installUrl: issued.pass.installUrl ?? '',
                          providerLabel: issued.providerLabel,
                        }),
                      ),
                  }
                : undefined,
            },
            width: '26rem',
            autoFocus: 'dialog',
            restoreFocus: trigger && trigger !== document.body ? trigger : true,
            panelClass: 'fleet-result-dialog-panel',
          });
        },
        error: (err: Error) => {
          this.actionError.set(err.message || 'No se pudo emitir el pase Wallet.');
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

  progressTransform(card: LoyaltyCard): string {
    return `scaleX(${this.progressPercent(card) / 100})`;
  }

  /**
   * Nombre accesible de «Registrar visita» por tarjeta: con varias opciones el
   * texto visible se repite, así que se añade el programa (y el cliente si el
   * documento está en más de uno). Empieza por el texto visible (WCAG 2.5.3).
   */
  registerActionLabel(option: ScanOption): string {
    const visible =
      this.registeringCardId() === option.card.id
        ? 'Guardando visita'
        : this.recentVisitLabel(option.card)
          ? 'Registrar de todos modos'
          : 'Registrar visita';
    return `${visible} en ${this.optionContext(option)}`;
  }

  /** Nombre accesible de «Agregar a Wallet» por tarjeta (mismo criterio). */
  walletActionLabel(option: ScanOption): string {
    const visible = this.walletCardId() === option.card.id ? 'Generando' : 'Agregar a Wallet';
    return `${visible}: tarjeta ${this.optionContext(option)}`;
  }

  private optionContext(option: ScanOption): string {
    return this.multipleCustomers()
      ? `${option.card.programName}, ${option.customer.displayName}`
      : option.card.programName;
  }

  recentVisitLabel(card: LoyaltyCard): string | null {
    if (!card.lastVisitAt) return null;
    const ago = Date.now() - Date.parse(card.lastVisitAt);
    if (!Number.isFinite(ago) || ago < 0 || ago >= RECENT_VISIT_WINDOW_MS) return null;
    const minutes = Math.max(1, Math.round(ago / 60000));
    return `Ya registró visita hace ${minutes} min`;
  }

  /**
   * Hora de la visita recién registrada, para dejar constancia visible en el
   * resultado (el operador no debe dudar si el escaneo registró o no).
   */
  visitTimeLabel(result: RecordLoyaltyVisitResult, voided: boolean): string | null {
    if (voided) {
      return null;
    }
    const at = Date.parse(result.visit.occurredAt);
    if (!Number.isFinite(at)) {
      return null;
    }
    const time = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' }).format(
      at,
    );
    return result.replayed ? `Ya estaba registrada a las ${time}` : `Registrada a las ${time}`;
  }

  documentLabel(customer: ScanCustomer): string {
    const raw = customer.type === 'COMPANY' ? customer.nit : customer.documentNumber;
    const masked = maskScanCode(normalizeScanCode(raw));
    if (!masked) return customer.type === 'COMPANY' ? 'NIT' : 'Documento';
    return customer.type === 'COMPANY'
      ? `NIT ${masked}`
      : `${customer.documentType || 'Doc'} ${masked}`;
  }

  /** Lleva el resultado a la vista y al foco (scroll suave salvo reduced motion). */
  private revealOutcome(): void {
    const el = this.outcomeRef()?.nativeElement;
    // Con un diálogo abierto (p. ej. QR tras afiliar) no se le roba el foco.
    if (!el || this.matDialog.openDialogs.length > 0) {
      return;
    }
    el.focus({ preventScroll: true });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
  }

  private lookup(code: string, fromScan: boolean): void {
    this.lastCode = code;
    this.lookingUp.set(true);
    this.error.set(null);
    this.actionError.set(null);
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
              this.stage.set({ kind: 'not-found', code, fromScan });
              if (fromScan) {
                this.toast.error('QR leído, pero no encontramos un cliente con ese documento.');
              }
              break;
            case 'no-cards':
              this.stage.set({ kind: 'no-cards', customers: decision.customers });
              if (decision.customers.length === 1) {
                this.enrollCustomerId.set(decision.customers[0].id);
              }
              if (fromScan) {
                this.toast.show('QR leído · El cliente aún no tiene tarjeta activa.', 'info');
              }
              break;
            case 'auto':
              this.register(decision.option, true);
              break;
            case 'confirm-recent':
              this.stage.set({
                kind: 'choose',
                options: [decision.option],
                fromScan,
                reason: 'recent',
              });
              if (fromScan) {
                this.toast.show(
                  'Visita no registrada automáticamente: ya registró una visita hace poco.',
                  'info',
                );
              }
              break;
            case 'pick':
              this.stage.set({
                kind: 'choose',
                options: decision.options,
                fromScan,
                reason: decision.options.length > 1 ? 'multiple' : 'manual',
              });
              break;
          }
        },
        error: (err: Error) => {
          const message = err.message || 'No se pudo buscar el cliente.';
          this.error.set(message);
          this.toast.error(message);
        },
      });
  }

  /** Emite el pase de un proveedor y deja su QR listo para mostrar. */
  private issueWalletQr(businessId: string, cardId: string, provider: LoyaltyWalletProvider) {
    return this.loyalty.issueWalletPass(businessId, cardId, provider).pipe(
      switchMap((pass) =>
        this.loyalty.getWalletPassQr(businessId, pass.id).pipe(
          map((qr) => ({
            pass,
            qrObjectUrl: URL.createObjectURL(qr),
            providerLabel: provider === 'APPLE' ? 'Apple Wallet' : 'Google Wallet',
          })),
        ),
      ),
    );
  }
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/** iPhone/iPad prefieren Apple Wallet; iPadOS se anuncia como Mac y se distingue por tacto. */
function prefersAppleWallet(): boolean {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) {
    return true;
  }
  return /macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
}
