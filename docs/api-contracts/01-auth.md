# 01 — Auth / Users / Business

## Endpoints

### POST `/auth/login`

Body:

```json
{ "email": "admin@fleet.local", "password": "***", "businessId": "optional" }
```

Response 200:

```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "user": { "id": "...", "email": "...", "fullName": "...", "roleCodes": ["ADMIN"], "businessId": "..." },
  "business": { "id": "...", "name": "..." }
}
```

### POST `/auth/refresh`

Body: `{ "refreshToken": "..." }` → nueva sesión.

### POST `/auth/forgot-password`

Body: `{ "email": "..." }` → 202 Accepted (no revela existencia).

### GET `/businesses/{businessId}/users`

Lista usuarios del negocio. Roles: ADMIN.

### POST `/businesses/{businessId}/users`

Crear usuario y asignar `roleCodes`.

### PATCH `/businesses/{businessId}/users/{userId}`

Actualizar estado/roles/datos.

## Roles iniciales

`ADMIN | OPERATOR | TECHNICIAN | INVENTORY | FLEET_MANAGER | CUSTOMER`

## Reglas

- Un usuario puede pertenecer a uno o más negocios (MVP1: un negocio activo por sesión).
- CUSTOMER no accede al panel operación.
- Soft-delete / status `INACTIVE` bloquea login.

## Criterios de aceptación

- Login inválido → 401.
- Token sin negocio → 403 en rutas tenant.
- ADMIN puede listar usuarios de su negocio solamente.
