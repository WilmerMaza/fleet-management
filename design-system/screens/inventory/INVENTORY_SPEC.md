# Inventario — especificación de pantalla

Patrón visual = listado de Clientes y `DECISIONS.md` (n.º 8, 38, 40, 41). Una sola ruta. Evidencia: `KNOWN` salvo donde se indique.

## Propósito

Ver productos y movimientos, dar de alta un producto e ingresar stock. El ingreso rápido no es el alta de producto.

## Rutas y archivos

| Ruta             | Permiso        | Página                                        |
| ---------------- | -------------- | --------------------------------------------- |
| `/app/inventory` | `NavInventory` | `src/app/features/inventory/inventory.page.*` |

Breadcrumb: `navCrumb('inventory')` («Inventario»). Escritura: `InventoryWrite`.

Repositorio, igual que hoy: `listProducts`, `listMovements`, `createProduct`, `registerMovement` con `type: 'ENTRY'`. El filtro (texto y existencias) es en cliente sobre `products`. `reason` del ingreso sale del FormGroup (`'Compra / ingreso'`) y **no** está en la plantilla: no mostrar ese campo.

## Qué se reutiliza

Header, filtros, dos `fleet-table`, skeleton, error, vacío de productos y vacío de movimientos, badges de stock y de tipo de movimiento (`INVENTORY_MOVEMENT_LABEL` + `inventoryMovementTone`).

## Qué cambia respecto al código actual

1. CTA «Nuevo producto» con icono `add`, solo con `InventoryWrite`. El vacío sin filtros abre el mismo sitio.
2. Alta de producto **sigue en la tarjeta de la página**. No pasa a `MatDialog` (DX-1 revirtió la n.º 13; no hay ruta de alta y no se crea). Campos de la plantilla: SKU, Nombre, Categoría, Unidad, Stock (`number`), Stock mínimo (`number`). `status: 'ACTIVE'` no se muestra y sigue en el payload. Requeridos en el FormGroup: `sku`, `name`, `unit`, `stock`, `minStock`. Categoría vacía se envía como `undefined`.
3. Controles del sistema de `customer-form` (DX-9 B): `.fleet-field-label` + nativos con `_controls.scss`. Texto de error actual: «SKU, nombre y unidad son obligatorios.» y el del repositorio. No añadir otras frases. `stock` y `minStock` parten en `0`, así que el `required` no los vacía; no cambiar ese default.
4. Descarte solo con cambios (mismo confirm que Clientes). Sin ruta nueva ni guard.
5. Éxito: cerrar y `reload()`. No hay toast hoy: no añadirlo.
6. Filtros conservados: Buscar («SKU, nombre, categoría…») y Existencias («Sobre mínimo» / «En o bajo mínimo»). `summary` sobre `filteredProducts`: `N producto` / `N productos`.
7. Tabla de productos: SKU (peso semibold, mono, como el SCSS actual), Nombre, Stock (badge `tone-danger` si `stock <= minStock`, si no `tone-ok`, texto `{stock} {unidad}` en es-CO), Mín. No hay `actions` ni `clickableRows`: no añadirlos. `hidePageSize`. Paginador si hay más de 10.
8. Ingreso rápido: sigue en `.entry-card` bajo la tabla de productos, solo con `InventoryWrite`. Producto y Cantidad usan `.fleet-field-label` + controles nativos en esa tarjeta. Botón «Registrar entrada». Requeridos: `productId` y `quantity` (default `1`). Si es inválido, `markAllAsTouched` y no se llama a `registerMovement`. No hay mensaje en el código (`NOT_DEFINED`): no inventarlo. El movimiento sigue siendo `ENTRY` con el `reason` oculto y `createdBy` del usuario actual.
9. Movimientos: columnas Tipo, Producto, Cant., Saldo, Motivo (`reason` o «—»). Sin acciones. Vacío: «Sin movimientos» / «Los ingresos y salidas aparecerán aquí.» Sin CTA.
10. Si el filtro deja la lista de productos vacía, se muestra el vacío de productos y **no** el grid de movimientos: es el `@else` actual. No separarlo.
11. Recarga con productos ya visibles (tras alta o ingreso): `aria-busy` + barra. El filtro no llama a `reload`.

## Composición

Header → filtros → `.grid.cols-2.inventory-layout`: izquierda «Productos» + ingreso; derecha «Movimientos». El grid colapsa a una columna bajo 900 px (`styles.scss`). H2 de sección en Inter (n.º 8), tamaños que ya define `inventory.page.scss`.

## Estados

| Estado               | Comportamiento                                                       |
| -------------------- | -------------------------------------------------------------------- |
| Carga inicial        | Skeleton de tabla (10). Cubre la página entera, como hoy             |
| Error de productos   | Mensaje o «No se pudo cargar el inventario.» + Reintentar            |
| Sin productos        | «Sin productos» + CTA si hay escritura                               |
| Filtro sin productos | «Sin resultados», sin CTA y sin columnas de movimientos              |
| Stock bajo           | Badge peligro; el resto, badge ok. No es el verde de marca           |
| Movimiento           | Entrada `ok`, Salida `warn`, resto `muted` (`inventoryMovementTone`) |

`listMovements` hoy no tiene rama de error propia. No inventar un segundo estado de error (`NOT_DEFINED`).

## Restricciones

- No editar producto, no ajustar, no devolver, no transferir: el formulario de ingreso solo registra `ENTRY`.
- No fila clicable ni menú de acciones.
- No mostrar ni editar `reason` en la UI.
- Números con `toLocaleString('es-CO')`, como las columnas actuales.

## Criterios de aceptación

1. «Nuevo producto» muestra en la página el formulario con los seis campos visibles y guarda con `status: 'ACTIVE'`. No abre un diálogo.
2. Alta inválida muestra «SKU, nombre y unidad son obligatorios.» y no llama a `createProduct`.
3. Descarte solo con cambios. Cancelar limpio cierra sin confirmación.
4. Ingreso rápido sigue bajo la tabla, con Producto y Cantidad en Material, y llama a `registerMovement` tipo `ENTRY`.
5. Stock en o bajo el mínimo usa tono `danger` y etiqueta con unidad.
6. No hay columna Acciones. El paginador no muestra el selector de tamaño.
7. Filtrar a cero productos oculta también los movimientos, igual que ahora.

Gate 1: READY
