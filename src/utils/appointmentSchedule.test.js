import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getEndLimits,
  getOccupancy,
  getStartLimit,
  localDateTime,
  timestamp,
  validateAppointmentSchedule,
} from './appointmentSchedule.js';

const config = {
  zona_horaria: 'America/Lima',
  fecha_minima: '2026-12-14',
  fecha_maxima: '2027-01-14',
  hora_apertura: '08:00',
  hora_cierre: '18:00',
  duracion_minima_minutos: 60,
  duracion_maxima_minutos: null,
  capacidad_simultanea: 4,
};

const now = new Date('2026-12-14T10:30:20-05:00');

const validForm = {
  fecha: '2026-12-15',
  horaInicio: '08:00',
  horaFin: '09:00',
};

function interval(
  start,
  end,
  sameCustomer = false,
) {
  return {
    fecha_hora_inicio: `2026-12-15T${start}:00-05:00`,
    fecha_hora_fin: `2026-12-15T${end}:00-05:00`,
    mismo_cliente: sameCustomer,
  };
}

function validate(
  form = validForm,
  intervals = [],
  configuration = config,
) {
  return validateAppointmentSchedule(
    configuration,
    form,
    intervals,
    now,
  );
}

test('convierte la hora actual a Lima', () => {
  assert.deepEqual(
    localDateTime('America/Lima', now),
    {
      fecha: '2026-12-14',
      hora: '10:30',
    },
  );
});

test('bloquea el minuto que ya comenzó', () => {
  assert.equal(
    getStartLimit(config, '2026-12-14', now),
    '10:31',
  );
});

test('permite reservar desde apertura un día futuro', () => {
  assert.equal(
    getStartLimit(config, '2026-12-15', now),
    '08:00',
  );
});

test('bloquea el día cuando falta menos de una hora', () => {
  assert.equal(
    getStartLimit(
      config,
      '2026-12-14',
      new Date('2026-12-14T17:01:00-05:00'),
    ),
    null,
  );
});

test('calcula el máximo sin duración configurada', () => {
  assert.deepEqual(
    getEndLimits(config, '10:00'),
    {
      min: '11:00',
      max: '18:00',
    },
  );
});

test('respeta el máximo recibido del backend', () => {
  assert.deepEqual(
    getEndLimits(
      {
        ...config,
        duracion_maxima_minutos: 120,
      },
      '10:00',
    ),
    {
      min: '11:00',
      max: '12:00',
    },
  );
});

test('permite una cita válida', () => {
  assert.equal(validate(), '');
});

test('rechaza una duración inferior a una hora', () => {
  assert.notEqual(
    validate({
      ...validForm,
      horaFin: '08:30',
    }),
    '',
  );
});

test('rechaza fechas posteriores al límite', () => {
  assert.notEqual(
    validate({
      ...validForm,
      fecha: '2027-01-15',
    }),
    '',
  );
});

test('rechaza horas transcurridas', () => {
  assert.notEqual(
    validate({
      ...validForm,
      fecha: '2026-12-14',
    }),
    '',
  );
});

test('rechaza horarios fuera de atención', () => {
  assert.notEqual(
    validate({
      ...validForm,
      horaInicio: '17:30',
      horaFin: '18:30',
    }),
    '',
  );
});

test('rechaza duración superior al máximo dinámico', () => {
  assert.notEqual(
    validate(
      {
        ...validForm,
        horaFin: '11:00',
      },
      [],
      {
        ...config,
        duracion_maxima_minutos: 120,
      },
    ),
    '',
  );
});

test('permite ocupar el cuarto cupo', () => {
  assert.equal(
    validate(
      validForm,
      Array.from(
        { length: 3 },
        () => interval('08:00', '09:00'),
      ),
    ),
    '',
  );
});

test('rechaza una quinta cita simultánea', () => {
  assert.notEqual(
    validate(
      validForm,
      Array.from(
        { length: 4 },
        () => interval('08:00', '09:00'),
      ),
    ),
    '',
  );
});

test('rechaza superposición del mismo cliente', () => {
  assert.notEqual(
    validate(
      validForm,
      [interval('08:30', '09:30', true)],
    ),
    '',
  );
});

test('permite horarios contiguos del mismo cliente', () => {
  assert.equal(
    validate(
      validForm,
      [interval('09:00', '10:00', true)],
    ),
    '',
  );
});

test('calcula capacidad por concurrencia real', () => {
  const result = getOccupancy(
    timestamp('2026-12-15', '08:00'),
    timestamp('2026-12-15', '11:00'),
    [
      interval('08:00', '10:00'),
      interval('08:00', '09:00'),
      interval('09:00', '11:00'),
      interval('09:00', '10:00'),
    ],
  );

  assert.equal(result.occupied, 3);
  assert.equal(result.sameCustomer, false);
});
