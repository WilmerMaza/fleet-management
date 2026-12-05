# Auditoría — Hoja de vida digital (Portal cliente)

|          |                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------- |
| Fecha    | 2026-12-05                                                                                           |
| Tipo     | Solo auditoría (sin cambios de código, migraciones ni contratos)                                     |
| Repos    | `fleet-management` · `back-fleet-management`                                                         |
| Criterio | Capacidades **demostradas en código/persistencia**, no en diseños ni mocks como evidencia de backend |

**Veredicto:** la hoja de vida integral del propietario **no está completa**. Existe un portal read-only funcional (placa + documento) que muestra identificación básica, kilometraje actual, órdenes `COMPLETED` (código/nombre de servicio) y programaciones de mantenimiento. Faltan productos, cantidades, evidencias, documentos, historial real de km, observaciones, responsables y detalle por servicio. No declarar trazabilidad integral hasta cerrar esas brechas.

---

## 1. Resumen ejecutivo

### Qué funciona (E2E HTTP, con datos reales)

- Bootstrap de sesión portal: `POST /api/v1/portal/session` y `…/select` (placa + cédula/NIT).
- JWT `typ=portal` con scope `businessId` + `customerId` + `vehicleId`.
- Lecturas: `GET /portal/me/vehicle|services|maintenance`.
- UI: `/portal` (login) → `/portal/home` (hoja de vida compuesta en front).
- Autorización de lecturas acotada al vehículo del token (revalidación `customerId`).

### Qué está incompleto / parcial

- Historial de servicios **sin** productos, observaciones, responsables ni detalle navegable.
- “Kilometraje” en timeline = evento sintético con `Date.now()`, no `VehicleMileageLog`.
- Cabina `GET …/vehicles/:id/life-history` solo agrega logs de km (no órdenes/evidencias/docs).
- Seed demo del portal: `main()` llama `seedPortalDemoOrder` pero **la función no existe** → seed falla; sin órdenes `COMPLETED` de demo.

### Qué no existe (persistencia / HTTP)

- Modelo Prisma `Attachment` / endpoints 08.
- Modelo Prisma `VehicleDocument` / endpoints 15.
- Endpoint portal consolidado tipo `life-history`.
- Portal flota (contrato 14) — stub UI en cabina.
- Exposición portal de VIN, productos, evidencias, documentos.

### Clasificación rápida del objetivo “hoja de vida integral”

| Capacidad deseada                                  | Estado                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Identificación vehículo (placa, marca, línea, año) | **IMPLEMENTADO** (portal)                                                             |
| VIN                                                | **NO_EXISTE** en portal (sí en Prisma `Vehicle.vin`)                                  |
| Propietario (enmascarado) + taller                 | **IMPLEMENTADO**                                                                      |
| Kilometraje actual                                 | **IMPLEMENTADO**                                                                      |
| Historial de kilometrajes                          | **PARCIAL** (BD + cabina life-history; portal no)                                     |
| Órdenes completadas + ítems servicio               | **IMPLEMENTADO** (lista; sin detalle)                                                 |
| Productos y cantidades                             | **NO_EXISTE** en portal (**PARCIAL** en BD/cabina)                                    |
| Observaciones / recomendaciones                    | **NO_EXISTE** en portal (campo `observations` en orden; no “recomendaciones” tipadas) |
| Fotografías / evidencias                           | **SOLO_DOCUMENTADO** (+ stub FE `AttachmentUnavailableRepository`)                    |
| Documentos vehículo (SOAT/RTM)                     | **SOLO_DOCUMENTADO** (+ stub `/app/documents`)                                        |
| Próximos mantenimientos                            | **IMPLEMENTADO** (schedules)                                                          |
| Historial mantenimientos ejecutados                | **PARCIAL** (vía órdenes `COMPLETED`; schedule `DONE` no separado)                    |
| Responsables del servicio                          | **NO_EXISTE** en portal (IDs en `ServiceOrder`; no proyectados)                       |

