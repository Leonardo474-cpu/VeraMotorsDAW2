import {
  ORDER_STATES,
  ORDER_LABELS,
} from './orderWorkflow';

import {
  formatMonth,
} from './reportDates';

export const ORDER_COLORS = {
  RECIBIDO: '#64748b',
  DIAGNOSTICO: '#3b82f6',
  PRESUPUESTO: '#f59e0b',
  EN_REPARACION: '#1d4ed8',
  CONTROL_CALIDAD: '#0284c7',
  ENTREGADO: '#16a34a',
};

export function getStateCounts(metrics) {
  return Object.fromEntries(
    metrics.map((item) => [
      item.estado,
      item.cantidad,
    ]),
  );
}

export function getOrderChartData(metrics) {
  const counts = getStateCounts(metrics);

  return ORDER_STATES.map((state) => ({
    label: ORDER_LABELS[state],

    shortLabel:
      state === 'CONTROL_CALIDAD'
        ? 'Calidad'
        : ORDER_LABELS[state],

    value: counts[state] ?? 0,
    color: ORDER_COLORS[state],
  }));
}

export function getDonutData(metrics) {
  const counts = getStateCounts(metrics);

  return [
    {
      label: 'Ingreso / Diagnóstico',
      value:
        (counts.RECIBIDO ?? 0) +
        (counts.DIAGNOSTICO ?? 0),
      color: '#3b82f6',
    },

    {
      label: 'Presupuesto',
      value: counts.PRESUPUESTO ?? 0,
      color: '#ea580c',
    },

    {
      label: 'Reparación / Calidad',
      value:
        (counts.EN_REPARACION ?? 0) +
        (counts.CONTROL_CALIDAD ?? 0),
      color: '#1d4ed8',
    },

    {
      label: 'Entregado',
      value: counts.ENTREGADO ?? 0,
      color: '#16a34a',
    },
  ];
}

export function getMonthlyChartData(metrics) {
  return [...metrics]
    .sort((a, b) =>
      a.periodo.localeCompare(b.periodo),
    )
    .map((item) => ({
      label: formatMonth(item.periodo),
      value: item.cantidad,
    }));
}
