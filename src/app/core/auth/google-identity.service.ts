/**
 * Carga Google Identity Services y solicita un ID token (GIS).
 *
 * Flujo en dos niveles:
 * 1) `accounts.id.prompt()` (One Tap / FedCM) — rápido si hay sesión de Google.
 * 2) Si One Tap no se muestra (sin sesión, bloqueado por cooldown,
 *    `auto_cancel`, etc.), se presenta el botón oficial de Google
 *    (`renderButton`), que abre el popup de cuentas y funciona sin One Tap.
 *
 * Los errores de configuración (origen no autorizado, Client ID inválido)
 * se rechazan de inmediato con la causa exacta de GIS, porque el botón
 * oficial tampoco funcionaría. El Client ID sale de
 * `environment.googleClientId`. No confía en el perfil del cliente:
 * el backend valida el ID token.
 */
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

interface GooglePromptNotification {
  isNotDisplayed: () => boolean;
  isSkippedMoment: () => boolean;
  isDismissedMoment: () => boolean;
  getNotDisplayedReason: () => string;
  getSkippedReason: () => string;
  getDismissedReason: () => string;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
            use_fedcm_for_prompt?: boolean;
          }) => void;
          prompt: (momentListener?: (notification: GooglePromptNotification) => void) => void;
          renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
        };
      };
    };
  }
}

const GIS_SRC = 'https://accounts.google.com/gsi/client';

/** Razones de GIS ante las que ni One Tap ni el botón oficial pueden funcionar. */
const CONFIG_BLOCKED_REASONS = new Set([
  'invalid_client',
  'missing_client_id',
  'secure_http_required',
  'unregistered_origin',
]);

@Injectable({ providedIn: 'root' })
export class GoogleIdentityService {
  private scriptPromise: Promise<void> | null = null;
  private pendingRequest: Promise<string> | null = null;

  isConfigured(): boolean {
    return Boolean(environment.googleClientId?.trim());
  }

  /** Obtiene un ID token: intenta One Tap/FedCM y cae al botón oficial si GIS no lo muestra. */
  requestIdToken(): Promise<string> {
    if (this.pendingRequest) {
      return this.pendingRequest;
    }
    this.pendingRequest = this.requestIdTokenInternal().finally(() => {
      this.pendingRequest = null;
    });
    return this.pendingRequest;
  }

