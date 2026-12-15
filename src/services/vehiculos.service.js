import { api } from './api';
import { getAllPages } from './pagination';

import {
  normalizeVin,
  validateVehicleYear,
  validateVin,
} from '../utils/vehicleValidation';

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
  const yearError = validateVehicleYear(data.año);
  const vinError = validateVin(data.vin);

  if (yearError) {
    throw new Error(yearError);
  }

  if (vinError) {
    throw new Error(vinError);
  }

  return {
    tipo_vehiculo: data.tipoVehiculo.trim(),
    marca: data.marca.trim(),
    modelo: data.modelo.trim(),
    anio:
      data.año === '' ||
      data.año === null ||
      data.año === undefined
        ? null
        : Number(data.año),
    color: data.color?.trim() || null,
    vin: normalizeVin(data.vin) || null,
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
  const payload = getProfile(data);

  if (data.placa !== undefined) {
    payload.placa = data.placa.trim().toUpperCase();
  }

  const result = await api.patch(
    `/vehiculos/${encodeURIComponent(id)}`,
    payload,
  );

  return mapVehiculo(result);
}

export async function listarMarcasVehiculares() {
  return api.get('/vehiculos/marcas');
}

export async function listarModelosVehiculares(marca) {
  return api.get(
    `/vehiculos/modelos?marca=${encodeURIComponent(marca)}`,
  );
}

export async function registrarMarcaVehicular(marca) {
  return api.post('/vehiculos/catalogo/marcas', {
    marca: marca.trim(),
  });
}

export async function registrarModeloVehicular(marca, modelo) {
  return api.post('/vehiculos/catalogo/modelos', {
    marca: marca.trim(),
    modelo: modelo.trim(),
  });
}
