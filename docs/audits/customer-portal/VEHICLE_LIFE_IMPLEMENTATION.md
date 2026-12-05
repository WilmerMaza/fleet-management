# Implementación — Hoja de vida digital (Portal cliente)

|                  |                                                    |
| ---------------- | -------------------------------------------------- |
| Fecha            | 2026-12-05                                         |
| Auditoría previa | [`VEHICLE_LIFE_AUDIT.md`](./VEHICLE_LIFE_AUDIT.md) |
| Repos            | `fleet-management` · `back-fleet-management`       |

## 1. Arquitectura implementada

```text
/portal (login placa+doc)
/portal/home (hoja de vida + pestañas)
        │
        ├─ GET /portal/me/vehicle      (+ lastMileage)
        ├─ GET /portal/me/services
        ├─ GET /portal/me/services/:id (detalle + productos snapshot + observations)
        ├─ GET /portal/me/mileage
        ├─ GET /portal/me/maintenance
        └─ GET /portal/me/documents   ({ available: false, data: [] })
```

- Front: `PortalHomePage` compone lecturas vía `PORTAL_REPOSITORY` (`PortalHttpRepository` en runtime; mock para tests).
- Back: módulo greenfield `portal` (use cases + `PrismaPortalLookupRepository` + `PortalAuthGuard`).
- Sin endpoint agregador único; composición en página (mismo patrón auditado).
- Cabina administrativa **no** se rediseñó (salvo tipado menor `ServiceType.price` para desbloquear build).

## 2. Rutas

| Ruta           | Guard                | Componente        |
| -------------- | -------------------- | ----------------- |
| `/portal`      | `portalGuestGuard`   | `PortalLoginPage` |
| `/portal/home` | `portalSessionGuard` | `PortalHomePage`  |

Pestañas (estado local, sin rutas hijas): Resumen · Servicios · Documentos · Kilometraje · Mantenimientos.

Detalle de servicio: panel dentro de la pestaña Servicios (carga `GET …/services/:orderId`).

## 3. Componentes / archivos clave

### Frontend (nuevos o reescritos)

- `features/portal-customer/portal-home.page.{ts,html,scss}` — shell + pestañas + detalle
- `features/portal-customer/constants/portal-life.constants.ts`
- `features/portal-customer/utils/portal-life-summary.ts` (+ spec)
- `data-access/models/portal.model.ts`
- `data-access/repositories/portal.repository.ts`
- `data-access/http/portal-http.repository.ts`
- `data-access/mocks/portal-mock.repository.ts`

Eliminado: `utils/portal-life-timeline.ts` (timeline sintético con km “actual”).

### Backend

- Contrato `docs/api-contracts/13-portal-customer.md` (ambos repos)
- Port + Prisma lookup enriquecidos
- Use cases: detalle servicio, listado km; vehicle con `lastMileage`
- `GET /portal/me/documents` (capacidad honesta)
- `seedPortalDemoOrder` (orden OT-PORTAL-001 + producto + log km + schedule)
- `AuthGuard`: rechazo explícito `typ === 'portal'`

## 4. Contratos y endpoints

Contrato vigente: **13-portal-customer**.

| Endpoint          | Datos reales                                                  |
| ----------------- | ------------------------------------------------------------- |
| `me/vehicle`      | Ficha + `lastMileage` (logs o fallback órdenes COMPLETED)     |
| `me/services`     | Solo `COMPLETED`; nombre primario, empresa, ítems snapshot    |
| `me/services/:id` | Productos snapshot, observations, `evidencesAvailable: false` |
| `me/mileage`      | `vehicle_mileage_logs` o proyección desde órdenes             |
| `me/maintenance`  | Schedules + `serviceTypeName`                                 |
| `me/documents`    | `available: false` (sin Prisma `vehicle_documents`)           |

## 5. Diferencias HTTP / Mock

