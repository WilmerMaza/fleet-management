/**
 * Captura evidencia con la cámara del celular del técnico (foto o video corto).
 *
 * Pensado para uso en teléfono: sheet a pantalla completa, cámara trasera
 * por defecto y volteo a frontal. Si `getUserMedia` falla, fallback a file picker.
 */
import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { tablistKeyTarget } from '../../../../shared/a11y/tablist-keyboard';

export type OrderCameraDialogResult = File | 'file-picker' | null;

export type OrderCameraMode = 'photo' | 'video';

const CAMERA_MODES: readonly OrderCameraMode[] = ['photo', 'video'];
type CameraFacing = 'environment' | 'user';

/** Tope de video de evidencia (segundos). */
const MAX_VIDEO_SECONDS = 30;

@Component({
  selector: 'app-order-camera-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './order-camera-dialog.html',
  styleUrl: './order-camera-dialog.scss',
})
export class OrderCameraDialogComponent implements OnDestroy {
  private readonly ref = inject(MatDialogRef<OrderCameraDialogComponent, OrderCameraDialogResult>);
  private readonly videoRef = viewChild<ElementRef<HTMLVideoElement>>('video');
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private recordTimer: ReturnType<typeof setInterval> | null = null;
  private facing: CameraFacing = 'environment';

  readonly maxVideoLabel = `0:${String(MAX_VIDEO_SECONDS).padStart(2, '0')}`;

  readonly mode = signal<OrderCameraMode>('photo');
  readonly ready = signal(false);
  readonly starting = signal(true);
  readonly capturing = signal(false);
  readonly recording = signal(false);
  readonly flash = signal(false);
  readonly elapsedSec = signal(0);
  readonly facingLabel = signal<'Trasera' | 'Frontal'>('Trasera');
  readonly error = signal<string | null>(null);

  /** Cronómetro legible `0:05` para la pastilla REC. */
  elapsedLabel(): string {
    const sec = this.elapsedSec();
    return `0:${String(sec).padStart(2, '0')}`;
  }

  constructor() {
    afterNextRender(() => {
      void this.startCamera('environment');
    });
  }

  ngOnDestroy(): void {
    this.clearRecordTimer();
    this.stopRecorder(false);
    this.stopCamera();
  }

  cancel(): void {
    this.clearRecordTimer();
    this.stopRecorder(false);
    this.stopCamera();
    this.ref.close(null);
  }

  useFilePicker(): void {
    this.clearRecordTimer();
    this.stopRecorder(false);
    this.stopCamera();
    this.ref.close('file-picker');
  }

  setMode(next: OrderCameraMode): void {
    if (this.recording() || this.capturing()) {
      return;
    }
    this.mode.set(next);
  }

  /** Activación automática: cambiar de modo no reinicia la cámara. */
  onModeKeydown(event: KeyboardEvent, index: number): void {
    const target = tablistKeyTarget(event.key, index, CAMERA_MODES.length);
    if (target === null) {
      return;
    }
    event.preventDefault();
    const next = CAMERA_MODES[target];
    this.setMode(next);
    queueMicrotask(() => document.getElementById(`camera-mode-${next}`)?.focus());
  }

  async flipCamera(): Promise<void> {
    if (this.recording() || this.capturing() || this.starting()) {
      return;
    }
    const next: CameraFacing = this.facing === 'environment' ? 'user' : 'environment';
    await this.startCamera(next);
  }

