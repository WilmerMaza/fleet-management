# 03 — Vehicles

## Endpoints

- `GET /businesses/{businessId}/vehicles?search=&plate=&customerId=&status=`
- `GET /businesses/{businessId}/vehicles/{id}`
- `POST /businesses/{businessId}/vehicles`
- `PATCH /businesses/{businessId}/vehicles/{id}`
- `GET /businesses/{businessId}/vehicles/{id}/mileage-logs`
- `GET /businesses/{businessId}/vehicles/{id}/life-history`

## Reglas

- PK = UUID. Placa indexada para búsqueda, unique por negocio recomendada pero no identidad absoluta.
- `currentMileage` no puede bajar al actualizar (salvo ajuste ADMIN auditado).
- Cada cambio de km crea `vehicle_mileage_logs` con `source`.
- `life-history` agrega servicios, mantenimientos, evidencias, documentos y logs de km ordenados desc.

## Response life-history

```json
{
  "vehicle": { "...": "..." },
  "items": [
    {
      "id": "...",
      "type": "SERVICE|MAINTENANCE|EVIDENCE|DOCUMENT|ALERT|MILEAGE",
      "title": "...",
      "description": "...",
      "occurredAt": "ISO",
      "mileage": 85430,
      "relatedEntityType": "SERVICE_ORDER",
      "relatedEntityId": "..."
    }
  ]
}
```
