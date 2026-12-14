import { api } from './api';

export function obtenerDashboard() {
  return api.get('/dashboard');
}

export function obtenerReporteOperativo({ inicio, fin, estado }) {
  const params = new URLSearchParams({ inicio, fin });

  if (estado) {
    params.set('estado', estado);
  }

  return api.get(`/reportes/operativo?${params.toString()}`);
}
