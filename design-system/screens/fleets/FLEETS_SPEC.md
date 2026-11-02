# Flotas — especificación de pantalla

Patrón visual = listado de Clientes y `DECISIONS.md` (n.º 8, 22 A, 38, 40, 41). El shell no se reespecifica. Evidencia: `KNOWN` salvo donde se indique.

## Propósito

Listar flotas a escala (cientos o miles) y, en una **página independiente**, administrar los vehículos de una flota. Una flota pertenece a un cliente empresa y puede tener **varios vehículos**. La asignación exclusiva cierra la pertenencia previa del vehículo.

## Rutas y archivos

| Ruta                   | Permiso       | Página                                      |
| ---------------------- | ------------- | ------------------------------------------- |
| `/app/fleets`          | `NavFleets`   | `src/app/features/fleets/fleets.page.*`     |
| `/app/fleets/new`      | `FleetsWrite` | `fleet-form.page.*` · `unsavedChangesGuard` |
| `/app/fleets/:id`      | `NavFleets`   | `fleet-detail.page.*`                       |
| `/app/fleets/:id/edit` | `FleetsWrite` | `fleet-form.page.*` · `unsavedChangesGuard` |

Listado: query `?q=&status=&page=&size=&sort=&dir=`. `fleetListContextGuard` restaura la última consulta al volver **sin** params. Breadcrumb: `navCrumb('fleets')`; el detalle sustituye la etiqueta por el nombre.

El listado **no** embebe el resumen ni el alta. CTA «Nueva flota» → `/app/fleets/new`. Acción «Ver detalle» / clic de fila / enlace en el nombre → `/app/fleets/:id` (n.º 22 A: fila sin `role="button"`).

Repositorio: `FLEET_REPOSITORY.list(query)`. El mock pagina el conjunto. HTTP pendiente: `docs/api-contracts/04-fleets.md`. La tabla **no** carga el parque: `customerName` y `vehicleCount` vienen en cada ítem.

## Qué se reutiliza

`fleet-page-header`, `fleet-filters`, `fleet-table` (paginador), skeleton, error con reintento, vacío, toasts, `unsavedChangesGuard` como en Clientes.

## Vista 1 — listado

1. Encabezado «Flotas», descripción, CTA «Nueva flota» (`mat-flat-button` + `add`) solo con escritura.
2. Sin indicadores globales (no hay agregado de negocio en el contrato).
3. Filtros: Buscar (debounce 300 ms; nombre, descripción y cliente en servidor/mock) y Estado.
4. Orden en cabeceras (`ord` en el JSON de columnas). Primera pulsación: ascendente (si no era esa columna) o descendente (si ya era asc). El mock/API ordena el conjunto y luego pagina; no se reordena solo la página visible.
5. Tabla: Flota (enlace), Cliente, Vehículos (tabular, a la derecha), Estado (Activa `tone-ok` / Inactiva `tone-muted`), Acciones: «Ver detalle»; «Editar» con escritura.
6. Paginación: tamaño 25 por defecto; opciones 10 / 25 / 50 / 100. Rango «1 – 25 de N». Cambio de búsqueda, filtro, orden o tamaño → página 1. `switchMap` descarta respuestas fuera de orden.

## Vista 2 — detalle

1. Nombre, cliente, badge de estado. Con escritura: Inactivar/Activar y Editar.
2. Resumen operativo de `getSummary`: Asignados, Al día, Próximo mantenimiento, Con vencimiento. **Unidad = vehículo**, clasificado por `maintenance_schedules`: OVERDUE gana; si no, UPCOMING; si no, al día. No son documentos ni órdenes. Texto de ayuda visible.
3. Tabla paginada de asignados vía `VEHICLE_REPOSITORY.list({ fleetId, pageSize: 25 })`. Placa (enlace a hoja de vida si `NavVehicles`), marca/línea, estado. «Quitar de la flota» con escritura (confirmación).
4. Asignar en el detalle: selector de vehículos **ACTIVE** del mismo cliente con `fleetId !==` esta flota. Cap de picker 100 (mock). Excluye duplicados. Un envío a la vez. Error recuperable conserva la selección. Éxito limpia el selector y refresca tabla + conteos. Vacío: «No hay vehículos activos de este cliente disponibles para asignar» + enlace a Vehículos si hay permiso.

## Alta y edición

Páginas independientes. Alta: cliente COMPANY + nombre; `status: 'ACTIVE'`. Edición: no cambia cliente ni estado (el estado va en el detalle). Sin cambios no llama a `update`. Descarte con `unsavedChangesGuard` y `beforeunload`.

## Estados

| Estado                              | Comportamiento                                                             |
| ----------------------------------- | -------------------------------------------------------------------------- |
| Carga inicial / cambio de criterios | Skeleton de tabla                                                          |
| Recarga de página                   | Barra + `aria-busy`; filas actuales                                        |
| Error de listado                    | Mensaje del repositorio o «No se pudieron cargar las flotas.» + Reintentar |
| Sin flotas                          | «Sin flotas» + CTA si hay escritura                                        |
| Sin resultados                      | «Sin resultados», sin CTA                                                  |
| Flota no encontrada                 | «Flota no disponible» + Volver / Reintentar                                |
| Sin vehículos asignados             | Vacío en el bloque, sin tabla                                              |
| Asignación / desasignación          | Toast éxito o `err.message`                                                |

## Capas

| Capa         | Hecho                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| Frontend     | Rutas listado/detalle/alta/edición; query, debounce, `switchMap`; asignación en detalle                |
| Mock         | Filter + sort + slice; ~80 flotas; proyección; `vehicles?fleetId=`; summary por vehículo               |
| Backend HTTP | Pendiente el mismo query, `customerName`/`vehicleCount`, `GET vehicles?fleetId=`, summary por vehículo |

## Limitaciones

- Paginación del listado: mock sobre el conjunto; HTTP aún no existe.
- Selector de asignación: tope 100 del cliente (sin búsqueda paginada).
- Indicadores del detalle no cubren documentos legales.

## Criterios de aceptación

1. `/app/fleets` no muestra `.fleet-summary` ni formulario de alta.
2. «Ver detalle» abre `/app/fleets/:id`; al volver sin params se restaura `q/status/page/size/sort/dir`.
3. Una flota muestra N vehículos en tabla; asignar añade y actualiza conteos; no se puede elegir un ya asignado a esa flota.
4. Al día / próximo / vencimiento suman `vehicleCount`.
5. Sin `FleetsWrite` no hay CTA, editar, asignar ni quitar.

Gate 1: READY
