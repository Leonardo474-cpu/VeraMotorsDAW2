import { api } from './api';
import { getAllPages } from './pagination';

export function mapReclamo(item) {
  return {
    id: item.id,
    codigo: item.codigo_reclamo,
    clienteId: item.cliente_id,
    odsId: item.ods_id,
    titulo: item.titulo,
    descripcion: item.descripcion,
    estado: item.estado,
    fecha: item.created_at,
    fechaActualizacion: item.updated_at,
    revision: item.revision,
  };
}

export async function listarReclamos() {
  const items = await getAllPages('/reclamos');

  return items.map(mapReclamo);
}

export async function obtenerReclamo(id) {
  const result = await api.get(
    `/reclamos/${id}`,
  );

  return mapReclamo(result);
}

export async function cambiarEstadoReclamo(
  id,
  estado,
) {
  const result = await api.patch(
    `/reclamos/${id}/estado`,
    {
      estado,
    },
  );

  return mapReclamo(result);
}
