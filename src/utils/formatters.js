export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `S/ ${num.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parts = String(dateStr).slice(0, 10).split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getClienteNombre(cliente) {
  if (!cliente) return 'Cliente desconocido';
  if (cliente.tipoPersona === 'Persona jurídica') {
    return cliente.razonSocial || 'Empresa sin razón social';
  }
  return `${cliente.nombres || ''} ${cliente.apellidos || ''}`.trim() || 'Sin nombre';
}

export function getVehiculoLabel(vehiculo) {
  if (!vehiculo) return 'Vehículo desconocido';
  return `${vehiculo.marca} ${vehiculo.modelo} (${vehiculo.placa})`;
}
