/**
 * Catálogo de beneficios del hero del Login.
 *
 * Lista los cuatro beneficios del mockup con su icono SVG propio, título y
 * detalle, en el orden en que se muestran.
 *
 * Solo lo consume `login-feature-list`, por eso vive junto al componente.
 * Copy en español según LOGIN_SPEC.md.
 *
 * Relacionados: login-feature-list.models.ts, login-feature-list.ts.
 */
import { LoginFeature } from './login-feature-list.models';

export const LOGIN_FEATURES: readonly LoginFeature[] = [
  {
    icon: 'car',
    label: 'Historial completo',
    detail: 'Todos tus mantenimientos en un solo lugar.',
  },
  {
    icon: 'document',
    label: 'Documentos al día',
    detail: 'SOAT, RTM, seguros y más.',
  },
  {
    icon: 'fleet',
    label: 'Gestión de flotas',
    detail: 'Control, reportes y costos.',
  },
  {
    icon: 'bell',
    label: 'Recordatorios inteligentes',
    detail: 'Te avisamos antes de cada mantenimiento o vencimiento.',
  },
];