---

## 2. Arquitectura actual

```text
Cliente (navegador)
  /portal          PortalLoginPage
  /portal/home     PortalHomePage  ──forkJoin──► PortalHttpRepository
                         │
                         ▼
              Nest PortalModule (greenfield)
         session ──► Create/Select + IssuePortalToken
         me/*    ──► PortalAuthGuard + use cases
                         │
                         ▼
              PrismaPortalLookupRepository
         Vehicle + Customer + ServiceOrder(COMPLETED)+Items
         + MaintenanceSchedule
```

- **No** hay endpoint único de hoja de vida para el portal: el front **compone** tres lecturas (`portal-home.page.ts`).
- Cabina (`/app/vehicles/:id`) usa otra pantalla (`vehicle-life.page.ts`) + `VEHICLE_REPOSITORY.getLifeHistory` (Auth cabina, no portal).
- Multitenancy: tenant = `Business`. El portal fija `businessId` en el JWT; no usa `X-Business-Id`.
- `environment.useMocks: false` → portal siempre HTTP (`provide-data-access.ts` → `PortalHttpRepository`). Mock solo para tests unitarios.

---

## 3. Rutas y componentes (frontend)

### 3.1 Portal cliente (superficie auditada)

| Ruta           | Guard                | Componente        | Archivos                                                    |
| -------------- | -------------------- | ----------------- | ----------------------------------------------------------- |
| `/portal`      | `portalGuestGuard`   | `PortalLoginPage` | `features/portal-customer/portal-login.page.{ts,html,scss}` |
| `/portal/home` | `portalSessionGuard` | `PortalHomePage`  | `features/portal-customer/portal-home.page.{ts,html,scss}`  |

Registro: `src/app/app.routes.ts` (paths `portal`, `portal/home`).

**Redirect legado:** `app/portal-customer` → `/portal`.

### 3.2 Soporte portal

| Pieza                             | Ruta                                                                    |
| --------------------------------- | ----------------------------------------------------------------------- |
| Sesión (token en memoria/storage) | `core/portal/portal-session.service.ts`                                 |
| Guards                            | `core/guards/portal-session.guard.ts`                                   |
| Modelos                           | `data-access/models/portal.model.ts`                                    |
| Abstract repo                     | `data-access/repositories/portal.repository.ts`                         |
| HTTP                              | `data-access/http/portal-http.repository.ts`                            |
| Mock (tests)                      | `data-access/mocks/portal-mock.repository.ts`                           |
| Token DI                          | `PORTAL_REPOSITORY` en `data-access/tokens/repositories.tokens.ts`      |
| Timeline (composición UI)         | `features/portal-customer/utils/portal-life-timeline.ts`                |
| Copy / labels                     | `features/portal-customer/constants/portal-life.constants.ts`           |
| Interceptor                       | `api-auth.interceptor.ts` **omite** `/portal/` (Bearer lo pone el repo) |

### 3.3 Estados UI

- Carga: `fleet-skeleton` (`loading`).
- Error: mensaje + link a `/portal`; logout si mensaje de sesión inválida.
- Vacío: copy en `PORTAL_LIFE_EMPTY` (timeline / filtrado / mantenimientos).

### 3.4 Fuera del portal (referencia cabina)

| Ruta                | Rol                     | Nota                                                                             |
| ------------------- | ----------------------- | -------------------------------------------------------------------------------- |
| `/app/vehicles/:id` | Hoja de vida **taller** | `vehicle-life.page.ts`; evidencias vía `ATTACHMENT_REPOSITORY` (hoy unavailable) |
| `/app/documents`    | Stub                    | `documents-stub.page.ts` + contrato 15                                           |
| `/app/portal-fleet` | Stub                    | contrato 14; no es el portal particular                                          |

---

## 4. Modelos y relaciones (Prisma / dominio)

