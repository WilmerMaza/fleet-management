# 08 — Attachments (evidencias)

## Endpoints

- `GET /businesses/{businessId}/attachments?entityType=&entityId=`
- `POST /businesses/{businessId}/attachments/upload-url` → URL firmada
- `POST /businesses/{businessId}/attachments` → confirma metadata tras upload
- `DELETE /businesses/{businessId}/attachments/{id}`

## Entidad

```json
{
  "entityType": "SERVICE_ORDER|VEHICLE|VEHICLE_DOCUMENT|MAINTENANCE|INSPECTION",
  "entityId": "uuid",
  "fileName": "kilometraje.jpg",
  "mimeType": "image/jpeg",
  "sizeBytes": 12345,
  "url": "https://...",
  "label": "kilometraje"
}
```

## Reglas

- Módulo transversal: no acoplar solo a aceite.
- Permisos de visualización por rol (CUSTOMER solo evidencias autorizadas).
- Borrado lógico preferible; físico opcional con audit.
- Validar mime/size server-side.
