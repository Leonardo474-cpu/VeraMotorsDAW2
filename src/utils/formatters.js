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

export function formatDateTime(isoStr) {
  if (!isoStr) return '—';
  if (isoStr.includes('T')) {
    const [datePart, timePart] = isoStr.split('T');
    return `${formatDate(datePart)} ${timePart.slice(0, 5)}`;
  }
  return formatDate(isoStr);
}

export function formatNumber(num) {
  return Number(num || 0).toLocaleString('es-PE');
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

export function padCode(prefix, num) {
  return `${prefix}-${String(num).padStart(6, '0')}`;
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseIso, days) {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function exportToCsv(filename, headers, rows) {
  const escape = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
