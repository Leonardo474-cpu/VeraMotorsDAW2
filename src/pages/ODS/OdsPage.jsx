import { useState } from 'react';

import {
  Plus,
  Search,
  Eye,
  UserPlus,
  ArrowRight,
  ClipboardList,
  RefreshCw,
} from 'lucide-react';

import { useApp } from '../../context/app-context';

import {
  ORDER_STATES,
  ORDER_LABELS,
  canReceiveVehicle,
  canAssignTechnician,
  getAllowedTransitions,
} from '../../utils/orderWorkflow';

import {
  formatDate,
  getClienteNombre,
  getVehiculoLabel,
} from '../../utils/formatters';

import {
  DataFeedback,
} from '../../components/common/DataFeedback';

import {
  EmptyState,
} from '../../components/common/EmptyState';

import {
  OrderStatusBadge,
} from '../../components/orders/OrderStatusBadge';

import {
  OrderReceptionModal,
} from '../../components/orders/OrderReceptionModal';

import {
  OrderTransitionModal,
} from '../../components/orders/OrderTransitionModal';

import {
  OrderAssignmentModal,
} from '../../components/orders/OrderAssignmentModal';

import {
  OrderDetailModal,
} from '../../components/orders/OrderDetailModal';

export function OdsPage() {
  const {
    currentUser,
    ods,
    clientes,
    vehiculos,
    usuarios,
    loadingData,
    dataErrors,
    loadBusinessData,
  } = useApp();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [modal, setModal] = useState(null);

  const filtered = ods.filter((item) => {
    const query = search.trim().toLowerCase();

    const vehicle = vehiculos.find(
      (value) => value.id === item.vehiculoId,
    );

    return (
      (!filter || item.estado === filter) &&
      (
        !query ||
        String(item.codigo ?? '').toLowerCase().includes(query) ||
        String(item.numeroTicket ?? '').toLowerCase().includes(query) ||
        String(item.motivoIngreso ?? '').toLowerCase().includes(query) ||
        vehicle?.placa?.toLowerCase().includes(query)
      )
    );
  });

  const selected = ods.find(
    (item) => item.id === modal?.orderId,
  );

  function closeModal() {
    setModal(null);
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            Órdenes de servicio
          </h2>

          <p className="page-description">
            Recepción y seguimiento de vehículos
          </p>
        </div>

        <div className="page-actions">
          <button
            className="btn btn-secondary"
            type="button"
            disabled={loadingData}
            onClick={() => void loadBusinessData()}
          >
            <RefreshCw size={15} />
            Actualizar
          </button>

          {canReceiveVehicle(currentUser) && (
            <button
              className="btn btn-primary"
              type="button"
              disabled={loadingData}
              onClick={() =>
                setModal({ type: 'reception' })
              }
            >
              <Plus size={16} />
              Recepcionar vehículo
            </button>
          )}
        </div>
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors?.ods}
        onRetry={loadBusinessData}
      />

      {!loadingData && !dataErrors?.ods && (
        <div className="card">
          <div className="toolbar">
            <div className="toolbar-filters">
              <div className="search-input-wrap">
                <Search size={15} />

                <input
                  className="form-control"
                  placeholder="Buscar ODS, ticket o placa..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
              </div>

              <select
                className="form-control"
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value)
                }
              >
                <option value="">
                  Todos los estados
                </option>

                {ORDER_STATES.map((item) => (
                  <option key={item} value={item}>
                    {ORDER_LABELS[item]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No hay órdenes de servicio"
              description="No se encontraron registros."
            />
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ODS / Ticket</th>
                    <th>Cliente / Vehículo</th>
                    <th>Ingreso</th>
                    <th>Técnico</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((item) => {
                    const client = clientes.find(
                      (value) =>
                        value.id === item.clienteId,
                    );

                    const vehicle = vehiculos.find(
                      (value) =>
                        value.id === item.vehiculoId,
                    );

                    const technician = usuarios.find(
                      (value) =>
                        value.id === item.tecnicoId,
                    );

                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.codigo}</strong>
                          <div>{item.numeroTicket}</div>
                        </td>

                        <td>
                          {getClienteNombre(client)}
                          <div>
                            {getVehiculoLabel(vehicle)}
                          </div>
                        </td>

                        <td>
                          {formatDate(item.fechaRecepcion)}
                        </td>

                        <td>
                          {currentUser && item.tecnicoId === currentUser.id
                            ? currentUser.nombre
                            : technician?.nombre ||
                              (
                                item.tecnicoId
                                  ? 'Técnico asignado'
                                  : 'Sin asignar'
                              )}
                        </td>

                        <td>
                          <OrderStatusBadge
                            status={item.estado}
                          />
                        </td>

                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              title="Ver detalle"
                              onClick={() =>
                                setModal({
                                  type: 'detail',
                                  orderId: item.id,
                                })
                              }
                            >
                              <Eye size={15} />
                            </button>

                            {canAssignTechnician(
                              currentUser,
                              item,
                            ) && (
                              <button
                                type="button"
                                className="icon-btn"
                                title="Asignar técnico"
                                onClick={() =>
                                  setModal({
                                    type: 'assignment',
                                    orderId: item.id,
                                  })
                                }
                              >
                                <UserPlus size={15} />
                              </button>
                            )}

                            {getAllowedTransitions(
                              currentUser,
                              item,
                            ).length > 0 && (
                              <button
                                type="button"
                                className="icon-btn"
                                title="Cambiar estado"
                                onClick={() =>
                                  setModal({
                                    type: 'transition',
                                    orderId: item.id,
                                  })
                                }
                              >
                                <ArrowRight size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {modal?.type === 'reception' && (
        <OrderReceptionModal
          onClose={closeModal}
        />
      )}

      {modal?.type === 'detail' && selected && (
        <OrderDetailModal
          order={selected}
          onClose={closeModal}
        />
      )}

      {modal?.type === 'assignment' && selected && (
        <OrderAssignmentModal
          order={selected}
          onClose={closeModal}
        />
      )}

      {modal?.type === 'transition' && selected && (
        <OrderTransitionModal
          order={selected}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
