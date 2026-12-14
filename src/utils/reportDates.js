const limaDateFormatter = new Intl.DateTimeFormat(
  'en-CA',
  {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  },
);

const limaDateTimeFormatter =
  new Intl.DateTimeFormat(
    'es-PE',
    {
      timeZone: 'America/Lima',
      dateStyle: 'short',
      timeStyle: 'short',
    },
  );

const monthFormatter = new Intl.DateTimeFormat(
  'es-PE',
  {
    month: 'short',
    timeZone: 'UTC',
  },
);

export function getLimaToday() {
  const parts = Object.fromEntries(
    limaDateFormatter
      .formatToParts(new Date())
      .map(({ type, value }) => [
        type,
        value,
      ]),
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function getDefaultReportRange() {
  const today = getLimaToday();

  return {
    inicio: `${today.slice(0, 7)}-01`,
    fin: today,
    estado: '',
  };
}

export function formatLimaDateTime(value) {
  if (!value) return '—';

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : limaDateTimeFormatter.format(date);
}

export function formatMonth(period) {
  const date = new Date(`${period}-01T12:00:00Z`);
  return Number.isNaN(date.getTime())
    ? period
    : monthFormatter.format(date);
}

export function validateReportRange(form) {
  if (!form.inicio || !form.fin) {
    return 'Seleccione ambas fechas.';
  }

  const start = Date.parse(
    `${form.inicio}T00:00:00Z`,
  );

  const end = Date.parse(
    `${form.fin}T00:00:00Z`,
  );

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    new Date(start).toISOString().slice(0, 10) !== form.inicio ||
    new Date(end).toISOString().slice(0, 10) !== form.fin
  ) {
    return 'Ingrese fechas válidas.';
  }

  if (end < start) {
    return 'La fecha final no puede ser anterior a la inicial.';
  }

  const days =
    (end - start) / 86400000 + 1;

  if (days > 366) {
    return 'El período no puede superar 366 días.';
  }

  return '';
}
