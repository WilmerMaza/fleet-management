/**
 * Pruebas del formulario reutilizable de clientes (CUSTOMERS_SPEC.md, AC-F2–AC-F10).
 *
 * Cubren la validación por tipo con mensajes y `aria-invalid`/`aria-describedby`,
 * el correo con formato (DC-8), el payload recortado, el bloqueo de envío
 * mientras guarda, la alerta del servidor, la edición con tipo de solo
 * lectura y la detección de cambios reales (`hasChanges` / `changed`).
 * Se monta dentro de un host que fija los inputs como lo hace la página.
 */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Customer } from '../../../../data-access/models';
import { CustomerFormSubmit } from '../../utils/customer-form-payload';
import { CustomerFormComponent } from './customer-form';

const EXISTING: Customer = {
  id: 'cust-1',
  businessId: 'biz-test',
  type: 'COMPANY',
  status: 'ACTIVE',
  legalName: 'Transportes SAS',
  nit: '900123',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

@Component({
  imports: [CustomerFormComponent],
  template: `
    <app-customer-form
      [customer]="customer"
      [saving]="saving()"
      [serverError]="serverError()"
      submitLabel="Guardar"
      (submitted)="submitted.push($event)"
      (cancelled)="cancelled = cancelled + 1"
    />
  `,
})
class HostComponent {
  customer: Customer | null = null;
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  submitted: CustomerFormSubmit[] = [];
  cancelled = 0;
}

describe('CustomerFormComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let hostCmp: HostComponent;
  let host: HTMLElement;

  async function createForm(customer: Customer | null = null): Promise<void> {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    hostCmp = fixture.componentInstance;
    hostCmp.customer = customer;
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const form = () =>
    fixture.debugElement.query(By.directive(CustomerFormComponent))
      .componentInstance as CustomerFormComponent;
  const input = (name: string) => host.querySelector<HTMLInputElement>(`#cf-${name}`)!;
  const submit = () => {
    host.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  const fill = (name: string, value: string) => {
    const el = input(name);
    el.value = value;
    el.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  it('AC-F2: persona vacía no emite y marca Nombres y Número de documento', async () => {
    await createForm();
    submit();
    await fixture.whenStable();

    expect(hostCmp.submitted).toEqual([]);
    expect(host.textContent).toContain('Ingresa los nombres.');
    expect(host.textContent).toContain('Ingresa el número de documento.');
    expect(input('firstName').getAttribute('aria-invalid')).toBe('true');
    expect(input('firstName').getAttribute('aria-describedby')).toBe('cf-firstName-error');
    expect(document.activeElement).toBe(input('firstName'));
  });

  it('AC-F3: empresa vacía marca Razón social y NIT', async () => {
    await createForm();
    const company = [...host.querySelectorAll<HTMLLabelElement>('label.type-option')]
      .find(
        (label) => label.querySelector('.type-option-label')!.textContent!.trim() === 'Empresa',
      )!
      .querySelector<HTMLInputElement>('input')!;
    company.click();
    fixture.detectChanges();
    submit();

    expect(hostCmp.submitted).toEqual([]);
    expect(host.textContent).toContain('Ingresa la razón social.');
    expect(host.textContent).toContain('Ingresa el NIT.');
  });

  it('AC-F5: correo inválido bloquea el envío con el mensaje de la spec', async () => {
    await createForm();
    fill('firstName', 'Ana');
    fill('documentNumber', '123');
    fill('email', 'correo-invalido');
    submit();

    expect(hostCmp.submitted).toEqual([]);
    expect(host.textContent).toContain('Ingresa un correo válido, por ejemplo nombre@empresa.com.');
  });

  it('alta válida: payload recortado y solo con los campos del tipo', async () => {
    await createForm();
    fill('firstName', '  Ana  ');
    fill('documentNumber', ' 123 ');
    submit();

    expect(hostCmp.submitted).toHaveLength(1);
    const [event] = hostCmp.submitted;
    expect(event.type).toBe('PERSON');
    expect(event.changed).toBe(true);
    expect(event.fields).toMatchObject({
      firstName: 'Ana',
      documentType: 'CC',
      documentNumber: '123',
      lastName: undefined,
    });
    expect(event.fields).not.toHaveProperty('legalName');
  });

  it('AC-F6: mientras guarda no emite otra vez y muestra "Guardando…"', async () => {
    await createForm();
    fill('firstName', 'Ana');
    fill('documentNumber', '123');
    hostCmp.saving.set(true);
    fixture.detectChanges();

    submit();
    host.querySelector<HTMLButtonElement>('button.form-cancel')!.click();

    expect(hostCmp.submitted).toEqual([]);
    expect(hostCmp.cancelled).toBe(0);
    const button = host.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(button.textContent).toContain('Guardando…');
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(host.querySelector<HTMLButtonElement>('button.form-cancel')!.disabled).toBe(true);
  });

  it('error del servidor: alerta visible y los valores se conservan', async () => {
    await createForm();
    fill('firstName', 'Ana');
    hostCmp.serverError.set('Documento duplicado');
    fixture.detectChanges();

    expect(host.querySelector('[role="alert"]')!.textContent).toContain('Documento duplicado');
    expect(input('firstName').value).toBe('Ana');
  });

  it('AC-F10: edición precarga, tipo de solo lectura y no emite el tipo en los campos', async () => {
    await createForm(EXISTING);

    expect(host.querySelector('input[type="radio"]')).toBeNull();
    expect(host.querySelector('.type-readonly')!.textContent).toContain('Empresa');
    expect(input('legalName').value).toBe('Transportes SAS');

    fill('tradeName', 'TransSAS');
    submit();

    const [event] = hostCmp.submitted;
    expect(event.changed).toBe(true);
    expect(event.fields).toMatchObject({ legalName: 'Transportes SAS', tradeName: 'TransSAS' });
    expect(event.fields).not.toHaveProperty('type');
    expect(event.fields).not.toHaveProperty('status');
  });

  it('AU-F5: edición sin cambios reales emite changed = false', async () => {
    await createForm(EXISTING);
    fill('legalName', 'Transportes SAS  ');
    submit();

    expect(form().hasChanges()).toBe(false);
    expect(hostCmp.submitted[0].changed).toBe(false);
  });

  it('hasChanges: escribir y borrar no cuenta como cambio', async () => {
    await createForm();
    expect(form().hasChanges()).toBe(false);

    fill('firstName', 'Ana');
    expect(form().hasChanges()).toBe(true);

    fill('firstName', '');
    expect(form().hasChanges()).toBe(false);
  });

  it('cancelar emite cancelled', async () => {
    await createForm();
    host.querySelector<HTMLButtonElement>('button.form-cancel')!.click();

    expect(hostCmp.cancelled).toBe(1);
  });
});
