# Usuarios — especificación de pantalla

Solo lectura. La descripción de la página ya dice «solo lectura en MVP 1». No hay alta, edición ni baja. Evidencia: `KNOWN`.

## Propósito

Consultar el directorio de usuarios del negocio.

## Rutas y archivos

| Ruta         | Permiso    | Página                                      |
| ------------ | ---------- | ------------------------------------------- |
| `/app/users` | `NavUsers` | `src/app/features/admin/users/users.page.*` |

Breadcrumb: `navCrumb('users')` («Usuarios»). No existe permiso de escritura en esta página: no añadir CTA aunque el rol tenga otros `*.write`.

Datos: `AUTH_REPOSITORY.listUsers(businessId)`. El filtro es en cliente.

## Qué se reutiliza

`fleet-page-header` (sin acciones), `fleet-filters`, `fleet-table`, skeleton, error, vacío. Shell y breadcrumbs, sin reimplementarlos.

## Qué cambia respecto al código actual

1. No hay formulario. No crear diálogo ni ruta `/users/new`.
2. Filtros que ya declara la página: Buscar («Nombre, email, rol…») y Estado (Activo / Inactivo). Añadir `summary`: `N usuario` / `N usuarios` sobre `filteredUsers`, tras carga correcta. «Limpiar filtros» es el de `fleet-filters`.
3. Tabla: Nombre, Email, Roles, Estado. Roles = `roleCodes.join(', ')` (códigos, no el mapa de etiquetas del shell). No sustituirlos por «Administrador», etc.: ese mapa (n.º 9) alimenta el menú de usuario, no esta tabla. `INFERRED` que mapearlos sería otro texto; queda fuera.
4. Estado Activo `tone-ok`, Inactivo `tone-muted`. Sin `actions`, sin `clickableRows`, sin `link`.
5. `hidePageSize`. Paginador solo si hay más de 10.
6. No hay recarga con datos ya visibles (el filtro no llama a `reload`). No añadir barra. Reintentar desde el error vuelve a cargar (skeleton de primera carga).

## Composición

Header «Usuarios» + descripción actual → filtros → skeleton | error | vacío | tabla. Una columna.

## Estados

| Estado         | Comportamiento                                                             |
| -------------- | -------------------------------------------------------------------------- |
| Carga inicial  | Skeleton de tabla, 10 filas                                                |
| Error          | Mensaje o «No se pudieron cargar los usuarios.» + Reintentar               |
| Sin usuarios   | «Sin usuarios» / «Aún no hay usuarios cargados para este negocio.» Sin CTA |
| Sin resultados | «Sin resultados», sin CTA                                                  |
| Inactivo       | Badge neutro                                                               |

## Restricciones

- No alta, no invitación, no edición, no activar o inactivar, no menú de fila.
- No cambiar `listUsers`.
- La columna sigue llamándose «Email», como la plantilla.

## Criterios de aceptación

1. La página no muestra ningún botón de alta ni columna Acciones.
2. Buscar filtra por nombre, correo o código de rol, en cliente. Estado filtra `ACTIVE` / `INACTIVE`.
3. Roles se leen como códigos separados por coma.
4. Inactivo es badge neutro con la palabra «Inactivo».
5. El paginador no muestra «Elementos por página».
6. El vacío no tiene acción.
7. El header no tiene CTA.

Gate 1: READY
