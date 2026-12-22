/**
 * Contrato del teclado de pestañas: flechas con ciclo, Inicio/Fin y el resto
 * de teclas fuera del patrón (Tab, Enter y Espacio siguen siendo nativas).
 */
import { tablistKeyTarget } from './tablist-keyboard';

describe('tablistKeyTarget', () => {
  it('avanza y retrocede con ciclo', () => {
    expect(tablistKeyTarget('ArrowRight', 0, 4)).toBe(1);
    expect(tablistKeyTarget('ArrowRight', 3, 4)).toBe(0);
    expect(tablistKeyTarget('ArrowLeft', 0, 4)).toBe(3);
    expect(tablistKeyTarget('ArrowLeft', 2, 4)).toBe(1);
  });

  it('Inicio y Fin van a los extremos', () => {
    expect(tablistKeyTarget('Home', 2, 4)).toBe(0);
    expect(tablistKeyTarget('End', 1, 4)).toBe(3);
  });

  it('ignora teclas fuera del patrón y listas vacías', () => {
    for (const key of ['Tab', 'Enter', ' ', 'ArrowDown', 'a']) {
      expect(tablistKeyTarget(key, 1, 4)).toBeNull();
    }
    expect(tablistKeyTarget('ArrowRight', 0, 0)).toBeNull();
  });
});
