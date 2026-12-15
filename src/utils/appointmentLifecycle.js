export function canCancelAppointment(user, appointment) {
  const role = String(
    user?.rol_id || user?.rol || '',
  ).toLowerCase();

  return (
    ['administrador', 'recepcionista'].includes(role) &&
    appointment?.estado === 'Pendiente'
  );
}


export function getReceptionError(
  appointment,
  now = Date.now(),
) {
  if (!appointment || appointment.estado !== 'Pendiente') {
    return 'La cita no se encuentra pendiente.';
  }

  const start = Date.parse(
    appointment.fechaHoraInicio ||
    `${appointment.fecha}T${appointment.hora}:00-05:00`,
  );

  const end = Date.parse(
    appointment.fechaHoraFin ||
    `${appointment.fechaFin || appointment.fecha}T${appointment.horaFin}:00-05:00`,
  );

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end <= start
  ) {
    return 'El horario de la cita no es válido.';
  }

  if (now < start) {
    return 'El horario de la cita todavía no ha comenzado.';
  }

  if (now >= end) {
    return 'El horario de la cita ha finalizado.';
  }

  return '';
}


export function canAttendAppointment(
  appointment,
  now = Date.now(),
) {
  return getReceptionError(appointment, now) === '';
}
