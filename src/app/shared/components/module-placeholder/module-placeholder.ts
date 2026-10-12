/**
 * Página placeholder de un dominio aún no implementado.
 *
 * Copy desde route.data (title, description, status, contractDoc).
 * Valida rutas, permisos y layout sin CRUD.
 */
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-module-placeholder',
  imports: [RouterLink],
  templateUrl: './module-placeholder.html',
  styleUrl: './module-placeholder.scss',
})
export class ModulePlaceholderComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly data = toSignal(this.route.data, {
    initialValue: this.route.snapshot.data,
  });

  readonly title = computed(() => (this.data()['title'] as string) ?? 'Módulo');
  readonly description = computed(
    () =>
      (this.data()['description'] as string) ??
      'Esta sección formará parte de la plataforma de trazabilidad vehicular.',
  );
  readonly status = computed(
    () =>
      (this.data()['status'] as string) ??
      'Módulo planificado — implementación en fases posteriores.',
  );
  readonly contractDoc = computed(
    () => (this.data()['contractDoc'] as string) ?? 'docs/api-contracts/',
  );
}
