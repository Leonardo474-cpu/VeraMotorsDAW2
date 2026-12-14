import { useEffect, useState } from 'react';
import { Modal } from '../modals/Modal';
import { useApp } from '../../context/app-context';
import { DataFeedback } from '../common/DataFeedback';
import { OrderStatusBadge } from './OrderStatusBadge';
import { OrderPartsTable } from './OrderPartsTable';
import { BudgetStatusBadge } from '../budgets/BudgetStatusBadge';

import {
  listarHistorialOrden,
} from '../../services/ordenes.service';

import {
  APPROVAL_LABELS,
} from '../../utils/orderWorkflow';

import {
  formatCurrency,
  getClienteNombre,
  getVehiculoLabel,
} from '../../utils/formatters';

const formatter = new Intl.DateTimeFormat(
  'es-PE',
  {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Lima',
  },
);

export function OrderDetailModal({
  order,
  onClose,
}) {
  const {
    clientes,
    vehiculos,
    usuarios,
    currentUser,
    cotizaciones,
    dataErrors,
  } = useApp();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    listarHistorialOrden(order.id)
      .then((items) => {
        if (active) setHistory(items);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [order.id, attempt]);

  function retry() {
    setLoading(true);
    setError('');
    setAttempt((value) => value + 1);
  }

  const vehicle = vehiculos.find(
    (item) => item.id === order.vehiculoId,
  );

  const client = clientes.find(
    (item) => item.id === order.clienteId,
  );

  const technician = usuarios.find(
    (item) => item.id === order.tecnicoId,
  );

  const formatDate = (value) =>
    value
      ? formatter.format(new Date(value))
      : '—';

  const budget = cotizaciones.find(
    (item) => item.id === order.presupuestoId,
  );

  const canViewCommercialData = [
    'ADMINISTRADOR',
    'RECEPCIONISTA',
    'JEFE_TALLER',
  ].includes(currentUser?.rol);

  return (
    <Modal
      isOpen
      title={order.codigo}
      subtitle={`Ticket: ${order.numeroTicket}`}
      size="lg"
      onClose={onClose}
      footer={
        <button
          className="btn btn-secondary"
          type="button"
          onClick={onClose}
        >
          Cerrar
        </button>
      }
    >
      <div className="form-grid">
        <div>
          <label className="form-label">
            Cliente
          </label>
          <div>{getClienteNombre(client)}</div>
        </div>

        <div>
          <label className="form-label">
            Vehículo
          </label>
          <div>{getVehiculoLabel(vehicle)}</div>
        </div>

        <div>
          <label className="form-label">
            Estado
          </label>
          <OrderStatusBadge status={order.estado} />
        </div>

        <div>
          <label className="form-label">
            Técnico
          </label>
          <div>
            {order.tecnicoId === currentUser?.id
              ? currentUser.nombre
              : technician?.nombre ||
                (
                  order.tecnicoId
                    ? 'Técnico asignado'
                    : 'Sin asignar'
                )}
          </div>
        </div>

        <div>
          <label className="form-label">
            Fecha de ingreso
          </label>
          <div>
            {formatDate(order.fechaRecepcion)}
          </div>
        </div>

        <div>
          <label className="form-label">
            Fecha de salida
          </label>
          <div>{formatDate(order.fechaSalida)}</div>
        </div>

        <div>
          <label className="form-label">
            Kilometraje
          </label>
          <div>{order.kilometrajeIngreso ?? '—'}</div>
        </div>

        <div>
          <label className="form-label">
            Aprobación del cliente
          </label>
          <div>
            {APPROVAL_LABELS[order.estadoAprobacion]}
          </div>
        </div>

        <div className="full">
          <label className="form-label">
            Procedimiento
          </label>
          <div>
            {order.tipoProcedimiento || '—'}
          </div>
        </div>

        <div className="full">
          <label className="form-label">
            Motivo de ingreso
          </label>
          <div>{order.motivoIngreso}</div>
        </div>

        <div className="full">
          <label className="form-label">
            Observaciones
          </label>
          <div>{order.observaciones || '—'}</div>
        </div>
      </div>

      {canViewCommercialData && (
        <>
          <h3 style={{ margin: '24px 0 12px' }}>
            Presupuesto asociado
          </h3>

          {budget ? (
            <div
              className="card"
              style={{ padding: 14 }}
            >
              <strong>{budget.codigo}</strong>

              <div style={{ marginTop: 6 }}>
                <BudgetStatusBadge
                  status={budget.estado}
                />
              </div>

              <p>
                Total:
                {' '}
                {formatCurrency(budget.total)}
              </p>
            </div>
          ) : (
            <p>
              {dataErrors.cotizaciones || (order.presupuestoId
                ? 'Presupuesto no disponible.'
                : 'Sin presupuesto registrado.')}
            </p>
          )}

          <OrderPartsTable
            key={order.id}
            orderId={order.id}
          />
        </>
      )}

      <h3 style={{ margin: '24px 0 12px' }}>
        Historial de estados
      </h3>

      <DataFeedback
        loading={loading}
        error={error}
        onRetry={retry}
      />

      {!loading && !error && (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Observaciones</th>
              </tr>
            </thead>

            <tbody>
              {history.map((item) => (
                <tr key={item.id}>
                  <td>{formatDate(item.fecha)}</td>

                  <td>
                    <OrderStatusBadge
                      status={item.estadoNuevo}
                    />
                  </td>

                  <td>
                    {item.observaciones || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
