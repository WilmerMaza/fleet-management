/**
 * Política de View Transitions del router (KMDS): qué navegación transiciona,
 * con qué variante, y limpieza ante navegaciones rápidas o canceladas.
 */
import { DOCUMENT } from '@angular/common';
import { EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, UrlSegment, ViewTransitionInfo } from '@angular/router';
import {
  KONTI_NAV_ATTRIBUTE,
  NAV_DRAWER_OPEN_CLASS,
  onKontiViewTransitionCreated,
  resolveNavigationKind,
  snapshotSegments,
} from './view-transition';

/** Árbol de snapshots mínimo: un nodo por nivel con sus segmentos de URL. */
function snapshot(...levels: string[][]): ActivatedRouteSnapshot {
  let child: ActivatedRouteSnapshot | null = null;
  for (const paths of [...levels].reverse()) {
    child = {
      url: paths.map((path) => new UrlSegment(path, {})),
      firstChild: child,
    } as unknown as ActivatedRouteSnapshot;
  }
  return { url: [], firstChild: child } as unknown as ActivatedRouteSnapshot;
}

interface FakeTransition {
  skipTransition: ReturnType<typeof vi.fn>;
  finished: Promise<void>;
  resolve: () => void;
  reject: () => void;
}

function fakeTransition(): FakeTransition {
  let resolve!: () => void;
  let reject!: () => void;
  const finished = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { skipTransition: vi.fn(), finished, resolve, reject };
}

function run(transition: FakeTransition, from: ActivatedRouteSnapshot, to: ActivatedRouteSnapshot) {
  const info = { transition, from, to } as unknown as ViewTransitionInfo;
  runInInjectionContext(TestBed.inject(EnvironmentInjector), () =>
    onKontiViewTransitionCreated(info),
  );
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('resolveNavigationKind', () => {
  it('omite la transición si solo cambian query params o fragment (mismo path)', () => {
    expect(resolveNavigationKind(['app', 'vehicles'], ['app', 'vehicles'])).toBe('skip');
  });

  it('lista → detalle de la misma sección es forward', () => {
    expect(resolveNavigationKind(['app', 'vehicles'], ['app', 'vehicles', 'v-1'])).toBe('forward');
  });

  it('detalle → lista de la misma sección es back', () => {
    expect(resolveNavigationKind(['app', 'vehicles', 'v-1'], ['app', 'vehicles'])).toBe('back');
  });

  it('cambio de sección o entre hermanos es module', () => {
    expect(resolveNavigationKind(['app', 'vehicles'], ['app', 'customers'])).toBe('module');
    expect(resolveNavigationKind(['app', 'vehicles', 'v-1'], ['app', 'vehicles', 'v-2'])).toBe(
      'module',
    );
    expect(resolveNavigationKind(['auth', 'login'], ['app', 'dashboard'])).toBe('module');
  });
});

describe('snapshotSegments', () => {
  it('recorre la rama primaria y descarta segmentos vacíos', () => {
    expect(snapshotSegments(snapshot(['app'], [], ['vehicles', 'v-1']))).toEqual([
      'app',
      'vehicles',
      'v-1',
    ]);
  });
});

describe('onKontiViewTransitionCreated', () => {
  let doc: Document;
  const list = snapshot(['app'], ['vehicles']);
  const detail = snapshot(['app'], ['vehicles', 'v-1']);

  function mockReducedMotion(matches: boolean): void {
    Object.defineProperty(doc.defaultView!, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockReturnValue({ matches }),
    });
  }

  beforeEach(() => {
    TestBed.configureTestingModule({});
    doc = TestBed.inject(DOCUMENT);
    mockReducedMotion(false);
    doc.body.classList.remove(NAV_DRAWER_OPEN_CLASS);
    doc.documentElement.removeAttribute(KONTI_NAV_ATTRIBUTE);
  });

  it('marca la variante y la retira al terminar', async () => {
    const t = fakeTransition();
    run(t, list, detail);

    expect(t.skipTransition).not.toHaveBeenCalled();
    expect(doc.documentElement.getAttribute(KONTI_NAV_ATTRIBUTE)).toBe('forward');

    t.resolve();
    await flush();
    expect(doc.documentElement.hasAttribute(KONTI_NAV_ATTRIBUTE)).toBe(false);
  });

  it('omite la transición con reduced motion', () => {
    mockReducedMotion(true);
    const t = fakeTransition();
    run(t, list, detail);

    expect(t.skipTransition).toHaveBeenCalledTimes(1);
    expect(doc.documentElement.hasAttribute(KONTI_NAV_ATTRIBUTE)).toBe(false);
  });

  it('omite la transición con el drawer móvil abierto', () => {
    doc.body.classList.add(NAV_DRAWER_OPEN_CLASS);
    const t = fakeTransition();
    run(t, list, detail);

    expect(t.skipTransition).toHaveBeenCalledTimes(1);
  });

  it('omite la transición mientras el drawer se cierra', () => {
    const drawer = doc.createElement('aside');
    drawer.setAttribute('data-konti-drawer', '');
    Object.defineProperty(drawer, 'getAnimations', {
      value: () => [{ playState: 'running' }],
    });
    doc.body.appendChild(drawer);
    const t = fakeTransition();
    run(t, list, detail);
    drawer.remove();

    expect(t.skipTransition).toHaveBeenCalledTimes(1);
  });

  it('omite la transición al filtrar o paginar (mismo path)', () => {
    const t = fakeTransition();
    run(t, list, snapshot(['app'], ['vehicles']));

    expect(t.skipTransition).toHaveBeenCalledTimes(1);
  });

  it('navegación rápida: la transición anterior no borra la marca de la vigente', async () => {
    const first = fakeTransition();
    const second = fakeTransition();
    run(first, list, detail);
    run(second, detail, list);

    first.reject();
    await flush();
    expect(doc.documentElement.getAttribute(KONTI_NAV_ATTRIBUTE)).toBe('back');

    second.resolve();
    await flush();
    expect(doc.documentElement.hasAttribute(KONTI_NAV_ATTRIBUTE)).toBe(false);
  });

  it('jsdom no implementa startViewTransition: el router navega sin animación (fallback)', () => {
    expect('startViewTransition' in doc).toBe(false);
  });
});
