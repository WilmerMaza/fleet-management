/**
 * Secciones, campos y textos del alta/edición de producto en inventario.
 *
 * Alta: `/app/inventory/new`. Edición: `/app/inventory/:id/edit`.
 * Precio de venta = `price` (API `salePrice`). Sin costo ni IVA (doc 11).
 * Clasificación: categoría / subcategoría / marca (catálogo del negocio).
 *
 * Relacionados: components/product-form, product-form.page.ts,
 * utils/product-form-payload.ts, INVENTORY_SPEC.md.
 */
import { FleetConfirmDialogData } from '../../../shared/dialogs/fleet-confirm-dialog';

export type ProductFormSectionId = 'identification' | 'classification' | 'stock' | 'commercial';

export type ProductFormFieldName =
  'sku' | 'name' | 'description' | 'unit' | 'stock' | 'minStock' | 'price';

export interface ProductFormSection {
  id: ProductFormSectionId;
  title: string;
  description: string;
}

export interface ProductFormField {
  name: ProductFormFieldName;
  label: string;
  section: ProductFormSectionId;
  id: string;
  control: 'input' | 'select' | 'textarea';
  inputType?: 'text' | 'number';
  required?: boolean;
  /** Oculto en edición (p. ej. stock solo vía movimientos). */
  createOnly?: boolean;
  wide?: boolean;
  hint?: string;
  step?: string;
  min?: number;
}

/** Unidades frecuentes en lubricentro / taller. */
export const PRODUCT_UNITS: readonly { value: string; label: string }[] = [
  { value: 'UND', label: 'Unidad (UND)' },
  { value: 'L', label: 'Litro (L)' },
  { value: 'ML', label: 'Mililitro (ML)' },
  { value: 'KG', label: 'Kilogramo (KG)' },
  { value: 'GAL', label: 'Galón (GAL)' },
];

export const PRODUCT_FORM_SECTIONS: readonly ProductFormSection[] = [
  {
    id: 'identification',
    title: 'Identificación',
    description: 'SKU, nombre y datos con los que se busca el producto en el taller.',
  },
  {
    id: 'classification',
    title: 'Clasificación',
    description: 'Categoría, subcategoría y marca del catálogo de tu negocio.',
  },
  {
    id: 'stock',
    title: 'Existencias',
    description: 'Unidad de medida y umbral para alertar stock bajo.',
  },
  {
    id: 'commercial',
    title: 'Información comercial',
    description: 'Precio de venta vigente. Sin impuestos ni costo de adquisición.',
  },
];

export const PRODUCT_FORM_FIELDS: readonly ProductFormField[] = [
  {
    name: 'sku',
    label: 'SKU',
    section: 'identification',
    id: 'product-sku',
    control: 'input',
    required: true,
  },
  {
    name: 'name',
    label: 'Nombre',
    section: 'identification',
    id: 'product-name',
    control: 'input',
    required: true,
  },
  {
    name: 'description',
    label: 'Descripción',
    section: 'identification',
    id: 'product-description',
    control: 'textarea',
    wide: true,
  },
  {
    name: 'unit',
    label: 'Unidad',
    section: 'stock',
    id: 'product-unit',
    control: 'select',
    required: true,
  },
  {
    name: 'stock',
    label: 'Stock inicial',
    section: 'stock',
    id: 'product-stock',
    control: 'input',
    inputType: 'number',
    required: true,
    createOnly: true,
    min: 0,
    step: '1',
  },
  {
    name: 'minStock',
    label: 'Stock mínimo',
    section: 'stock',
    id: 'product-min-stock',
    control: 'input',
    inputType: 'number',
    required: true,
    min: 0,
    step: '1',
  },
  {
    name: 'price',
    label: 'Precio de venta',
    section: 'commercial',
    id: 'product-price',
    control: 'input',
    inputType: 'text',
    hint: 'Opcional. Máscara COP (pesos enteros, sin impuestos).',
  },
];

export const PRODUCT_FORM_DEFAULTS = {
  unit: 'UND',
  stock: 0,
  minStock: 0,
} as const;

export const PRODUCT_FORM_INVALID_MESSAGE =
  'SKU, nombre y unidad son obligatorios. Completa la clasificación si el negocio ya tiene categorías.';

export const PRODUCT_CLASSIFICATION_REQUIRED_MESSAGE =
  'Selecciona una categoría. Tu negocio ya tiene categorías configuradas.';

export const PRODUCT_CLASSIFICATION_EMPTY_HINT =
  'Aún no hay categorías. Puedes crear el producto y configurarlas después en Configuración de inventario.';

export const PRODUCT_SAVE_ERROR =
  'No se pudo guardar el producto. Revisa los datos e intenta de nuevo.';

export const PRODUCT_LOAD_ERROR = 'No se pudo cargar el producto.';

export const PRODUCT_NOT_FOUND_TITLE = 'Producto no encontrado';
export const PRODUCT_NOT_FOUND_LABEL = 'Volver al inventario';

export const PRODUCT_TOASTS = {
  created: 'Producto creado',
  updated: 'Producto actualizado',
  entryRegistered: 'Entrada registrada',
} as const;

export const PRODUCT_SAVE_RESULT = {
  created: {
    title: 'Producto creado',
    message: 'Ya está en el inventario. Puedes registrar ingresos cuando llegue stock.',
    confirmLabel: 'Ver inventario',
  },
  updated: {
    title: 'Producto actualizado',
    message: 'Los cambios quedaron guardados.',
    confirmLabel: 'Ver inventario',
  },
} as const;

export const PRODUCT_FORM_PAGE_COPY = {
  create: {
    title: 'Nuevo producto',
    description: 'Da de alta un ítem para controlar existencias y precio de venta.',
    submitLabel: 'Crear producto',
  },
  edit: {
    title: 'Editar producto',
    description:
      'Actualiza identificación, umbrales y precio de venta. El stock se ajusta con movimientos.',
    submitLabel: 'Guardar cambios',
  },
} as const;

export const PRODUCT_DISCARD_CONFIRM: FleetConfirmDialogData = {
  title: '¿Descartar cambios?',
  message: 'Los datos que escribiste no se guardarán.',
  confirmLabel: 'Descartar',
  cancelLabel: 'Seguir editando',
  tone: 'danger',
};
