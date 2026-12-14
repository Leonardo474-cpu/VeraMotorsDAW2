import { useEffect, useState } from 'react';
import { Plus, Edit2, ClipboardList } from 'lucide-react';

import { useApp } from '../../context/app-context';

import {
  DataFeedback,
} from '../../components/common/DataFeedback';

import {
  EmptyState,
} from '../../components/common/EmptyState';

import {
  DiagnosisModal,
} from '../../components/orders/DiagnosisModal';

import {
  OrderStatusBadge,
} from '../../components/orders/OrderStatusBadge';

import {
  listarDiagnosticos,
} from '../../services/diagnosticos.service';

import {
  canManageDiagnosis,
} from '../../utils/orderWorkflow';

import {
  formatDate,
} from '../../utils/formatters';

function DiagnosisPanel({ order }) {
  const { currentUser } = useApp();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    let active = true;

    listarDiagnosticos(order.id)
      .then((result) => {
        if (active) setItems(result);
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
    setError('');
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  function onSaved(item) {
    setItems((previous) =>
      previous.some(
        (value) => value.id === item.id,
      )
        ? previous.map((value) =>
            value.id === item.id ? item : value,
          )
        : [item, ...previous],
    );
  }

  const canEdit = canManageDiagnosis(
    currentUser,
    order,
  );

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            Diagnósticos · {order.codigo}
          </h3>

          <OrderStatusBadge status={order.estado} />
        </div>

        {canEdit && (
          <button
            className="btn btn-primary"
            type="button"
            disabled={loading || Boolean(error)}
            onClick={() => setModal({})}
          >
            <Plus size={15} />
            Nuevo diagnóstico
          </button>
        )}
      </div>

      <div className="card-body">
        <DataFeedback
          loading={loading}
          error={error}
          onRetry={retry}
        />

        {!loading && !error && (
          <>
            {items.length === 0 && (
              <EmptyState
                icon={ClipboardList}
                title="Sin diagnósticos"
                description="No hay evaluaciones técnicas registradas."
              />
            )}

            {items.map((item) => (
              <article
                key={item.id}
                className="card"
                style={{
                  padding: 18,
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <strong>
                    {item.fallaReportada}
                  </strong>

                  {canEdit && (
                    <button
                      type="button"
                      className="icon-btn"
                      title="Editar diagnóstico"
                      onClick={() =>
                        setModal({ diagnosis: item })
                      }
                    >
                      <Edit2 size={15} />
                    </button>
                  )}
                </div>

                <p>{item.comentariosTecnico || 'Sin comentarios'}</p>

                <p style={{ fontSize: 12 }}>
                  Tiempo estimado:
                  {' '}
                  {item.tiempoEstimado ?? '—'}
                  {' · Horas hombre: '}
                  {item.horasHombre ?? '—'}
                </p>

                <small>
                  {formatDate(item.fecha)}
                </small>
              </article>
            ))}
          </>
        )}
      </div>

      {modal && canEdit && (
        <DiagnosisModal
          order={order}
          diagnosis={modal.diagnosis}
          onClose={() => setModal(null)}
          onSaved={onSaved}
        />
      )}
    </div>
  );
}

export function DiagnosticosPage() {
  const {
    ods,
    loadingData,
    dataErrors,
    loadBusinessData,
  } = useApp();

  const [selectedId, setSelectedId] =
    useState('');

  const selected = ods.find(
    (item) => item.id === selectedId,
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            Diagnósticos técnicos
          </h2>

          <p className="page-description">
            Evaluación y registro de fallas
          </p>
        </div>
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors?.ods}
        onRetry={loadBusinessData}
      />

      {!loadingData && !dataErrors?.ods && (
        <>
          <div
            className="card"
            style={{
              padding: 16,
              marginBottom: 16,
            }}
          >
            <label className="form-label">
              Orden de servicio
            </label>

            <select
              className="form-control"
              value={selectedId}
              onChange={(event) =>
                setSelectedId(event.target.value)
              }
            >
              <option value="">
                Seleccione una orden
              </option>

              {ods.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.codigo}
                  {' · '}
                  {item.motivoIngreso}
                </option>
              ))}
            </select>
          </div>

          {selected ? (
            <DiagnosisPanel
              key={selected.id}
              order={selected}
            />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="Seleccione una orden de servicio"
              description="Consulte o registre sus diagnósticos técnicos."
            />
          )}
        </>
      )}
    </div>
  );
}
