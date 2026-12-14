import { api } from './api';
import { getAllPages } from './pagination';

export function mapPresupuesto(item) {
  return {
    id: item.id,
    codigo: item.codigo_presupuesto,
    odsId: item.ods_id,
    clienteId: item.cliente_id,
    vehiculoId: item.vehiculo_id,
    fecha: item.fecha,
    fechaEnvio: item.fecha_envio,
    fechaAprobacion: item.fecha_aprobacion,
    fechaRechazo: item.fecha_rechazo,
    aprobadoPor: item.aprobado_por,
    rechazadoPor: item.rechazado_por,
    motivoRechazo: item.motivo_rechazo,
    observaciones: item.observaciones || '',
    subtotal: Number(item.subtotal),
    descuentos: Number(item.descuentos),
    impuestos: Number(item.impuestos),
    total: Number(item.total),
    estado: item.estado,
    revision: item.revision,
  };
}

export function mapDetalle(item) {
  return {
    id: item.id,
    productoId: item.item_id,
    descripcion: item.descripcion,
    cantidad: Number(item.cantidad),
    precioUnitario: Number(item.precio_unitario),
    descuento: Number(item.descuento),
    impuesto: Number(item.impuesto),
    total: Number(item.total),
  };
}

function mapResponse(result) {
  return {
    ...mapPresupuesto(result.presupuesto),
    detalles: result.detalles.map(mapDetalle),
  };
}

export async function listarPresupuestos() {
  const items = await getAllPages(
    '/presupuestos',
  );

  return items.map(mapPresupuesto);
}

export async function listarPresupuestosPorOrden(
  ordenId,
) {
  const items = await getAllPages(
    `/presupuestos/por-orden/${ordenId}`,
  );

  return items.map(mapPresupuesto);
}

export async function obtenerPresupuesto(id) {
  const result = await api.get(
    `/presupuestos/${id}`,
  );

  return mapResponse(result);
}

export async function crearPresupuesto(form) {
  const detalles = form.detalles.map((line) => {
    const common = {
      cantidad: String(line.cantidad),
      descuento: String(line.descuento),
    };

    if (line.productoId) {
      return {
        ...common,
        item_id: line.productoId,
      };
    }

    return {
      ...common,
      descripcion: line.descripcion.trim(),
      precio_unitario: String(line.precioUnitario),
      porcentaje_impuesto: String(line.impuesto),
    };
  });

  const result = await api.post(
    '/presupuestos',
    {
      operacion_id: form.operacionId,
      ods_id: form.odsId,

      observaciones:
        form.observaciones?.trim() || null,

      detalles,
    },
  );

  return mapResponse(result);
}

export async function actualizarPresupuesto(
  id,
  observaciones,
) {
  const result = await api.patch(
    `/presupuestos/${id}`,
    {
      observaciones:
        observaciones.trim() || null,
    },
  );

  return mapPresupuesto(result);
}

export async function enviarPresupuesto(id) {
  const result = await api.post(
    `/presupuestos/${id}/enviar`,
  );

  return mapPresupuesto(result);
}

export async function decidirPresupuesto(
  id,
  estado,
  motivo = '',
) {
  const result = await api.post(
    `/presupuestos/${id}/decision`,
    {
      estado,

      motivo_rechazo:
        estado === 'RECHAZADO'
          ? motivo.trim() || null
          : null,
    },
  );

  return mapPresupuesto(result);
}
