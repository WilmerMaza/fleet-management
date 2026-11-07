# Usuarios — especificación de pantalla

Directorio con alta, edición e (in)activación. Evidencia: `KNOWN`.

## Propósito

Gestionar las cuentas del negocio y asignarles roles.

## Rutas y archivos

| Ruta             | Permiso      | Página                                          |
| ---------------- | ------------ | ----------------------------------------------- |
| `/app/users`     | `NavUsers`   | `src/app/features/admin/users/users.page.*`     |
| `/app/users/new` | `UsersAdmin` | `src/app/features/admin/users/user-form.page.*` |
| `/app/users/:id` | `UsersAdmin` | `src/app/features/admin/users/user-form.page.*` |

Breadcrumb: `navCrumb('users')`. Datos: `AUTH_REPOSITORY` + `ROLE_REPOSITORY.list` para nombres de rol.

## Listado

Header con CTA «Nuevo usuario» si hay `UsersAdmin`. Filtros: Buscar (nombre, correo, código o nombre de rol) y Estado. Tabla: Nombre (enlace a edición), Email, Roles (nombres del catálogo), Estado. Acciones: Editar, Inactivar (no sobre la sesión actual), Activar.

## Formulario

Nombre, email, teléfono, roles (checks del catálogo), contraseña (obligatoria en alta; opcional en edición). Estado solo en edición; no se puede inactivar la cuenta de la sesión. Debe quedar al menos un ADMIN activo.

## Restricciones

- La contraseña no viaja en `User`.
- CUSTOMER no entra al panel (sigue el mapa de permisos del rol).
