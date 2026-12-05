# Catálogo de servicios — especificación de pantalla

Patrón visual = listados KONTI + formulario contextual en página (excepción del playbook).

## Propósito

Listar, crear y editar tipos de servicio del negocio. El código es libre por taller; inmutable tras el alta.

## Rutas

| Ruta                   | Permiso             | Página                   |
| ---------------------- | ------------------- | ------------------------ |
| `/app/service-catalog` | `NavServiceCatalog` | `service-catalog.page.*` |

Escritura: `ServiceCatalogWrite`. `list` / `create` / `update`. Filtro en cliente.

## Composición

1. Header: título «Catálogo de servicios», descripción «Administra los tipos de trabajo que ofrece tu taller.», CTA «Nuevo tipo».
2. Filtros: buscar + estado + summary. Se ocultan mientras el formulario contextual está abierto.
3. Formulario contextual (cerrado al inicio): panel blanco, borde, acento petrol, encabezado con icono + título create/edit + hint + cerrar. Campos 2×2 (Código, Nombre, Categoría, Descripción). Acciones Cancelar / Guardar tipo.
4. Tabla debajo (sigue visible con el formulario abierto): Código, Nombre, Categoría, Estado, Sugerencias, Acciones (Editar, Activar/Desactivar).

## Reglas de formulario

- Crear: código editable; defaults vacíos; `status: ACTIVE`.
- Editar: código deshabilitado; PATCH sin `code`.
- Payload vía `buildServiceCatalogFieldsPayload` / `buildServiceCatalogUpdatePayload`.
- Descarte con confirmación solo si hay cambios.
- Éxito: toast + cerrar panel + reload.

## Criterios

1. Formulario oculto al inicio; «Nuevo tipo» lo abre.
2. Create y edit comparten el mismo panel.
3. Tabla permanece bajo el formulario.
4. Acciones de fila respetan permiso de escritura.
5. Sin regresiones de filtros ni paginación local (>10).
