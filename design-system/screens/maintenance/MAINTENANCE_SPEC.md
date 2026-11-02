# Mantenimientos programados — especificación de pantalla

Solo el listado que ya existe. No hay formulario de alta en la página: las programaciones salen de `evaluate` al completar órdenes. No añadir alta. Evidencia: `KNOWN`.

## Propósito

Revisar mantenimientos programados y abrir la hoja de vida del vehículo.

## Rutas y archivos

| Ruta               | Permiso          | Página                                            |
| ------------------ | ---------------- | ------------------------------------------------- |
| `/app/maintenance` | `NavMaintenance` | `src/app/features/maintenance/maintenance.page.*` |

Breadcrumb: `navCrumb('maintenance')`. El menú dice «Mantenimiento»; el H1 sigue «Mantenimientos programados». No unificarlos.

No hay `canWrite` en esta página. No mostrar CTA.

Datos: `MAINTENANCE_REPOSITORY.evaluate(businessId)` y un `VEHICLE_REPOSITORY.list` para resolver la placa. El filtro (texto y estado) es en cliente. No hay `create` en la página.

## Qué se reutiliza

Header sin acciones, filtros, tabla, skeleton, error, vacío, etiquetas `MAINTENANCE_STATUS_LABEL`, `MAINTENANCE_RULE_LABEL` y `maintenanceStatusTone`. Fecha con `FLEET_DATE_FORMAT` y `LOCALE_ID` es-CO (n.º 21).

## Qué cambia respecto al código actual

1. No hay tarjeta de alta: no crear diálogo ni botón «Nuevo».
2. Filtros actuales: Buscar («Placa o servicio…») y Estado (Programado, Próximo, Vencido, Hecho). El código no ofrece Cancelado en el filtro aunque la etiqueta exista: no añadir la opción. `summary`: `N mantenimiento` / `N mantenimientos` sobre `filteredItems`.
3. Columnas actuales: Vehículo (placa, `link` a `vehicleLifePath`), Servicio (`serviceTypeCode`), Regla, Próx. km, Próx. fecha, Estado. `hidePageSize`. Paginador si hay más de 10.
4. n.º 22: la placa es el enlace. El clic de fila navega a `/app/vehicles/:vehicleId` sin `role="button"`. Una acción, «Hoja de vida»: botón de texto, no menú.
5. Tonos ya definidos: Programado y Hecho `ok`, Próximo `warn`, Vencido y Cancelado `danger`. Etiqueta y color juntos.
6. El filtro no llama a `reload`. No añadir barra de recarga. Reintentar desde el error vuelve a `evaluate` (skeleton de primera carga).
7. Vacío sin filtros no lleva CTA: el texto ya explica que la programación nace al completar una orden.

## Composición

Header → filtros → skeleton | error | vacío | tabla. Una columna.

## Estados

| Estado            | Comportamiento                                                                                            |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| Carga inicial     | Skeleton de tabla, 10 filas                                                                               |
| Error             | Mensaje o «No se pudo evaluar el mantenimiento.» + Reintentar                                             |
| Sin datos         | «Sin mantenimientos» / «Completa una orden de servicio para generar programaciones por reglas.» Sin botón |
| Sin resultados    | «Sin resultados», sin botón                                                                               |
| Placa desconocida | Se muestra el `vehicleId` (`plate()` actual)                                                              |

`CANCELLED` puede venir del repositorio y ya tiene etiqueta «Cancelado». El filtro no lo lista. No es una pantalla nueva.

## Restricciones

- No alta, no editar, no marcar hecho, no borrar.
- No cambiar `evaluate` ni inventar reglas.
- No enlazar el código de servicio a otra ruta: no hay detalle de mantenimiento.
- La hoja de vida es la de Vehículos; no se reespecifica aquí.

## Criterios de aceptación

1. No aparece ningún CTA de alta ni formulario.
2. Buscar filtra por placa o código de servicio. Estado solo ofrece los cuatro valores del `filterControls` actual.
3. La placa es un `<a>` a `/app/vehicles/:id`. «Hoja de vida» hace lo mismo. La fila no es un botón accesible.
4. Próx. km usa `es-CO`. Próx. fecha usa `FLEET_DATE_FORMAT`. Vacío de km o fecha = «—».
5. El paginador no muestra el selector de tamaño.
6. El vacío no tiene acción.
7. Vencido se distingue por tono `danger` y por la palabra «Vencido».

Gate 1: READY
