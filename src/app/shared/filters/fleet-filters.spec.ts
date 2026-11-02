/**
 * Pruebas de la barra de filtros compartida (`fleet-filters`).
 *
 * Verifica el contrato controlado (lo que se ve sale de `values`, cada cambio
 * se emite por `valuesChange`), la interacción real con `mat-select` en el
 * overlay, "Limpiar filtros" y el enlace accesible etiqueta ↔ campo.
 */
import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { FleetFiltersComponent } from './fleet-filters';
import { FleetFilterControl, FleetFilterValues } from './fleet-filters.models';

const CONTROLS: FleetFilterControl[] = [
  { key: 'search', label: 'Buscar', type: 'text', placeholder: 'Nombre o documento' },
  {
    key: 'type',
    label: 'Tipo',
    type: 'select',
    options: [
      { value: 'PERSON', label: 'Persona' },
      { value: 'COMPANY', label: 'Empresa' },
    ],
  },
];

describe('FleetFiltersComponent', () => {
  let fixture: ComponentFixture<FleetFiltersComponent>;
  let emitted: FleetFilterValues[];
  let clearedCount: number;

  async function render(values: FleetFilterValues = {}, summary: string | null = null) {
    TestBed.configureTestingModule({
      imports: [FleetFiltersComponent],
      providers: [{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }],
    });
    fixture = TestBed.createComponent(FleetFiltersComponent);
    fixture.componentRef.setInput('controls', CONTROLS);
    fixture.componentRef.setInput('values', values);
    fixture.componentRef.setInput('summary', summary);
    emitted = [];
    clearedCount = 0;
    fixture.componentInstance.valuesChange.subscribe((v) => emitted.push(v));
    fixture.componentInstance.cleared.subscribe(() => clearedCount++);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const overlay = () => TestBed.inject(OverlayContainer).getContainerElement();

  it('cada campo tiene etiqueta visible enlazada (for en el input, aria-labelledby en el select)', async () => {
    const host = await render();
    const [searchLabel, typeLabel] = [...host.querySelectorAll('.fleet-field-label')];
    const input = host.querySelector<HTMLInputElement>('input.filter-input')!;
    const select = host.querySelector('mat-select')!;

    expect(searchLabel.textContent?.trim()).toBe('Buscar');
    expect(searchLabel.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('placeholder')).toBe('Nombre o documento');
    expect(typeLabel.textContent?.trim()).toBe('Tipo');
    expect(select.getAttribute('aria-labelledby')?.split(' ')).toContain(typeLabel.id);
    expect(host.querySelector('.fleet-filters')?.getAttribute('role')).toBe('search');
  });

  it('dos instancias no comparten ids', async () => {
    const first = await render();
    const second = TestBed.createComponent(FleetFiltersComponent);
    second.componentRef.setInput('controls', CONTROLS);
    await second.whenStable();
    const secondInput = (second.nativeElement as HTMLElement).querySelector('input')!;
    expect(first.querySelector('input')!.id).not.toBe(secondInput.id);
  });

  it('escribir en la búsqueda emite los valores completos con el texto nuevo', async () => {
    const host = await render({ search: '', type: 'COMPANY' });
    const input = host.querySelector<HTMLInputElement>('input.filter-input')!;

    input.value = 'juan';
    input.dispatchEvent(new Event('input'));

    expect(emitted).toEqual([{ search: 'juan', type: 'COMPANY' }]);
  });

  it('elegir una opción del mat-select emite el valor; "Todos" emite vacío', async () => {
    const host = await render({ search: 'ana', type: '' });
    const trigger = host.querySelector<HTMLElement>('.mat-mdc-select-trigger')!;

    trigger.click();
    await fixture.whenStable();
    const options = [...overlay().querySelectorAll<HTMLElement>('mat-option')];
    expect(options.map((o) => o.textContent?.trim())).toEqual(['Todos', 'Persona', 'Empresa']);
    options[2].click();
    await fixture.whenStable();
    expect(emitted.at(-1)).toEqual({ search: 'ana', type: 'COMPANY' });

    trigger.click();
    await fixture.whenStable();
    overlay().querySelectorAll<HTMLElement>('mat-option')[0].click();
    await fixture.whenStable();
    expect(emitted.at(-1)).toEqual({ search: 'ana', type: '' });
  });

  it('refleja los valores recibidos en el input y en el select', async () => {
    const host = await render({ search: 'ruc', type: 'PERSON' });
    expect(host.querySelector<HTMLInputElement>('input.filter-input')!.value).toBe('ruc');
    expect(host.querySelector('.mat-mdc-select-value')?.textContent?.trim()).toBe('Persona');
  });

  it('"Limpiar filtros" solo aparece con filtros activos', async () => {
    const host = await render({ search: '', type: '' });
    expect(host.querySelector('button.filter-clear')).toBeNull();

    fixture.componentRef.setInput('values', { search: '', type: 'PERSON' });
    await fixture.whenStable();
    expect(host.querySelector('button.filter-clear')?.textContent).toContain('Limpiar filtros');
  });

  it('"Limpiar filtros" emite todos los campos vacíos y `cleared`', async () => {
    const host = await render({ search: 'ana', type: 'PERSON' });
    host.querySelector<HTMLButtonElement>('button.filter-clear')!.click();

    expect(emitted).toEqual([{ search: '', type: '' }]);
    expect(clearedCount).toBe(1);
  });

  it('tras "Limpiar filtros" el foco pasa al primer campo y no cae en body', async () => {
    const host = await render({ search: 'ana', type: 'PERSON' });
    const clear = host.querySelector<HTMLButtonElement>('button.filter-clear')!;
    clear.focus();
    clear.click();

    expect(document.activeElement).toBe(host.querySelector('input.filter-input'));
  });

  it('el resumen se anuncia de forma educada', async () => {
    const host = await render({}, '24 clientes');
    const summary = host.querySelector('.filter-summary')!;
    expect(summary.textContent?.trim()).toBe('24 clientes');
    expect(summary.getAttribute('aria-live')).toBe('polite');
  });
});
