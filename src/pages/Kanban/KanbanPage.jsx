import { useState } from 'react';

import {
  Eye,
  ArrowRight,
  RefreshCw,
  Search,
} from 'lucide-react';

import { useApp } from '../../context/app-context';

import {
  ORDER_STATES,
  ORDER_LABELS,
  getAllowedTransitions,
} from '../../utils/orderWorkflow';

import {
  getClienteNombre,
  getVehiculoLabel,
} from '../../utils/formatters';

import {
  DataFeedback,
} from '../../components/common/DataFeedback';

import {
  OrderDetailModal,
} from '../../components/orders/OrderDetailModal';

import {
  OrderTransitionModal,
} from '../../components/orders/OrderTransitionModal';

import './KanbanPage.css';

export function KanbanPage() {
  const {
    ods,
    clientes,
    vehiculos,
    usuarios,
    currentUser,
    loadingData,
    dataErrors,
    loadBusinessData,
  } = useApp();

  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();

  const filtered = ods.filter((order) => {
    if (!query) return true;

    const client = clientes.find((item) => item.id === order.clienteId);
    const vehicle = vehiculos.find((item) => item.id === order.vehiculoId);

    return (
      String(order.codigo ?? '').toLowerCase().includes(query) ||
      String(order.numeroTicket ?? '').toLowerCase().includes(query) ||
      vehicle?.placa?.toLowerCase().includes(query) ||
      (client && getClienteNombre(client).toLowerCase().includes(query))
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
            Tablero Kanban
          </h2>

          <p className="page-description">
            Seguimiento operativo del taller
          </p>
        </div>

        <div className="page-actions">
          <div className="search-input-wrap" style={{ minWidth: 260 }}>
            <Search size={15} />
            <input
              type="text"
              className="form-control"
              aria-label="Filtrar órdenes"
              placeholder="Filtrar por código, ticket, placa o cliente..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            disabled={loadingData}
            onClick={() => void loadBusinessData()}
          >
            <RefreshCw size={15} />
            Actualizar
          </button>
        </div>
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors?.ods}
        onRetry={loadBusinessData}
      />

      {!loadingData && !dataErrors?.ods && (
        <div className="kanban-board">
          {ORDER_STATES.map((state) => {
            const orders = filtered.filter(
              (item) => item.estado === state,
            );

            return (
              <section
                key={state}
                className="kanban-column"
              >
                <div className="kanban-col-header">
                  <strong className="kanban-col-title">{ORDER_LABELS[state]}</strong>
                  <span className="kanban-col-count">{orders.length}</span>
                </div>

                <div className="kanban-col-body">
                  {orders.map((item) => {
                    const vehicle = vehiculos.find(
                      (value) =>
                        value.id === item.vehiculoId,
                    );

                    const technician = usuarios.find(
                      (value) =>
                        value.id === item.tecnicoId,
                    );

                    return (
                      <article
                        key={item.id}
                        className="kanban-card"
                        style={{ cursor: 'default' }}
                      >
                        <div className="kanban-card-top">
                          <strong className="kanban-card-code">{item.codigo}</strong>
                        </div>

                        <div className="kanban-card-vehicle">{getVehiculoLabel(vehicle)}</div>

                        <div className="kanban-card-meta">
                          <span>{item.motivoIngreso}</span>
                          <span>
                            {currentUser && item.tecnicoId === currentUser.id
                              ? currentUser.nombre
                              : technician?.nombre ||
                                (item.tecnicoId ? 'Técnico asignado' : 'Sin asignar')}
                          </span>
                        </div>

                        <div className="kanban-card-controls">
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

                          {getAllowedTransitions(
                            currentUser,
                            item,
                          ).length > 0 && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                setModal({
                                  type: 'transition',
                                  orderId: item.id,
                                })
                              }
                            >
                              Avanzar
                              <ArrowRight size={14} />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}

                  {orders.length === 0 && (
                    <p
                      style={{
                        textAlign: 'center',
                        fontSize: 12,
                        color: 'var(--text-muted)',
                        padding: 18,
                      }}
                    >
                      Sin órdenes
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {modal?.type === 'detail' && selected && (
        <OrderDetailModal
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
