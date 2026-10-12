# 06 — Service orders

## Endpoints

- `GET /businesses/{businessId}/service-orders?status=&vehicleId=&search=`
- `GET /businesses/{businessId}/service-orders/{id}`
- `POST /businesses/{businessId}/service-orders`
- `PATCH /businesses/{businessId}/service-orders/{id}`
- `POST /businesses/{businessId}/service-orders/{id}/status`
- `POST /businesses/{businessId}/service-orders/{id}/complete`

## Estados y transiciones

```text
DRAFT → OPEN | CANCELLED
OPEN → IN_PROGRESS | CANCELLED
IN_PROGRESS → COMPLETED | CANCELLED
COMPLETED → (terminal)
CANCELLED → (terminal)
```

Body status: `{ "status": "IN_PROGRESS" }`

## Complete — efectos transaccionales

`POST .../complete` debe ejecutar atómicamente:

1. Validar transición a COMPLETED.
2. Validar `mileage >= vehicle.currentMileage`.
3. Actualizar kilometraje + mileage log (`source=SERVICE_ORDER`).
4. Por cada product usage: validar stock, EXIT movement, decrementar stock.
5. Si hay regla/próximo mantenimiento: upsert `maintenance_schedules`.
6. `closedAt = now()`, status COMPLETED.
7. audit `SERVICE_ORDER_COMPLETED`.
8. (MVP2) encolar notificaciones.

Si falla stock u otra regla → rollback completo + 409/422.

## Payload create (resumen)

```json
{
  "customerId": "...",
  "vehicleId": "...",
  "status": "OPEN",
  "openedAt": "ISO",
  "mileage": 85430,
  "technicianUserId": "...",
  "operatorUserId": "...",
  "observations": "...",
  "nextMaintenanceMileage": 95430,
  "nextMaintenanceDate": "2027-01-02",
  "maintenanceRule": "WHICHEVER_FIRST",
  "items": [
    {
      "serviceTypeId": "...",
      "notes": "...",
      "productUsages": [{ "productId": "...", "quantity": 4 }]
    }
  ]
}
```

## Criterios de aceptación

- No editar órdenes COMPLETED/CANCELLED.
- Completar descuenta inventario exactamente una vez.
- Hoja de vida muestra la orden cerrada.
