# 02 — Customers

## Endpoints

- `GET /businesses/{businessId}/customers?search=&type=&status=&page=`
- `GET /businesses/{businessId}/customers/{id}`
- `POST /businesses/{businessId}/customers`
- `PATCH /businesses/{businessId}/customers/{id}`

## Entidad

```json
{
  "id": "uuid",
  "businessId": "uuid",
  "type": "PERSON|COMPANY",
  "status": "ACTIVE|INACTIVE",
  "documentType": "CC",
  "documentNumber": "...",
  "firstName": "...",
  "lastName": "...",
  "nit": "...",
  "legalName": "...",
  "tradeName": "...",
  "contactName": "...",
  "phone": "...",
  "email": "...",
  "address": "..."
}
```

## Reglas

- Unique por negocio: PERSON(`documentType`,`documentNumber`), COMPANY(`nit`).
- PERSON requiere nombres + documento; COMPANY requiere nit + legalName.
- Soft status; no borrar físico si tiene vehículos/órdenes.

## Auditoría

`CUSTOMER_CREATED`, `CUSTOMER_UPDATED`
