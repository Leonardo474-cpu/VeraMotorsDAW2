export const COMPLAINT_STATES = [
  'PENDIENTE',
  'EN_PROCESO',
  'ATENDIDO',
];

export const COMPLAINT_LABELS = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  ATENDIDO: 'Atendido',
};

export const COMPLAINT_BADGES = {
  PENDIENTE: 'badge-orange',
  EN_PROCESO: 'badge-blue',
  ATENDIDO: 'badge-green',
};

export function canManageComplaints(user) {
  return [
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ].includes(user?.rol);
}

export function getNextComplaintState(state) {
  const transitions = {
    PENDIENTE: 'EN_PROCESO',
    EN_PROCESO: 'ATENDIDO',
  };

  return transitions[state] || null;
}
