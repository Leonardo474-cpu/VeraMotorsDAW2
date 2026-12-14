import { useEffect, useState } from 'react';

import {
  Star,
  MessageSquare,
  ThumbsUp,
  Search,
  Eye,
  RefreshCw,
} from 'lucide-react';

import { useApp } from '../../context/app-context';
import { obtenerCalificacion } from '../../services/calificaciones.service';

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
  Modal,
} from '../../components/modals/Modal';

import {
  RatingStars,
} from '../../components/feedback/RatingStars';

import {
  formatDate,
  getClienteNombre,
} from '../../utils/formatters';

export function CalificacionesPage() {
  const {
    calificaciones,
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

  const total = calificaciones.length;

  const average = total > 0
    ? (
        calificaciones.reduce(
          (sum, item) =>
            sum + item.puntuacion,
          0,
        ) / total
      ).toFixed(1)
    : '—';

  const positive = calificaciones.filter(
    (item) => item.puntuacion >= 4,
  ).length;

  const satisfaction = total > 0
    ? `${Math.round(positive / total * 100)}%`
    : '—';

  const comments = calificaciones.filter(
    (item) => Boolean(item.comentario.trim()),
  ).length;

  const distribution = [5, 4, 3, 2, 1].map(
    (score) => {
      const count = calificaciones.filter(
        (item) =>
          item.puntuacion === score,
      ).length;

      return {
        score,
        count,
        percentage: total > 0
          ? count / total * 100
          : 0,
      };
    },
  );

  const filtered = calificaciones.filter(
    (item) => {
      const query = search.trim().toLowerCase();

      const client = clientes.find(
        (value) =>
          value.id === item.clienteId,
      );

      const order = ods.find(
        (value) =>
          value.id === item.odsId,
      );

      return (
        (
          !filter ||
          item.puntuacion === Number(filter)
        ) &&
        (
          !query ||
          item.comentario.toLowerCase()
            .includes(query) ||
          getClienteNombre(client)
            .toLowerCase()
            .includes(query) ||
          order?.codigo.toLowerCase()
            .includes(query)
        )
      );
    },
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            Calificaciones de clientes
          </h2>

          <p className="page-description">
            Evaluación de los servicios realizados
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
        error={dataErrors?.calificaciones}
        onRetry={loadBusinessData}
      />

      {!loadingData &&
        !dataErrors?.calificaciones && (
        <>
          <div className="kpi-grid">
            <StatCard
              label="Calificación promedio"
              value={average}
              sub="Escala de 1 a 5"
              icon={Star}
              iconBg="#fefce8"
              iconColor="#ca8a04"
            />

            <StatCard
              label="Total de valoraciones"
              value={total}
              sub="Calificaciones registradas"
              icon={MessageSquare}
              iconBg="#eff6ff"
              iconColor="#2563eb"
            />

            <StatCard
              label="Valoraciones positivas"
              value={satisfaction}
              sub="4 o 5 estrellas"
              icon={ThumbsUp}
              iconBg="#f0fdf4"
              iconColor="#16a34a"
            />

            <StatCard
              label="Comentarios recibidos"
              value={comments}
              sub="Valoraciones con comentarios"
              icon={MessageSquare}
              iconBg="#eff6ff"
              iconColor="#2563eb"
            />
          </div>

          <div
            className="card"
            style={{ marginBottom: 18 }}
          >
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  Distribución de calificaciones
                </h3>

                <p className="card-subtitle">
                  Valoraciones reales por puntuación
                </p>
              </div>
            </div>

            <div
              className="card-body"
              style={{
                display: 'grid',
                gap: 12,
              }}
            >
              {distribution.map((item) => (
                <div
                  key={item.score}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      width: 35,
                    }}
                  >
                    {item.score}

                    <Star
                      size={14}
                      color="#eab308"
                      fill="#eab308"
                    />
                  </span>

                  <div
                    style={{
                      flex: 1,
                      height: 12,
                      borderRadius: 6,
                      background: '#f1f5f9',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width:
                          `${item.percentage}%`,
                        height: '100%',
                        background: '#eab308',
                        borderRadius: 6,
                      }}
                    />
                  </div>

                  <span
                    style={{
                      minWidth: 80,
                      textAlign: 'right',
                      fontSize: 12,
                    }}
                  >
                    {item.count}
                    {' · '}
                    {Math.round(item.percentage)}%
                  </span>
                </div>
              ))}

              {total === 0 && (
                <p
                  style={{
                    fontSize: 13,
                    color: 'var(--text-muted)',
                  }}
                >
                  Todavía no se han registrado
                  calificaciones.
                </p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="toolbar">
              <div className="toolbar-filters">
                <div className="search-input-wrap">
                  <Search size={15} />

                  <input
                    className="form-control"
                    placeholder="Buscar cliente, orden o comentario..."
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
                    Todas las puntuaciones
                  </option>

                  {[5, 4, 3, 2, 1].map((score) => (
                    <option
                      key={score}
                      value={score}
                    >
                      {score}
                      {' '}
                      {score === 1
                        ? 'estrella'
                        : 'estrellas'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={Star}
                title="No hay calificaciones"
                description="No se encontraron valoraciones registradas."
              />
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Cliente</th>
                      <th>Orden de servicio</th>
                      <th>Puntuación</th>
                      <th>Comentario</th>
                      <th>Fecha</th>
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
                            {getClienteNombre(client)}
                          </td>

                          <td>
                            {order?.codigo ||
                              'Orden asociada'}
                          </td>

                          <td>
                            <RatingStars
                              value={item.puntuacion}
                            />
                          </td>

                          <td
                            style={{ maxWidth: 280 }}
                          >
                            <div
                              style={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: 280,
                              }}
                            >
                              {item.comentario ||
                                'Sin comentario'}
                            </div>
                          </td>

                          <td>
                            {formatDate(item.fecha)}
                          </td>

                          <td>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Ver calificación"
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
        <RatingDetailModal
          key={selectedId}
          ratingId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

function RatingDetailModal({ ratingId, onClose }) {
  const { clientes, ods } = useApp();
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    obtenerCalificacion(ratingId)
      .then((result) => {
        if (active) setSelected(result);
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
  }, [ratingId, attempt]);

  function retry() {
    setError('');
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  const selectedClient = clientes.find((item) => item.id === selected?.clienteId);
  const selectedOrder = ods.find((item) => item.id === selected?.odsId);

  return (
    <Modal
      isOpen
      title="Detalle de calificación"
      size="md"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cerrar
        </button>
      }
    >
      <DataFeedback loading={loading} error={error} onRetry={retry} />

      {!loading && !error && selected && (
        <>
          <div className="form-grid">
            <div>
              <label className="form-label">
                Cliente
              </label>

              <div>
                {getClienteNombre(selectedClient)}
              </div>
            </div>

            <div>
              <label className="form-label">
                Orden
              </label>

              <div>
                {selectedOrder?.codigo ||
                  'Orden asociada'}
              </div>
            </div>

            <div>
              <label className="form-label">
                Fecha
              </label>

              <div>
                {formatDate(selected.fecha)}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
              padding: 24,
            }}
          >
            <strong style={{ fontSize: 32 }}>
              {selected.puntuacion}/5
            </strong>

            <RatingStars
              value={selected.puntuacion}
              size={28}
            />
          </div>

          <div
            className="card"
            style={{ padding: 16 }}
          >
            <strong>
              Comentario del cliente
            </strong>

            <p
              style={{
                marginTop: 10,
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
              }}
            >
              {selected.comentario ||
                'El cliente no dejó comentarios.'}
            </p>
          </div>
        </>
      )}
    </Modal>
  );
}
