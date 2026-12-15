import { useRef, useState } from 'react';
import { Modal } from '../modals/Modal';
import { ApiError } from '../../services/api';

const REJECTED_STATUSES = [400, 401, 403, 404, 422];

export function InventoryModal({
  title,
  children,
  onClose,
  onSave,
  saveLabel = 'Guardar',
  validate,
  idempotent = false,
  onReconcile,
  rejectedStatuses = REJECTED_STATUSES,
  saveDisabled = false,
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);

  const busy = useRef(false);
  const operation = useRef(null);

  const canRetry = idempotent || Boolean(onReconcile);

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy.current || (locked && !canRetry)) return;

    if (!locked) {
      const validationError = validate?.();

      if (validationError) {
        setError(validationError);
        return;
      }

      operation.current = {
        id: idempotent ? crypto.randomUUID() : undefined,
        save: onSave,
        reconcile: onReconcile,
      };
    }

    busy.current = true;
    setSaving(true);
    setError('');

    let submitted = false;

    try {
      const { id, save, reconcile } = operation.current;

      if (reconcile && await reconcile()) {
        onClose();
        return;
      }

      submitted = true;
      const result = await save(id);

      if (result) {
        onClose();
        return;
      }

      setLocked(true);
      setError('No se pudo confirmar la operación.');
    } catch (failure) {
      const rejected = !locked && (
        !submitted ||
        (failure instanceof ApiError && rejectedStatuses.includes(failure.status))
      );

      if (rejected) operation.current = null;

      setLocked(!rejected);
      setError(failure.message || 'No se pudo confirmar la operación.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen
      title={title}
      size="md"
      onClose={() => {
        if (!saving && !locked) onClose();
      }}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={saving}
            onClick={onClose}
          >
            {locked ? 'Cerrar' : 'Cancelar'}
          </button>

          <button
            type="submit"
            form="inventory-form"
            className="btn btn-primary"
            disabled={
              saving ||
              (locked && !canRetry) ||
              (!locked && saveDisabled)
            }
          >
            {saving ? 'Procesando...' : locked ? 'Reintentar' : saveLabel}
          </button>
        </>
      }
    >
      <form
        id="inventory-form"
        onSubmit={handleSubmit}
      >
        <fieldset
          disabled={saving || locked}
          style={{
            border: 0,
            padding: 0,
            margin: 0,
            minWidth: 0,
          }}
        >
          {children}
        </fieldset>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {locked && !saving && (
          <p style={{ fontSize: 12 }}>
            {canRetry
              ? 'Reintenta con los mismos datos. Si cierras, actualiza los registros antes de iniciar otra operación.'
              : 'Cierra y actualiza los registros para comprobar el resultado antes de iniciar otra operación.'}
          </p>
        )}
      </form>
    </Modal>
  );
}
