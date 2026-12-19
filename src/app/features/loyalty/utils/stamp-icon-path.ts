/**
 * Trazo SVG de cada icono de sello, centrado en (0,0) dentro de un radio `r`.
 *
 * Replica `stampIconPath` del API (loyalty-stamp-hero.ts) solo para dibujar
 * los botones del selector sin pedir una imagen por icono. La vista previa de
 * la tarjeta sí viene del API, que es la fuente de lo que se publica: si se
 * cambia una forma allá, hay que cambiarla aquí.
 */
import { LoyaltyStampIcon } from '../../../data-access/models';

function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function starPath(r: number): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push(`${n(Math.cos(angle) * radius)} ${n(Math.sin(angle) * radius + r * 0.06)}`);
  }
  return `M ${points.join(' L ')} Z`;
}

export function stampIconPath(icon: LoyaltyStampIcon, r: number): string {
  switch (icon) {
    case 'drop':
      return (
        `M 0 ${n(-r * 0.95)} ` +
        `C ${n(r * 0.62)} ${n(-r * 0.42)} ${n(r * 0.82)} ${n(r * 0.02)} ${n(r * 0.82)} ${n(r * 0.28)} ` +
        `C ${n(r * 0.82)} ${n(r * 0.72)} ${n(r * 0.46)} ${n(r)} 0 ${n(r)} ` +
        `C ${n(-r * 0.46)} ${n(r)} ${n(-r * 0.82)} ${n(r * 0.72)} ${n(-r * 0.82)} ${n(r * 0.28)} ` +
        `C ${n(-r * 0.82)} ${n(r * 0.02)} ${n(-r * 0.62)} ${n(-r * 0.42)} 0 ${n(-r * 0.95)} Z`
      );
    case 'star':
      return starPath(r);
    case 'heart':
      return (
        `M 0 ${n(r * 0.85)} ` +
        `C ${n(-r * 0.15)} ${n(r * 0.72)} ${n(-r)} ${n(r * 0.25)} ${n(-r)} ${n(-r * 0.25)} ` +
        `C ${n(-r)} ${n(-r * 0.65)} ${n(-r * 0.68)} ${n(-r * 0.9)} ${n(-r * 0.4)} ${n(-r * 0.9)} ` +
        `C ${n(-r * 0.15)} ${n(-r * 0.9)} 0 ${n(-r * 0.72)} 0 ${n(-r * 0.55)} ` +
        `C 0 ${n(-r * 0.72)} ${n(r * 0.15)} ${n(-r * 0.9)} ${n(r * 0.4)} ${n(-r * 0.9)} ` +
        `C ${n(r * 0.68)} ${n(-r * 0.9)} ${n(r)} ${n(-r * 0.65)} ${n(r)} ${n(-r * 0.25)} ` +
        `C ${n(r)} ${n(r * 0.25)} ${n(r * 0.15)} ${n(r * 0.72)} 0 ${n(r * 0.85)} Z`
      );
    case 'cup':
      return (
        `M ${n(-r * 0.82)} ${n(-r * 0.55)} H ${n(r * 0.32)} V ${n(r * 0.3)} ` +
        `Q ${n(r * 0.32)} ${n(r * 0.8)} ${n(-r * 0.13)} ${n(r * 0.8)} H ${n(-r * 0.37)} ` +
        `Q ${n(-r * 0.82)} ${n(r * 0.8)} ${n(-r * 0.82)} ${n(r * 0.3)} Z ` +
        `M ${n(r * 0.32)} ${n(-r * 0.35)} H ${n(r * 0.52)} ` +
        `A ${n(r * 0.3)} ${n(r * 0.3)} 0 0 1 ${n(r * 0.52)} ${n(r * 0.25)} H ${n(r * 0.32)} ` +
        `V ${n(r * 0.09)} H ${n(r * 0.5)} ` +
        `A ${n(r * 0.14)} ${n(r * 0.14)} 0 0 0 ${n(r * 0.5)} ${n(-r * 0.19)} H ${n(r * 0.32)} Z`
      );
    case 'gift':
      return (
        `M ${n(-r * 0.88)} ${n(-r * 0.3)} H ${n(-r * 0.1)} V ${n(r * 0.02)} H ${n(-r * 0.88)} Z ` +
        `M ${n(r * 0.1)} ${n(-r * 0.3)} H ${n(r * 0.88)} V ${n(r * 0.02)} H ${n(r * 0.1)} Z ` +
        `M ${n(-r * 0.74)} ${n(r * 0.1)} H ${n(-r * 0.1)} V ${n(r * 0.88)} H ${n(-r * 0.74)} Z ` +
        `M ${n(r * 0.1)} ${n(r * 0.1)} H ${n(r * 0.74)} V ${n(r * 0.88)} H ${n(r * 0.1)} Z ` +
        `M ${n(-r * 0.04)} ${n(-r * 0.36)} ` +
        `C ${n(-r * 0.3)} ${n(-r * 0.36)} ${n(-r * 0.62)} ${n(-r * 0.5)} ${n(-r * 0.5)} ${n(-r * 0.72)} ` +
        `C ${n(-r * 0.38)} ${n(-r * 0.92)} ${n(-r * 0.12)} ${n(-r * 0.7)} ${n(-r * 0.04)} ${n(-r * 0.36)} Z ` +
        `M ${n(r * 0.04)} ${n(-r * 0.36)} ` +
        `C ${n(r * 0.3)} ${n(-r * 0.36)} ${n(r * 0.62)} ${n(-r * 0.5)} ${n(r * 0.5)} ${n(-r * 0.72)} ` +
        `C ${n(r * 0.38)} ${n(-r * 0.92)} ${n(r * 0.12)} ${n(-r * 0.7)} ${n(r * 0.04)} ${n(-r * 0.36)} Z`
      );
    case 'circle':
    default:
      return `M ${n(-r)} 0 A ${n(r)} ${n(r)} 0 1 0 ${n(r)} 0 A ${n(r)} ${n(r)} 0 1 0 ${n(-r)} 0 Z`;
  }
}
