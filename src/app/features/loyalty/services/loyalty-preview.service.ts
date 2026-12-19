/**
 * Vista previa de los sellos con el renderizador real de Wallet.
 *
 * Pide al API el SVG del borrador sin guardar (debounce de 250 ms) y lo
 * expone como `blob:` URL para un `<img>`: el SVG no se inserta en el DOM,
 * así que no ejecuta nada. Revoca la URL anterior en cada cambio y al
 * destruir el componente dueño (se provee por componente).
 */
import { DestroyRef, Injectable, Injector, Signal, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { LoyaltyPassPreviewRequest } from '../../../data-access/models';
import { LOYALTY_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';

export interface LoyaltyPreviewState {
  url: string | null;
  loading: boolean;
  error: string | null;
}

@Injectable()
export class LoyaltyPreviewService {
  private readonly repo = inject(LOYALTY_REPOSITORY);
  private readonly auth = inject(AuthService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  private readonly state = signal<LoyaltyPreviewState>({ url: null, loading: false, error: null });
  private currentUrl: string | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.revoke());
  }

  watch(
    programId: Signal<string | null>,
    request: Signal<LoyaltyPassPreviewRequest | null>,
  ): Signal<LoyaltyPreviewState> {
    toObservable(request, { injector: this.injector })
      .pipe(
        debounceTime(250),
        distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
        tap(() => this.state.update((s) => ({ ...s, loading: true, error: null }))),
        switchMap((req) => {
          const id = programId();
          if (!req || !id) {
            return of(null);
          }
          return this.repo.previewPassDesign(this.auth.businessId(), id, req).pipe(
            catchError((err: Error) => {
              this.state.update((s) => ({
                ...s,
                error: err.message || 'No se pudo generar la vista previa.',
              }));
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((svg) => {
        if (svg) {
          this.revoke();
          this.currentUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
          this.state.set({ url: this.currentUrl, loading: false, error: null });
        } else {
          this.state.update((s) => ({ ...s, loading: false }));
        }
      });
    return this.state.asReadonly();
  }

  private revoke(): void {
    if (this.currentUrl) {
      URL.revokeObjectURL(this.currentUrl);
      this.currentUrl = null;
    }
  }
}