Evidencia: `back-fleet-management/prisma/schema.prisma`.

### Persistidos y relevantes

| Modelo                     | Relación clave                                             | Uso portal                                            |
| -------------------------- | ---------------------------------------------------------- | ----------------------------------------------------- |
| `Customer`                 | `businessId`; `documentNumber` / `nit`                     | Lookup sesión + mask nombre                           |
| `Vehicle`                  | `customerId`, opcional `fleetId`, `vin?`, `currentMileage` | Ficha me/vehicle (sin VIN)                            |
| `VehicleMileageLog`        | `vehicleId`, `source`, `mileage`                           | **No** expuesto en portal                             |
| `ServiceOrder`             | status, mileage, observations, closedAt, actores user ids  | Solo `COMPLETED` + campos reducidos                   |
| `ServiceOrderItem`         | snapshots `serviceTypeCode/Name`                           | Sí (código/nombre)                                    |
| `ServiceOrderProductUsage` | snapshots producto + qty                                   | **No** en portal                                      |
| `MaintenanceSchedule`      | por `(vehicleId, serviceTypeCode)`                         | Sí (listado me/maintenance)                           |
| `Fleet` / `FleetVehicle`   | vehículo de flota sigue ligado a `Customer`                | Acceso portal si placa+doc del **customer** coinciden |

### No existen en Prisma

- `Attachment` / `attachments`
- `VehicleDocument` / `vehicle_documents`

Inferencia documentada en contratos 08 y 15; **no** confundir con implementación.

---

## 5. Endpoints y contratos

### 5.1 Portal (contrato `docs/api-contracts/13-portal-customer.md`)

| Método | Endpoint                        | Use case / controller                                    | Permisos                                     |
| ------ | ------------------------------- | -------------------------------------------------------- | -------------------------------------------- |
| `POST` | `/api/v1/portal/session`        | `CreatePortalSessionUseCase` · `PortalSessionController` | Público + rate limit IP (`portalIpMax`)      |
| `POST` | `/api/v1/portal/session/select` | `SelectPortalSessionUseCase`                             | Público + rate limit; revalida placa+doc+ids |
| `GET`  | `/api/v1/portal/me/vehicle`     | `GetPortalVehicleUseCase` · `PortalMeController`         | `PortalAuthGuard`                            |
| `GET`  | `/api/v1/portal/me/services`    | `ListPortalServicesUseCase`                              | idem                                         |
| `GET`  | `/api/v1/portal/me/maintenance` | `ListPortalMaintenanceUseCase`                           | idem                                         |

Payload servicios (código real `PrismaPortalLookupRepository.listCompletedServices`):

- `id`, `orderNumber`, `closedAt`, `mileage`, `items[{ serviceTypeCode, serviceTypeName }]`
- Filtro: `status: 'COMPLETED'` únicamente.
- **No** incluye: product usages, observations, notes de ítem, actores, adjuntos.

### 5.2 Cabina relacionada (no portal)

| Endpoint                          | Estado real                                                      |
| --------------------------------- | ---------------------------------------------------------------- |
| `GET …/vehicles/:id/life-history` | **PARCIAL**: solo ítems tipo `MILEAGE` (`GetLifeHistoryUseCase`) |
| `GET …/vehicles/:id/mileage-logs` | Implementado en módulo vehicles                                  |
| Service orders CRUD + complete    | Módulo `service-orders` (cabina `AuthGuard`)                     |
| Maintenance schedules             | Módulo `maintenance`                                             |
| Attachments 08                    | **Pendiente** (`docs/INDEX.md`)                                  |
| Documents 15                      | **Stub contrato**                                                |

### 5.3 ¿Endpoint consolidado portal?

**No.** Front compone con `forkJoin` en `PortalHomePage.ngOnInit`.

---

## 6. Matriz de trazabilidad

Leyenda estado: IMPLEMENTADO · PARCIAL · SOLO_MOCK · SOLO_DOCUMENTADO · NO_EXISTE · REQUIERE_VALIDACION

