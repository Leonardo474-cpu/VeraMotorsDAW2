import { useState } from 'react';

import {
  InventoryModal,
} from '../inventory/InventoryModal';

import { useApp } from '../../context/app-context';
import { obtenerOrden } from '../../services/ordenes.service';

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
    loadBusinessData,
    notify,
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

  async function reconcile() {
    const actual = await obtenerOrden(order.id);

    if (
      actual.estado === order.estado &&
      getAllowedTransitions(currentUser, actual).includes(estado)
    ) {
      return false;
    }

    await loadBusinessData();
    if (actual.estado === estado) {
      notify('La orden ya está en el estado seleccionado.', 'success');
    } else {
      notify('El estado o las transiciones de la orden cambiaron. Revise los datos actualizados.', 'warning');
    }

    return true;
  }

  return (
    <InventoryModal
      onReconcile={reconcile}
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
