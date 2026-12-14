import { api } from './api';
import { getAllPages } from './pagination';

export function mapCalificacion(item) {
  return {
    id: item.id,
    clienteId: item.cliente_id,
    odsId: item.ods_id,
    puntuacion: item.puntuacion,
    comentario: item.comentario || '',
    fecha: item.created_at,
  };
}

export async function listarCalificaciones() {
  const items = await getAllPages(
    '/calificaciones',
  );

  return items.map(mapCalificacion);
}

export async function obtenerCalificacion(id) {
  const result = await api.get(
    `/calificaciones/${id}`,
  );

  return mapCalificacion(result);
}