| Información                                       | Modelo                            | Backend                        | Endpoint                     | Frontend                          | Portal cliente   | Estado                 |
| ------------------------------------------------- | --------------------------------- | ------------------------------ | ---------------------------- | --------------------------------- | ---------------- | ---------------------- |
| Identificación (placa, marca, línea, modelo, año) | `Vehicle`                         | Prisma + portal lookup         | `GET /portal/me/vehicle`     | `PortalVehicleView` + aside       | Sí               | **IMPLEMENTADO**       |
| VIN                                               | `Vehicle.vin`                     | Persistido                     | — portal                     | —                                 | No               | **NO_EXISTE** (portal) |
| Propietario                                       | `Customer`                        | mask `maskCustomerDisplayName` | me/vehicle                   | `customerDisplayName`             | Sí (parcial PII) | **IMPLEMENTADO**       |
| Taller                                            | `Business.name`                   | lookup                         | me/vehicle + session         | `businessName`                    | Sí               | **IMPLEMENTADO**       |
| Kilometraje actual                                | `Vehicle.currentMileage`          | sí                             | me/vehicle                   | KPI                               | Sí               | **IMPLEMENTADO**       |
| Historial de km                                   | `VehicleMileageLog`               | sí (cabina)                    | mileage-logs / life-history  | cabina                            | No (evento fake) | **PARCIAL**            |
| Órdenes completadas                               | `ServiceOrder`                    | list COMPLETED                 | me/services                  | timeline SERVICE                  | Lista            | **IMPLEMENTADO**       |
| Servicios ejecutados (nombre)                     | `ServiceOrderItem` snapshots      | include items                  | me/services                  | título timeline                   | Sí               | **IMPLEMENTADO**       |
| Productos consumidos                              | `ServiceOrderProductUsage`        | persistido; cabina             | — portal                     | —                                 | No               | **NO_EXISTE** (portal) |
| Cantidades                                        | usage.quantity / quantityConsumed | persistido                     | — portal                     | —                                 | No               | **NO_EXISTE** (portal) |
| Observaciones                                     | `ServiceOrder.observations`       | persistido                     | — portal                     | —                                 | No               | **NO_EXISTE** (portal) |
| Recomendaciones tipadas                           | —                                 | —                              | —                            | —                                 | No               | **NO_EXISTE**          |
| Fotografías / evidencias                          | contrato Attachment               | sin Prisma                     | 08 pendiente                 | `AttachmentUnavailableRepository` | No               | **SOLO_DOCUMENTADO**   |
| Archivos adjuntos                                 | idem                              | idem                           | idem                         | idem                              | No               | **SOLO_DOCUMENTADO**   |
| Documentos vehículo                               | contrato VehicleDocument          | sin Prisma                     | 15 stub                      | stub page + model TS              | No               | **SOLO_DOCUMENTADO**   |
| Próximos mantenimientos                           | `MaintenanceSchedule`             | list                           | me/maintenance               | aside + KPI                       | Sí               | **IMPLEMENTADO**       |
| Historial mantenimientos                          | orders COMPLETED + schedules      | parcial                        | me/services + me/maintenance | mezclado en timeline              | Parcial          | **PARCIAL**            |
| Responsables (operador/técnico)                   | `ServiceOrder.*UserId`            | persistido                     | — portal                     | —                                 | No               | **NO_EXISTE** (portal) |
| Detalle de una orden                              | ServiceOrder get                  | cabina                         | — portal                     | sin ruta detalle                  | No               | **NO_EXISTE**          |
| Portal flota multi-vehículo                       | contrato 14                       | —                              | —                            | stub                              | No               | **SOLO_DOCUMENTADO**   |

---

## 7. Auditoría de evidencias

