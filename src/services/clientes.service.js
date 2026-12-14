import { api } from './api';
import { getAllPages } from './pagination';

export function mapCliente(cliente) {
  const juridica = cliente.tipo_persona === 'JURIDICA';

  return {
    id: cliente.id,
    tipoPersona: juridica
      ? 'Persona jurídica'
      : 'Persona natural',
    numeroDocumento: cliente.documento_identidad,
    tipoDocumento: juridica ? 'RUC' : 'DNI',
    nombres: juridica ? '' : cliente.nombre_razon_social,
    apellidos: '',
    razonSocial: juridica ? cliente.nombre_razon_social : '',
    telefono: cliente.telefono || '',
    correo: cliente.email || '',
    direccion: cliente.direccion_ubigeo || '',
    fechaRegistro: cliente.created_at,
    activo: cliente.activo,
    usuarioId: cliente.usuario_id,
  };
}

function getNombre(data) {
  return data.tipoPersona === 'Persona jurídica'
    ? data.razonSocial.trim()
    : `${data.nombres} ${data.apellidos || ''}`.trim();
}

function getProfile(data) {
  return {
    nombre_razon_social: getNombre(data),
    telefono: data.telefono?.trim() || null,
    direccion_ubigeo: data.direccion?.trim() || null,
  };
}

export async function listarClientes() {
  const clientes = await getAllPages('/clientes');

  return clientes.map(mapCliente);
}

export async function registrarCliente(data) {
  const result = await api.post('/clientes', {
    tipo_persona:
      data.tipoPersona === 'Persona jurídica'
        ? 'JURIDICA'
        : 'NATURAL',
    documento_identidad: data.numeroDocumento.trim(),
    email: data.correo.trim(),
    ...getProfile(data),
  });

  return {
    cliente: mapCliente(result.cliente),
    credencialesEnviadas: result.credenciales_enviadas,
  };
}

export async function editarCliente(id, data) {
  const result = await api.patch(
    `/clientes/${id}`,
    getProfile(data),
  );

  return mapCliente(result);
}
