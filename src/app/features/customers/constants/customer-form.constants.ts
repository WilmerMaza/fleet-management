/**
 * Configuración del formulario de alta/edición de clientes.
 *
 * Campos por tipo en el orden de la spec (PERSON y COMPANY + compartidos),
 * obligatorios según DC-6/DC-7 (solo Nombres; Tipo y Número de documento
 * para persona; Razón social y NIT para empresa), la sección en la que se
 * pinta cada campo (Identificación / Contacto) y los copys de la página,
 * errores, descarte y feedback.
 *
 * Relacionados: components/customer-form, customer-form.page.ts,
 * services/customer-actions.service.ts, CUSTOMERS_CRUD_AUDIT.md (5.2 Formularios).
 */
import { CustomerType } from '../../../data-access/models';
import { FleetConfirmDialogData } from '../../../shared/dialogs/fleet-confirm-dialog';
import { DEFAULT_PERSON_DOCUMENT_TYPE } from '../../../shared/forms/document-types';

export type CustomerFormFieldName =
  | 'firstName'
  | 'lastName'
  | 'documentType'
  | 'documentNumber'
  | 'legalName'
  | 'tradeName'
  | 'nit'
  | 'contactName'
  | 'phone'
  | 'email'
  | 'address';

export type CustomerFormSectionId = 'identification' | 'contact';

export interface CustomerFormField {
  name: CustomerFormFieldName;
  label: string;
  section: CustomerFormSectionId;
  inputType?: 'text' | 'email' | 'tel';
  autocomplete?: string;
  required?: boolean;
  /** Select de catálogo (p. ej. tipo de documento). */
  control?: 'text' | 'select';
  /** Ocupa las 2 columnas del grid en desktop. */
  wide?: boolean;
}

export interface CustomerFormSection {
  id: CustomerFormSectionId;
  title: string;
  description: string;
}

export const CUSTOMER_FORM_SECTIONS: readonly CustomerFormSection[] = [
  {
    id: 'identification',
    title: 'Identificación',
    description: 'Tipo de cliente y datos con los que se identifica.',
  },
  {
    id: 'contact',
    title: 'Contacto',
    description: 'Medios para comunicarse con el cliente. Son opcionales.',
  },
];

export const CUSTOMER_TYPE_OPTIONS: { value: CustomerType; label: string; hint: string }[] = [
  { value: 'PERSON', label: 'Persona', hint: 'Persona natural con documento de identidad' },
  { value: 'COMPANY', label: 'Empresa', hint: 'Persona jurídica con NIT' },
];

export const CUSTOMER_DEFAULT_DOCUMENT_TYPE = DEFAULT_PERSON_DOCUMENT_TYPE;

const SHARED_FIELDS: CustomerFormField[] = [
  { name: 'phone', label: 'Teléfono', section: 'contact', inputType: 'tel', autocomplete: 'tel' },
  {
    name: 'email',
    label: 'Correo electrónico',
    section: 'contact',
    inputType: 'email',
    autocomplete: 'email',
  },
  {
    name: 'address',
    label: 'Dirección',
    section: 'contact',
    autocomplete: 'street-address',
    wide: true,
  },
];

export const CUSTOMER_FORM_FIELDS: Record<CustomerType, CustomerFormField[]> = {
  PERSON: [
    {
      name: 'firstName',
      label: 'Nombres',
      section: 'identification',
      autocomplete: 'given-name',
      required: true,
    },
    {
      name: 'lastName',
      label: 'Apellidos',
      section: 'identification',
      autocomplete: 'family-name',
    },
    {
      name: 'documentType',
      label: 'Tipo de documento',
      section: 'identification',
      required: true,
      control: 'select',
    },
    {
      name: 'documentNumber',
      label: 'Número de documento',
      section: 'identification',
      required: true,
    },
    ...SHARED_FIELDS,
  ],
  COMPANY: [
    {
      name: 'legalName',
      label: 'Razón social',
      section: 'identification',
      autocomplete: 'organization',
      required: true,
    },
    { name: 'tradeName', label: 'Nombre comercial', section: 'identification' },
    { name: 'nit', label: 'NIT', section: 'identification', required: true },
    { name: 'contactName', label: 'Persona de contacto', section: 'contact', autocomplete: 'name' },
    ...SHARED_FIELDS,
  ],
};

export const CUSTOMER_FIELD_REQUIRED_ERRORS: Partial<Record<CustomerFormFieldName, string>> = {
  firstName: 'Ingresa los nombres.',
  documentType: 'Selecciona el tipo de documento.',
  documentNumber: 'Ingresa el número de documento.',
  legalName: 'Ingresa la razón social.',
  nit: 'Ingresa el NIT.',
};

export const CUSTOMER_EMAIL_ERROR = 'Ingresa un correo válido, por ejemplo nombre@empresa.com.';

export const CUSTOMER_SAVE_ERROR =
  'No se pudo guardar el cliente. Revisa los datos e intenta de nuevo.';

export const CUSTOMER_STATUS_ERROR =
  'No se pudo actualizar el estado del cliente. Intenta de nuevo.';

export const CUSTOMER_LOAD_ERROR = 'No se pudo cargar el cliente.';

/** Breadcrumb y título cuando el id no carga (AU-N1b). El mock no distingue 404 de red. */
export const CUSTOMER_NOT_FOUND_LABEL = 'No encontrado';
export const CUSTOMER_NOT_FOUND_TITLE = 'Cliente no encontrado · KONTI';
export const CUSTOMER_LOAD_RETRY_LABEL = 'Volver a intentar si fue un fallo de conexión';

export const CUSTOMER_TOASTS = {
  created: 'Cliente creado',
  updated: 'Cliente actualizado',
  deactivated: 'Cliente inactivado',
  activated: 'Cliente activado',
} as const;

/** Diálogo de resultado tras guardar (patrón Success — referencia visual). */
export const CUSTOMER_SAVE_RESULT = {
  created: {
    title: 'Cliente creado',
    message: 'Ya está registrado. Continúa en su ficha.',
    confirmLabel: 'Ver ficha',
    tone: 'success' as const,
  },
  updated: {
    title: 'Cambios guardados',
    message: 'Actualizamos los datos del cliente.',
    confirmLabel: 'Ver ficha',
    tone: 'success' as const,
  },
} as const;

export const CUSTOMER_FORM_PAGE_COPY = {
  create: {
    title: 'Nuevo cliente',
    description: 'Registra una persona natural o una empresa asociada a tu negocio.',
    submitLabel: 'Crear cliente',
  },
  edit: {
    title: 'Editar cliente',
    submitLabel: 'Guardar cambios',
  },
} as const;

/** Única confirmación al abandonar un formulario con cambios (guard de ruta). */
export const CUSTOMER_DISCARD_CONFIRM: FleetConfirmDialogData = {
  title: '¿Descartar cambios?',
  message: 'Los datos que escribiste no se guardarán.',
  confirmLabel: 'Descartar',
  cancelLabel: 'Seguir editando',
  tone: 'danger',
};