| Pregunta                                 | Hallazgo                                              | Evidencia                                                     |
| ---------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------- |
| ¿Hay modelo Attachment en PG?            | No                                                    | `schema.prisma` sin `Attachment`                              |
| ¿Hay módulo Nest attachments?            | No                                                    | `docs/INDEX.md` → Evidencias **Pendiente**                    |
| ¿Contrato?                               | Sí                                                    | `08-attachments.md` (upload-url firmada, metadata)            |
| ¿Front repository?                       | Abstract + **Unavailable**                            | `AttachmentUnavailableRepository` en `provide-data-access.ts` |
| ¿Mock de adjuntos activo en prod?        | No (`useMocks: false`)                                | environment                                                   |
| ¿Portal consume evidencias?              | No                                                    | Contrato 13 “fuera de alcance”; UI sin sección                |
| ¿Cabina life history muestra evidencias? | Contrato sí; HTTP life-history **no** agrega EVIDENCE | `GetLifeHistoryUseCase` solo MILEAGE                          |
| ¿Cliente puede ver fotos del taller?     | **No** con el sistema actual                          | Sin storage ni endpoint portal                                |

**Estado agregado evidencias:** **SOLO_DOCUMENTADO** (contrato + modelo TS front) / **NO_EXISTE** en runtime HTTP+PG.

---

## 8. Auditoría documental

| Pregunta                           | Hallazgo                                                    |
| ---------------------------------- | ----------------------------------------------------------- |
| Prisma `VehicleDocument`           | **No**                                                      |
| Endpoints 15                       | Solo documentados (`15-documents.md`)                       |
| UI cabina                          | Stub `documents-stub.page.ts`                               |
| Modelo TS front                    | `document.model.ts` (`SOAT                                  | TECNOMECANICA | …`) |
| Portal                             | Contrato 13 excluye documents                               |
| Distinción docs taller vs vehículo | No implementada; docs comerciales Lote 5A ≠ VehicleDocument |

**Estado:** **SOLO_DOCUMENTADO**.

---

## 9. Auditoría de mantenimientos

| Aspecto                       | Estado                                      | Evidencia                                                            |
| ----------------------------- | ------------------------------------------- | -------------------------------------------------------------------- |
| Programaciones persistidas    | Sí                                          | `MaintenanceSchedule`                                                |
| Origen al completar orden     | Sí (diseño + módulo maintenance / complete) | contratos 06/11                                                      |
| Portal lista schedules        | Sí                                          | `listMaintenance`                                                    |
| UI próximos (km/fecha/estado) | Sí                                          | aside + `nextMaintenanceHint`                                        |
| Ejecutado vs recomendado      | Parcial                                     | Ejecutado ≈ órdenes COMPLETED; schedule no es historial de ejecución |
| Alertas / notificaciones      | No en portal                                | 12-notifications stub                                                |
| Reglas everyKm / everyMonths  | Expuestas en portal                         | fila maintenance                                                     |

**Estado portal mantenimientos:** **IMPLEMENTADO** para “próximos”; **PARCIAL** para “historial de mantenimientos anteriores” (solo vía servicios completados, sin vínculo explícito schedule↔historial).

---

## 10. Seguridad y privacidad

### Controles comprobados

