/**
 * Escáner QR de cabina: lee la cédula / NIT del QR de la tarjeta de fidelidad.
 *
 * Pantalla completa en celular (panel `fleet-camera-dialog-panel`), cámara trasera,
 * detector nativo o `jsqr` diferido. Devuelve el código ya normalizado.
 *
 * Cierra al primer código válido y apaga la cámara en el acto: un escaneo nunca
 * puede producir dos lecturas (el registro automático depende de eso).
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
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { normalizeScanCode } from './utils/loyalty-scan';
import { QrFrameDecoder, cameraErrorMessage, createQrFrameDecoder } from './utils/qr-frame-decoder';

export type LoyaltyQrScannerResult = { code: string } | { manual: true } | null;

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
      if (this.done) {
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
    if (this.done) return;
    this.timer = setTimeout(() => void this.tick(), SCAN_INTERVAL_MS);
  }

  private async tick(): Promise<void> {
    const video = this.videoRef()?.nativeElement;
    if (this.done || !video || !this.decoder) return;
    let raw: string | null = null;
    try {
      raw = await this.decoder.decode(video);
    } catch {
      raw = null;
    }
    if (this.done) return;
    if (raw !== null) {
      const code = normalizeScanCode(raw);
      if (code) {
        navigator.vibrate?.(60);
        this.finish({ code });
        return;
      }
      this.invalidHint.set(true);
    } else {
      this.invalidHint.set(false);
    }
    this.schedule();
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
