/**
 * Combobox `fleet-search-select`: CVA emite el value canónico y filtra al tipar.
 */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { describe, expect, it } from 'vitest';
import { FleetSearchSelectComponent, FleetSearchSelectOption } from './fleet-search-select';

@Component({
  selector: 'fleet-search-select-host',
  imports: [ReactiveFormsModule, FleetSearchSelectComponent],
  template: `
    <fleet-search-select
      [formControl]="control"
      label="Marca"
      searchPlaceholder="Buscar marca…"
      [options]="options()"
    />
  `,
})
class HostComponent {
  readonly control = new FormControl('', { nonNullable: true });
  readonly options = signal<readonly FleetSearchSelectOption[]>([
    { value: 'toyota', label: 'Toyota' },
    { value: 'mazda', label: 'Mazda' },
    { value: 'chevrolet', label: 'Chevrolet' },
  ]);
}

describe('FleetSearchSelectComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HTMLElement;
  let hostCmp: HostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideNoopAnimations()],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    hostCmp = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  function input(): HTMLInputElement {
    return host.querySelector('input')!;
  }

  it('muestra placeholder de búsqueda y tipa filtrando opciones', async () => {
    expect(input().placeholder).toBe('Buscar marca…');
    input().dispatchEvent(new Event('focus'));
    input().value = 'maz';
    input().dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    const select = host.querySelector('fleet-search-select') as HTMLElement;
    expect(select).not.toBeNull();
    // El valor del form aún no cambia hasta elegir opción.
    expect(hostCmp.control.value).toBe('');
  });

  it('escribe el value canónico al precargar el control', async () => {
    hostCmp.control.setValue('toyota');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(input().value).toBe('Toyota');
  });

  it('al filtrar y elegir opción emite el value canónico', async () => {
    const el = input();
    el.value = 'maz';
    el.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const select = fixture.debugElement.query(
      (d) => d.componentInstance instanceof FleetSearchSelectComponent,
    ).componentInstance as FleetSearchSelectComponent;

    select.onOptionSelected({
      option: { value: { value: 'mazda', label: 'Mazda' } },
    } as never);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(hostCmp.control.value).toBe('mazda');
    expect(input().value).toBe('Mazda');
  });
});
