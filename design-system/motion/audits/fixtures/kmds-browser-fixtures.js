/**
 * Fixtures de navegador para la auditoría KMDS (segunda pasada, 2026-12-22).
 *
 * Se pega en la consola de DevTools (o se pasa a `evaluate_script`) en una
 * pestaña con sesión iniciada sobre `ng serve`. No forma parte del bundle.
 *
 * - `installNetworkFixtures()`: intercepta `fetch` y `XMLHttpRequest` en esta
 *   pestaña. Las URL que coinciden con una regla devuelven el fixture y la
 *   petición real nunca sale. Además bloquea (409 simulado) cualquier método
 *   distinto de GET que no tenga regla, para no mutar datos por accidente.
 * - `patchSaleRepository()`: Ventas usa `SaleUnavailableRepository` (sin HTTP),
 *   así que se sustituyen `list` y `getById` en la instancia raíz del
 *   repositorio, obtenida desde el componente montado (`ng.getComponent`).
 *
 * Todo vive en memoria de la pestaña; recargar la página lo deshace.
 */
(() => {
  const NOW = '2026-12-22T10:00:00.000Z';

  /** Registra cada view transition: pseudo-elementos, animación, duración/delay y fill. */
  window.installTransitionLog = () => {
    if (window.__kmdsLogInstalled || !document.startViewTransition) return 'sin cambios';
    const orig = document.startViewTransition.bind(document);
    window.__kmdsLog = [];
    document.startViewTransition = (arg) => {
      const entry = { from: location.pathname };
      window.__kmdsLog.push(entry);
      const t = orig(arg);
      t.ready
        .then(() => {
          entry.to = location.pathname;
          entry.anims = document
            .getAnimations()
            .filter(
              (a) =>
                a.effect?.pseudoElement?.includes('view-transition') &&
                !a.effect.pseudoElement.includes('(root)'),
            )
            .map((a) => {
              const tm = a.effect.getTiming();
              return `${a.effect.pseudoElement.replace('::view-transition-', '')} ${a.animationName} ${tm.duration}/${tm.delay} ${tm.fill}`;
            });
        })
        .catch((e) => (entry.err = String(e)));
      return t;
    };
    window.__kmdsLogInstalled = true;
    return 'ok';
  };

  window.__kmdsNet = { hits: [], blocked: [] };
  window.__kmdsRules = [];

  window.installNetworkFixtures = () => {
    if (window.__kmdsNetInstalled) return 'ya instalado';
    const match = (method, url) => {
      const rule = window.__kmdsRules.find((r) => r.method === method && r.test.test(url));
      if (rule) {
        window.__kmdsNet.hits.push(`${method} ${url}`);
        return { status: 200, body: rule.body(url) };
      }
      if (method !== 'GET') {
        window.__kmdsNet.blocked.push(`${method} ${url}`);
        return {
          status: 409,
          body: { code: 'KMDS_FIXTURE_BLOCKED', message: 'Bloqueado por la auditoría' },
        };
      }
      return null;
    };

    const origFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (
        init?.method ||
        (typeof input === 'string' ? 'GET' : input.method) ||
        'GET'
      ).toUpperCase();
      const hit = match(method, url);
      if (!hit) return origFetch(input, init);
      return new Promise((resolve) =>
        setTimeout(
          () =>
            resolve(
              new Response(JSON.stringify(hit.body), {
                status: hit.status,
                headers: { 'content-type': 'application/json' },
              }),
            ),
          300,
        ),
      );
    };

    const proto = XMLHttpRequest.prototype;
    const origOpen = proto.open;
    const origSend = proto.send;
    proto.open = function (method, url, ...rest) {
      this.__kmds = { method: String(method).toUpperCase(), url: String(url) };
      return origOpen.call(this, method, url, ...rest);
    };
    proto.send = function (body) {
      const hit = this.__kmds && match(this.__kmds.method, this.__kmds.url);
      if (!hit) return origSend.call(this, body);
      const text = JSON.stringify(hit.body);
      const def = (k, v) => Object.defineProperty(this, k, { configurable: true, value: v });
      def('readyState', 4);
      def('status', hit.status);
      def('statusText', hit.status === 200 ? 'OK' : 'Conflict');
      def('responseText', text);
      def('response', text);
      def('responseURL', this.__kmds.url);
      this.getAllResponseHeaders = () => 'content-type: application/json\r\n';
      this.getResponseHeader = (h) =>
        h.toLowerCase() === 'content-type' ? 'application/json' : null;
      setTimeout(() => {
        this.dispatchEvent(new ProgressEvent('readystatechange'));
        this.dispatchEvent(new ProgressEvent('load'));
        this.dispatchEvent(new ProgressEvent('loadend'));
      }, 300);
    };
    window.__kmdsNetInstalled = true;
    return 'ok';
  };

  /** Programaciones de mantenimiento para vehículos reales del negocio (solo lectura). */
  window.useMaintenanceFixture = (businessId, vehicles) => {
    window.__kmdsRules.push({
      method: 'POST',
      test: new RegExp(`/businesses/${businessId}/maintenance-schedules/evaluate`),
      body: () => ({
        data: vehicles.map((v, i) => ({
          id: `kmds-m-${i + 1}`,
          businessId,
          vehicleId: v.id,
          serviceTypeId: 'kmds-st-1',
          serviceTypeCode: 'CAMBIO_ACEITE',
          ruleType: 'WHICHEVER_FIRST',
          nextDueMileage: 20000 + i * 5000,
          nextDueDate: '2027-01-15',
          status: i === 0 ? 'OVERDUE' : 'SCHEDULED',
          createdAt: NOW,
          updatedAt: NOW,
        })),
      }),
    });
    return 'ok';
  };

  const sale = (businessId, n) => ({
    id: `kmds-sale-${n}`,
    businessId,
    saleNumber: `V-KMDS-00${n}`,
    status: 'CONFIRMED',
    paymentStatus: n === 1 ? 'PAID' : 'PENDING',
    customerKind: 'FINAL_CONSUMER',
    customer: { displayName: n === 1 ? 'Consumidor final' : 'Cliente fixture' },
    currencyCode: 'COP',
    currencyScale: 0,
    lines: [
      {
        id: `kmds-line-${n}`,
        productId: 'kmds-prod-1',
        sku: 'KMDS-SKU',
        productName: 'Producto fixture',
        unit: 'und',
        quantityMillis: 1000,
        catalogUnitPriceMinor: 50000,
        unitPriceMinor: 50000,
        priceOverridden: false,
        discountMinor: 0,
        taxableBaseMinor: 50000,
        taxAmountMinor: 0,
        lineTotalMinor: 50000,
        currencyCode: 'COP',
      },
    ],
    grossMinor: 50000,
    discountMinor: 0,
    taxableBaseMinor: 50000,
    taxAmountMinor: 0,
    totalMinor: 50000,
    taxConfigured: false,
    billing: { status: 'NOT_REQUESTED' },
    createdByName: 'Auditoría KMDS',
    createdAt: NOW,
    updatedAt: NOW,
  });

  /**
   * Sustituye `list` / `getById` del repositorio de ventas (instancia raíz).
   * `getByIdDelayMs` simula la latencia del detalle para que se vea el H1 provisional.
   */
  window.patchSaleRepository = (getByIdDelayMs = 400) => {
    const host = document.querySelector('app-sales-page');
    if (!host || !window.ng) return 'falta app-sales-page o ng (modo dev)';
    const page = window.ng.getComponent(host);
    const repo = page.sales;
    const Observable = repo.list('x', {}, {}).constructor;
    const businessId = page.auth.businessId();
    const rows = [sale(businessId, 1), sale(businessId, 2)];
    const emit = (value, delay = 0) =>
      new Observable((sub) => {
        const t = setTimeout(() => {
          sub.next(value);
          sub.complete();
        }, delay);
        return () => clearTimeout(t);
      });
    repo.list = () => emit({ items: rows, total: rows.length, page: 1, pageSize: 25 });
    repo.getById = (_b, id) => {
      const found = rows.find((r) => r.id === id);
      return found
        ? emit(
            {
              sale: found,
              payments: [],
              movements: [],
              activity: [],
              sellerProfile: null,
              paidMinor: 0,
            },
            getByIdDelayMs,
          )
        : new Observable((sub) => sub.error(new Error('Venta no encontrada (fixture)')));
    };
    page.reload();
    return rows.map((r) => r.id);
  };
})();
