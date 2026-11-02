# Vehículos — especificación de pantalla

Patrón visual = listado y CRUD de Clientes (`CUSTOMERS_SPEC.md`) y resoluciones de `DECISIONS.md` (n.º 8, 12–19, 21, 22, 33–42). No se reespecifica el shell (`APP_SHELL_SPEC.md`). Evidencia: `KNOWN` salvo donde se indique.

## Propósito

Registrar, consultar, editar e inactivar vehículos. La hoja de vida es la consulta del vehículo (historial, mantenimientos y evidencias).

## Rutas y archivos

| Ruta                     | Permiso         | Página                                                                             |
| ------------------------ | --------------- | ---------------------------------------------------------------------------------- |
| `/app/vehicles`          | `NavVehicles`   | `vehicles.page.*` (listado). Constantes en `constants/vehicles-list.constants.ts`. |
| `/app/vehicles/new`      | `VehiclesWrite` | `vehicle-form.page.*` + `components/vehicle-form`. `unsavedChangesGuard`.          |
| `/app/vehicles/:id`      | `NavVehicles`   | `vehicle-life.page.*` (consulta / hoja de vida).                                   |
| `/app/vehicles/:id/edit` | `VehiclesWrite` | La misma página de formulario. `unsavedChangesGuard`.                              |

`vehicles/new` va antes de `vehicles/:id`. Breadcrumbs en `app.routes.ts` (`navCrumb('vehicles')`; en la hoja, «Hoja de vida» se sustituye por la placa). Escritura: `canWrite()` = `VehiclesWrite`.

Repositorio: `VEHICLE_REPOSITORY.list` / `getById` / `create` / `update` / `getLifeHistory`. El `create` envía `fleetId: null` y `status: 'ACTIVE'`. El `update` del formulario no envía estado ni flota; Inactivar/Activar usa `update(..., { status })`.

## Qué se reutiliza

Shell, breadcrumbs, `fleet-page-header`, `fleet-filters`, `fleet-table` (badges, paginador es-CO, Acciones), `fleet-skeleton`, `fleet-error-state`, `fleet-empty-state`, `fleet-badge`, `fleet-confirm-dialog`, `unsavedChangesGuard`. CTA `add` igual que «Nuevo cliente».

## Listado

1. CTA «Nuevo vehículo»: `mat-flat-button` con icono `add`, enlace a `/app/vehicles/new`. Solo con `VehiclesWrite`.
2. **No** hay tarjeta de alta en el listado ni `MatDialog` de alta/edición.
3. Filtros: Buscar («Placa, marca, VIN…») y Estado. Summary `N vehículo` / `N vehículos` con `toLocaleString('es-CO')`.
4. Tabla: Placa (`link` a la hoja), Vehículo, Cliente, Km, Estado. `hidePageSize`. Clic de fila a la hoja, **sin** `role="button"`.
5. Acciones de fila: con lectura, un botón «Ver hoja de vida». Con escritura, menú `more_vert`: Ver hoja de vida, Editar, Inactivar (si activo) / Activar (si inactivo). Igual que Clientes.
6. Recarga: skeleton en la primera carga; con datos visibles, `aria-busy` y barra indeterminada.

## Formulario (alta y edición)

Páginas propias. Campos: Cliente, Placa, Marca, Línea, Año, Color, Combustible, Kilometraje. Sin campo de flota ni de estado. Validadores: `customerId`, `plate`, `brand`, `line` y `currentMileage` requeridos. Defaults de alta: año `2020`, combustible `GASOLINA`, kilometraje `0`.

Controles: `.fleet-field-label` + input/select nativos (`_controls.scss`). Error de validación: «Completa cliente, placa, marca, línea y kilometraje.» (`role="alert"`). `markAllAsTouched`. Sin mensajes por campo.

Descarte: `unsavedChangesGuard` + `beforeunload`. Misma confirmación que Clientes. Cancelar → listado (alta) o hoja (edición).

Éxito: toast y navegación a `/app/vehicles/:id` con `replaceUrl`. Edición sin cambios: vuelve a la hoja sin `update`.

### Organización

| Sección     | Título      | Descripción                                           | Campos                                     | Columnas desde 1024 px |
| ----------- | ----------- | ----------------------------------------------------- | ------------------------------------------ | ---------------------- |
| Asignación  | Asignación  | Cliente al que pertenece y placa con la que se busca. | Cliente (obligatorio), Placa (obligatorio) | 2                      |
| Descripción | Descripción | Marca y línea son el nombre que muestra el listado.   | Marca, Línea, Año, Color, Combustible      | 2                      |
| Lectura     | Lectura     | Kilometraje actual del vehículo.                      | Kilometraje (obligatorio)                  | 1                      |

