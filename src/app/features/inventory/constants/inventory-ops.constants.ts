/**
 * Microcopy de operaciones de inventario (intención del usuario).
 *
 * Relacionados: inventory-ops-panel, inventory.page.
 */
export const INVENTORY_OPS = {
  sectionTitle: 'Operaciones de inventario',
  sectionPrompt: '¿Qué necesitas hacer?',
  catalogHint: 'Agrega una nueva referencia al catálogo del negocio.',
  enter: {
    title: 'Ingresar productos',
    description: 'Registra productos que llegan al negocio.',
    manual: {
      label: 'Entrada manual',
      description: 'Ingresa unidades sin registrar una compra.',
    },
    purchase: {
      label: 'Recepción de compra',
      description: 'Registra una compra recibida de un proveedor.',
    },
  },
  exit: {
    title: 'Retirar productos',
    description: 'Registra la salida manual de unidades del inventario.',
    actionLabel: 'Salida manual',
    orderNote: 'Los productos de una orden se descuentan al completarla.',
  },
  adjust: {
    title: 'Corregir existencias',
    description: 'Actualiza las existencias cuando el conteo físico no coincide con el sistema.',
    actionLabel: 'Ajuste de inventario',
  },
} as const;
