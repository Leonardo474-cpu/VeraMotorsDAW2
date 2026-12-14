import { getAllPages } from './pagination';

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function getLocalDateTime(value) {
  const parts = Object.fromEntries(
    formatter
      .formatToParts(new Date(value))
      .map(({ type, value }) => [type, value]),
  );

  return {
    fecha: `${parts.year}-${parts.month}-${parts.day}`,
    hora: `${parts.hour}:${parts.minute}`,
  };
}

export function mapCita(cita) {
  const inicio = getLocalDateTime(cita.fecha_hora_inicio);
  const fin = getLocalDateTime(cita.fecha_hora_fin);

  return {
    id: cita.id,
    clienteId: cita.cliente_id,
    vehiculoId: cita.vehiculo_id,
    fecha: inicio.fecha,
    hora: inicio.hora,
    horaFin: fin.hora,
    estado: 'Pendiente',
    observaciones: cita.observaciones || '',
    motivo: cita.observaciones || '',
  };
}

export async function listarCitasPendientes() {
  const citas = await getAllPages('/citas/pendientes');

  return citas.map(mapCita);
}
