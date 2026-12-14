export const ORDER_STATES = [
  'RECIBIDO',
  'DIAGNOSTICO',
  'PRESUPUESTO',
  'EN_REPARACION',
  'CONTROL_CALIDAD',
  'ENTREGADO',
];

export const ORDER_LABELS = {
  RECIBIDO: 'Recepción',
  DIAGNOSTICO: 'Diagnóstico',
  PRESUPUESTO: 'Presupuesto',
  EN_REPARACION: 'En reparación',
  CONTROL_CALIDAD: 'Control de calidad',
  ENTREGADO: 'Entregado',
};

export const ORDER_BADGES = {
  RECIBIDO: 'badge-slate',
  DIAGNOSTICO: 'badge-blue',
  PRESUPUESTO: 'badge-orange',
  EN_REPARACION: 'badge-blue',
  CONTROL_CALIDAD: 'badge-blue',
  ENTREGADO: 'badge-green',
};

export const APPROVAL_LABELS = {
  PENDIENTE: 'Pendiente',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
};

export function canReceiveVehicle(user) {
  return [
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ].includes(user?.rol);
}

export function canAssignTechnician(user, order) {
  return (
    order.estado !== 'ENTREGADO' &&
    ['ADMINISTRADOR', 'JEFE_TALLER']
      .includes(user?.rol)
  );
}

export function canManageDiagnosis(user, order) {
  if (
    order.estado === 'ENTREGADO' ||
    !order.tecnicoId
  ) {
    return false;
  }

  return (
    ['ADMINISTRADOR', 'JEFE_TALLER']
      .includes(user?.rol) ||
    (
      user?.rol === 'TECNICO' &&
      order.tecnicoId === user.id
    )
  );
}

export function getAllowedTransitions(user, order) {
  if (!user || order.estado === 'ENTREGADO') {
    return [];
  }

  const transitions = {
    RECIBIDO: ['DIAGNOSTICO'],
    DIAGNOSTICO: ['PRESUPUESTO'],
    PRESUPUESTO: ['EN_REPARACION'],
    EN_REPARACION: ['CONTROL_CALIDAD'],
    CONTROL_CALIDAD: ['ENTREGADO', 'EN_REPARACION'],
  };

  let allowed = transitions[order.estado] || [];

  if (user.rol === 'JEFE_TALLER') {
    allowed = allowed.filter(
      (state) => state !== 'ENTREGADO',
    );
  } else if (user.rol === 'RECEPCIONISTA') {
    allowed = allowed.filter(
      (state) => state === 'ENTREGADO',
    );
  } else if (user.rol === 'TECNICO') {
    if (order.tecnicoId !== user.id) {
      return [];
    }

    allowed = allowed.filter(
      (state) =>
        (
          order.estado === 'DIAGNOSTICO' &&
          state === 'PRESUPUESTO'
        ) ||
        (
          order.estado === 'EN_REPARACION' &&
          state === 'CONTROL_CALIDAD'
        ),
    );
  } else if (user.rol !== 'ADMINISTRADOR') {
    return [];
  }

  return allowed.filter((state) => {
    if (
      state === 'DIAGNOSTICO' &&
      !order.tecnicoId
    ) {
      return false;
    }

    if (
      (
        state === 'EN_REPARACION' ||
        state === 'ENTREGADO'
      ) &&
      order.estadoAprobacion !== 'APROBADO'
    ) {
      return false;
    }

    return true;
  });
}
