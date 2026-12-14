import { useRef, useState } from 'react';
import { Modal } from '../modals/Modal';

export function InventoryModal({
  title,
  children,
  onClose,
  onSave,
  saveLabel = 'Guardar',
  validate,
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);

  const busy = useRef(false);
  const operation = useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy.current) return;

    const validationError = validate?.();

    if (validationError) {
      setError(validationError);
      return;
    }

    if (!operation.current) {
      operation.current = crypto.randomUUID();
    }

    busy.current = true;

    setSaving(true);
    setLocked(true);
    setError('');

    try {
      const result = await onSave(operation.current);

      if (result) {
        onClose();
      } else {
        setError(
          'No se pudo confirmar la operación. ' +
          'Revise el mensaje y reintente con los mismos datos.',
        );
      }
    } catch (failure) {
      setError(failure.message);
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
            disabled={saving}
          >
            {saving ? 'Procesando...' : saveLabel}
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
            Los datos permanecen bloqueados para
            reintentar la misma operación.
            Si cierras, actualiza los registros
            antes de iniciar otra operación.
          </p>
        )}
      </form>
    </Modal>
  );
}
