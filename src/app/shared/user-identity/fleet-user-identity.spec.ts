/**
 * Pruebas de fleet-user-identity y del cálculo de iniciales.
 *
 * Cubren la regla nombre + primer apellido (con partículas y cuatro
 * palabras), el marcador `?`, que el avatar quede fuera del árbol de
 * accesibilidad y que nombre y rol expongan el texto completo en `title`
 * para cuando se trunquen con elipsis.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FleetUserIdentityComponent } from './fleet-user-identity';
import { INITIALS_FALLBACK, userInitials } from './user-initials';

describe('userInitials', () => {
  it.each([
    ['Ana Admin', 'AA'],
    ['Ana Pérez Gómez', 'AP'],
    ['Ana María Pérez Gómez', 'AP'],
    ['Juan de la Torre', 'JT'],
    ['álvaro úbeda', 'ÁÚ'],
    ['  Carlos  ', 'C'],
  ])('"%s" → %s', (fullName, expected) => {
    expect(userInitials(fullName)).toBe(expected);
  });

  it.each([[''], ['   '], [null], [undefined]])('sin nombre utilizable (%s) → "?"', (fullName) => {
    expect(userInitials(fullName)).toBe(INITIALS_FALLBACK);
  });

  it('nunca devuelve más de dos letras', () => {
    expect(userInitials('Uno Dos Tres Cuatro Cinco').length).toBe(2);
  });
});

describe('FleetUserIdentityComponent', () => {
  let fixture: ComponentFixture<FleetUserIdentityComponent>;

  function render(fullName: string, roleLabel: string): HTMLElement {
    fixture = TestBed.createComponent(FleetUserIdentityComponent);
    fixture.componentRef.setInput('fullName', fullName);
    fixture.componentRef.setInput('roleLabel', roleLabel);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('pinta las iniciales en un avatar decorativo', () => {
    const host = render('Ana María Pérez Gómez', 'Administrador');
    const avatar = host.querySelector('.avatar')!;

    expect(avatar.textContent?.trim()).toBe('AP');
    expect(avatar.getAttribute('aria-hidden')).toBe('true');
  });

  it('expone nombre y rol completos en title para el truncamiento', () => {
    const longName = 'Maximiliano Alejandro de la Santísima Trinidad Restrepo Villamizar';
    const host = render(longName, 'Administrador · Técnico');

    const name = host.querySelector('.name')!;
    const role = host.querySelector('.role')!;
    expect(name.textContent?.trim()).toBe(longName);
    expect(name.getAttribute('title')).toBe(longName);
    expect(role.textContent?.trim()).toBe('Administrador · Técnico');
    expect(role.getAttribute('title')).toBe('Administrador · Técnico');
  });

  it('sin rol no deja un bloque vacío', () => {
    const host = render('Ana Admin', '');
    expect(host.querySelector('.role')).toBeNull();
  });

  it('sin nombre muestra el marcador', () => {
    const host = render('', 'Cliente');
    expect(host.querySelector('.avatar')!.textContent?.trim()).toBe(INITIALS_FALLBACK);
  });
});
