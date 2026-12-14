import { api } from './api';
import { getAllPages } from './pagination';

export function mapVehiculo(vehiculo) {
  return {
    id: vehiculo.id,
    clienteId: vehiculo.cliente_id,
    tipoVehiculo: vehiculo.tipo_vehiculo,
    placa: vehiculo.placa,
    marca: vehiculo.marca,
    modelo: vehiculo.modelo,
    año: vehiculo.anio ?? '',
    color: vehiculo.color || '',
    vin: vehiculo.vin || '',
  };
}

function getProfile(data) {
  return {
    tipo_vehiculo: data.tipoVehiculo.trim(),
    marca: data.marca.trim(),
    modelo: data.modelo.trim(),
    anio: data.año ? Number(data.año) : null,
    color: data.color?.trim() || null,
    vin: data.vin?.trim().toUpperCase() || null,
  };
}

export async function listarVehiculos() {
  const vehiculos = await getAllPages('/vehiculos');

  return vehiculos.map(mapVehiculo);
}

export async function registrarVehiculo(data) {
  const result = await api.post('/vehiculos', {
    cliente_id: data.clienteId,
    placa: data.placa.trim().toUpperCase(),
    ...getProfile(data),
  });

  return mapVehiculo(result);
}

export async function editarVehiculo(id, data) {
  const result = await api.patch(
    `/vehiculos/${id}`,
    getProfile(data),
  );

  return mapVehiculo(result);
}
