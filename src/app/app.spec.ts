import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { provideDataAccess } from './data-access/provide-data-access';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), ...provideDataAccess()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('monta un único host de toasts en el contenedor de overlays, fuera de app-root', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const container = TestBed.inject(OverlayContainer).getContainerElement();

    await vi.waitFor(() => expect(container.querySelector('fleet-toast-host')).not.toBeNull());
    expect(container.querySelectorAll('fleet-toast-host').length).toBe(1);
    expect((fixture.nativeElement as HTMLElement).querySelector('fleet-toast-host')).toBeNull();
  });
});
