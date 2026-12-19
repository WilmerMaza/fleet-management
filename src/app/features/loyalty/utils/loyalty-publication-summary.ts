/**
 * Resumen legible del estado de sincronización con Wallet.
 *
 * Lo usan Resumen y Publicación para hablar igual del mismo dato: primero
 * fallos (requieren acción), luego pendientes, luego al día.
 */
import { LoyaltyProgramPublication } from '../../../data-access/models';

export type LoyaltySyncTone = 'ok' | 'warn' | 'danger' | 'neutral' | 'info';

export interface LoyaltySyncSummary {
  tone: LoyaltySyncTone;
  label: string;
  detail: string;
  total: number;
  synced: number;
  pending: number;
  failed: number;
}

export function summarizeLoyaltySync(
  publication: LoyaltyProgramPublication | null,
): LoyaltySyncSummary {
  const providers = publication?.providers ?? [];
  const total = providers.reduce((sum, p) => sum + p.total, 0);
  const synced = providers.reduce((sum, p) => sum + p.synced, 0);
  const pending = providers.reduce((sum, p) => sum + p.pending, 0);
  const failed = providers.reduce((sum, p) => sum + p.failed, 0);
  const counts = { total, synced, pending, failed };

  if (!publication) {
    return { tone: 'neutral', label: 'Cargando', detail: '', ...counts };
  }
  if (publication.publishedRevision == null) {
    return {
      tone: 'neutral',
      label: 'Sin publicar',
      detail: 'El diseño aún no se ha publicado en Wallet.',
      ...counts,
    };
  }
  if (total === 0) {
    return {
      tone: 'info',
      label: 'Sin tarjetas en Wallet',
      detail: 'Ningún cliente ha agregado la tarjeta todavía.',
      ...counts,
    };
  }
  if (failed > 0) {
    return {
      tone: 'danger',
      label: 'Con errores',
      detail: `${failed} de ${total} no se pudieron actualizar.`,
      ...counts,
    };
  }
  if (pending > 0) {
    return {
      tone: 'warn',
      label: 'Actualizando',
      detail: `${pending} de ${total} pendientes de actualizar.`,
      ...counts,
    };
  }
  return {
    tone: 'ok',
    label: 'Al día',
    detail: `${total} ${total === 1 ? 'tarjeta actualizada' : 'tarjetas actualizadas'}.`,
    ...counts,
  };
}
