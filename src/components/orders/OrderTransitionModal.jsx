import { useState } from 'react';

import {
  InventoryModal,
} from '../inventory/InventoryModal';

import { useApp } from '../../context/AppContext';

import {
  ORDER_LABELS,
  getAllowedTransitions,
} from '../../utils/orderWorkflow';

export function OrderTransitionModal({
  order,
  onClose,
  initialStatus = '',
}) {
  const {
    currentUser,
    changeOdsEstado,
  } = useApp();

  const allowed = getAllowedTransitions(
    currentUser,
    order,
  );

  const [estado, setEstado] = useState(
    allowed.includes(initialStatus)
      ? initialStatus
      : allowed[0] || '',
  );

  const [observaciones, setObservaciones] =
    useState('');

  function validate() {
    if (!allowed.includes(estado)) {
      return 'Transición no permitida.';
    }

    if (
      order.estado === 'CONTROL_CALIDAD' &&
      estado === 'EN_REPARACION' &&
      !observaciones.trim()
    ) {
      return 'Indique el motivo de devolución a reparación.';
    }

    return '';
  }

  return (
    <InventoryModal
      title={`Cambiar estado · ${order.codigo}`}
      onClose={onClose}
      saveLabel="Confirmar cambio"
      validate={validate}
      onSave={() =>
        changeOdsEstado(
          order.id,
          estado,
          observaciones,
        )
      }
    >
      <div className="form-group">
        <label className="form-label">
          Estado actual
        </label>

        <p>{ORDER_LABELS[order.estado]}</p>
      </div>

      <div className="form-group">
        <label className="form-label">
          Nuevo estado
        </label>

        <select
          className="form-control"
          value={estado}
          required
          onChange={(event) =>
            setEstado(event.target.value)
          }
        >
          {allowed.map((item) => (
            <option key={item} value={item}>
              {ORDER_LABELS[item]}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label">
          Observaciones
        </label>

        <textarea
          className="form-control"
          value={observaciones}
          maxLength={2000}
          onChange={(event) =>
            setObservaciones(event.target.value)
          }
        />
      </div>
    </InventoryModal>
  );
}
