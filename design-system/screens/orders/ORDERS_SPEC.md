# Órdenes de servicio — especificación de pantalla

Listado operativo, asistente de alta y ficha de ejecución. El alta sigue en
`/app/orders/new`. Evidencia: `KNOWN` salvo donde se indique.

## Propósito

Encontrar una orden, abrirla con uno o más servicios del catálogo y ejecutar el
trabajo (estado, observaciones, evidencias) en una ficha independiente. El
técnico trabaja desde el teléfono; el administrador pagina y filtra en
escritorio.

## Rutas y archivos

| Ruta              | Permiso       | Página                                                |
| ----------------- | ------------- | ----------------------------------------------------- |
| `/app/orders`     | `NavOrders`   | `src/app/features/service-orders/orders.page.*`       |
| `/app/orders/new` | `OrdersWrite` | `src/app/features/service-orders/order-wizard.page.*` |
| `/app/orders/:id` | `NavOrders`   | `src/app/features/service-orders/order-detail.page.*` |

El listado restaura contexto con `orderListContextGuard`. No hay edición ni
reapertura. Cancelar y completar viven en la ficha.

## Dominio real (no inventado)

1. Una orden **puede** tener varios `items` (`ServiceOrderItem[]`).
2. El catálogo es `ServiceType` (`SERVICE_CATALOG_REPOSITORY`).
3. El estado es **de la orden**, no de cada servicio.
4. No hay tareas/actividades persistentes.
5. Las evidencias son polimórficas a **nivel de orden** (`SERVICE_ORDER` + `entityId`).
6. El historial sale de `audit_logs` vía `listActivity` (contrato HTTP de listado aún pendiente; ver 07-audit.md).
7. Roles: `OrdersWrite` (crear, transiciones, evidencias, observaciones), `OrdersComplete` (cierre). `TECHNICIAN` tiene ambos. `INVENTORY` y `FLEET_MANAGER` navegan sin escribir.
8. Transiciones: `DRAFT→OPEN|CANCELLED`, `OPEN→IN_PROGRESS|CANCELLED`, `IN_PROGRESS→COMPLETED` (vía `complete`) `|CANCELLED`. Terminales: COMPLETED, CANCELLED.
9. Completar: km ≥ vehículo, stock de productos, upsert de mantenimiento si hay próximo km/fecha.
10. Listado: `page`, `pageSize` (10/25/50/100, default 25), `search`, `status`, `vehicleId`, `sortBy`, `sortDir`. **No** hay filtro HTTP de técnico, flota, tipo de servicio ni rango de fechas.

Pendiente de backend: evidencias por ítem, estado por servicio, checklist de actividades, `GET /audit-logs`, filtros de técnico/flota/tipo/fecha, asignación de técnico desde directorio de usuarios.

## Listado

Header «Órdenes de servicio». CTA «Nueva orden» si `OrdersWrite`.

Búsqueda: número o placa (mock). Un solo filtro de estado (incluye borrador y cancelada). Paginación en repositorio. Orden por columnas con `ord`. Al volver del detalle se conservan query params.

Escritorio: tabla. Sin columna Acciones: el número es enlace y la fila abre la ficha. Columna Orden fija a la izquierda (`sticky: 'start'`); la sombra del borde solo aparece al hacer scroll. &lt;768 px: fichas (número, estado, vehículo, servicios, Continuar/Abrir). Sin scroll horizontal de tabla.

## Asistente

Cuatro pasos, página, controles nativos `.fleet-field-label`. Paso 2: uno o más servicios del catálogo (Agregar servicio). Productos opcionales ligados al servicio marcado. Confirmar **crea** `OPEN` y navega a la ficha. No sube evidencia ficticia ni llama `complete`.

## Ficha

Independiente. Meta: cliente, vehículo, km de la orden y km actual del vehículo, técnico, fechas. Bloques: servicios (nombre, notas, productos), observaciones, evidencias (cámara / galería, reintento, confirmación tras `upload`), historial (`listActivity`). Completar pide el kilometraje de cierre (`>=` km del vehículo), hace `PATCH` y luego `POST complete`. Cancelar pide confirmación. En móvil, la acción primaria queda fija al pie.

Progreso %: no. No hay tareas persistentes.

## Criterios de aceptación

1. «Nueva orden» navega a `/app/orders/new`.
2. El listado pide `list(query)` y no filtra solo la página visible.
3. Una orden puede listar y mostrar varios servicios.
4. Completar/cancelar/iniciar respetan transiciones y permisos.
5. Un archivo no se marca guardado hasta que `upload` confirma.
6. El historial no sustituye eventos anteriores.
7. Sin `OrdersWrite` no hay CTA de alta ni mutaciones en ficha.

Gate 1: READY
