import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canAttendAppointment,
  canCancelAppointment,
  getReceptionError,
} from './appointmentLifecycle.js';


const appointment = {
  estado: 'Pendiente',
  fecha: '2026-12-15',
  fechaFin: '2026-12-15',
  hora: '08:00',
  horaFin: '09:00',
  fechaHoraInicio: '2026-12-15T13:00:00Z',
  fechaHoraFin: '2026-12-15T14:00:00Z',
};

const start = Date.parse(
  appointment.fechaHoraInicio,
);

const end = Date.parse(
  appointment.fechaHoraFin,
);


test('permite recepcionar al comenzar la cita', () => {
  assert.equal(
    canAttendAppointment(appointment, start),
    true,
  );
});


test('permite recepcionar durante la cita', () => {
  assert.equal(
    canAttendAppointment(
      appointment,
      start + 1800000,
    ),
    true,
  );
});


test('rechaza recepcion antes del horario', () => {
  assert.equal(
    canAttendAppointment(
      appointment,
      start - 1,
    ),
    false,
  );
});


test('rechaza recepcion al finalizar la cita', () => {
  assert.equal(
    canAttendAppointment(appointment, end),
    false,
  );
});


test('rechaza recepcion despues del horario', () => {
  assert.equal(
    canAttendAppointment(
      appointment,
      end + 1,
    ),
    false,
  );
});


for (const estado of ['Atendida', 'Cancelada']) {
  test(`rechaza recepcion de cita ${estado}`, () => {
    assert.equal(
      canAttendAppointment(
        { ...appointment, estado },
        start,
      ),
      false,
    );
  });

  test(`rechaza cancelacion de cita ${estado}`, () => {
    assert.equal(
      canCancelAppointment(
        { rol: 'ADMINISTRADOR' },
        { ...appointment, estado },
      ),
      false,
    );
  });
}


for (const rol of ['ADMINISTRADOR', 'RECEPCIONISTA']) {
  test(`${rol} puede cancelar citas pendientes`, () => {
    assert.equal(
      canCancelAppointment(
        { rol },
        appointment,
      ),
      true,
    );
  });
}


for (const rol of ['TECNICO', 'ALMACENERO', 'CLIENTE']) {
  test(`${rol} no puede cancelar desde el ERP`, () => {
    assert.equal(
      canCancelAppointment(
        { rol },
        appointment,
      ),
      false,
    );
  });
}


test('permite cancelar citas pendientes vencidas', () => {
  assert.equal(
    canCancelAppointment(
      { rol: 'ADMINISTRADOR' },
      {
        ...appointment,
        fecha: '2020-01-01',
        fechaFin: '2020-01-01',
        fechaHoraInicio: '2020-01-01T13:00:00Z',
        fechaHoraFin: '2020-01-01T14:00:00Z',
      },
    ),
    true,
  );
});


test('rechaza horario invalido', () => {
  assert.equal(
    getReceptionError(
      {
        ...appointment,
        fechaHoraInicio: 'invalido',
      },
      start,
    ),
    'El horario de la cita no es válido.',
  );
});


test('admite fechas locales de Lima como respaldo', () => {
  assert.equal(
    canAttendAppointment(
      {
        ...appointment,
        fechaHoraInicio: undefined,
        fechaHoraFin: undefined,
      },
      start,
    ),
    true,
  );
});
