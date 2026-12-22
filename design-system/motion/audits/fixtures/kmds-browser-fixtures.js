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
      const blob = hit.body && hit.body.__blob !== undefined ? hit.body : null;
      return new Promise((resolve) =>
        setTimeout(
          () =>
            resolve(
              new Response(
                blob ? new Blob([blob.__blob], { type: blob.type }) : JSON.stringify(hit.body),
                {
                  status: hit.status,
                  headers: { 'content-type': blob ? blob.type : 'application/json' },
                },
              ),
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
      const blob = hit.body && hit.body.__blob !== undefined ? hit.body : null;
      const text = blob ? blob.__blob : JSON.stringify(hit.body);
      const type = blob ? blob.type : 'application/json';
      const def = (k, v) => Object.defineProperty(this, k, { configurable: true, value: v });
      def('readyState', 4);
      def('status', hit.status);
      def('statusText', hit.status === 200 ? 'OK' : 'Conflict');
      def('responseText', text);
      def('response', this.responseType === 'blob' ? new Blob([text], { type }) : text);
      def('responseURL', this.__kmds.url);
      this.getAllResponseHeaders = () => `content-type: ${type}\r\n`;
      this.getResponseHeader = (h) => (h.toLowerCase() === 'content-type' ? type : null);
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

  /**
   * Escritorio de visitas (`/app/loyalty/desk`) en memoria. Documentos:
   * KMDS1001 una tarjeta (3/5) · KMDS1002 dos tarjetas · KMDS1003 sin tarjeta activa ·
   * KMDS1004 no encontrado · KMDS1005 documento en dos clientes (nombres largos) ·
   * KMDS1006 una tarjeta a una visita de la recompensa.
   * Registrar, deshacer, emitir pase y QR responden aquí; nada sale al API.
   */
  window.useLoyaltyDeskFixture = (businessId) => {
    const root = `/businesses/${businessId}/loyalty`;
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const base = esc(root);
    const customer = (n, name, doc) => ({
      id: `kmds-cust-${n}`,
      type: 'PERSON',
      displayName: name,
      documentType: 'CC',
      documentNumber: doc,
      nit: null,
    });
    const card = (
      id,
      customerId,
      programName,
      visitsInCycle,
      visitsRequired,
      status = 'ACTIVE',
    ) => ({
      id,
      businessId,
      enrollmentId: `${id}-enr`,
      programId: `${id}-prog`,
      customerId,
      status: 'ACTIVE',
      currentCycle: 1,
      visitsInCycle,
      totalVisits: visitsInCycle,
      visitsRequired,
      visitsNeeded: visitsRequired - visitsInCycle,
      lastVisitAt: null,
      programName,
      programStatus: status,
      repeatable: true,
    });
    const c1 = customer(1, 'Cliente KMDS', 'KMDS1001');
    const c2 = customer(2, 'Cliente dos tarjetas', 'KMDS1002');
    const c3 = customer(3, 'Cliente sin tarjeta', 'KMDS1003');
    const c5a = customer(5, 'María Fernanda de los Ángeles Rodríguez Villalobos', 'KMDS1005');
    const c5b = customer(6, 'Distribuidora Automotriz del Caribe y los Llanos S.A.S.', 'KMDS1005');
    const c6 = customer(7, 'Cliente casi premio', 'KMDS1006');
    const cards = new Map(
      [
        card('kmds-card-1', c1.id, 'Lavado 5 = 1 gratis', 3, 5),
        card('kmds-card-2a', c2.id, 'Lavado 5 = 1 gratis', 1, 5),
        card(
          'kmds-card-2b',
          c2.id,
          'Cambio de aceite: la sexta visita con filtro de cortesía',
          4,
          6,
        ),
        card('kmds-card-3', c3.id, 'Programa pausado', 2, 5, 'PAUSED'),
        card('kmds-card-5a', c5a.id, 'Lavado 5 = 1 gratis', 2, 5),
        card('kmds-card-5b', c5b.id, 'Lavado 5 = 1 gratis', 0, 5),
        card('kmds-card-6', c6.id, 'Lavado 5 = 1 gratis', 4, 5),
      ].map((c) => [c.id, c]),
    );
    const lookups = {
      KMDS1001: [{ customer: c1, cards: ['kmds-card-1'] }],
      KMDS1002: [{ customer: c2, cards: ['kmds-card-2a', 'kmds-card-2b'] }],
      KMDS1003: [{ customer: c3, cards: ['kmds-card-3'] }],
      KMDS1004: [],
      KMDS1005: [
        { customer: c5a, cards: ['kmds-card-5a'] },
        { customer: c5b, cards: ['kmds-card-5b'] },
      ],
      KMDS1006: [{ customer: c6, cards: ['kmds-card-6'] }],
    };
    const visit = (cardId, n, status = 'ACTIVE') => ({
      id: `kmds-visit-${cardId}-${n}`,
      businessId,
      cardId,
      cycle: 1,
      visitNumber: n,
      status,
      occurredAt: NOW,
      recordedByUserId: 'kmds',
      source: 'CABIN',
      idempotencyKey: 'kmds',
    });
    const qrSvg = (label) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29" width="280" height="280"><rect width="29" height="29" fill="#fff"/><rect x="2" y="2" width="7" height="7"/><rect x="20" y="2" width="7" height="7"/><rect x="2" y="20" width="7" height="7"/><text x="14.5" y="16" font-size="3" text-anchor="middle">${label}</text></svg>`;

    window.__kmdsRules.push(
      {
        method: 'GET',
        test: new RegExp(`${base}/cards\\?document=`),
        body: (url) => {
          const doc = new URL(url, location.origin).searchParams.get('document');
          const rows = lookups[doc];
          if (!rows) return { data: [] };
          return {
            data: rows.map((r) => ({
              customer: r.customer,
              cards: r.cards.map((id) => cards.get(id)),
            })),
          };
        },
      },
      {
        method: 'POST',
        test: new RegExp(`${base}/cards/[^/]+/visits$`),
        body: (url) => {
          const id = url.match(/cards\/([^/]+)\/visits$/)[1];
          const c = cards.get(id);
          const reached = c.visitsInCycle + 1 >= c.visitsRequired;
          const next = {
            ...c,
            visitsInCycle: reached ? c.visitsRequired : c.visitsInCycle + 1,
            totalVisits: c.totalVisits + 1,
            visitsNeeded: reached ? 0 : c.visitsNeeded - 1,
            lastVisitAt: new Date().toISOString(),
          };
          cards.set(id, next);
          return {
            visit: visit(id, next.totalVisits),
            card: next,
            reward: reached
              ? {
                  id: `kmds-reward-${id}`,
                  businessId,
                  cardId: id,
                  cycle: 1,
                  status: 'AVAILABLE',
                  title: 'Lavado gratis',
                  description: null,
                  issuedAt: NOW,
                  redeemedAt: null,
                }
              : null,
            replayed: false,
          };
        },
      },
      {
        method: 'POST',
        test: new RegExp(`${base}/visits/[^/]+/void$`),
        body: (url) => {
          const id = url.match(/visits\/kmds-visit-(.+)-\d+\/void$/)[1];
          const c = cards.get(id);
          const prev = {
            ...c,
            visitsInCycle: Math.max(0, c.visitsInCycle - 1),
            totalVisits: Math.max(0, c.totalVisits - 1),
            visitsNeeded: c.visitsNeeded + 1,
          };
          cards.set(id, prev);
          return { visit: visit(id, c.totalVisits, 'VOIDED'), card: prev };
        },
      },
      {
        method: 'GET',
        test: new RegExp(`${base}/wallet/status`),
        body: () => ({ apple: true, google: true }),
      },
      {
        method: 'POST',
        test: new RegExp(`${base}/cards/[^/]+/wallet/(apple|google)$`),
        body: (url) => {
          const [, cardId, path] = url.match(/cards\/([^/]+)\/wallet\/(apple|google)$/);
          return {
            id: `kmds-pass-${path}`,
            businessId,
            cardId,
            provider: path.toUpperCase(),
            serialNumber: `KMDS-${path}`,
            installUrl: `https://example.invalid/kmds/${path}`,
            syncStatus: 'SYNCED',
            syncError: null,
            passVersion: 1,
            lastSyncedAt: NOW,
            revokedAt: null,
          };
        },
      },
      {
        method: 'GET',
        test: new RegExp(`${base}/wallet-passes/[^/?]+/add-to-wallet-qr`),
        body: (url) => ({
          __blob: qrSvg(/apple/.test(url) ? 'APPLE' : 'GOOGLE'),
          type: 'image/svg+xml',
        }),
      },
    );
    return Object.keys(lookups);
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
