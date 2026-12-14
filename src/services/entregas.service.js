import { api } from './api';
import { getAllPages } from './pagination';

import {
  mapMovimiento,
  mapReserva,
} from './inventario.service';

export function mapRepuestoUtilizado(item) {
  return {
    id: item.id,
    productoId: item.item_id,
    movimientoId: item.movimiento_id,
    usuarioId: item.usuario_id,
    cantidad: Number(item.cantidad),
    precioUnitario: Number(item.precio_unitario),
    impuesto: Number(item.impuesto),
    total: Number(item.total),
    fecha: item.created_at,
  };
}

export async function entregarRepuestoApi(form) {
  const result = await api.post(
    '/movimientos-inventario/entregas',
    {
      operacion_id: form.operacionId,
      item_id: form.productoId,
      ods_id: form.odsId,
      tecnico_id: form.tecnicoId,
      cantidad: String(form.cantidad),
      reserva_id: form.reservaId || null,
      observaciones: form.nota?.trim() || null,
    },
  );

  return {
    movimiento: mapMovimiento(
      result.movimiento,
    ),

    repuesto: mapRepuestoUtilizado(
      result.repuesto,
    ),

    reserva: result.reserva
      ? mapReserva(result.reserva)
      : null,
  };
}

export async function listarRepuestosOrden(
  ordenId,
) {
  const items = await getAllPages(
    `/ordenes-servicio/${ordenId}/repuestos`,
  );

  return items.map(mapRepuestoUtilizado);
}
