/**
 * Lector de QR sobre fotogramas de video para el escáner de cabina.
 *
 * Usa `BarcodeDetector` nativo cuando el navegador lo soporta (Chrome Android)
 * y si no carga `jsqr` bajo demanda (Safari iOS no tiene detector nativo).
 *
 * La librería se importa dinámicamente para no sumar peso al bundle inicial:
 * solo se descarga la primera vez que alguien abre el escáner sin soporte nativo.
 */

interface DetectedBarcode {
  rawValue: string;
}

interface BarcodeDetectorInstance {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorConstructor {
  new (options: { formats: string[] }): BarcodeDetectorInstance;
  getSupportedFormats(): Promise<string[]>;
}

export interface QrFrameDecoder {
  readonly engine: 'native' | 'jsqr';
  decode(video: HTMLVideoElement): Promise<string | null>;
}

/** Lado mayor del fotograma analizado con jsQR (más píxeles = más lento sin mejorar lectura). */
const JSQR_MAX_SIDE = 720;

async function createNativeDecoder(): Promise<QrFrameDecoder | null> {
  const Detector = (globalThis as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector;
  if (!Detector) return null;
  try {
    const formats = await Detector.getSupportedFormats();
    if (!formats.includes('qr_code')) return null;
    const detector = new Detector({ formats: ['qr_code'] });
    return {
      engine: 'native',
      async decode(video) {
        if (!video.videoWidth) return null;
        const found = await detector.detect(video);
        return found[0]?.rawValue ?? null;
      },
    };
  } catch {
    return null;
  }
}

async function createJsQrDecoder(): Promise<QrFrameDecoder> {
  const { default: jsQR } = await import('jsqr');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return {
    engine: 'jsqr',
    async decode(video) {
      const width = video.videoWidth;
      const height = video.videoHeight;
      if (!ctx || !width || !height) return null;
      const scale = Math.min(1, JSQR_MAX_SIDE / Math.max(width, height));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return (
        jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'attemptBoth' })?.data ??
        null
      );
    },
  };
}

export async function createQrFrameDecoder(): Promise<QrFrameDecoder> {
  return (await createNativeDecoder()) ?? createJsQrDecoder();
}

/** Mensaje en español según el fallo de `getUserMedia`. */
export function cameraErrorMessage(err: unknown): string {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return 'La cámara solo funciona en conexión segura (https). Escribe la cédula mientras tanto.';
  }
  const name = err instanceof DOMException || err instanceof Error ? err.name : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Permite el acceso a la cámara en el navegador para escanear, o escribe la cédula.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No encontramos una cámara en este dispositivo. Escribe la cédula.';
    case 'NotReadableError':
      return 'Otra app está usando la cámara. Ciérrala e intenta de nuevo.';
    default:
      return 'No se pudo abrir la cámara. Intenta de nuevo o escribe la cédula.';
  }
}
