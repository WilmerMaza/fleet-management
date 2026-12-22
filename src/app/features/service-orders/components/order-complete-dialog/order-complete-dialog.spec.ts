/**
 * Diálogo Completar orden: km mínimo, consecuencias y cierre con el valor.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { OrderCompleteDialogComponent, OrderCompleteDialogData } from './order-complete-dialog';

const data: OrderCompleteDialogData = {
  orderNumber: '000176',
  orderMileage: 20000,
  vehicleMileage: 28100,
  vehicleLabel: 'QWE321 · Foton Aumark',
};

describe('OrderCompleteDialogComponent', () => {
  let fixture: ComponentFixture<OrderCompleteDialogComponent>;
  let close: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [OrderCompleteDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(OrderCompleteDialogComponent);
    fixture.detectChanges();
  });

  it('separa el odómetro, el mínimo y las consecuencias', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Completar orden');
    expect(text).toContain('000176');
    expect(text).toContain('Odómetro del vehículo');
    expect(text).toContain('Km en la orden');
    expect(text).toContain('Mínimo');
    expect(text).toContain('ya no se puede editar');
  });

  it('cierra con el kilometraje válido', () => {
    fixture.componentInstance.submit();
    expect(close).toHaveBeenCalledWith(28100);
  });

  it('el envío del formulario cierra con el valor sin envío nativo (no recarga)', () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    const event = new SubmitEvent('submit', { cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(close).toHaveBeenCalledWith(28100);
  });

  it('el km es texto numérico con miles: sin rango expuesto (no valuemin/valuemax)', () => {
    const input = fixture.nativeElement.querySelector('#complete-mileage') as HTMLInputElement;
    expect(input.type).toBe('text');
    expect(input.inputMode).toBe('numeric');
    expect(input.hasAttribute('min')).toBe(false);
    expect(input.hasAttribute('max')).toBe(false);
    expect(input.hasAttribute('aria-valuemax')).toBe(false);
    expect(input.value).toBe('28.100');
  });

  it('lo escrito llega al control como número y se envía tal cual', () => {
    const input = fixture.nativeElement.querySelector('#complete-mileage') as HTMLInputElement;
    input.value = '30.500 km';
    input.dispatchEvent(new Event('input'));
    expect(input.value).toBe('30.500');
    expect(fixture.componentInstance.mileage.value).toBe(30500);
    fixture.componentInstance.submit();
    expect(close).toHaveBeenCalledWith(30500);
  });

  it('vacío no cierra (obligatorio)', () => {
    const input = fixture.nativeElement.querySelector('#complete-mileage') as HTMLInputElement;
    input.value = '';
    input.dispatchEvent(new Event('input'));
    fixture.componentInstance.submit();
    expect(close).not.toHaveBeenCalled();
  });

  it('no cierra si el km es menor al del vehículo', () => {
    const input = fixture.nativeElement.querySelector('#complete-mileage') as HTMLInputElement;
    input.value = '100';
    input.dispatchEvent(new Event('input'));
    fixture.componentInstance.mileage.setValue(100);
    fixture.componentInstance.mileage.markAsTouched();
    fixture.detectChanges();
    fixture.componentInstance.submit();
    expect(close).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('no puede ser menor');
  });
});
