import { api } from './api';
import { getAllPages } from './pagination';

export function mapOrden(item) {
  return {
    id: item.id,
    codigo: item.codigo_ods,
    numeroTicket: item.numero_ticket,
    citaId: item.cita_id,
    clienteId: item.cliente_id,
    vehiculoId: item.vehiculo_id,
    asesorId: item.asesor_id,
    tecnicoId: item.tecnico_id,
    presupuestoId: item.presupuesto_id,
    tipoProcedimiento: item.tipo_procedimiento,
    kilometrajeIngreso: item.kilometraje_ingreso,
    motivoIngreso: item.motivo_ingreso,
    observaciones: item.observaciones,
    inspeccion: item.inspeccion,
    estado: item.estado_actual,
    estadoAprobacion: item.estado_aprobacion_cliente,
    fechaRecepcion: item.fecha_ingreso,
    fechaSalida: item.fecha_salida,
    updatedAt: item.updated_at,
    revision: item.revision,
  };
}

export async function listarOrdenes() {
  const items = await getAllPages(
    '/ordenes-servicio',
  );

  return items.map(mapOrden);
}

export async function listarMisAsignaciones() {
  const items = await getAllPages(
    '/ordenes-servicio/mis-asignaciones',
  );

  return items.map(mapOrden);
}

export async function obtenerOrden(id) {
  const result = await api.get(
    `/ordenes-servicio/${id}`,
  );

  return mapOrden(result);
}

export async function recepcionarVehiculo(form) {
  const result = await api.post(
    '/ordenes-servicio/recepcionar',
    {
      cita_id: form.citaId,
      motivo_ingreso: form.motivoIngreso.trim(),

      tipo_procedimiento:
        form.tipoProcedimiento?.trim() || null,

      kilometraje_ingreso:
        form.kilometrajeIngreso === '' ||
        form.kilometrajeIngreso == null
          ? null
          : Number(form.kilometrajeIngreso),

      observaciones:
        form.observaciones?.trim() || null,
    },
  );

  return mapOrden(result);
}

export async function asignarTecnico(
  ordenId,
  tecnicoId,
) {
  const result = await api.patch(
    `/ordenes-servicio/${ordenId}/tecnico`,
    {
      tecnico_id: tecnicoId,
    },
  );

  return mapOrden(result);
}

export async function cambiarEstadoOrden(
  ordenId,
  estado,
  observaciones = '',
) {
  const result = await api.patch(
    `/ordenes-servicio/${ordenId}/estado`,
    {
      estado_actual: estado,

      observaciones:
        observaciones.trim() || null,
    },
  );

  return mapOrden(result);
}

export async function listarHistorialOrden(id) {
  const items = await getAllPages(
    `/ordenes-servicio/${id}/estados`,
  );

  return items.map((item) => ({
    id: item.id,
    estadoAnterior: item.estado_anterior,
    estadoNuevo: item.estado_nuevo,
    usuarioId: item.usuario_id,
    fecha: item.fecha,
    observaciones: item.observaciones,
  }));
}
