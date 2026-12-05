/**
 * Login portal: éxito con mock y error genérico.
 */
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortalSessionService } from '../../core/portal/portal-session.service';
import { PORTAL_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { PortalLoginPage } from './portal-login.page';

describe('PortalLoginPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortalLoginPage],
      providers: [
        provideRouter([{ path: 'portal/home', children: [] }]),
        {
          provide: PORTAL_REPOSITORY,
          useValue: {
            createSession: vi.fn(),
            selectSession: vi.fn(),
            getVehicle: vi.fn(),
            listServices: vi.fn(),
            getServiceDetail: vi.fn(),
            listMileage: vi.fn(),
            listMaintenance: vi.fn(),
            listDocuments: vi.fn(),
          },
        },
        PortalSessionService,
      ],
    }).compileComponents();
  });

  it('navega a home tras sesión ok', () => {
    const repo = TestBed.inject(PORTAL_REPOSITORY);
    vi.mocked(repo.createSession).mockReturnValue(
      of({
        accessToken: 'tok',
        expiresIn: 3600,
        vehicle: {
          id: 'v1',
          businessId: 'b1',
          businessName: 'Taller',
          plate: 'ABC123',
          brand: 'Toyota',
          line: 'Corolla',
        },
      }),
    );
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(PortalLoginPage);
    const page = fixture.componentInstance;
    page.form.setValue({ plate: 'ABC123', documentNumber: '1234567890' });
    page.submit();
    expect(navigateSpy).toHaveBeenCalledWith('/portal/home');
  });

  it('muestra error si el lookup falla', () => {
    const repo = TestBed.inject(PORTAL_REPOSITORY);
    vi.mocked(repo.createSession).mockReturnValue(
      throwError(() => new Error('No encontramos un vehículo con esos datos.')),
    );
    const fixture = TestBed.createComponent(PortalLoginPage);
    const page = fixture.componentInstance;
    page.form.setValue({ plate: 'ABC123', documentNumber: '0000000000' });
    page.submit();
    expect(page.error()).toContain('No encontramos');
  });
});
