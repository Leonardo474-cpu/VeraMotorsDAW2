export const ODS_STATES = [
  'Recepción',
  'Diagnóstico',
  'Repuestos',
  'Aprobación',
  'Reparación',
  'Control de Calidad',
  'Entrega',
  'Archivado',
];

export const ODS_ACTIVE_STATES = [
  'Recepción',
  'Diagnóstico',
  'Repuestos',
  'Aprobación',
  'Reparación',
  'Control de Calidad',
  'Entrega',
];

export const PRIORITY_OPTIONS = ['Normal', 'Alta', 'Urgente'];

export const CITA_STATES = ['Pendiente', 'Confirmada', 'Atendida', 'Cancelada'];

export const COTIZACION_STATES = [  
  'Borrador',
  'Pendiente de aprobación',
  'Aprobada',
  'Rechazada',
];

export const RECLAMO_STATES = ['Pendiente', 'En proceso', 'Atendido'];

export const ROLES = {
  ADMINISTRADOR: 'ADMINISTRADOR',
  RECEPCIONISTA: 'RECEPCIONISTA',
  JEFE_TALLER: 'JEFE_TALLER',
  TECNICO: 'TECNICO',
  CLIENTE: 'CLIENTE',
};

export const ROLE_LABELS = {
  ADMINISTRADOR: 'Administrador',
  RECEPCIONISTA: 'Recepcionista / Asesor',
  JEFE_TALLER: 'Jefe de taller',
  TECNICO: 'Técnico Automotriz',
  CLIENTE: 'Cliente (App Móvil)',
};

export const ROLE_PERMISSIONS = {
  ADMINISTRADOR: [
    '/',
    '/clientes',
    '/vehiculos',
    '/citas',
    '/ods',
    '/kanban',
    '/diagnosticos',
    '/cotizaciones',
    '/reclamos',
    '/calificaciones',
    '/inventario',
    '/usuarios',
    '/reportes',
  ],
  RECEPCIONISTA: [
    '/',
    '/clientes',
    '/vehiculos',
    '/citas',
    '/ods',
    '/kanban',
    '/cotizaciones',
    '/reclamos',
  ],
  JEFE_TALLER: [
    '/',
    '/vehiculos',
    '/ods',
    '/kanban',
    '/diagnosticos',
    '/cotizaciones',
    '/inventario',
  ],
  TECNICO: [
    '/',
    '/ods',
    '/kanban',
    '/diagnosticos',
    '/inventario',
  ],
  CLIENTE: [],
};

export const PRODUCT_CATEGORIES = [
  'Lubricantes y Fluidos',
  'Filtros',
  'Frenos',
  'Encendido',
  'Suspensión',
  'Transmisión',
  'Eléctrico',
  'Motor',
];

export const DOCUMENT_TYPES = ['DNI', 'RUC', 'CE', 'Pasaporte'];

export const PERSON_TYPES = ['Persona natural', 'Persona jurídica'];

export const ODS_STATE_BADGE = {
  Recepción: 'badge-slate',
  Diagnóstico: 'badge-blue',
  Repuestos: 'badge-orange',
  Aprobación: 'badge-orange',
  Reparación: 'badge-navy',
  'Control de Calidad': 'badge-blue',
  Entrega: 'badge-green',
  Archivado: 'badge-slate',
};

export const CITA_STATE_BADGE = {
  Pendiente: 'badge-orange',
  Confirmada: 'badge-blue',
  Atendida: 'badge-green',
  Cancelada: 'badge-red',
};

export const COTIZACION_STATE_BADGE = {
  Borrador: 'badge-slate',
  'Pendiente de aprobación': 'badge-orange',
  Aprobada: 'badge-green',
  Rechazada: 'badge-red',
};

export const RECLAMO_STATE_BADGE = {
  Pendiente: 'badge-orange',
  'En proceso': 'badge-blue',
  Atendido: 'badge-green',
};


export const RECLAMO_NEXT_STATE = {
  Pendiente: 'En proceso',
  'En proceso': 'Atendido',
  Atendido: null,
};


export const PRIORITY_BADGE = {
  Normal: 'badge-slate',
  Alta: 'badge-orange',
  Urgente: 'badge-red',
};
