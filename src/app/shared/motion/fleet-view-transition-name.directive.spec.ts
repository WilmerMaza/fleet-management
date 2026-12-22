/**
 * Shared elements (KMDS-006): nombre sanitizado, sin colisiones y retirado al
 * destruir o cambiar el input.
 */
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  FLEET_SHARED_TRANSITION_CLASS,
  FleetViewTransitionNameDirective,
  sanitizeViewTransitionName,
} from './fleet-view-transition-name.directive';

@Component({
  imports: [FleetViewTransitionNameDirective],
  template: `
    @if (showFirst()) {
      <span id="first" [fleetViewTransitionName]="firstName()"></span>
    }
    @if (showSecond()) {
      <span id="second" [fleetViewTransitionName]="secondName()"></span>
    }
  `,
})
class HostComponent {
  readonly showFirst = signal(true);
  readonly showSecond = signal(false);
  readonly firstName = signal<string | null>('vehicle-1');
  readonly secondName = signal<string | null>('vehicle-1');
}

function nameOf(host: HTMLElement, id: string): string {
  return (
    host.querySelector<HTMLElement>(`#${id}`)?.style.getPropertyValue('view-transition-name') ?? ''
  );
}

describe('sanitizeViewTransitionName', () => {
  it('convierte valores libres en custom-ident válidos', () => {
    expect(sanitizeViewTransitionName('vehicle-a1b2')).toBe('vehicle-a1b2');
    expect(sanitizeViewTransitionName('product 12/3')).toBe('product-12-3');
    expect(sanitizeViewTransitionName('123')).toBe('vt-123');
    expect(sanitizeViewTransitionName('none')).toBe('vt-none');
    expect(sanitizeViewTransitionName('  ')).toBeNull();
    expect(sanitizeViewTransitionName(null)).toBeNull();
  });
});

describe('FleetViewTransitionNameDirective', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<HostComponent>>;
  let host: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('asigna el nombre y la clase de transición compartida', () => {
    const el = host.querySelector<HTMLElement>('#first')!;
    expect(nameOf(host, 'first')).toBe('vehicle-1');
    expect(el.style.getPropertyValue('view-transition-class')).toBe(FLEET_SHARED_TRANSITION_CLASS);
  });

  it('retira el nombre al cambiar el input a null', () => {
    fixture.componentInstance.firstName.set(null);
    fixture.detectChanges();
    expect(nameOf(host, 'first')).toBe('');
  });

  it('sin colisiones: el último elemento que reclama el nombre lo conserva', () => {
    fixture.componentInstance.showSecond.set(true);
    fixture.detectChanges();

    expect(nameOf(host, 'second')).toBe('vehicle-1');
    expect(nameOf(host, 'first')).toBe('');
  });

  it('al destruirse el dueño, otro elemento puede volver a usar el nombre', () => {
    fixture.componentInstance.showFirst.set(false);
    fixture.detectChanges();
    fixture.componentInstance.showSecond.set(true);
    fixture.detectChanges();

    expect(host.querySelector('#first')).toBeNull();
    expect(nameOf(host, 'second')).toBe('vehicle-1');
  });
});
