/**
 * Escáner QR de cabina: lee la cédula / NIT del QR de la tarjeta de fidelidad.
 *
 * Pantalla completa en celular (panel `fleet-camera-dialog-panel`), cámara trasera,
 * detector nativo o `jsqr` diferido.
 *
 * Con `process` (cabina) el resultado se muestra dentro del mismo lector: al leer
 * se apaga la cámara, se ve «Procesando…» y luego una pantalla de éxito,
 * advertencia o error con «Escanear siguiente». La atención del operador está en
 * el lector; cerrar el diálogo y resolver en la página se percibía como un
 * parpadeo sin confirmación. Los casos que piden decidir en la página (varias
 * tarjetas, afiliar) cierran el lector (`handoff`).
 *
 * Un código leído apaga la cámara en el acto: un escaneo nunca produce dos
 * lecturas (el registro automático depende de eso).
 */
import {
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { normalizeScanCode } from './utils/loyalty-scan';
import { QrFrameDecoder, cameraErrorMessage, createQrFrameDecoder } from './utils/qr-frame-decoder';

/** Resultado de procesar un código leído, mostrado dentro del lector. */
export type LoyaltyScanOutcome =
  | {
      kind: 'registered';
      customerName: string;
      programName: string;
      visitsInCycle: number;
      visitsRequired: number;
      timeLabel: string | null;
      reward: string | null;
      replayed: boolean;
    }
  | {
      kind: 'recent';
      customerName: string;
      programName: string;
      recentLabel: string;
      confirm: () => Promise<LoyaltyScanOutcome>;
    }
  | { kind: 'not-found'; maskedCode: string }
  | { kind: 'error'; message: string; retry: () => Promise<LoyaltyScanOutcome> }
  | { kind: 'handoff' };

export interface LoyaltyQrScannerData {
  process?: (code: string) => Promise<LoyaltyScanOutcome>;
}

export type LoyaltyQrScannerResult = { code: string } | { manual: true } | { handled: true } | null;

type ShownOutcome = Exclude<LoyaltyScanOutcome, { kind: 'handoff' }>;

/** Pausa entre intentos de lectura; suficiente para ~6 lecturas/s sin calentar el teléfono. */
const SCAN_INTERVAL_MS = 160;

@Component({
  selector: 'app-loyalty-qr-scanner-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './loyalty-qr-scanner-dialog.html',
  styleUrl: './loyalty-qr-scanner-dialog.scss',
})
export class LoyaltyQrScannerDialogComponent implements OnDestroy {
  private readonly ref = inject(
    MatDialogRef<LoyaltyQrScannerDialogComponent, LoyaltyQrScannerResult>,
  );
  private readonly data = inject<LoyaltyQrScannerData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly videoRef = viewChild<ElementRef<HTMLVideoElement>>('video');
  private facing: 'environment' | 'user' = 'environment';
  private stream: MediaStream | null = null;
  private decoder: QrFrameDecoder | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private done = false;

  readonly starting = signal(true);
  readonly ready = signal(false);
  readonly error = signal<string | null>(null);
  readonly invalidHint = signal(false);
  readonly phase = signal<'scanning' | 'processing' | 'result'>('scanning');
  readonly outcome = signal<ShownOutcome | null>(null);

  constructor() {
    afterNextRender(() => void this.start());
  }

  ngOnDestroy(): void {
    this.done = true;
    this.stop();
  }

  cancel(): void {
    this.finish(null);
  }

  typeInstead(): void {
    this.finish({ manual: true });
  }

  /** Cierra tras ver el resultado; la página ya refleja el estado. */
  closeHandled(): void {
    this.finish({ handled: true });
  }

  async retry(): Promise<void> {
    await this.start();
  }

  flipCamera(): void {
    if (this.starting() || this.error()) {
      return;
    }
    this.facing = this.facing === 'environment' ? 'user' : 'environment';
    void this.start();
  }

  scanNext(): void {
    this.outcome.set(null);
    this.phase.set('scanning');
    void this.start();
  }

  /** Acción del resultado (confirmar visita reciente o reintentar). */
  runAction(action: () => Promise<LoyaltyScanOutcome>): void {
    void this.resolve(action);
  }

  progressTransform(visitsInCycle: number, visitsRequired: number): string {
    const ratio = visitsRequired > 0 ? Math.min(1, visitsInCycle / visitsRequired) : 0;
    return `scaleX(${ratio})`;
  }

  private async resolve(action: () => Promise<LoyaltyScanOutcome>): Promise<void> {
    this.phase.set('processing');
    let next: LoyaltyScanOutcome;
    try {
      next = await action();
    } catch (err) {
      next = {
        kind: 'error',
        message: err instanceof Error && err.message ? err.message : 'No se pudo procesar.',
        retry: action,
      };
    }
    if (this.done) return;
    if (next.kind === 'handoff') {
      this.finish({ handled: true });
      return;
    }
    this.outcome.set(next);
    this.phase.set('result');
    navigator.vibrate?.(next.kind === 'registered' ? 80 : [60, 80, 60]);
  }

  private async start(): Promise<void> {
    this.stop();
    this.error.set(null);
    this.invalidHint.set(false);
    this.starting.set(true);
    this.ready.set(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      this.starting.set(false);
      this.error.set(cameraErrorMessage(null));
      return;
    }
    try {
      const [stream, decoder] = await Promise.all([
        this.openStream(this.facing),
        createQrFrameDecoder(),
      ]);
      if (this.done || this.phase() !== 'scanning') {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      this.decoder = decoder;
      const video = this.videoRef()?.nativeElement;
      if (!video) {
        throw new Error('video');
      }
      video.srcObject = stream;
      video.muted = true;
      video.setAttribute('playsinline', 'true');
      await video.play();
      this.ready.set(true);
      this.starting.set(false);
      this.schedule();
    } catch (err) {
      this.stop();
      this.starting.set(false);
      this.error.set(cameraErrorMessage(err));
    }
  }

  private async openStream(facing: 'environment' | 'user'): Promise<MediaStream> {
    const attempts: MediaStreamConstraints[] = [
      { audio: false, video: { facingMode: { exact: facing }, width: { ideal: 1280 } } },
      { audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1280 } } },
      { audio: false, video: true },
    ];
    let lastError: unknown;
    for (const constraints of attempts) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        lastError = err;
        if (err instanceof DOMException && err.name === 'NotAllowedError') break;
      }
    }
    throw lastError;
  }

  private schedule(): void {
    if (this.done || this.phase() !== 'scanning') return;
    this.timer = setTimeout(() => void this.tick(), SCAN_INTERVAL_MS);
  }

  private async tick(): Promise<void> {
    const video = this.videoRef()?.nativeElement;
    if (this.done || this.phase() !== 'scanning' || !video || !this.decoder) return;
    let raw: string | null = null;
    try {
      raw = await this.decoder.decode(video);
    } catch {
      raw = null;
    }
    if (this.done || this.phase() !== 'scanning') return;
    if (raw !== null) {
      const code = normalizeScanCode(raw);
      if (code) {
        navigator.vibrate?.(60);
        this.handleCode(code);
        return;
      }
      this.invalidHint.set(true);
    } else {
      this.invalidHint.set(false);
    }
    this.schedule();
  }

  private handleCode(code: string): void {
    const process = this.data?.process;
    if (!process) {
      this.finish({ code });
      return;
    }
    this.stop();
    void this.resolve(() => process(code));
  }

  private finish(result: LoyaltyQrScannerResult): void {
    if (this.done) return;
    this.done = true;
    this.stop();
    this.ref.close(result);
  }

  private stop(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    const video = this.videoRef()?.nativeElement;
    if (video) {
      video.srcObject = null;
    }
  }
}
