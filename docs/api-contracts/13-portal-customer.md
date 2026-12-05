# 13 — Portal cliente particular (placa + documento)

Consulta pública read-only. **Sin** cuenta de usuario cabina.

Copia de trabajo alineada al API. Fuente canónica de implementación: `back-fleet-management/docs/api-contracts/13-portal-customer.md`.

## Auth (bootstrap)

`POST /api/v1/portal/session`

```json
{ "plate": "ABC123", "documentNumber": "1234567890" }
```

- Normaliza placa (`ABC123`) y documento (mayúsculas, sin espacios/guiones).
- Busca vehículos `ACTIVE` cuya placa coincida **y** el `Customer` del mismo tenant tenga `documentNumber` o `nit` equivalente (persona o empresa).
- **0 matches** → `404` `PORTAL_LOOKUP_FAILED` (mensaje genérico; no enumerar).
- **1 match** → emite JWT portal.
- **N matches** → `200` con `matches` (elegir taller) y **sin** token; completar con `POST /portal/session/select`.

Respuesta sesión (1 match):

```json
{
  "accessToken": "<jwt>",
  "expiresIn": 3600,
  "vehicle": {
    "id": "...",
    "businessId": "...",
    "businessName": "Taller KONTI",
    "plate": "ABC123",
    "brand": "Toyota",
    "line": "Corolla"
  }
}
```

`POST /api/v1/portal/session/select` — revalida placa+documento+ids y emite sesión.

### JWT portal

```json
{
  "typ": "portal",
  "businessId": "<uuid>",
  "customerId": "<uuid>",
  "vehicleId": "<uuid>",
  "plate": "ABC123"
}
```

## Endpoints autenticados

| Método | Ruta                           | Descripción                                        |
| ------ | ------------------------------ | -------------------------------------------------- |
| `GET`  | `/portal/me/vehicle`           | Ficha + último kilometraje registrado              |
| `GET`  | `/portal/me/services`          | Órdenes `COMPLETED`                                |
| `GET`  | `/portal/me/services/:orderId` | Detalle (productos snapshot, observaciones)        |
| `GET`  | `/portal/me/mileage`           | Historial de kilometrajes                          |
| `GET`  | `/portal/me/maintenance`       | Programaciones                                     |
| `GET`  | `/portal/me/documents`         | `{ available: false, data: [] }` hasta contrato 15 |

Ver shapes completos en el contrato del API.

## QA demo

Placa `ABC123` · Documento `1234567890` · Orden `OT-PORTAL-001`.