  private async requestIdTokenInternal(): Promise<string> {
    const clientId = environment.googleClientId?.trim();
    if (!clientId) {
      throw new Error('Google Sign-In no está configurado (googleClientId).');
    }
    await this.loadScript();
    const gis = window.google?.accounts?.id;
    if (!gis) {
      throw new Error('No se pudo cargar Google Identity Services.');
    }

    const origin = window.location.origin;

    return new Promise<string>((resolve, reject) => {
      let settled = false;
      let fallbackShown = false;
      let removeFallback: (() => void) | null = null;

      const cleanup = () => {
        removeFallback?.();
        removeFallback = null;
      };
      const finish = (credential: string) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        resolve(credential);
      };
      const fail = (message: string) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        reject(new Error(message));
      };

      const showButtonFallback = () => {
        if (settled || fallbackShown) {
          return;
        }
        fallbackShown = true;
        try {
          removeFallback = this.mountGoogleButtonFallback(() =>
            fail('Inicio con Google cancelado.'),
          );
        } catch {
          fail(
            'Google no está disponible en este navegador. Inténtalo en un navegador actualizado.',
          );
        }
      };

      gis.initialize({
        client_id: clientId,
        callback: (response) => {
          if (!response.credential) {
            fail('Google no devolvió un ID token.');
            return;
          }
          finish(response.credential);
        },
        auto_select: false,
        cancel_on_tap_outside: true,
        use_fedcm_for_prompt: true,
      });

      gis.prompt((notification) => {
        if (settled) {
          return;
        }
        if (notification.isNotDisplayed()) {
          const reason = readReason(() => notification.getNotDisplayedReason?.());
          if (CONFIG_BLOCKED_REASONS.has(reason)) {
            fail(messageForNotDisplayedReason(reason, origin));
            return;
          }
          // Sin sesión, en incógnito o con cooldown (`suppressed_by_user`):
          // One Tap no abre login; el botón oficial sí.
          showButtonFallback();
          return;
        }
        if (notification.isSkippedMoment()) {
          const reason = readReason(() => notification.getSkippedReason?.());
          if (CONFIG_BLOCKED_REASONS.has(reason)) {
            fail(messageForNotDisplayedReason(reason, origin));
            return;
          }
          if (reason === 'user_cancel' || reason === 'tap_outside') {
            fail('Inicio con Google cancelado.');
            return;
          }
          // auto_cancel / accessibility: ofrecer el botón oficial.
          showButtonFallback();
          return;
        }
        if (notification.isDismissedMoment()) {
          const reason = readReason(() => notification.getDismissedReason?.());
          if (reason === 'credential_returned' || reason === 'flow_called_already') {
            return;
          }
          if (reason === 'cancel_called') {
            fail('Inicio con Google cancelado.');
            return;
          }
          // Cierres inesperados (p. ej. fallos FedCM): botón oficial como reintento visible.
          showButtonFallback();
        }
      });
    });
  }

  /**
   * Muestra un overlay mínimo con el botón oficial de Google (`renderButton`).
   *
   * Se crea desde el servicio porque el fallback debe funcionar igual desde
   * login, invitación y seguridad sin DUPLICAR markup en cada página.
   * Devuelve una función que retira el overlay del DOM.
   */
  private mountGoogleButtonFallback(onCancel: () => void): () => void {
    const backdrop = document.createElement('div');
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Continuar con Google');
    backdrop.style.cssText =
      'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.55);padding:16px;';

    const dialog = document.createElement('div');
    dialog.style.cssText =
      'background:#fff;border-radius:12px;padding:24px;max-width:360px;width:100%;text-align:center;font-family:Inter,system-ui,sans-serif;box-shadow:0 12px 32px rgba(15,23,42,.25);';

    const heading = document.createElement('p');
    heading.textContent = 'Continuar con Google';
    heading.style.cssText = 'margin:0 0 8px;font-size:16px;font-weight:600;color:#0F172A;';

    const hint = document.createElement('p');
    hint.textContent =
      'Selecciona una cuenta para continuar. Si no tienes una sesión iniciada, Google abrirá su ventana de acceso.';
    hint.style.cssText = 'margin:0 0 16px;font-size:13px;line-height:1.5;color:#475569;';

    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = 'display:flex;justify-content:center;margin-bottom:12px;';

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.textContent = 'Cancelar';
    cancelButton.style.cssText =
      'background:transparent;border:0;color:#0F5B5B;font-size:14px;font-weight:600;cursor:pointer;padding:8px 12px;';

    dialog.append(heading, hint, buttonContainer, cancelButton);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);

    window.google!.accounts.id.renderButton(buttonContainer, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      width: 300,
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    cancelButton.addEventListener('click', onCancel);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      cancelButton.removeEventListener('click', onCancel);
      document.removeEventListener('keydown', onKeyDown);
      backdrop.remove();
    };
  }

  private loadScript(): Promise<void> {
    if (window.google?.accounts?.id) {
      return Promise.resolve();
    }
    if (this.scriptPromise) {
      return this.scriptPromise;
    }
    const promise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
      if (existing) {
        if (window.google?.accounts?.id) {
          resolve();
          return;
        }
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', () => reject(new Error('Error cargando Google GIS.')));
        return;
      }
      const script = document.createElement('script');
      script.src = GIS_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Error cargando Google GIS.'));
      document.head.appendChild(script);
    });
    this.scriptPromise = promise;
    // Si la carga falla, permitir reintentos en el siguiente intento.
    void promise.catch(() => {
      if (this.scriptPromise === promise) {
        this.scriptPromise = null;
      }
    });
    return promise;
  }
}

/** Lee la razón de GIS de forma tolerante (en modo FedCM algunos métodos pueden no existir). */
function readReason(read: () => string | undefined): string {
  try {
    return read() ?? '';
  } catch {
    return '';
  }
}

/** Mensaje accionable para las razones de GIS que bloquean el flujo por configuración. */
function messageForNotDisplayedReason(reason: string, origin: string): string {
  switch (reason) {
    case 'unregistered_origin':
      return `El origen ${origin} no está autorizado en Google Cloud Console para este Client ID. Agrégalo en «Authorized JavaScript origins» del proyecto.`;
    case 'invalid_client':
    case 'missing_client_id':
      return 'El Client ID de Google no es válido o está incompleto. Revisa environment.googleClientId y GOOGLE_CLIENT_ID del backend.';
    case 'secure_http_required':
      return 'Google exige HTTPS (o localhost) para iniciar sesión.';
    default:
      return reason
        ? `Google no mostró el inicio rápido (${reason}).`
        : 'Google no mostró el inicio rápido ni permitió continuar.';
  }
}
