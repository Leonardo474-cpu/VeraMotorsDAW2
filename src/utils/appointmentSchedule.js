const PERU_OFFSET = '-05:00';

export function localDateTime(
  timezone,
  now = new Date(),
) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  const parts = Object.fromEntries(
    formatter
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );

  return {
    fecha: `${parts.year}-${parts.month}-${parts.day}`,
    hora: `${parts.hour}:${parts.minute}`,
  };
}

export function toMinutes(value) {
  if (!/^\d{2}:\d{2}$/.test(value)) {
    return NaN;
  }

  const [hours, minutes] = value.split(':').map(Number);

  if (hours > 23 || minutes > 59) {
    return NaN;
  }

  return hours * 60 + minutes;
}

export function toTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  return `${String(hours).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;
}

export function timestamp(fecha, hora) {
  return Date.parse(`${fecha}T${hora}:00${PERU_OFFSET}`);
}

export function getStartLimit(config, fecha, now) {
  const opening = toMinutes(config.hora_apertura);

  const current = localDateTime(
    config.zona_horaria,
    now,
  );

  if (fecha < current.fecha) {
    return null;
  }

  let earliest = opening;

  if (fecha === current.fecha) {
    const currentMinutes = toMinutes(current.hora);

    const hasPartialMinute =
      now.getSeconds() !== 0 ||
      now.getMilliseconds() !== 0;

    earliest = Math.max(
      opening,
      currentMinutes + Number(hasPartialMinute),
    );
  }

  const closing = toMinutes(config.hora_cierre);

  if (
    earliest + config.duracion_minima_minutos >
    closing
  ) {
    return null;
  }

  return toTime(earliest);
}

export function getEndLimits(config, inicio) {
  const start = toMinutes(inicio);
  const closing = toMinutes(config.hora_cierre);

  const maximum = config.duracion_maxima_minutos;

  return {
    min: toTime(
      start + config.duracion_minima_minutos,
    ),
    max: toTime(
      maximum === null
        ? closing
        : Math.min(closing, start + maximum),
    ),
  };
}

export function getOccupancy(start, end, intervals) {
  const events = [];

  let sameCustomer = false;

  for (const interval of intervals) {
    const overlapStart = Math.max(
      start,
      Date.parse(interval.fecha_hora_inicio),
    );

    const overlapEnd = Math.min(
      end,
      Date.parse(interval.fecha_hora_fin),
    );

    if (overlapStart >= overlapEnd) {
      continue;
    }

    if (interval.mismo_cliente) {
      sameCustomer = true;
    }

    events.push([overlapStart, 1]);
    events.push([overlapEnd, -1]);
  }

  events.sort(
    (a, b) => a[0] - b[0] || a[1] - b[1],
  );

  let occupied = 0;
  let peak = 0;

  for (const [, change] of events) {
    occupied += change;
    peak = Math.max(peak, occupied);
  }

  return {
    occupied: peak,
    sameCustomer,
  };
}

export function validateAppointmentSchedule(
  config,
  form,
  intervals,
  now = new Date(),
) {
  if (!config) {
    return 'No se pudo obtener la configuración del taller.';
  }

  if (!form.fecha || !form.horaInicio || !form.horaFin) {
    return 'Seleccione la fecha y las horas de la cita.';
  }

  if (
    form.fecha < config.fecha_minima ||
    form.fecha > config.fecha_maxima
  ) {
    return 'La fecha está fuera del plazo permitido.';
  }

  const start = toMinutes(form.horaInicio);
  const end = toMinutes(form.horaFin);

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end)
  ) {
    return 'Ingrese horas válidas.';
  }

  const startTimestamp = timestamp(
    form.fecha,
    form.horaInicio,
  );

  const endTimestamp = timestamp(
    form.fecha,
    form.horaFin,
  );

  if (
    !Number.isFinite(startTimestamp) ||
    !Number.isFinite(endTimestamp)
  ) {
    return 'Ingrese una fecha válida.';
  }

  if (startTimestamp < now.getTime()) {
    return 'No se permiten citas en horarios transcurridos.';
  }

  if (
    start < toMinutes(config.hora_apertura) ||
    end > toMinutes(config.hora_cierre)
  ) {
    return `El horario de atención es de ${config.hora_apertura} a ${config.hora_cierre}.`;
  }

  const duration = end - start;

  if (duration < config.duracion_minima_minutos) {
    return `La duración mínima es de ${config.duracion_minima_minutos} minutos.`;
  }

  if (
    config.duracion_maxima_minutos !== null &&
    duration > config.duracion_maxima_minutos
  ) {
    return `La duración máxima es de ${config.duracion_maxima_minutos} minutos.`;
  }

  const occupancy = getOccupancy(
    startTimestamp,
    endTimestamp,
    intervals,
  );

  if (occupancy.sameCustomer) {
    return 'El cliente ya tiene una cita en ese horario.';
  }

  if (
    occupancy.occupied >= config.capacidad_simultanea
  ) {
    return 'El horario alcanzó su capacidad máxima de citas.';
  }

  return '';
}
