import { api } from './api';
import { getAllPages } from './pagination';

const TYPES = {
  REPUESTO: 'Repuesto',
  INSUMO: 'Insumo',
  SERVICIO: 'Servicio',
};

const MOVEMENT_TYPES = {
  ENTRADA: 'Entrada',
  SALIDA: 'Salida',
  REINGRESO: 'Reingreso',
  AJUSTE: 'Ajuste',
  TRASLADO: 'Traslado',
};

const RESERVATION_STATES = {
  ACTIVA: 'Activa',
  LIBERADA: 'Liberada',
  ENTREGADA: 'Entregada',
};

export function mapCategoria(item) {
  return {
    id: item.id,
    nombre: item.nombre,
    descripcion: item.descripcion || '',
    activo: item.activo,
    revision: item.revision,
  };
}

export function mapProducto(item) {
  return {
    id: item.id,
    tipo: item.tipo,
    tipoLabel: TYPES[item.tipo] || item.tipo,
    categoriaId: item.categoria_id,
    codigo: item.codigo_referencia,
    nombre: item.nombre_nomenclatura,
    unidadMedida: item.unidad_medida,
    marca: item.marca || '',
    precio: Number(item.precio_venta),
    costoCompra: Number(item.costo_compra),
    margenGanancia: Number(item.margen_ganancia),
    impuesto: Number(item.impuesto),
    stockFisico: Number(item.stock_actual),
    stockReservado: Number(item.stock_reservado),
    stockDisponible: Number(item.stock_disponible),
    stockMinimo: Number(item.stock_minimo),
    activo: item.activo,
    revision: item.revision,
  };
}

export function mapMovimiento(item) {
  return {
    id: item.id,
    productoId: item.item_id,
    tipo: MOVEMENT_TYPES[item.tipo_movimiento]
      || item.tipo_movimiento,
    cantidad: Number(item.cantidad),
    stockAnterior: Number(item.stock_anterior),
    stockNuevo: Number(item.stock_nuevo),
    odsId: item.ods_id,
    tecnicoId: item.responsable_id,
    usuarioId: item.usuario_id,
    referencia: item.referencia || '',
    nota: item.observaciones || '',
    fecha: item.fecha_movimiento,
  };
}

export function mapReserva(item) {
  return {
    id: item.id,
    productoId: item.item_id,
    odsId: item.ods_id,
    cotizacionId: item.presupuesto_id,
    cantidadReservada: Number(item.cantidad_reservada),
    cantidadEntregada: Number(item.cantidad_entregada),
    cantidadLiberada: Number(item.cantidad_liberada),
    cantidadPendiente: Number(item.cantidad_pendiente),
    estado: RESERVATION_STATES[item.estado]
      || item.estado,
    usuarioId: item.usuario_id,
    nota: item.observaciones || '',
    fecha: item.created_at,
    revision: item.revision,
  };
}

export async function listarCategorias() {
  const items = await getAllPages('/categorias');
  return items.map(mapCategoria);
}

export async function crearCategoria(form) {
  const result = await api.post('/categorias', {
    nombre: form.nombre.trim(),
    descripcion: form.descripcion?.trim() || null,
    activo: form.activo ?? true,
  });

  return mapCategoria(result);
}

export async function actualizarCategoria(id, form) {
  const result = await api.patch(`/categorias/${id}`, {
    nombre: form.nombre.trim(),
    descripcion: form.descripcion?.trim() || null,
    activo: form.activo,
  });

  return mapCategoria(result);
}

export async function listarProductos() {
  const items = await getAllPages('/inventario');
  return items.map(mapProducto);
}

export async function obtenerProducto(id) {
  return mapProducto(
    await api.get(`/inventario/${id}`),
  );
}

function catalogPayload(form) {
  return {
    categoria_id: form.categoriaId,
    nombre_nomenclatura: form.nombre.trim(),
    unidad_medida: form.unidadMedida.trim(),
    marca: form.marca?.trim() || null,
    stock_minimo: String(form.stockMinimo),
    costo_compra: String(form.costoCompra),
    margen_ganancia: String(form.margenGanancia),
    precio_venta: String(form.precio),
    impuesto: String(form.impuesto),
    activo: form.activo ?? true,
  };
}

export async function crearProducto(form) {
  const result = await api.post('/inventario', {
    ...catalogPayload(form),
    tipo: form.tipo,
    codigo_referencia: form.codigo.trim(),
  });

  return mapProducto(result);
}

export async function actualizarProducto(id, form) {
  const result = await api.patch(
    `/inventario/${id}`,
    catalogPayload(form),
  );

  return mapProducto(result);
}

export async function listarMovimientos() {
  const items = await getAllPages(
    '/movimientos-inventario',
  );

  return items.map(mapMovimiento);
}

export async function registrarMovimiento(form) {
  const routes = {
    ENTRADA: 'entradas',
    SALIDA: 'salidas',
    REINGRESO: 'reingresos',
  };

  const route = routes[form.tipo];

  if (!route) {
    throw new Error('Tipo de movimiento no válido');
  }

  const result = await api.post(
    `/movimientos-inventario/${route}`,
    {
      operacion_id: form.operacionId,
      item_id: form.productoId,
      cantidad: String(form.cantidad),
      referencia: form.referencia?.trim() || null,
      observaciones: form.nota?.trim() || null,
    },
  );

  return mapMovimiento(result);
}

export async function listarReservas() {
  const items = await getAllPages(
    '/reservas-inventario',
  );

  return items.map(mapReserva);
}

export async function crearReserva(form) {
  const result = await api.post(
    '/reservas-inventario',
    {
      operacion_id: form.operacionId,
      item_id: form.productoId,
      cantidad: String(form.cantidad),
      ods_id: form.odsId || null,
      observaciones: form.nota?.trim() || null,
    },
  );

  return mapReserva(result);
}

export async function liberarReservaApi(
  id,
  operacionId,
) {
  const result = await api.post(
    `/reservas-inventario/${id}/liberar`,
    {
      operacion_id: operacionId,
    },
  );

  return mapReserva(result);
}
