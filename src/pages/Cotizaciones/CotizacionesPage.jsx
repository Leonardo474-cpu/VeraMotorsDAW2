import { useState } from 'react';

import {
  Plus,
  Eye,
  Search,
  FileText,
  RefreshCw,
} from 'lucide-react';

import { useApp } from '../../context/app-context';

import {
  DataFeedback,
} from '../../components/common/DataFeedback';

import {
  EmptyState,
} from '../../components/common/EmptyState';

import {
  BudgetStatusBadge,
} from '../../components/budgets/BudgetStatusBadge';

import {
  BudgetCreateModal,
} from '../../components/budgets/BudgetCreateModal';

import {
  BudgetDetailModal,
} from '../../components/budgets/BudgetDetailModal';

import {
  BUDGET_STATES,
  BUDGET_LABELS,
  canManageBudget,
} from '../../utils/budgetWorkflow';

import {
  formatCurrency,
  formatDate,
  getClienteNombre,
} from '../../utils/formatters';

export function CotizacionesPage() {
  const {
    cotizaciones,
    ods,
    clientes,
    currentUser,
    loadingData,
    dataErrors,
    loadBusinessData,
  } = useApp();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [modal, setModal] = useState(null);

  const filtered = cotizaciones.filter((item) => {
    const query = search.trim().toLowerCase();

    const order = ods.find(
      (value) => value.id === item.odsId,
    );

    const client = clientes.find(
      (value) => value.id === item.clienteId,
    );

    return (
      (!filter || filter === item.estado) &&
      (
        !query ||
        item.codigo?.toLowerCase().includes(query) ||
        order?.codigo?.toLowerCase().includes(query) ||
        getClienteNombre(client)
          .toLowerCase()
          .includes(query)
      )
    );
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            Presupuestos y cotizaciones
          </h2>

          <p className="page-description">
            Gestión y aprobación de presupuestos
          </p>
        </div>

        <div className="page-actions">
          <button
            className="btn btn-secondary"
            type="button"
            disabled={loadingData}
            onClick={() =>
              void loadBusinessData()
            }
          >
            <RefreshCw size={15} />
            Actualizar
          </button>

          {canManageBudget(currentUser) && (
            <button
              className="btn btn-primary"
              type="button"
              disabled={loadingData}
              onClick={() =>
                setModal({ type: 'create' })
              }
            >
              <Plus size={16} />
              Nuevo presupuesto
            </button>
          )}
        </div>
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors?.cotizaciones}
        onRetry={loadBusinessData}
      />

      {!loadingData &&
        !dataErrors?.cotizaciones && (
        <div className="card">
          <div className="toolbar">
            <div className="toolbar-filters">
              <div className="search-input-wrap">
                <Search size={15} />

                <input
                  className="form-control"
                  placeholder="Buscar presupuesto..."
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

                {BUDGET_STATES.map((state) => (
                  <option
                    key={state}
                    value={state}
                  >
                    {BUDGET_LABELS[state]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No hay presupuestos"
              description="No se encontraron registros."
            />
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Orden</th>
                    <th>Cliente</th>
                    <th>Fecha</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((item) => {
                    const order = ods.find(
                      (value) =>
                        value.id === item.odsId,
                    );

                    const client = clientes.find(
                      (value) =>
                        value.id === item.clienteId,
                    );

                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.codigo}</strong>
                        </td>

                        <td>
                          {order?.codigo ||
                            'Orden asociada'}
                        </td>

                        <td>
                          {getClienteNombre(client)}
                        </td>

                        <td>
                          {formatDate(item.fecha)}
                        </td>

                        <td>
                          <strong>
                            {formatCurrency(item.total)}
                          </strong>
                        </td>

                        <td>
                          <BudgetStatusBadge
                            status={item.estado}
                          />
                        </td>

                        <td>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Ver presupuesto"
                            onClick={() =>
                              setModal({
                                type: 'detail',
                                id: item.id,
                              })
                            }
                          >
                            <Eye size={15} />
                          </button>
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

      {modal?.type === 'create' && (
        <BudgetCreateModal
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'detail' && (
        <BudgetDetailModal
          key={modal.id}
          budgetId={modal.id}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
