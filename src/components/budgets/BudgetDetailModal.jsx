import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Download,
  Check,
  X,
  Send,
  Save,
} from 'lucide-react';

import { Modal } from '../modals/Modal';
import { DataFeedback } from '../common/DataFeedback';
import { useApp } from '../../context/app-context';

import {
  obtenerPresupuesto,
} from '../../services/presupuestos.service';

import {
  exportBudgetPdf,
} from '../../utils/budgetPdf';

import {
  canManageBudget,
} from '../../utils/budgetWorkflow';

import {
  formatCurrency,
  formatDate,
  getClienteNombre,
  getVehiculoLabel,
} from '../../utils/formatters';

import {
  BudgetStatusBadge,
} from './BudgetStatusBadge';

export function BudgetDetailModal({
  budgetId,
  onClose,
}) {
  const {
    clientes,
    vehiculos,
    currentUser,
    updateCotizacion,
    sendCotizacion,
    approveCotizacion,
    rejectCotizacion,
    loadBusinessData,
    notify,
  } = useApp();

  const [budget, setBudget] = useState(null);
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [writeError, setWriteError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState(null);

  const locked = useRef(false);

  useEffect(() => {
    let active = true;

    obtenerPresupuesto(budgetId)
      .then((result) => {
        if (active) {
          setBudget(result);
          setNotes(result.observaciones);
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
  }, [budgetId, attempt]);

  function refresh() {
    setLoading(true);
    setError('');
    setWriteError('');
    setAttempt((value) => value + 1);
  }

  const clientName = getClienteNombre(
    clientes.find(
      (item) => item.id === budget?.clienteId,
    ),
  );

  const vehicleName = getVehiculoLabel(
    vehiculos.find(
      (item) => item.id === budget?.vehiculoId,
    ),
  );

  const writable =
    canManageBudget(currentUser);

  async function perform(request) {
    if (locked.current || !writable || !budget) return;

    locked.current = true;
    setBusy(true);
    setWriteError('');

    try {
      const actual = await obtenerPresupuesto(budget.id);

      if (
        actual.estado !== budget.estado ||
        actual.revision !== budget.revision ||
        actual.observaciones !== budget.observaciones
      ) {
        setBudget(actual);
        setNotes(actual.observaciones);
        setDecision(null);
        setReason('');
        setWriteError('Se consultó el presupuesto actualizado. Revise su estado antes de iniciar otra operación.');
        await loadBusinessData();
        return;
      }

      const result = await request();

      setBudget((previous) => ({
        ...previous,
        ...result,
        detalles: previous.detalles,
      }));

      setNotes(result.observaciones);
      setDecision(null);
      setReason('');
    } catch (failure) {
      setWriteError(failure.message || 'No se pudo confirmar la operación.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  async function download() {
    if (locked.current || !budget) return;

    locked.current = true;
    setBusy(true);

    try {
      await exportBudgetPdf(
        budget,
        clientName,
        vehicleName,
      );
    } catch {
      notify(
        'No se pudo generar el PDF.',
        'error',
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal
      isOpen
      title={budget?.codigo || 'Presupuesto'}
      size="lg"
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <>
          <button
            className="btn btn-secondary"
            type="button"
            disabled={busy}
            onClick={onClose}
          >
            Cerrar
          </button>

          {budget && !loading && !error && (
            <button
              className="btn btn-primary"
              type="button"
              disabled={busy}
              onClick={download}
            >
              <Download size={15} />
              Descargar PDF
            </button>
          )}
        </>
      }
    >
      <DataFeedback
        loading={loading}
        error={error}
        onRetry={refresh}
      />

      {writeError && (
        <p className="form-error" role="alert">{writeError}</p>
      )}

      {!loading && !error && budget && (
        <>
          <div className="form-grid">
            <div>
              <label className="form-label">
                Cliente
              </label>

              <div>{clientName}</div>
            </div>

            <div>
              <label className="form-label">
                Vehículo
              </label>

              <div>{vehicleName}</div>
            </div>

            <div>
              <label className="form-label">
                Fecha
              </label>

              <div>{formatDate(budget.fecha)}</div>
            </div>

            <div>
              <label className="form-label">
                Estado
              </label>

              <BudgetStatusBadge
                status={budget.estado}
              />
            </div>
          </div>

          <div
            className="table-responsive"
            style={{ marginTop: 20 }}
          >
            <table className="data-table">
              <thead>
                <tr>
                  <th>Concepto</th>
                  <th>Cantidad</th>
                  <th>Precio</th>
                  <th>Descuento</th>
                  <th>Impuesto</th>
                  <th>Total</th>
                </tr>
              </thead>

              <tbody>
                {budget.detalles.map((item) => (
                  <tr key={item.id}>
                    <td>{item.descripcion}</td>
                    <td>{item.cantidad}</td>
                    <td>
                      {formatCurrency(item.precioUnitario)}
                    </td>
                    <td>
                      {formatCurrency(item.descuento)}
                    </td>
                    <td>
                      {formatCurrency(item.impuesto)}
                    </td>
                    <td>
                      <strong>
                        {formatCurrency(item.total)}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: 'grid',
              gap: 8,
              maxWidth: 300,
              margin: '20px 0 20px auto',
            }}
          >
            {[
              ['Subtotal', budget.subtotal],
              ['Descuentos', budget.descuentos],
              ['Impuestos', budget.impuestos],
              ['Total', budget.total],
            ].map(([label, amount]) => (
              <div
                key={label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontWeight:
                    label === 'Total' ? 700 : 400,
                }}
              >
                <span>{label}</span>
                <span>
                  {formatCurrency(amount)}
                </span>
              </div>
            ))}
          </div>

          <div className="form-group">
            <label className="form-label">
              Observaciones
            </label>

            <textarea
              className="form-control"
              value={notes}
              maxLength={2000}
              disabled={
                busy ||
                !writable ||
                budget.estado !== 'BORRADOR'
              }
              onChange={(event) =>
                setNotes(event.target.value)
              }
            />
          </div>

          {writable &&
            budget.estado === 'BORRADOR' && (
            <div className="table-actions">
              <button
                className="btn btn-secondary"
                type="button"
                disabled={
                  busy ||
                  notes === budget.observaciones
                }
                onClick={() =>
                  perform(() =>
                    updateCotizacion(
                      budget.id,
                      notes,
                    ),
                  )
                }
              >
                <Save size={15} />
                Guardar observaciones
              </button>

              <button
                className="btn btn-primary"
                type="button"
                disabled={
                  busy ||
                  notes !== budget.observaciones
                }
                onClick={() =>
                  setDecision('SEND')
                }
              >
                <Send size={15} />
                Enviar para aprobación
              </button>
            </div>
          )}

          {writable &&
            budget.estado === 'PENDIENTE' && (
            <div className="table-actions">
              <button
                className="btn btn-success"
                type="button"
                disabled={busy}
                onClick={() =>
                  setDecision('APPROVE')
                }
              >
                <Check size={15} />
                Registrar aprobación
              </button>

              <button
                className="btn btn-secondary"
                type="button"
                disabled={busy}
                onClick={() =>
                  setDecision('REJECT')
                }
              >
                <X size={15} />
                Registrar rechazo
              </button>
            </div>
          )}

          {budget.motivoRechazo && (
            <p className="form-error">
              Motivo de rechazo:
              {' '}
              {budget.motivoRechazo}
            </p>
          )}

          {decision && (
            <div
              className="card"
              style={{
                marginTop: 16,
                padding: 16,
              }}
            >
              <strong>
                Confirmar operación
              </strong>

              {decision === 'SEND' && (
                <p>
                  El presupuesto pasará al estado
                  pendiente de aprobación.
                  Sus conceptos no podrán editarse.
                </p>
              )}

              {decision === 'APPROVE' && (
                <p>
                  Confirme que el cliente ha autorizado
                  el presupuesto. El backend reservará
                  los artículos físicos correspondientes.
                </p>
              )}

              {decision === 'REJECT' && (
                <>
                  <p>
                    Confirme que el cliente ha rechazado
                    el presupuesto.
                  </p>

                  <textarea
                    className="form-control"
                    placeholder="Motivo de rechazo"
                    maxLength={255}
                    disabled={busy}
                    value={reason}
                    onChange={(event) =>
                      setReason(event.target.value)
                    }
                  />
                </>
              )}

              <div
                className="table-actions"
                style={{ marginTop: 12 }}
              >
                <button
                  className="btn btn-secondary"
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    setDecision(null)
                  }
                >
                  Cancelar
                </button>

                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (decision === 'SEND') {
                      void perform(() =>
                        sendCotizacion(budget.id),
                      );
                    }

                    if (decision === 'APPROVE') {
                      void perform(() =>
                        approveCotizacion(budget.id),
                      );
                    }

                    if (decision === 'REJECT') {
                      void perform(() =>
                        rejectCotizacion(
                          budget.id,
                          reason,
                        ),
                      );
                    }
                  }}
                >
                  {busy
                    ? 'Procesando...'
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
