import { useState } from 'react';

import {
  MessageSquare,
  Clock,
  CheckCircle,
  Loader,
  Search,
  Eye,
  RefreshCw,
} from 'lucide-react';

import { useApp } from '../../context/app-context';

import {
  StatCard,
} from '../../components/common/StatCard';

import {
  EmptyState,
} from '../../components/common/EmptyState';

import {
  DataFeedback,
} from '../../components/common/DataFeedback';

import {
  ComplaintStatusBadge,
} from '../../components/feedback/ComplaintStatusBadge';

import {
  ComplaintDetailModal,
} from '../../components/feedback/ComplaintDetailModal';

import {
  COMPLAINT_STATES,
  COMPLAINT_LABELS,
} from '../../utils/feedbackWorkflow';

import {
  formatDate,
  getClienteNombre,
} from '../../utils/formatters';

export function ReclamosPage() {
  const {
    reclamos,
    clientes,
    ods,
    loadingData,
    dataErrors,
    loadBusinessData,
  } = useApp();

  const [search, setSearch] = useState('');

  const [filter, setFilter] = useState('');

  const [selectedId, setSelectedId] =
    useState(null);

  const pending = reclamos.filter(
    (item) => item.estado === 'PENDIENTE',
  ).length;

  const processing = reclamos.filter(
    (item) => item.estado === 'EN_PROCESO',
  ).length;

  const completed = reclamos.filter(
    (item) => item.estado === 'ATENDIDO',
  ).length;

  const filtered = reclamos.filter((item) => {
    const query = search.trim().toLowerCase();

    const client = clientes.find(
      (value) =>
        value.id === item.clienteId,
    );

    return (
      (!filter || item.estado === filter) &&
      (
        !query ||
        item.codigo.toLowerCase().includes(query) ||
        item.titulo.toLowerCase().includes(query) ||
        item.descripcion.toLowerCase().includes(query) ||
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
            Gestión de reclamos
          </h2>

          <p className="page-description">
            Seguimiento de solicitudes de los clientes
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loadingData}
            onClick={() =>
              void loadBusinessData()
            }
          >
            <RefreshCw size={15} />
            Actualizar
          </button>
        </div>
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors?.reclamos}
        onRetry={loadBusinessData}
      />

      {!loadingData &&
        !dataErrors?.reclamos && (
        <>
          <div className="kpi-grid">
            <StatCard
              label="Total de reclamos"
              value={reclamos.length}
              sub="Registrados por clientes"
              icon={MessageSquare}
              iconBg="#eff6ff"
              iconColor="#2563eb"
            />

            <StatCard
              label="Pendientes"
              value={pending}
              sub="Por atender"
              icon={Clock}
              iconBg="#fff7ed"
              iconColor="#ea580c"
            />

            <StatCard
              label="En proceso"
              value={processing}
              sub="En atención"
              icon={Loader}
              iconBg="#eff6ff"
              iconColor="#2563eb"
            />

            <StatCard
              label="Atendidos"
              value={completed}
              sub="Atención completada"
              icon={CheckCircle}
              iconBg="#f0fdf4"
              iconColor="#16a34a"
            />
          </div>

          <div className="card">
            <div className="toolbar">
              <div className="toolbar-filters">
                <div className="search-input-wrap">
                  <Search size={15} />

                  <input
                    className="form-control"
                    placeholder="Buscar reclamo o cliente..."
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

                  {COMPLAINT_STATES.map((state) => (
                    <option
                      key={state}
                      value={state}
                    >
                      {COMPLAINT_LABELS[state]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No hay reclamos"
                description="No se encontraron reclamos registrados."
              />
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Cliente</th>
                      <th>Asunto</th>
                      <th>ODS</th>
                      <th>Fecha</th>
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

                      const order = ods.find(
                        (value) =>
                          value.id === item.odsId,
                      );

                      return (
                        <tr key={item.id}>
                          <td>
                            <strong>
                              {item.codigo}
                            </strong>
                          </td>

                          <td>
                            {getClienteNombre(client)}
                          </td>

                          <td>
                            {item.titulo}
                          </td>

                          <td>
                            {order?.codigo ||
                              (
                                item.odsId
                                  ? 'Orden asociada'
                                  : '—'
                              )}
                          </td>

                          <td>
                            {formatDate(item.fecha)}
                          </td>

                          <td>
                            <ComplaintStatusBadge
                              status={item.estado}
                            />
                          </td>

                          <td>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Ver reclamo"
                              onClick={() =>
                                setSelectedId(item.id)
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
        </>
      )}

      {selectedId && (
        <ComplaintDetailModal
          key={selectedId}
          complaintId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
