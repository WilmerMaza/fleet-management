/**
 * Diálogo de resultado: un CTA y tono semántico por defecto (éxito).
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { FleetResultDialogComponent } from './fleet-result-dialog';

describe('FleetResultDialogComponent', () => {
  let fixture: ComponentFixture<FleetResultDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FleetResultDialogComponent, MatDialogModule],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            title: 'Vehículo creado',
            message: 'Continúa en su hoja de vida.',
            confirmLabel: 'Ver hoja de vida',
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FleetResultDialogComponent);
    fixture.detectChanges();
  });

  it('muestra título, mensaje y CTA', () => {
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('h2')?.textContent).toContain('Vehículo creado');
    expect(host.textContent).toContain('Continúa en su hoja de vida.');
    expect(host.querySelector('button')?.textContent?.trim()).toBe('Ver hoja de vida');
    expect(host.querySelector('.fleet-result')?.getAttribute('data-tone')).toBe('success');
  });
});
