/**
 * Copy y defaults de operaciones de inventario (entrada, salida, ajuste, compra).
 */
export type StockOpKind = 'entry' | 'exit' | 'adjust';

export type StockOpPageHelp = {
  heading: string;
  paragraphs: readonly string[];
  bullets: readonly string[];
};

export const STOCK_OP_PAGE_COPY: Record<
  StockOpKind,
  {
    title: string;
    description: string;
    sectionTitle: string;
    sectionDescription: string;
    submit: string;
    successTitle: string;
    help: StockOpPageHelp;
  }
> = {
  entry: {
    title: 'Registrar entrada',
    description: 'Ingreso manual de existencias. Se genera un movimiento de tipo Entrada.',
    sectionTitle: 'Datos del movimiento',
    sectionDescription: 'Producto, cantidad, fecha y motivo de la entrada.',
    submit: 'Registrar entrada',
    successTitle: 'Entrada registrada',
    help: {
      heading: '¿Para qué sirve la entrada?',
      paragraphs: [
        'Suma unidades al stock cuando el negocio recibe productos sin registrar una compra formal.',
      ],
      bullets: [
        'Elige producto, cantidad, fecha y motivo; se crea un movimiento de tipo Entrada.',
        'Úsala para ingresos puntuales o devoluciones internas.',
        'Si recibes de un proveedor con varias líneas, usa Recepción de compra.',
      ],
    },
  },
  exit: {
    title: 'Registrar salida',
    description: 'Salida manual. No puede superar el stock disponible.',
    sectionTitle: 'Datos del movimiento',
    sectionDescription: 'Producto, cantidad, fecha y motivo de la salida.',
    submit: 'Registrar salida',
    successTitle: 'Salida registrada',
    help: {
      heading: '¿Para qué sirve la salida?',
      paragraphs: [
        'Descuenta unidades del stock cuando el producto sale del negocio fuera de una orden de servicio.',
      ],
      bullets: [
        'No puede superar la existencia disponible.',
        'Úsala para merma, consumo interno o retiros manuales.',
        'Los productos de una orden se descuentan al completarla; no hace falta salirlos aquí.',
      ],
    },
  },
  adjust: {
    title: 'Ajustar existencias',
    description:
      'Indica la existencia física. El sistema calcula la diferencia y genera el movimiento.',
    sectionTitle: 'Datos del ajuste',
    sectionDescription: 'Producto, existencia física contada y motivo del ajuste.',
    submit: 'Aplicar ajuste',
    successTitle: 'Ajuste aplicado',
    help: {
      heading: '¿Para qué sirve el ajuste?',
      paragraphs: [
        'Corrige el saldo cuando el conteo físico no coincide con lo que muestra el sistema.',
      ],
      bullets: [
        'Indicas la existencia física contada; KONTI calcula la diferencia.',
        'Genera un movimiento de ajuste (sube o baja el stock).',
        'Úsalo tras inventarios cíclicos o para corregir errores de captura.',
      ],
    },
  },
};

export const PURCHASE_RECEIPT_PAGE_COPY = {
  title: 'Recepción de compra',
  description: 'Registra la recepción de varios productos. No genera factura ni cuentas por pagar.',
  generalSectionTitle: 'Datos generales',
  generalSectionDescription: 'Proveedor del catálogo, documento y fecha de la recepción.',
  linesSectionTitle: 'Productos recibidos',
  linesSectionDescription: 'Una línea por producto. La unidad se toma del catálogo.',
  submit: 'Registrar recepción',
  successTitle: 'Recepción registrada',
  help: {
    heading: '¿Para qué sirve la recepción?',
    paragraphs: [
      'Registra mercadería recibida de un proveedor en varias líneas y actualiza el stock de cada producto.',
    ],
    bullets: [
      'Asocia el proveedor del catálogo, documento y fecha de recepción.',
      'Cada línea suma existencias; la unidad sale del producto.',
      'No emite factura electrónica ni crea cuentas por pagar: es solo inventario.',
    ],
  } satisfies StockOpPageHelp,
} as const;

export const STOCK_OPS_DISCARD = {
  title: '¿Descartar cambios?',
  message: 'Hay datos sin guardar en esta operación de inventario.',
  confirmLabel: 'Descartar',
  cancelLabel: 'Seguir editando',
} as const;

export const STOCK_OPS_LOAD_ERROR = 'No se pudieron cargar los productos.';
export const STOCK_OPS_SAVE_ERROR = 'No se pudo completar la operación.';