| Capacidad                   | HTTP + PG                | Mock FE          |
| --------------------------- | ------------------------ | ---------------- |
| Login ABC123 / 1234567890   | Sí (seed)                | Sí               |
| Servicios + productos + obs | Sí (seed demo)           | Sí (datos fijos) |
| Kilometraje histórico       | Sí (log seed)            | Sí               |
| Mantenimientos programados  | Sí                       | Sí               |
| Documentos / evidencias     | `available: false`       | igual            |
| Runtime app                 | `useMocks: false` → HTTP | solo tests       |

## 6. Capacidades completadas

1. Encabezado compacto: empresa, placa (jerarquía principal), marca/línea/año, propietario, marca visual neutra (icono, no foto inventada).
2. Navegación por pestañas (scroll horizontal en móvil).
3. Resumen con indicadores respaldados: total servicios, último servicio, **último kilometraje registrado** (nunca “actual”), próximo mantenimiento.
4. Historial de servicios completados + detalle (productos snapshot, observaciones).
5. Historial de kilometrajes con origen y empresa responsable.
6. Mantenimientos: Próximos vs Realizados (servicios completados).
7. Documentos / evidencias: empty state honesto (sin simular SOAT ni fotos).
8. Términos oficiales (Empresa responsable, Último kilometraje registrado, etc.).
9. Authz: lecturas acotadas al JWT; token portal no abre cabina.

## 7. Brechas pendientes (backend / producto)

| Brecha                              | Motivo                                               |
| ----------------------------------- | ---------------------------------------------------- |
| Evidencias fotográficas             | Sin modelo Prisma / módulo 08                        |
| Documentos SOAT/RTM                 | Sin `vehicle_documents` / módulo 15                  |
| Marca de producto en detalle        | No hay snapshot de marca; no se lee catálogo vigente |
| Notas internas de ítem              | No expuestas (solo `observations` de orden)          |
| Filtros búsqueda/fecha en servicios | No en contrato portal                                |
| Portal flota (14)                   | Fuera de alcance                                     |
| VIN en portal                       | No expuesto (existe en Vehicle)                      |

## 8. Pruebas ejecutadas

| Suite                                          | Resultado                                       | Notas                                             |
| ---------------------------------------------- | ----------------------------------------------- | ------------------------------------------------- |
| BE `src/modules/portal/**`                     | **12 passed**                                   | create session, detail, normalize, mileage labels |
| BE `auth.guard` filtro `typ=portal`            | **1 passed**                                    | rechazo cabina                                    |
| FE `portal-life-summary.spec.ts`               | **3 passed**                                    |                                                   |
| FE `ng build` (Node 22.23.2)                   | **OK**                                          | warning budget SCSS portal 6.24 kB > 4 kB         |
| FE `portal-login.page.spec` vía vitest directo | No ejecutable sin `TestBed` Angular (`ng test`) | Entorno: usar `npm test` / Karma                  |
| BE auth.guard completo (OPERATOR)              | 2 fallos previos en matriz permisos             | No introducidos por portal; documentar aparte     |

## 9. QA demo

Tras `npx prisma db seed` en API:

- Placa `ABC123` · Documento `1234567890`
- Orden `OT-PORTAL-001` COMPLETED con aceite 4 L + observación + log 82.000 km + schedule 92.000 km

## 10. Evidencias de validación UI

Carpeta: `docs/audits/customer-portal/evidence/`

| Archivo                             | Vista                               |
| ----------------------------------- | ----------------------------------- |
| `desktop-resumen-1440.png`          | Resumen (desktop)                   |
| `desktop-servicio-detalle-1440.png` | Detalle de servicio + productos/obs |
| `desktop-documentos-1440.png`       | Documentos (no disponible)          |
| `desktop-kilometraje-1440.png`      | Historial de kilometrajes           |
| `desktop-mantenimientos-1440.png`   | Próximos / Realizados               |
| `mobile-resumen-390.png`            | Resumen móvil (~390 CSS px @2x)     |

**Entorno de captura:** API Nest no pudo conectar a `db.prisma.io` ni Docker local en esta máquina. Las capturas usaron `environment.useMocks = true` + `PortalMockRepository` (datos alineados al seed demo), luego se revirtió a `useMocks: false` (HTTP canónico).

## 11. Principio respetado

No se inventaron documentos, fotos ni “kilometraje actual”. Lo no persistido se declara no disponible.
