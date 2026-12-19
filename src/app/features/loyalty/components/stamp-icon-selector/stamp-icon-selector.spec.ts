/**
 * Pruebas del selector de icono: semántica de radios y teclado con flechas.
 */
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LoyaltyStampIcon } from '../../../../data-access/models';
import { StampIconSelectorComponent } from './stamp-icon-selector';

@Component({
  imports: [ReactiveFormsModule, StampIconSelectorComponent],
  template: `<span id="lbl">Icono</span>
    <app-stamp-icon-selector [formControl]="control" labelledBy="lbl" />`,
})
class HostComponent {
  readonly control = new FormControl<LoyaltyStampIcon>('star', { nonNullable: true });
}

describe('StampIconSelectorComponent', () => {
  function render() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const radios = (): HTMLButtonElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll('[role="radio"]'));
    return { fixture, radios };
  }

  it('expone 6 radios y solo el seleccionado es tabulable', () => {
    const { fixture, radios } = render();
    expect(
      fixture.nativeElement.querySelector('[role="radiogroup"]').getAttribute('aria-labelledby'),
    ).toBe('lbl');
    expect(radios()).toHaveLength(6);
    const checked = radios().filter((r) => r.getAttribute('aria-checked') === 'true');
    expect(checked.map((r) => r.querySelector('.stamp-icon__label')?.textContent)).toEqual([
      'Estrella',
    ]);
    expect(radios().filter((r) => r.tabIndex === 0)).toEqual(checked);
  });

  it('las flechas mueven y seleccionan', () => {
    const { fixture, radios } = render();
    radios()[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    expect(fixture.componentInstance.control.value).toBe('heart');

    radios()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    fixture.detectChanges();
    expect(fixture.componentInstance.control.value).toBe('gift');
  });
});
