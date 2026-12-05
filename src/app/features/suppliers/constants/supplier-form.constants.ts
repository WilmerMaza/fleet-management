/**
 * Copy y campos del formulario de proveedores.
 */
export const SUPPLIER_FORM_FIELDS = [
  'name',
  'nit',
  'contactName',
  'phone',
  'email',
  'address',
  'notes',
] as const;

export type SupplierFormFieldName = (typeof SUPPLIER_FORM_FIELDS)[number];

export const SUPPLIER_PAGE_COPY = {
  listTitle: 'Proveedores',
  listDescription: 'Catálogo de proveedores para recepciones de compra e inventario.',
  createTitle: 'Nuevo proveedor',
  editTitle: 'Editar proveedor',
  createDescription: 'Registra un proveedor del taller. Podrás seleccionarlo en recepciones.',
  editDescription: 'Actualiza los datos del proveedor. Las recepciones históricas no cambian.',
  submitCreate: 'Crear proveedor',
  submitEdit: 'Guardar cambios',
  successCreate: 'Proveedor creado',
  successEdit: 'Proveedor actualizado',
  loadError: 'No se pudo cargar el proveedor.',
  listLoadError: 'No se pudieron cargar los proveedores.',
  notFoundTitle: 'Proveedor no encontrado',
  discard: {
    title: '¿Descartar cambios?',
    message: 'Hay datos sin guardar en este proveedor.',
    confirmLabel: 'Descartar',
    cancelLabel: 'Seguir editando',
  },
} as const;
