# Catálogo de servicios — especificación de pantalla

Patrón visual = listado de Clientes y `DECISIONS.md` (n.º 8, 38, 40, 41). Evidencia: `KNOWN` salvo donde se indique.

## Propósito

Listar los tipos de servicio del negocio y crear uno. No hay edición, baja ni detalle. `CAMBIO_ACEITE` es un código de catálogo, no una pantalla propia.

## Rutas y archivos

| Ruta                   | Permiso             | Página                                                    |
| ---------------------- | ------------------- | --------------------------------------------------------- |
| `/app/service-catalog` | `NavServiceCatalog` | `src/app/features/service-catalog/service-catalog.page.*` |

El menú y el breadcrumb dicen «Servicios» (`navigation.config.ts`). El H1 de la página sigue siendo «Catálogo de servicios». No unificarlos en esta spec (`INFERRED`: son dos textos ya distintos; cambiar uno sería copy nuevo).

Escritura: `ServiceCatalogWrite`. Repositorio: `list` y `create`. El filtro (texto y estado) es en cliente.

## Qué se reutiliza

Header, filtros, tabla, skeleton, error, vacío, toast «Tipo de servicio creado».

## Qué cambia respecto al código actual

1. CTA «Nuevo tipo» con icono `add`, solo con permiso de escritura. El vacío sin filtros muestra el mismo formulario en la página.
2. La tarjeta inline **sigue en la página**. No pasa a `MatDialog` (DX-1 revirtió la n.º 13; no hay ruta de alta y no se crea). Campos de la plantilla: Código (placeholder actual `REVISION_FRENOS`), Nombre, Categoría, Descripción. Defaults del FormGroup que no se muestran como campo extra: categoría `MANTENIMIENTO` (sí está en la plantilla, con ese valor inicial), `status: 'ACTIVE'` (no está en la plantilla: no mostrarlo; sigue en el payload).
3. Requeridos: `code` y `name`. Categoría y descripción no son requeridas. Descripción vacía se envía `undefined`.
4. Controles del sistema de `customer-form` (DX-9 B): `.fleet-field-label` + nativos con `_controls.scss`. Error actual: «Código y nombre son obligatorios.» y el del repositorio. Sin frases nuevas.
5. Descarte solo con cambios (confirm de Clientes). Sin ruta ni guard.
6. Éxito: cerrar, `reset` a los defaults actuales (categoría `MANTENIMIENTO`, estado `ACTIVE`), toast «Tipo de servicio creado», `reload()`.
7. Filtros: Buscar («Código, nombre…») y Estado (Activo / Inactivo). `summary`: `N tipo` / `N tipos` sobre `filteredItems`.
8. Tabla: Código, Nombre, Categoría (o «—»), Estado (`tone-ok` / `tone-muted`). Sin acciones ni filas clicables: no añadirlas. `hidePageSize`. Paginador si hay más de 10.
9. Recarga con datos ya visibles (tras crear): barra + `aria-busy`. Filtrar no llama a `reload`.

## Composición

Header (título y la descripción «Tipos configurables por negocio. CAMBIO_ACEITE es solo un código.») → filtros → formulario de alta (solo si está abierto) → tabla. Una columna.

## Estados

| Estado         | Comportamiento                                          |
| -------------- | ------------------------------------------------------- |
| Carga inicial  | Skeleton de tabla, 10 filas                             |
| Error          | Mensaje o «No se pudo cargar el catálogo.» + Reintentar |
| Sin tipos      | «Sin tipos de servicio» + CTA si hay escritura          |
| Sin resultados | «Sin resultados», sin CTA                               |
| Inactivo       | Badge neutro «Inactivo»                                 |

## Restricciones

- No inactivar, no editar, no borrar, no abrir un detalle.
- No convertir el código en un enlace.
- No cambiar el payload de `create`.
- Capitalización de oración (D12). El placeholder `REVISION_FRENOS` es un ejemplo de código, no un título de UI: se conserva.

## Criterios de aceptación

1. «Nuevo tipo» muestra en la página el formulario con código, nombre, categoría y descripción. No abre un diálogo.
2. Sin código o sin nombre se muestra el error actual y no se llama a `create`.
3. Guardar envía `status: 'ACTIVE'`, cierra, muestra «Tipo de servicio creado» y recarga.
4. Descarte solo si hubo cambios.
5. La tabla no tiene Acciones ni filas clicables. El paginador oculta el tamaño de página.
6. Sin `ServiceCatalogWrite` no hay CTA ni acción en el vacío.
7. El H1 sigue «Catálogo de servicios» y el breadcrumb «Servicios».

Gate 1: READY
