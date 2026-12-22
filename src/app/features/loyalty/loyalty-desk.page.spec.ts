/**
 * Nombres accesibles del escritorio de visitas con varias tarjetas (O-01).
 *
 * Con dos o más opciones el texto visible «Registrar visita» / «Agregar a
 * Wallet» se repite: cada botón debe nombrar su programa (y el cliente si el
 * documento está en más de uno) y empezar por el texto visible (WCAG 2.5.3).
 */
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { LoyaltyCard } from '../../data-access/models';
import { LOYALTY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { LoyaltyDeskPage } from './loyalty-desk.page';
import { ScanCustomer, ScanOption } from './utils/loyalty-scan';

function card(id: string, programName: string): LoyaltyCard {
  return {
    id,
    businessId: 'b1',
    enrollmentId: `e-${id}`,
    programId: `p-${id}`,
    customerId: 'c1',
    status: 'ACTIVE',
    currentCycle: 1,
    visitsInCycle: 2,
    totalVisits: 2,
    visitsRequired: 5,
    visitsNeeded: 3,
    lastVisitAt: null,
    programName,
    programStatus: 'ACTIVE',
    repeatable: true,
  };
}

function customer(id: string, displayName: string): ScanCustomer {
  return {
    id,
    type: 'PERSON',
    displayName,
    documentType: 'CC',
    documentNumber: '1001',
    nit: null,
  };
}

describe('LoyaltyDeskPage — nombres accesibles', () => {
  // jsdom no implementa matchMedia ni scrollIntoView; el escritorio los usa al revelar el resultado.
  const original = window.matchMedia;
  const originalScroll = Element.prototype.scrollIntoView;
  beforeEach(() => {
    Element.prototype.scrollIntoView = () => undefined;
    window.matchMedia = ((query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList) as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = original;
    Element.prototype.scrollIntoView = originalScroll;
  });

  function render(options: ScanOption[]) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: AuthService, useValue: { businessId: () => 'b1' } },
        { provide: PermissionService, useValue: { can: () => true } },
        { provide: FleetDialogService, useValue: {} },
        { provide: LOYALTY_REPOSITORY, useValue: { listPrograms: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(LoyaltyDeskPage);
    fixture.detectChanges();
    fixture.componentInstance.stage.set({
      kind: 'choose',
      options,
      fromScan: false,
      reason: 'multiple',
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const names = (text: RegExp) =>
      [...host.querySelectorAll<HTMLButtonElement>('.desk-option-actions button')]
        .filter((b) => text.test(b.textContent ?? ''))
        .map((b) => b.getAttribute('aria-label') ?? '');
    return { register: names(/Registrar/), wallet: names(/Wallet/) };
  }

  it('cada acción nombra su programa y empieza por el texto visible', () => {
    const c = customer('c1', 'Ana Ruiz');
    const { register, wallet } = render([
      { customer: c, card: card('k1', 'Lavado') },
      { customer: c, card: card('k2', 'Cambio de aceite') },
    ]);

    expect(register).toEqual([
      'Registrar visita en Lavado',
      'Registrar visita en Cambio de aceite',
    ]);
    expect(wallet).toEqual([
      'Agregar a Wallet: tarjeta Lavado',
      'Agregar a Wallet: tarjeta Cambio de aceite',
    ]);
  });

  it('añade el cliente cuando el documento está en más de uno', () => {
    const { register } = render([
      { customer: customer('c1', 'Ana Ruiz'), card: card('k1', 'Lavado') },
      { customer: customer('c2', 'Taller Norte'), card: card('k2', 'Lavado') },
    ]);

    expect(register).toEqual([
      'Registrar visita en Lavado, Ana Ruiz',
      'Registrar visita en Lavado, Taller Norte',
    ]);
    expect(new Set(register).size).toBe(register.length);
  });
});
