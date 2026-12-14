export const CITA_STATES = ['Pendiente', 'Confirmada', 'Atendida', 'Cancelada'];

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

export const DOCUMENT_TYPES = ['DNI', 'RUC', 'CE', 'Pasaporte'];

export const PERSON_TYPES = ['Persona natural', 'Persona jurídica'];

export const CITA_STATE_BADGE = {
  Pendiente: 'badge-orange',
  Confirmada: 'badge-blue',
  Atendida: 'badge-green',
  Cancelada: 'badge-red',
};
