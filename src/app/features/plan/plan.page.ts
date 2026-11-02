import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  PLAN_DECISIONS,
  PLAN_FLOW,
  PLAN_PHASES,
  PLAN_PRINCIPLES,
  PLAN_SNAPSHOT,
  PLAN_SUCCESS_CRITERIA,
  PhaseMvp,
  PhaseStatus,
  PlanPhase,
  planStats,
} from './plan.data';

@Component({
  selector: 'app-plan-page',
  imports: [RouterLink],
  templateUrl: './plan.page.html',
  styleUrl: './plan.page.scss',
})
export class PlanPage {
  readonly decisions = PLAN_DECISIONS;
  readonly principles = PLAN_PRINCIPLES;
  readonly flow = PLAN_FLOW;
  readonly success = PLAN_SUCCESS_CRITERIA;
  readonly snapshot = PLAN_SNAPSHOT;
  readonly filter = signal<'ALL' | PhaseMvp>('ALL');

  readonly stats = planStats();

  readonly phases = computed(() => {
    const f = this.filter();
    return f === 'ALL' ? PLAN_PHASES : PLAN_PHASES.filter((p) => p.mvp === f);
  });

  readonly groups: PhaseMvp[] = ['BASE', 'MVP1', 'MVP2', 'MVP3', 'EXPANSION'];

  setFilter(value: 'ALL' | PhaseMvp): void {
    this.filter.set(value);
  }

  statusLabel(status: PhaseStatus): string {
    switch (status) {
      case 'done':
        return 'Hecho (FE + mocks)';
      case 'partial':
        return 'Parcial';
      default:
        return 'Planificado';
    }
  }

  statusClass(status: PhaseStatus): string {
    switch (status) {
      case 'done':
        return 'ok';
      case 'partial':
        return 'warn';
      default:
        return '';
    }
  }

  countByMvp(mvp: PhaseMvp): { done: number; total: number } {
    const items = PLAN_PHASES.filter((p) => p.mvp === mvp);
    return {
      total: items.length,
      done: items.filter((p) => p.status === 'done' || p.status === 'partial').length,
    };
  }

  trackPhase(_index: number, phase: PlanPhase): string {
    return phase.id;
  }
}
