/**
 * Carga Google Identity Services y solicita un ID token (GIS).
 *
 * El Client ID sale de `environment.googleClientId`. No confía en el perfil
 * del cliente: el backend valida el ID token.
 */
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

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
          }) => void;
          prompt: (
            momentListener?: (notification: {
              isNotDisplayed: () => boolean;
              isSkippedMoment: () => boolean;
            }) => void,
          ) => void;
          renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
        };
      };
    };
  }
}

const GIS_SRC = 'https://accounts.google.com/gsi/client';

@Injectable({ providedIn: 'root' })
export class GoogleIdentityService {
  private scriptPromise: Promise<void> | null = null;

  isConfigured(): boolean {
    return Boolean(environment.googleClientId?.trim());
  }

  /** Obtiene un ID token vía One Tap / prompt GIS. */
  async requestIdToken(): Promise<string> {
    const clientId = environment.googleClientId?.trim();
    if (!clientId) {
      throw new Error('Google Sign-In no está configurado (googleClientId).');
    }
    await this.loadScript();
    if (!window.google?.accounts?.id) {
      throw new Error('No se pudo cargar Google Identity Services.');
    }

    return new Promise<string>((resolve, reject) => {
      let settled = false;
      const finish = (credential: string) => {
        if (settled) {
          return;
        }
        settled = true;
        resolve(credential);
      };
      const fail = (message: string) => {
        if (settled) {
          return;
        }
        settled = true;
        reject(new Error(message));
      };

      window.google!.accounts.id.initialize({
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
      });

      window.google!.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          fail('Inicio con Google cancelado o no disponible en este navegador.');
        }
      });
    });
  }

  private loadScript(): Promise<void> {
    if (window.google?.accounts?.id) {
      return Promise.resolve();
    }
    if (this.scriptPromise) {
      return this.scriptPromise;
    }
    this.scriptPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
      if (existing) {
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
    return this.scriptPromise;
  }
}
