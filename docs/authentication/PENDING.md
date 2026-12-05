# Auth multiempresa — Pendiente (front)

La lista canónica vive en el API:

[`back-fleet-management/docs/authentication/PENDING.md`](../../../back-fleet-management/docs/authentication/PENDING.md)

## Resumen front — implementado vs diferido

**Ya en código (no tratar como pendiente):**

- Aceptación de invitaciones (`auth/invitation/:token`)
- Panel plataforma empresas (`app/admin/businesses/*`) e invitaciones desde detalle
- Login Google (GIS) + vincular desde menú shell (`POST /auth/link/google`)
- Selector multi-empresa (login + cambiar negocio en shell)

**Sigue diferido:**

- Onboarding (`/onboarding`, autoregistro empresa + join request)
- Pantalla “empresa pendiente de aprobación” (autoregistro)
- Registro tradicional de administrador (`/auth/register`)
- Perfil “Métodos de acceso” (link/unlink con reconfirmación contraseña)
- Invitaciones desde módulo Usuarios del taller (hoy creación con contraseña / HTTP users sin API)
- ~~Interceptor refresh (401 → `POST /auth/refresh`)~~ **Implementado** (2026-11-10)
- ~~Logout server (`POST /auth/logout`)~~ **Implementado** en `AuthService.logout`
- ~~Cookies HttpOnly + CSRF~~ **Implementado** (refresh cookie + restore F5)
- Forgot/reset password UI real
- `googleClientId` en `environment.prod.ts`

Auditoría integrada: [`back-fleet-management/docs/architecture/AUTHENTICATION_AUDIT.md`](../../../back-fleet-management/docs/architecture/AUTHENTICATION_AUDIT.md)