Acciones: «Cancelar» y «Crear vehículo» / «Guardar cambios». Mientras guarda: «Guardando…».

## Hoja de vida (`/app/vehicles/:id`)

Consulta operativa. No sustituye la edición (sigue siendo página).

**Encabezado:** `fleet-page-header` con «{marca} {línea} · {placa}», badge de estado, kilometraje actual. Con `VehiclesWrite`: Inactivar/Activar y «Editar». Breadcrumb: Inicio › Vehículos › placa.

**Indicadores:** fila compacta (tipografía, sin icono en círculo) con datos reales: último registro, cantidad de eventos, cantidad de evidencias asociadas, próximo mantenimiento si hay programación abierta. Enlazan al historial o a mantenimientos.

**Columna principal — historial:** cronología de `getLifeHistory`, filtro en cliente por tipo presente. Cada evento muestra tipo, título, fecha/hora, fuente (logs de km), km anterior→nuevo cuando hay logs consecutivos, y evidencias del evento. En órdenes: fecha de registro (`registeredAt`), quién registró (`actorName`), quién operó (`operatorName`) y técnico si el back los envía. No se inventan nombres: sin esos campos no se muestran. Contrato: `docs/api-contracts/07-audit.md`.

**Evidencias por evento:** se resuelven con el contrato polimórfico `attachments.entityType` + `entityId` y las claves `relatedEntityType` / `relatedEntityId` del ítem. Orden de servicio → adjuntos `SERVICE_ORDER`. Ítem `EVIDENCE` con `relatedEntityType=ATTACHMENT` → ese archivo. Mantenimiento → adjuntos `MAINTENANCE`. Sin esas claves: «Sin evidencias adjuntas». Si el adjunto trae `uploadedByName`, se muestra «Adjuntó {nombre}». No hay alta de adjuntos en esta pantalla (el repositorio `upload` existe, no hay flujo de UI). Miniaturas si `mimeType` es imagen; PDF y otros, icono + nombre. `target="_blank"` `rel="noopener noreferrer"`.

**Columna secundaria:** mantenimientos programados (`lastService*` y próximo si existen); documentos como enlace al módulo MVP2 (no hay `DOCUMENT_REPOSITORY`); identificación (cliente, VIN, año, color, combustible) sin repetir placa/marca/línea del H1.

**Layout:** desktop 2 columnas (historial más ancha). &lt;1024 px se apila: indicadores → historial → secundaria.

**Limitación:** `vehicle_documents` no se consulta; no se simulan SOAT/RTM.

## Estados

| Estado                  | Comportamiento                                                                |
| ----------------------- | ----------------------------------------------------------------------------- |
| Carga inicial           | `fleet-skeleton` `table` (10) / `detail` (6)                                  |
| Error de lista          | Mensaje del repositorio o «No se pudieron cargar los vehículos.» + Reintentar |
| Error de hoja / edición | «Vehículo no disponible» + Reintentar                                         |
| Vacío sin filtros       | «Sin vehículos» + CTA si `VehiclesWrite`                                      |
| Vacío con filtros       | «Sin resultados», sin CTA                                                     |
| Inactivo                | Badge `tone-muted`, etiqueta «Inactivo»                                       |

## Restricciones

- No ordenación de servidor, no búsqueda global, no borrar, no asignar flota desde estas pantallas.
- No cambiar el payload de `create` (`fleetId: null`, `status: 'ACTIVE'`).
- Enlaces de evidencias: `target="_blank"` y `rel="noopener noreferrer"`.
- Tipos de evento: mapa `VEHICLE_LIFE_TYPE_LABEL`.
- No asociar evidencias a un evento si el historial no trae `relatedEntityId`.

## Criterios de aceptación

1. Sin `VehiclesWrite` no hay CTA ni menú de edición/inactivar; la tabla y la hoja siguen con `NavVehicles`.
2. «Nuevo vehículo» navega a `/app/vehicles/new`. No abre un diálogo ni una tarjeta en el listado.
3. Enviar inválido muestra el texto de error actual y no llama a `create`. Enviar válido llama a `create` con `fleetId: null` y `status: 'ACTIVE'`.
4. Salir sin cambios no confirma. Salir con cambios pide descarte.
5. La placa es un `<a>` a la hoja. El clic en la fila también abre la hoja. La fila no tiene `role="button"` ni `tabindex`.
6. Con escritura, las acciones de fila son un `mat-menu` (Ver hoja de vida, Editar, Inactivar/Activar).
7. «Editar» en el menú o en la hoja abre `/app/vehicles/:id/edit` con el formulario precargado.
8. El paginador no muestra «Elementos por página».
9. En la hoja, las evidencias de una orden aparecen en el evento de servicio, no en un listado general. Un evento de km sin adjunto dice «Sin evidencias adjuntas».

Gate 1: READY
