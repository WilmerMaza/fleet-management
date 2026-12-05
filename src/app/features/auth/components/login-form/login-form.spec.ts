/**
 * Pruebas del formulario de acceso del Login.
 *
 * Cubren la validación local (no emite con el formulario vacío y muestra el
 * mensaje de formulario inválido), el valor emitido con credenciales
 * válidas (`rememberMe` por defecto en `true`) y el toggle de visibilidad
 * de la contraseña.
 *
 * Interactúan solo con el DOM y la salida pública `submitted`, sin acceder
 * a miembros protegidos del componente.
 *
 * Relacionados: login-form.ts, login-form.constants.ts.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoginFormValue } from '../../models/login.models';
import { LoginFormComponent } from './login-form';
import { LOGIN_FORM_MESSAGES } from './login-form.constants';

describe('LoginFormComponent', () => {
  let fixture: ComponentFixture<LoginFormComponent>;
  let host: HTMLElement;
  let emitted: LoginFormValue[];

  function query<T extends Element>(selector: string): T {
    const element = host.querySelector<T>(selector);
    if (!element) {
      throw new Error(`No se encontró ${selector}`);
    }
    return element;
  }

  function typeInto(selector: string, value: string): void {
    const input = query<HTMLInputElement>(selector);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submitForm(): Promise<void> {
    query<HTMLFormElement>('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginFormComponent);
    host = fixture.nativeElement;
    emitted = [];
    fixture.componentInstance.submitted.subscribe((value) => emitted.push(value));
    await fixture.whenStable();
  });

  it('no emite con el formulario vacío y muestra el mensaje de formulario inválido', async () => {
    await submitForm();

    expect(emitted).toEqual([]);
    expect(query('.error').textContent?.trim()).toBe(LOGIN_FORM_MESSAGES.invalidForm);
  });

  it('emite correo, contraseña y rememberMe en true con credenciales válidas', async () => {
    typeInto('#login-email', 'aleja13258@gmail.com');
    typeInto('#login-password', 'demo123*');

    await submitForm();

    expect(emitted).toEqual([
      {
        email: 'aleja13258@gmail.com',
        password: 'demo123*',
        rememberMe: true,
        businessId: undefined,
      },
    ]);
  });

  it('alterna el tipo del campo de contraseña entre password y text', async () => {
    const password = query<HTMLInputElement>('#login-password');
    const toggle = query<HTMLButtonElement>('.icon-btn');
    expect(password.type).toBe('password');

    toggle.click();
    await fixture.whenStable();
    expect(password.type).toBe('text');

    toggle.click();
    await fixture.whenStable();
    expect(password.type).toBe('password');
  });
});
