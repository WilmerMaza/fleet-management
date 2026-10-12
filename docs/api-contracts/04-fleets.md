# 04 — Fleets

## Endpoints

- `GET /businesses/{businessId}/fleets`
- `POST /businesses/{businessId}/fleets`
- `PATCH /businesses/{businessId}/fleets/{id}`
- `POST /businesses/{businessId}/fleets/{id}/vehicles/{vehicleId}/assign`
- `POST /businesses/{businessId}/fleets/{id}/vehicles/{vehicleId}/unassign`
- `GET /businesses/{businessId}/fleets/{id}/summary`

## Reglas

- Una flota pertenece a un `customerId` tipo COMPANY.
- Asignar vehículo cierra asignación previa activa (`unassignedAt`) y actualiza `vehicle.fleetId`.
- Summary agrega conteos onTrack/upcoming/overdue desde maintenance_schedules.

## Summary

```json
{
  "fleet": {},
  "vehicleCount": 10,
  "onTrack": 7,
  "upcoming": 2,
  "overdue": 1
}
```
