import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ArrowRight,
  CheckCircle,
} from 'lucide-react';

import { Modal } from '../modals/Modal';

import {
  DataFeedback,
} from '../common/DataFeedback';

import {
  useApp,
} from '../../context/app-context';

import {
  obtenerReclamo,
} from '../../services/reclamos.service';

import {
  ComplaintStatusBadge,
} from './ComplaintStatusBadge';

import {
  COMPLAINT_LABELS,
  canManageComplaints,
  getNextComplaintState,
} from '../../utils/feedbackWorkflow';

import {
  getClienteNombre,
} from '../../utils/formatters';

const formatter = new Intl.DateTimeFormat(
  'es-PE',
  {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Lima',
  },
);

function formatDate(value) {
  return value
    ? formatter.format(new Date(value))
    : '—';
}

export function ComplaintDetailModal({
  complaintId,
  onClose,
}) {
  const {
    clientes,
    ods,
    currentUser,
    changeReclamoEstado,
    loadBusinessData,
  } = useApp();

  const [complaint, setComplaint] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [attempt, setAttempt] =
    useState(0);

  const [saving, setSaving] =
    useState(false);

  const [confirming, setConfirming] =
    useState(false);

  const busy = useRef(false);

  useEffect(() => {
    let active = true;

    obtenerReclamo(complaintId)
      .then((result) => {
        if (active) {
          setComplaint(result);
        }
      })
      .catch((failure) => {
        if (active) {
          setError(failure.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [complaintId, attempt]);

  function retry() {
    setLoading(true);
    setError('');
    setAttempt((value) => value + 1);
  }

  const client = clientes.find(
    (item) =>
      item.id === complaint?.clienteId,
  );

  const order = ods.find(
    (item) =>
      item.id === complaint?.odsId,
  );

  const nextState = getNextComplaintState(
    complaint?.estado,
  );

  const writable = canManageComplaints(
    currentUser,
  );

  async function updateStatus() {
    if (
      busy.current ||
      !writable ||
      !complaint ||
      !nextState
    ) {
      return;
    }

    busy.current = true;
    setSaving(true);

    try {
      const result = await changeReclamoEstado(
        complaint.id,
        nextState,
      );

      if (result) {
        setComplaint(result);
      } else {
        retry();
        void loadBusinessData();
      }

      setConfirming(false);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen
      title={complaint?.codigo || 'Reclamo'}
      subtitle="Detalle y seguimiento"
      size="lg"
      onClose={() => {
        if (!saving) onClose();
      }}
      footer={
        <button
          type="button"
          className="btn btn-secondary"
          disabled={saving}
          onClick={onClose}
        >
          Cerrar
        </button>
      }
    >
      <DataFeedback
        loading={loading}
        error={error}
        onRetry={retry}
      />

      {!loading && !error && complaint && (
        <>
          <div className="form-grid">
            <div>
              <label className="form-label">
                Cliente
              </label>

              <div>
                {getClienteNombre(client)}
              </div>
            </div>

            <div>
              <label className="form-label">
                Estado
              </label>

              <ComplaintStatusBadge
                status={complaint.estado}
              />
            </div>

            <div>
              <label className="form-label">
                Fecha de registro
              </label>

              <div>
                {formatDate(complaint.fecha)}
              </div>
            </div>

            <div>
              <label className="form-label">
                Última actualización
              </label>

              <div>
                {formatDate(
                  complaint.fechaActualizacion,
                )}
              </div>
            </div>

            <div className="full">
              <label className="form-label">
                Orden de servicio asociada
              </label>

              <div>
                {order?.codigo ||
                  (
                    complaint.odsId
                      ? 'Orden asociada'
                      : 'Sin orden asociada'
                  )}
              </div>
            </div>
          </div>

          <div
            className="card"
            style={{
              padding: 18,
              marginTop: 20,
            }}
          >
            <h3 style={{ marginBottom: 12 }}>
              {complaint.titulo}
            </h3>

            <p
              style={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                lineHeight: 1.6,
              }}
            >
              {complaint.descripcion}
            </p>
          </div>

          {complaint.estado === 'ATENDIDO' && (
            <div
              style={{
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                marginTop: 16,
                color: 'var(--green-700)',
              }}
            >
              <CheckCircle size={18} />

              Este reclamo ya fue atendido.
            </div>
          )}

          {writable &&
            nextState &&
            !confirming && (
            <div style={{ marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  setConfirming(true)
                }
              >
                {nextState === 'EN_PROCESO'
                  ? 'Iniciar atención'
                  : 'Marcar como atendido'}

                <ArrowRight size={15} />
              </button>
            </div>
          )}

          {writable && nextState && confirming && (
            <div
              className="card"
              style={{
                padding: 16,
                marginTop: 16,
              }}
            >
              <strong>
                Confirmar cambio de estado
              </strong>

              <p style={{ margin: '10px 0' }}>
                {COMPLAINT_LABELS[complaint.estado]}
                {' → '}
                {COMPLAINT_LABELS[nextState]}
              </p>

              <p>
                El cambio quedará registrado
                en el sistema.
              </p>

              <div
                className="table-actions"
                style={{ marginTop: 12 }}
              >
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={() =>
                    setConfirming(false)
                  }
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={saving}
                  onClick={updateStatus}
                >
                  {saving
                    ? 'Actualizando...'
                    : 'Confirmar'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
