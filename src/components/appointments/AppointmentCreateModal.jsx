import { useState } from 'react';
import { useApp } from '../../context/app-context';

import {
  InventoryModal,
} from '../inventory/InventoryModal';

import {
  getClienteNombre,
  getVehiculoLabel,
} from '../../utils/formatters';

export function AppointmentCreateModal({ onClose }) {
  const {
    currentUser,
    clientes,
    vehiculos,
    loadingData,
    dataErrors,
    addCita,
  } = useApp();

  const [form, setForm] = useState({
    clienteId: '',
    vehiculoId: '',
    inicio: '',
    fin: '',
    observaciones: '',
  });

  const clientesActivos = clientes.filter(
    (cliente) => cliente.activo,
  );

  const cliente = clientesActivos.find(
    (item) => item.id === form.clienteId,
  );

  const vehiculosCliente = vehiculos.filter(
    (vehiculo) => vehiculo.clienteId === form.clienteId,
  );

  function change(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function changeCliente(clienteId) {
    setForm((previous) => ({
      ...previous,
      clienteId,
      vehiculoId: '',
    }));
  }

  function validate() {
    if (
      !['administrador', 'recepcionista']
        .includes(currentUser?.rol_id)
    ) {
      return 'No tiene permiso para registrar citas.';
    }

    if (
      loadingData ||
      dataErrors.clientes ||
      dataErrors.vehiculos ||
      dataErrors.citas
    ) {
      return 'Actualice los registros antes de continuar.';
    }

    if (!cliente) {
      return 'Seleccione un cliente activo.';
    }

    if (
      !vehiculosCliente.some(
        (item) => item.id === form.vehiculoId,
      )
    ) {
      return 'Seleccione un vehículo del cliente.';
    }

    if (!form.inicio || !form.fin) {
      return 'Ingrese las fechas y horas de la cita.';
    }

    const inicio = Date.parse(`${form.inicio}:00-05:00`);
    const fin = Date.parse(`${form.fin}:00-05:00`);

    if (
      !Number.isFinite(inicio) ||
      !Number.isFinite(fin)
    ) {
      return 'Ingrese fechas y horas válidas.';
    }

    if (fin <= inicio) {
      return 'La fecha de fin debe ser posterior al inicio.';
    }

    if (form.observaciones.length > 2000) {
      return 'Las observaciones admiten 2000 caracteres.';
    }

    return '';
  }

  return (
    <InventoryModal
      title="Registrar cita"
      onClose={onClose}
      validate={validate}
      saveLabel="Registrar cita"
      onSave={() => addCita(form)}
    >
      <div className="form-grid">
        <div className="form-group full">
          <label
            className="form-label"
            htmlFor="appointment-client"
          >
            Cliente <span className="required">*</span>
          </label>

          <select
            id="appointment-client"
            className="form-control"
            value={form.clienteId}
            onChange={(event) =>
              changeCliente(event.target.value)
            }
            required
          >
            <option value="">
              Seleccione un cliente
            </option>

            {clientesActivos.map((item) => (
              <option key={item.id} value={item.id}>
                {getClienteNombre(item)}
                {' · '}
                {item.numeroDocumento}
              </option>
            ))}
          </select>

          {clientesActivos.length === 0 && (
            <span className="form-help">
              No hay clientes activos disponibles.
            </span>
          )}
        </div>

        <div className="form-group full">
          <label
            className="form-label"
            htmlFor="appointment-vehicle"
          >
            Vehículo <span className="required">*</span>
          </label>

          <select
            id="appointment-vehicle"
            className="form-control"
            value={form.vehiculoId}
            disabled={!cliente}
            onChange={(event) =>
              change('vehiculoId', event.target.value)
            }
            required
          >
            <option value="">
              {cliente
                ? 'Seleccione un vehículo'
                : 'Seleccione primero un cliente'}
            </option>

            {vehiculosCliente.map((item) => (
              <option key={item.id} value={item.id}>
                {getVehiculoLabel(item)}
              </option>
            ))}
          </select>

          {cliente && vehiculosCliente.length === 0 && (
            <span className="form-help">
              El cliente no tiene vehículos registrados.
            </span>
          )}
        </div>

        <div className="form-group">
          <label
            className="form-label"
            htmlFor="appointment-start"
          >
            Fecha y hora de inicio
            {' '}
            <span className="required">*</span>
          </label>

          <input
            id="appointment-start"
            type="datetime-local"
            className="form-control"
            value={form.inicio}
            onChange={(event) =>
              change('inicio', event.target.value)
            }
            required
          />
        </div>

        <div className="form-group">
          <label
            className="form-label"
            htmlFor="appointment-end"
          >
            Fecha y hora de fin
            {' '}
            <span className="required">*</span>
          </label>

          <input
            id="appointment-end"
            type="datetime-local"
            className="form-control"
            value={form.fin}
            onChange={(event) =>
              change('fin', event.target.value)
            }
            required
          />
        </div>

        <div className="form-group full">
          <span className="form-help">
            Horario de Perú (UTC-5).
          </span>
        </div>

        <div className="form-group full">
          <label
            className="form-label"
            htmlFor="appointment-notes"
          >
            Observaciones (opcional)
          </label>

          <textarea
            id="appointment-notes"
            className="form-control"
            rows={4}
            maxLength={2000}
            placeholder="Ingrese información adicional sobre la cita..."
            value={form.observaciones}
            onChange={(event) =>
              change('observaciones', event.target.value)
            }
          />

          <span
            className="form-help"
            style={{ textAlign: 'right' }}
          >
            {form.observaciones.length} / 2000
          </span>
        </div>

        <div className="form-group full">
          <div>
            Estado inicial:{' '}
            <span className="badge badge-orange">
              Pendiente
            </span>
          </div>
        </div>
      </div>
    </InventoryModal>
  );
}
