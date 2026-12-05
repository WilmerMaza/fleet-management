# Inventario — especificación de pantalla

Patrón visual = listado de Clientes / Vehículos y `DECISIONS.md` (n.º 8, 38, 40, 41). Evidencia: `KNOWN` salvo donde se indique.

## Propósito

Ver productos y movimientos, dar de alta un producto e ingresar stock. El ingreso rápido no es el alta de producto.

## Rutas y archivos

| Ruta                 | Permiso          | Página                                                                         |
| -------------------- | ---------------- | ------------------------------------------------------------------------------ |
| `/app/inventory`     | `NavInventory`   | `src/app/features/inventory/inventory.page.*`                                  |
| `/app/inventory/new` | `InventoryWrite` | `src/app/features/inventory/product-form.page.*` (+ `components/product-form`) |

Breadcrumb: `navCrumb('inventory')` («Inventario»); alta añade «Nuevo producto». Escritura: `InventoryWrite`. Guard: `unsavedChangesGuard` en el alta.

Repositorio: `listProducts`, `listMovements`, `createProduct`, `registerMovement` con `type: 'ENTRY'`. El filtro (texto y existencias) es en cliente sobre `products`. `reason` del ingreso sale de constantes (`'Compra / ingreso'`) y **no** está en la plantilla.

## Qué se reutiliza

Header, filtros, dos `fleet-table`, skeleton, error, vacío de productos y vacío de movimientos, badges de stock y de tipo de movimiento (`INVENTORY_MOVEMENT_LABEL` + `inventoryMovementTone`). Formulario: Material + tokens KONTI (mismo patrón que vehículos).

## Alta de producto (página propia)

1. CTA «Nuevo producto» (`routerLink` a `APP_ROUTES.inventoryNew`) con icono `add`, solo con `InventoryWrite`. El vacío sin filtros navega al mismo sitio.
2. Campos: SKU, Nombre, Categoría, Unidad (`mat-select` canónico), Stock inicial, Stock mínimo. `status: 'ACTIVE'` no se muestra y va en el payload vía `buildProductCreatePayload`.
3. Controles Material: `.fleet-field-label` + `mat-form-field.fleet-field` + `matInput` / `mat-select`. Invalidación: «SKU, nombre y unidad son obligatorios.»
4. Payload: `buildProductFieldsPayload` (`normalizeUpperCode` SKU, textos normalizados, unidad de catálogo, enteros ≥ 0). No enviar `getRawValue()` crudo.
5. Descarte con cambios: `unsavedChangesGuard` + confirmación compartida. Recarga/cierre: `beforeunload`.
6. Éxito: `dialogs.result` → listado (`replaceUrl`). Error: mensaje en línea; botón «Guardando…» con spinner.

## Listado e ingreso

1. Filtros: Buscar («SKU, nombre, categoría…») y Existencias («Sobre mínimo» / «En o bajo mínimo»). `summary` sobre `filteredProducts`: `N producto` / `N productos`.
2. Tabla de productos: SKU (peso semibold, mono), Nombre, Stock (badge `tone-danger` si `stock <= minStock`, si no `tone-ok`, texto `{stock} {unidad}` en es-CO), Mín. Sin `actions` ni `clickableRows`. `hidePageSize`. Paginador si hay más de 10.
3. Ingreso rápido: `.entry-card` bajo la tabla, solo con `InventoryWrite`. Producto y Cantidad en Material. Botón «Registrar entrada». Requeridos: `productId` y `quantity` (default `1`). Motivo oculto. Toast de éxito al registrar.
4. Movimientos: columnas Tipo, Producto, Cant., Saldo, Motivo (`reason` o «—»). Vacío: «Sin movimientos» / «Los ingresos y salidas aparecerán aquí.» Sin CTA.
5. Si el filtro deja la lista vacía, se muestra el vacío de productos y **no** el grid de movimientos.
6. Recarga con productos ya visibles: `aria-busy` + barra. El filtro no llama a `reload`.

## Composición

Header → filtros → `.grid.cols-2.inventory-layout`: izquierda «Productos» + ingreso; derecha «Movimientos». El grid colapsa a una columna bajo 900 px (`styles.scss`).

## Estados

| Estado               | Comportamiento                                                       |
| -------------------- | -------------------------------------------------------------------- |
| Carga inicial        | Skeleton de tabla (10)                                               |
| Error de productos   | Mensaje o «No se pudo cargar el inventario.» + Reintentar            |
| Sin productos        | «Sin productos» + CTA si hay escritura                               |
| Filtro sin productos | «Sin resultados», sin CTA y sin columnas de movimientos              |
| Stock bajo           | Badge peligro; el resto, badge ok. No es el verde de marca           |
| Movimiento           | Entrada `ok`, Salida `warn`, resto `muted` (`inventoryMovementTone`) |

## Restricciones

- No editar producto, no ajustar, no devolver, no transferir: el formulario de ingreso solo registra `ENTRY`.
- No fila clicable ni menú de acciones.
- No mostrar ni editar `reason` en la UI.
- Números con `toLocaleString('es-CO')`.

## Criterios de aceptación

1. «Nuevo producto» navega a `/app/inventory/new` con el formulario de seis campos y guarda con `status: 'ACTIVE'`.
2. Alta inválida muestra «SKU, nombre y unidad son obligatorios.» y no llama a `createProduct`.
3. Descarte solo con cambios (guard de ruta).
4. Ingreso rápido sigue bajo la tabla, con Producto y Cantidad en Material, y llama a `registerMovement` tipo `ENTRY`.
5. Stock en o bajo el mínimo usa tono `danger` y etiqueta con unidad.
6. No hay columna Acciones. El paginador no muestra el selector de tamaño.
7. Filtrar a cero productos oculta también los movimientos.

Gate 1: READY
