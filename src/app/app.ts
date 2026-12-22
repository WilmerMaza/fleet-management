/**
 * Componente raíz: router y el único host de toasts de la app.
 *
 * El host vive aquí (no en el shell) para que los avisos también se vean en
 * rutas sin shell (auth, invitaciones, portal); él mismo se reubica en el
 * contenedor de overlays de CDK para seguir accesible con diálogos abiertos.
 * Se carga con `import()` tras el primer render: su dependencia de CDK
 * overlay/dialog queda fuera del bundle inicial, y las regiones vivas existen
 * antes de cualquier acción del usuario (los avisos viven en el signal del
 * servicio, así que ninguno se pierde mientras carga).
 *
 * Igual se carga `DialogFocusRecovery`: si un diálogo se cierra y el foco cae
 * en `body` (disparador oculto tras cambiar el viewport), lo recoloca.
 */
import {
  ApplicationRef,
  Component,
  DestroyRef,
  EnvironmentInjector,
  afterNextRender,
  createComponent,
  inject,
  signal,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('KONTI');

  constructor() {
    const appRef = inject(ApplicationRef);
    const environmentInjector = inject(EnvironmentInjector);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      void import('./shared/toast/fleet-toast-host').then(({ FleetToastHostComponent }) => {
        if (destroyRef.destroyed) return;
        const host = createComponent(FleetToastHostComponent, { environmentInjector });
        appRef.attachView(host.hostView);
        destroyRef.onDestroy(() => host.destroy());
      });
      void import('./shared/a11y/dialog-focus-recovery').then(({ DialogFocusRecovery }) => {
        if (!destroyRef.destroyed) environmentInjector.get(DialogFocusRecovery);
      });
    });
  }
}