| Control                           | Evidencia                                           | Nota                                                                   |
| --------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------- |
| Lookup genérico 0 matches         | `CreatePortalSessionUseCase` → `portalLookupFailed` | Mitiga enumeración                                                     |
| Select revalida placa+doc+vehicle | `SelectPortalSessionUseCase`                        | Evita elegir `vehicleId` ajeno sin doc                                 |
| me/* acotado a claims             | use cases verifican `customerId` del vehículo       | IDOR por `vehicleId` en URL **no aplica** (no hay param; sale del JWT) |
| Rate limit session                | `AuthRateLimiter` + `portalIpMax`                   | Config `auth-rate-limit.config.ts`                                     |
| Nombre enmascarado                | `maskCustomerDisplayName`                           | Persona: “Juan P.”; empresa truncada                                   |
| Token portal ≠ cabina (diseño)    | `typ: 'portal'`; `PortalAuthGuard` exige typ        | Cabina usa `AuthGuard` distinto                                        |

### Riesgos / huecos

| Severidad | Hallazgo                                                                                                                                                                              | Tipo                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| P1        | `AuthGuard` de cabina **no** rechaza explícitamente `typ === 'portal'`; rechaza por falta de claims de sesión cabina (`activeBusinessId` / resolveContext). Protección **indirecta**. | Evidencia código · **REQUIERE_VALIDACION** test de rechazo explícito |
| P1        | Seed `seedPortalDemoOrder` **inexistente** pero invocado → `prisma/seed.ts` rompe; demo portal sin historial real tras seed limpio                                                    | Integridad QA                                                        |
| P2        | Un vehículo de flota empresarial es accesible si el consultante conoce placa + NIT/doc del **Customer** dueño (by design del contrato 13; no es portal-flota con rol)                 | Privacidad / modelo de amenaza                                       |
| P2        | Token portal 1 vehículo: no hay cambio de vehículo sin nuevo login; OK. Multi-match solo en bootstrap.                                                                                | —                                                                    |
| P2        | Sin evidencias/docs: riesgo de URLs firmadas **N/A** hoy                                                                                                                              | —                                                                    |
| P3        | Timeline inventa fecha “ahora” para km actual → puede confundir auditoría temporal                                                                                                    | UX/datos                                                             |

**Manipulación de `vehicleId`:** en `/portal/home` no hay id en ruta. Cambiar claims del JWT requiere firma; sin secreto no hay escalada trivial. Select exige coherencia placa+documento.

**Datos taller no expuestos en portal:** precios, stock, actores internos, product SKUs — correctos por omisión del contrato 13 (también es brecha funcional de “hoja de vida”).

---

## 11. Diferencias Mock / HTTP / PostgreSQL

| Dato / función            | Mock FE (`PortalMockRepository`) | HTTP Nest + PG                         | Notas                                                           |
| ------------------------- | -------------------------------- | -------------------------------------- | --------------------------------------------------------------- |
| Login ABC123 + 1234567890 | Sí (token fijo)                  | Sí si Customer/Vehicle seed OK         | Seed vehículo+cliente **sí** existen                            |
| Orden completada demo     | Sí (`OT-PORTAL-001`)             | **No garantizado**                     | `seedPortalDemoOrder` **faltante** → seed falla o no crea orden |
| Maintenance demo          | Sí (SCHEDULED 92000 km)          | Solo si hay filas reales post-complete |                                                                 |
| Productos en portal       | No en mock tampoco               | No                                     | Coherente                                                       |
| Evidencias                | N/A portal                       | N/A                                    |                                                                 |
| `useMocks`                | false en env                     | —                                      | Runtime = HTTP                                                  |
| life-history cabina       | (mock vehicles si se usara)      | Solo MILEAGE                           | Contrato promete más                                            |

**Qué se puede mostrar hoy sin inventar datos (HTTP + PG sano):**

1. Ficha vehículo + taller + dueño enmascarado + km actual (si el vehículo existe).
2. Órdenes `COMPLETED` con nombres de servicio y km de cierre (si hay órdenes).
3. Schedules de mantenimiento (si existen).

**No mostrar sin desarrollo:** fotos, PDFs/SOAT, productos/cantidades, observaciones, VIN, log histórico de km, responsables.

---

## 12. Hallazgos UX/UI (pantalla `/portal/home`)

Evaluación sobre implementación actual (`portal-home.page.html` + timeline). **No** es propuesta de diseño final.

| ID    | Severidad | Tipo             | Hallazgo                                                                                                            |
| ----- | --------- | ---------------- | ------------------------------------------------------------------------------------------------------------------- |
| UX-01 | P1        | Problema         | Historial **no** permite abrir detalle de servicio (productos, evidencias, notas)                                   |
| UX-02 | P1        | Problema         | Ausencia total de secciones Documentos / Evidencias → expectativa de “hoja de vida” incompleta                      |
| UX-03 | P2        | Problema         | Evento MILEAGE usa timestamp actual → cronología engañosa                                                           |
| UX-04 | P2        | Problema         | Códigos de mantenimiento (`CAMBIO_ACEITE`) poco amigables vs nombre de catálogo                                     |
| UX-05 | P2        | Oportunidad      | KPI “Servicios” cuenta órdenes, no tipos de servicio; puede confundir                                               |
| UX-06 | P2        | Oportunidad      | Mezcla en un solo timeline de “próximo mantenimiento” (futuro) con servicios pasados sin separación semántica clara |
| UX-07 | P3        | Oportunidad      | Filtros por tipo solo aparecen si hay ≥2 tipos                                                                      |
| UX-08 | P3        | OK parcial       | Skeleton / error / vacío presentes; responsive layout hero+aside razonable                                          |
| UX-09 | P3        | Oportunidad      | Sin estados vencidos de documentos (no hay datos)                                                                   |
| UX-10 | P2        | Problema (datos) | Tras seed roto, usuario demo ve ficha “vacía” de historial → percepción de producto roto                            |

Jerarquía visual actual: marca KONTI → placa hero → KPIs → historial + aside identificación/mantenimientos. Adecuada para MVP limitado; insuficiente para propietario que espera trazabilidad completa.

---

## 13. Brechas funcionales (priorizadas)

1. **Evidencias:** Prisma + storage + authz lectura portal (08 + proyección portal).
2. **Documentos vehículo:** Prisma + CRUD + vencimientos + lectura portal (15).
3. **Productos/cantidades en me/services** (o detalle `GET /portal/me/services/:id`) desde `ServiceOrderProductUsage` snapshots.
4. **Observaciones** (y política de qué notas son visibles al cliente).
5. **Historial de kilometraje** real (`VehicleMileageLog`) en portal.
6. **Detalle de servicio** navegable (hoy solo fila de timeline).
7. **Reparar seed** `seedPortalDemoOrder` (QA).
8. **life-history cabina** alineado al contrato (órdenes, etc.) — no bloquea portal pero afecta consistencia de producto.
9. **VIN** (decisión producto: ¿visible al dueño?).
10. **Portal flota (14)** si el alcance incluye administradores empresariales.

---

## 14. Recomendaciones priorizadas

| Prioridad | Acción                                                                                         | Dependencia           |
| --------- | ---------------------------------------------------------------------------------------------- | --------------------- |
| P0        | Arreglar seed portal (función faltante) para no romper `prisma db seed`                        | Backend seed          |
| P0        | Tests explícitos: token `typ=portal` rechazado en rutas `AuthGuard` cabina                     | Backend auth          |
| P1        | Extender contrato 13 + `listCompletedServices` con productos (snapshots) y observations opt-in | BE + FE timeline      |
| P1        | Implementar attachments (08) antes de prometer fotos en portal                                 | BE storage + permisos |
| P1        | Implementar vehicle_documents (15) antes de SOAT/RTM en portal                                 | BE + jobs vencimiento |
| P2        | Endpoint detalle servicio portal o expandir payload                                            | BE + FE               |
| P2        | Exponer mileage logs en portal (o consolidar `GET /portal/me/life`)                            | BE + FE               |
| P2        | Separar UI “Historial” vs “Próximos” (sin rediseño total aún)                                  | FE                    |
| P3        | Portal flota 14                                                                                | Producto              |

**Alcance sugerido para rediseño visual (sin mentir al usuario):**

- **Fase A (hoy):** ficha + km actual + servicios completados (nombre) + próximos mantenimientos — con empty states honestos.
- **Fase B:** detalle de orden + productos + observaciones.
- **Fase C:** evidencias y documentos (requiere backend nuevo).

---

## 15. Dependencias para el rediseño

### Backend

- Módulo portal estable (ya).
- Extensión proyección servicios (usages, observations).
- Módulo attachments + política “visible en portal”.
- Módulo documents + status VALID/EXPIRING/EXPIRED.
- Seed demo coherente.
- (Opcional) `GET /portal/me/life` consolidado para menos round-trips.

### Frontend

- Evolución `PortalCompletedService` + UI detalle.
- Componentes evidencias/documentos **después** de HTTP real (no mock como verdad).
- Corregir evento MILEAGE sintético cuando existan logs.
- Mantener composición o migrar a endpoint único.

### Producto / legal

- Qué PII mostrar (nombre completo vs mask).
- Si flotas empresariales usan 13 (NIT) o 14 (cuenta).
- Conservación y retención de evidencias visibles al cliente.

---

## 16. Pruebas existentes (portal)

| Test                                     | Repo  |
| ---------------------------------------- | ----- |
| `create-portal-session.use-case.spec.ts` | back  |
| `normalize-portal-lookup.spec.ts`        | back  |
| `portal-login.page.spec.ts`              | front |
| `portal-life-timeline.spec.ts`           | front |

No se auditó cobertura E2E browser en esta pasada (**REQUIERE_VALIDACION** smoke session→services con DB seedada).

---

## 17. Referencias de código (índice rápido)

**Front**

- `src/app/features/portal-customer/portal-home.page.ts`
- `src/app/data-access/http/portal-http.repository.ts`
- `src/app/data-access/mocks/portal-mock.repository.ts`
- `docs/api-contracts/13-portal-customer.md`

**Back**

- `src/modules/portal/**`
- `prisma/schema.prisma` (`Vehicle`, `ServiceOrder*`, `MaintenanceSchedule`)
- `prisma/seed.ts` (línea `seedPortalDemoOrder` sin definición)
- `src/modules/vehicles/application/get-life-history.use-case.ts`

**Contratos stub**

- `08-attachments.md`, `15-documents.md`, `14-portal-fleet.md`

---

## 18. Informe final (checklist del pedido)

1. **Qué funciona realmente:** login placa+doc; ficha; lista servicios COMPLETED (nombre); mantenimientos programados; aislamiento JWT por vehículo.
2. **Qué está incompleto:** detalle, productos, km histórico, observaciones, responsables, life-history cabina vs contrato.
3. **Solo mock:** datos demo ricos del portal mock; attachments “unavailable”; documents stub; (historially) partes de cabina si se activara mock).
4. **Qué puede consultar un cliente hoy:** placa, marca/línea/modelo/año, taller, dueño enmascarado, km actual, órdenes cerradas (número + servicios + km cierre), schedules abiertos.
5. **Qué falta para hoja integral:** evidencias, documentos, productos/cantidades, observaciones, historial km, responsables, posible VIN, portal flota.
6. **Riesgos seguridad:** seed roto; rechazo portal→cabina solo indirecto; acceso flota vía NIT del customer.
7. **Problemas UX:** historial superficial; sin docs/fotos; MILEAGE fake; empty post-seed.
8. **Deps backend:** 08, 15, extensión 13, seed, tests authz.
9. **Deps frontend:** UI detalle + secciones condicionadas a API real.
10. **Alcance rediseño:** diseñar sobre Fase A demostrable; marcar B/C como bloqueadas por backend.

**Criterio final:** **no** se declara completa la hoja de vida digital: no hay trazabilidad demostrable de productos, documentos ni evidencias hacia el portal del propietario.

> Actualización de implementación (post-auditoría): ver [`VEHICLE_LIFE_IMPLEMENTATION.md`](./VEHICLE_LIFE_IMPLEMENTATION.md). Productos/observaciones/km histórico ya se proyectan en portal; documentos y evidencias siguen pendientes de Prisma 08/15.
