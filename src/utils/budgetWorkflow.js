export const BUDGET_STATES = [
  'BORRADOR',
  'PENDIENTE',
  'APROBADO',
  'RECHAZADO',
];

export const BUDGET_LABELS = {
  BORRADOR: 'Borrador',
  PENDIENTE: 'Pendiente de aprobación',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
};

export const BUDGET_BADGES = {
  BORRADOR: 'badge-slate',
  PENDIENTE: 'badge-orange',
  APROBADO: 'badge-green',
  RECHAZADO: 'badge-red',
};

export function canManageBudget(user) {
  return [
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ].includes(user?.rol);
}

export function canDeliverParts(user, order, reservation = null) {
  return (
    ['ADMINISTRADOR', 'JEFE_TALLER']
      .includes(user?.rol) &&
    Boolean(order.tecnicoId) &&
    ['EN_REPARACION', 'CONTROL_CALIDAD']
      .includes(order.estado) &&
    (!reservation?.odsId || reservation.odsId === order.id) &&
    (!reservation?.cotizacionId || (
      order.presupuestoId === reservation.cotizacionId &&
      order.estadoAprobacion === 'APROBADO'
    ))
  );
}
