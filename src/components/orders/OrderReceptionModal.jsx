import { useEffect, useState } from 'react';
import { useApp } from '../../context/app-context';

import {
  InventoryModal,
} from '../inventory/InventoryModal';

import {
  getClienteNombre,
  getVehiculoLabel,
} from '../../utils/formatters';

import {
  canAttendAppointment,
  getReceptionError,
} from '../../utils/appointmentLifecycle';

export function OrderReceptionModal({
  onClose,
  initialCitaId = '',
}) {
  const {
    citas,
    clientes,
    vehiculos,
    addOds,
  } = useApp();

  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const pending = citas.filter(
    (item) => canAttendAppointment(item, now),
  );

  const initialCita = pending.find((item) => item.id === initialCitaId);
  const [form, setForm] = useState({
    citaId: initialCitaId,
    motivoIngreso: initialCita?.motivo || initialCita?.observaciones || '',
    tipoProcedimiento: '',
    kilometrajeIngreso: '',
    observaciones: '',
  });

  const cita = citas.find(
    (item) => item.id === form.citaId,
  );

  const cliente = clientes.find(
    (item) => item.id === cita?.clienteId,
  );

  const vehiculo = vehiculos.find(
    (item) => item.id === cita?.vehiculoId,
  );

  function change(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function validate() {
    if (!cita) {
      return 'Seleccione una cita pendiente.';
    }

    const receptionError = getReceptionError(cita);

    if (receptionError) {
      return receptionError;
    }

    if (
      !form.motivoIngreso.trim() ||
      form.motivoIngreso.length > 2000
    ) {
      return 'Ingrese un motivo de ingreso válido.';
    }

    if (form.tipoProcedimiento.length > 100) {
      return 'El procedimiento admite 100 caracteres.';
    }

    if (
      form.kilometrajeIngreso !== '' &&
      (
        !/^\d{1,7}$/.test(
          form.kilometrajeIngreso,
        ) ||
        Number(form.kilometrajeIngreso) > 9999999
      )
    ) {
      return 'El kilometraje debe ser un entero entre 0 y 9999999.';
    }

    if (form.observaciones.length > 2000) {
      return 'Las observaciones admiten 2000 caracteres.';
    }

    return '';
  }

  return (
    <InventoryModal
      title="Recepción de vehículo"
      onClose={onClose}
      validate={validate}
      saveLabel="Recepcionar vehículo"
      onSave={() => addOds(form)}
    >
      <div className="form-grid">
        <div className="form-group full">
          <label className="form-label">
            Cita pendiente
          </label>

          <select
            className="form-control"
            value={form.citaId}
            required
            onChange={(event) => {
              const selected = pending.find(
                (item) =>
                  item.id === event.target.value,
              );

              setForm((previous) => ({
                ...previous,
                citaId: event.target.value,
                motivoIngreso:
                  selected?.motivo ||
                  selected?.observaciones ||
                  '',
              }));
            }}
          >
            <option value="">
              Seleccione una cita
            </option>

            {cita && !canAttendAppointment(cita, now) && (
              <option value={cita.id} disabled>
                {cita.fecha} {cita.hora} - No disponible
              </option>
            )}

            {pending.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.fecha} {item.hora}
                {' · '}
                {getVehiculoLabel(
                  vehiculos.find(
                    (vehicle) =>
                      vehicle.id === item.vehiculoId,
                  ),
                )}
              </option>
            ))}
          </select>

          {pending.length === 0 && (
            <span className="form-help">
              No hay citas disponibles para recepción
              en este momento.
            </span>
          )}

          {cita && getReceptionError(cita, now) && (
            <span className="form-error">
              {getReceptionError(cita, now)}
            </span>
          )}
        </div>

        {cita && (
          <div className="form-group full">
            <strong>
              {getClienteNombre(cliente)}
            </strong>

            <div>
              {getVehiculoLabel(vehiculo)}
            </div>
          </div>
        )}

        <div className="form-group full">
          <label className="form-label">
            Motivo de ingreso
          </label>

          <textarea
            required
            maxLength={2000}
            className="form-control"
            value={form.motivoIngreso}
            onChange={(event) =>
              change(
                'motivoIngreso',
                event.target.value,
              )
            }
          />
        </div>

        <div className="form-group">
          <label className="form-label">
            Tipo de procedimiento
          </label>

          <input
            className="form-control"
            maxLength={100}
            value={form.tipoProcedimiento}
            onChange={(event) =>
              change(
                'tipoProcedimiento',
                event.target.value,
              )
            }
          />
        </div>

        <div className="form-group">
          <label className="form-label">
            Kilometraje
          </label>

          <input
            type="text"
            inputMode="numeric"
            maxLength={7}
            className="form-control"
            value={form.kilometrajeIngreso}
            onChange={(event) =>
              change(
                'kilometrajeIngreso',
                event.target.value
                  .replace(/\D/g, '')
                  .slice(0, 7),
              )
            }
          />
        </div>

        <div className="form-group full">
          <label className="form-label">
            Observaciones
          </label>

          <textarea
            className="form-control"
            maxLength={2000}
            value={form.observaciones}
            onChange={(event) =>
              change(
                'observaciones',
                event.target.value,
              )
            }
          />
        </div>
      </div>
    </InventoryModal>
  );
}
