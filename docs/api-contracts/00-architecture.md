# 00 — Arquitectura backend

## Responsabilidades

```text
API REST → Application services → Domain → Infrastructure (DB, Storage, Queue)
```

## Multitenancy

- Toda tabla operativa incluye `business_id` (UUID, NOT NULL, indexado).
- El middleware resuelve negocio desde `X-Business-Id` o claim JWT.
- Queries siempre filtran por negocio del usuario autenticado.
- Cross-tenant access = 403.

## Auth

- Access token JWT (corto) + refresh token rotativo.
- Claims mínimos: `sub` (userId), `businessIds[]`, `roles[]`.

## Paginación estándar

Request: `?page=1&pageSize=20&search=`

Response:

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "pageSize": 20
}
```

## Errores

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Stock insuficiente",
  "details": { "productId": "..." }
}
```

Códigos sugeridos: `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `INVALID_TRANSITION`.

## Auditoría

Persistir en `audit_logs` al menos:

- CUSTOMER_CREATED/UPDATED
- VEHICLE_CREATED/UPDATED / MILEAGE_UPDATED
- SERVICE_ORDER_CREATED / STATUS_CHANGED / COMPLETED
- INVENTORY_MOVEMENT_CREATED
- ATTACHMENT_UPLOADED
- MAINTENANCE_SCHEDULE_UPSERTED

## Storage

- Upload via URL firmada (PUT) o multipart.
- Guardar solo metadata + object key en DB.
- Tipos permitidos MVP1: `image/jpeg`, `image/png`, `application/pdf`.

## Ambientes

- DEV / QA / PROD con secrets separados.
- Migraciones versionadas.
- Jobs/cron para evaluación de mantenimientos y vencimientos documentales.
