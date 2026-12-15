import { api } from './api';
import { getAllPages } from './pagination';

const APPOINTMENT_STATUS_LABELS = {
  PENDIENTE: 'Pendiente',
  ATENDIDA: 'Atendida',
  CANCELADA: 'Cancelada',
};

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
    fechaFin: fin.fecha,
    hora: inicio.hora,
    horaFin: fin.hora,
    fechaHoraInicio: cita.fecha_hora_inicio,
    fechaHoraFin: cita.fecha_hora_fin,
    estado: APPOINTMENT_STATUS_LABELS[cita.estado] ?? cita.estado,
    observaciones: cita.observaciones || '',
    motivo: cita.observaciones || '',
  };
}

export async function listarCitasPendientes() {
  const citas = await getAllPages('/citas/pendientes');

  return citas.map(mapCita);
}

export async function listarCitas() {
  const citas = await getAllPages('/citas');

  return citas.map(mapCita);
}

export async function registrarCita(form) {
  const result = await api.post('/citas', {
    cliente_id: form.clienteId,
    vehiculo_id: form.vehiculoId,
    fecha_hora_inicio: `${form.inicio}:00-05:00`,
    fecha_hora_fin: `${form.fin}:00-05:00`,
    observaciones: form.observaciones.trim() || null,
  });

  return mapCita(result);
}

export async function obtenerConfiguracionCitas() {
  return api.get('/citas/configuracion');
}

export async function obtenerDisponibilidadCitas(
  fecha,
  clienteId,
) {
  const params = new URLSearchParams({ fecha });

  if (clienteId) {
    params.set('cliente_id', clienteId);
  }

  return api.get(`/citas/disponibilidad?${params}`);
}

export async function cancelarCita(id) {
  return api.patch(
    `/citas/${encodeURIComponent(id)}/cancelar`,
  );
}