  async snap(): Promise<void> {
    if (this.mode() === 'video') {
      if (this.recording()) {
        this.stopRecorder(true);
      } else {
        this.startRecording();
      }
      return;
    }

    const video = this.videoRef()?.nativeElement;
    const canvas = this.canvasRef()?.nativeElement;
    if (!video || !canvas || !this.ready() || this.capturing()) {
      return;
    }
    this.capturing.set(true);
    this.triggerFlash();
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      this.capturing.set(false);
      this.error.set('No se pudo capturar la imagen.');
      return;
    }
    // La vista previa frontal va espejada; la foto debe verse natural.
    if (this.facing === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.92),
    );
    if (!blob) {
      this.capturing.set(false);
      this.error.set('No se pudo capturar la imagen.');
      return;
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const file = new File([blob], `evidencia-${stamp}.jpg`, { type: 'image/jpeg' });
    // Breve flash visual antes de cerrar (feedback de obturador).
    await new Promise((resolve) => setTimeout(resolve, 120));
    this.stopCamera();
    this.ref.close(file);
  }

  private triggerFlash(): void {
    this.flash.set(true);
    window.setTimeout(() => this.flash.set(false), 160);
  }

  async retry(): Promise<void> {
    this.error.set(null);
    this.starting.set(true);
    this.ready.set(false);
    await this.startCamera(this.facing);
  }

  private async startCamera(facing: CameraFacing): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.starting.set(false);
      this.error.set('Este dispositivo no permite usar la cámara desde el navegador.');
      return;
    }
    this.starting.set(true);
    this.ready.set(false);
    this.error.set(null);
    try {
      this.stopCamera();
      this.stream = await this.openStream(facing);
      this.facing = facing;
      this.facingLabel.set(facing === 'environment' ? 'Trasera' : 'Frontal');
      const video = this.videoRef()?.nativeElement;
      if (!video) {
        this.starting.set(false);
        this.error.set('No se pudo preparar la vista de cámara.');
        this.stopCamera();
        return;
      }
      video.srcObject = this.stream;
      video.setAttribute('playsinline', 'true');
      video.muted = true;
      await video.play();
      this.ready.set(true);
      this.starting.set(false);
    } catch {
      this.starting.set(false);
      this.ready.set(false);
      this.error.set(
        'No se pudo acceder a la cámara. Revisa el permiso del navegador o usa «Elegir archivo».',
      );
      this.stopCamera();
    }
  }

  /**
   * Abre stream priorizando trasera (`exact` → `ideal` → sin facingMode).
   * En escritorio suele caer a la webcam disponible.
   */
  private async openStream(facing: CameraFacing): Promise<MediaStream> {
    const attempts: MediaStreamConstraints[] = [
      {
        audio: false,
        video: {
          facingMode: { exact: facing },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      },
      {
        audio: false,
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      },
      {
        audio: false,
        video: true,
      },
    ];

    let lastError: unknown;
    for (const constraints of attempts) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error('getUserMedia failed');
  }

  private startRecording(): void {
    if (!this.stream || !this.ready() || this.recording()) {
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      this.error.set('Este navegador no permite grabar video. Usa foto o «Elegir archivo».');
      return;
    }
    const mimeType = this.pickRecorderMime();
    try {
      this.recordedChunks = [];
      this.recorder = mimeType
        ? new MediaRecorder(this.stream, { mimeType })
        : new MediaRecorder(this.stream);
    } catch {
      this.error.set('No se pudo iniciar la grabación de video.');
      return;
    }
    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.recordedChunks.push(event.data);
      }
    };
    this.recorder.onstop = () => {
      const type = this.recorder?.mimeType || mimeType || 'video/webm';
      const blob = new Blob(this.recordedChunks, { type });
      this.recordedChunks = [];
      this.recorder = null;
      if (blob.size === 0) {
        this.recording.set(false);
        this.capturing.set(false);
        this.error.set('La grabación quedó vacía. Intenta de nuevo.');
        return;
      }
      const ext = type.includes('mp4') ? 'mp4' : 'webm';
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const file = new File([blob], `evidencia-${stamp}.${ext}`, { type });
      this.stopCamera();
      this.ref.close(file);
    };
    this.recorder.start(250);
    this.recording.set(true);
    this.elapsedSec.set(0);
    this.clearRecordTimer();
    this.recordTimer = setInterval(() => {
      const next = this.elapsedSec() + 1;
      this.elapsedSec.set(next);
      if (next >= MAX_VIDEO_SECONDS) {
        this.stopRecorder(true);
      }
    }, 1000);
  }

  private stopRecorder(finalize: boolean): void {
    this.clearRecordTimer();
    const rec = this.recorder;
    if (!rec) {
      this.recording.set(false);
      return;
    }
    if (finalize) {
      this.capturing.set(true);
    } else {
      rec.onstop = null;
      this.recordedChunks = [];
    }
    if (rec.state !== 'inactive') {
      rec.stop();
    }
    this.recording.set(false);
    if (!finalize) {
      this.recorder = null;
    }
  }

  private pickRecorderMime(): string | undefined {
    const candidates = [
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    for (const type of candidates) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return undefined;
  }

  private clearRecordTimer(): void {
    if (this.recordTimer) {
      clearInterval(this.recordTimer);
      this.recordTimer = null;
    }
  }

  private stopCamera(): void {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    const video = this.videoRef()?.nativeElement;
    if (video) {
      video.srcObject = null;
    }
  }
}
