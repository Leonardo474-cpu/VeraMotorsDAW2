import { useState } from 'react';
import { useApp } from '../../context/app-context';

import {
  InventoryModal,
} from './InventoryModal';

import {
  validateQuantity,
} from '../../utils/inventoryValidation';

import {
  canDeliverParts,
} from '../../utils/budgetWorkflow';

export function PartDeliveryModal({
  product,
  reservation = null,
  onClose,
}) {
  const {
    ods,
    usuarios,
    currentUser,
    entregarRepuesto,
  } = useApp();

  const orders = ods.filter(
    (order) => canDeliverParts(currentUser, order, reservation),
  );

  const [form, setForm] = useState({
    odsId: reservation?.odsId || '',
    cantidad: '1',
    nota: '',
  });

  const order = orders.find(
    (item) => item.id === form.odsId,
  );

  const technician = usuarios.find(
    (item) =>
      item.id === order?.tecnicoId &&
      item.rol === 'TECNICO' &&
      item.activo,
  );

  const available = reservation
    ? reservation.cantidadPendiente
    : product.stockDisponible;

  function change(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function validate() {
    if (!order) {
      return 'Seleccione una orden válida.';
    }

    if (!technician) {
      return 'La orden requiere un técnico activo.';
    }

    if (
      !product.activo ||
      product.tipo === 'SERVICIO'
    ) {
      return 'Artículo no disponible para entrega.';
    }

    if (!validateQuantity(form.cantidad)) {
      return 'Ingrese una cantidad positiva válida.';
    }

    if (Number(form.cantidad) > available) {
      return 'La cantidad supera las unidades disponibles.';
    }

    if (form.nota.length > 2000) {
      return 'La observación admite 2000 caracteres.';
    }

    return '';
  }

  return (
    <InventoryModal
      title={`Entregar · ${product.nombre}`}
      idempotent
      onClose={onClose}
      validate={validate}
      saveLabel="Confirmar entrega"
      onSave={(operacionId) =>
        entregarRepuesto({
          operacionId,
          productoId: product.id,
          odsId: order.id,
          tecnicoId: technician.id,
          cantidad: form.cantidad,
          reservaId: reservation?.id || null,
          nota: form.nota,
        })
      }
    >
      <div
        className="alert-banner info"
        style={{ marginBottom: 12 }}
      >
        {reservation
          ? 'Entrega desde una reserva existente.'
          : 'Entrega directa desde el stock disponible.'}
      </div>

      <p>
        Cantidad máxima: {available}
        {' '}
        {product.unidadMedida}
      </p>

      <div className="form-group">
        <label className="form-label">
          Orden de servicio
        </label>

        <select
          className="form-control"
          value={form.odsId}
          disabled={Boolean(reservation?.odsId)}
          required
          onChange={(event) =>
            change('odsId', event.target.value)
          }
        >
          <option value="">
            Seleccione una orden
          </option>

          {orders.map((item) => (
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

      <div className="form-group">
        <label className="form-label">
          Técnico responsable
        </label>

        <input
          className="form-control"
          readOnly
          value={technician?.nombre || ''}
        />
      </div>

      <div className="form-group">
        <label className="form-label">
          Cantidad
        </label>

        <input
          type="number"
          className="form-control"
          min="0.01"
          max={available}
          step="0.01"
          required
          value={form.cantidad}
          onChange={(event) =>
            change(
              'cantidad',
              event.target.value,
            )
          }
        />
      </div>

      <div className="form-group">
        <label className="form-label">
          Observaciones
        </label>

        <textarea
          className="form-control"
          maxLength={2000}
          value={form.nota}
          onChange={(event) =>
            change(
              'nota',
              event.target.value,
            )
          }
        />
      </div>

      <p style={{ fontSize: 12 }}>
        La entrega disminuirá el stock físico.
        Si se utiliza una reserva, también
        disminuirá su cantidad pendiente.
      </p>
    </InventoryModal>
  );
}
