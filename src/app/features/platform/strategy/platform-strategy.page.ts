/**
 * Consola SUPER_ADMIN: estrategia y líneas de negocio de KONTI (solo lectura).
 *
 * Organiza la visión documentada en `docs/estrategia/` para consulta operativa.
 */
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Title } from '@angular/platform-browser';
import { FleetBadgeComponent } from '../../../shared/badge/fleet-badge';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetTableComponent } from '../../../shared/table/fleet-table';
import { FleetTableColumn } from '../../../shared/table/fleet-table.models';
import {
  BUSINESS_LINES,
  BusinessLineStrategy,
  COMMERCIAL_OFFER,
  STRATEGY_GOVERNANCE_GATES,
  STRATEGY_PRINCIPLES,
  STRATEGY_PRIORITY_LABEL,
  STRATEGY_SNAPSHOT,
  STRATEGY_STATUS_LABEL,
  STRATEGY_STATUS_TONE,
  StrategyEvolutionStatus,
  strategyStatusCounts,
} from './strategy.data';

type StatusFilter = 'ALL' | StrategyEvolutionStatus;

@Component({
  selector: 'app-platform-strategy-page',
  imports: [MatButtonModule, FleetPageHeaderComponent, FleetBadgeComponent, FleetTableComponent],
  templateUrl: './platform-strategy.page.html',
  styleUrl: './platform-strategy.page.scss',
})
export class PlatformStrategyPage {
  readonly snapshot = STRATEGY_SNAPSHOT;
  readonly principles = STRATEGY_PRINCIPLES;
  readonly offer = COMMERCIAL_OFFER;
  readonly gates = STRATEGY_GOVERNANCE_GATES;
  readonly statusLabel = STRATEGY_STATUS_LABEL;
  readonly statusTone = STRATEGY_STATUS_TONE;
  readonly priorityLabel = STRATEGY_PRIORITY_LABEL;
  readonly linesTotal = BUSINESS_LINES.length;

  readonly filter = signal<StatusFilter>('ALL');
  readonly selectedLineId = signal<string | null>(BUSINESS_LINES[0]?.id ?? null);

  readonly description =
    'Dirección estratégica del producto KONTI. Consulta exclusiva de plataforma; no es el menú operativo del taller.';

  readonly statusCounts = strategyStatusCounts();

  readonly filterOptions: { id: StatusFilter; label: string }[] = [
    { id: 'ALL', label: 'Todas' },
    { id: 'IN_DEVELOPMENT', label: STRATEGY_STATUS_LABEL.IN_DEVELOPMENT },
    { id: 'VISION', label: STRATEGY_STATUS_LABEL.VISION },
    { id: 'EVALUATION', label: STRATEGY_STATUS_LABEL.EVALUATION },
    { id: 'PLANNED', label: STRATEGY_STATUS_LABEL.PLANNED },
    { id: 'AVAILABLE', label: STRATEGY_STATUS_LABEL.AVAILABLE },
    { id: 'SUSPENDED', label: STRATEGY_STATUS_LABEL.SUSPENDED },
  ];

  readonly lines = computed((): BusinessLineStrategy[] => {
    const f = this.filter();
    const source =
      f === 'ALL' ? BUSINESS_LINES : BUSINESS_LINES.filter((line) => line.status === f);
    return [...source];
  });

  readonly selectedLine = computed(() => {
    const id = this.selectedLineId();
    const fromFilter = this.lines().find((line) => line.id === id);
    return fromFilter ?? this.lines()[0] ?? null;
  });

  readonly matrixColumns: FleetTableColumn<BusinessLineStrategy>[] = [
    {
      key: 'name',
      card: 'title',
      header: 'Línea',
      value: (row) => row.name,
    },
    {
      key: 'priority',
      card: 'meta',
      header: 'Prioridad',
      value: (row) => STRATEGY_PRIORITY_LABEL[row.priority],
    },
    {
      key: 'status',
      card: 'meta',
      header: 'Estado',
      value: (row) => STRATEGY_STATUS_LABEL[row.status],
    },
    {
      key: 'dependencies',
      header: 'Dependencias',
      value: (row) => row.dependencies.join(' · '),
    },
  ];

  readonly lineRowLabel = (row: BusinessLineStrategy): string => row.name;

  private readonly title = inject(Title);

  constructor() {
    this.title.setTitle('Estrategia · Plataforma KONTI');
  }

  setFilter(value: StatusFilter): void {
    this.filter.set(value);
    const current = this.selectedLineId();
    const visible =
      value === 'ALL' ? BUSINESS_LINES : BUSINESS_LINES.filter((l) => l.status === value);
    if (!visible.some((line) => line.id === current)) {
      this.selectedLineId.set(visible[0]?.id ?? null);
    }
  }

  selectLine(row: BusinessLineStrategy): void {
    this.selectedLineId.set(row.id);
  }
}
