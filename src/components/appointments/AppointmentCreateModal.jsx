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
  obtenerConfiguracionCitas,
  obtenerDisponibilidadCitas,
} from '../../services/citas.service';

import { ApiError } from '../../services/api';

import {
  getEndLimits,
  getOccupancy,
  getStartLimit,
  localDateTime,
  timestamp,
  toMinutes,
  toTime,
  validateAppointmentSchedule,
} from '../../utils/appointmentSchedule';


function AgendaSummary({
  config,
  fecha,
  intervals,
  now,
}) {
  const start = toMinutes(config.hora_apertura);
  const end = toMinutes(config.hora_cierre);
  const capacity = config.capacidad_simultanea;

  const blocks = [];

  for (let minute = start; minute < end; minute += 60) {
    const blockEnd = Math.min(minute + 60, end);

    const startTime = timestamp(
      fecha,
      toTime(minute),
    );

    const endTime = timestamp(
      fecha,
      toTime(blockEnd),
    );

    const passed = endTime <= now.getTime();

    const occupancy = getOccupancy(
      Math.max(startTime, now.getTime()),
      endTime,
      intervals,
    );

    const available = Math.max(
      0,
      capacity - occupancy.occupied,
    );

    blocks.push({
      label: `${toTime(minute)} - ${toTime(blockEnd)}`,
      passed,
      available,
      sameCustomer: occupancy.sameCustomer,
    });
  }

  return (
    <div className="form-group full">
      <label className="form-label">
        Ocupación de la agenda
      </label>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: 8,
        }}
      >
        {blocks.map((block) => (
          <div
            key={block.label}
            className="card"
            style={{
              padding: 10,
              textAlign: 'center',
              opacity: block.passed ? 0.55 : 1,
            }}
          >
            <strong style={{ fontSize: 12 }}>
              {block.label}
            </strong>

            <div
              className={`badge ${
                block.passed
                  ? 'badge-gray'
                  : block.available === 0 || block.sameCustomer
                    ? 'badge-orange'
                    : 'badge-green'
              }`}
              style={{ marginTop: 6 }}
            >
              {block.passed
                ? 'Transcurrido'
                : block.sameCustomer
                  ? 'Cita del cliente'
                  : `${block.available}/${capacity} cupos`}
            </div>
          </div>
        ))}
      </div>

      <span className="form-help">
        Cada tarjeta muestra el menor número de cupos
        disponibles durante el tramo indicado.
        Seleccione cualquier intervalo válido.
      </span>
    </div>
  );
}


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
    fecha: '',
    horaInicio: '',
    horaFin: '',
    observaciones: '',
  });

  const [config, setConfig] = useState(null);
  const [configError, setConfigError] = useState('');
  const [configAttempt, setConfigAttempt] = useState(0);

  const [availability, setAvailability] = useState(null);
  const [availabilityError, setAvailabilityError] = useState(null);
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0);

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(
      () => setNow(new Date()),
      1000,
    );

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;

    obtenerConfiguracionCitas()
      .then((result) => {
        if (!active) return;

        setConfig(result);

        setForm((previous) => ({
          ...previous,
          fecha: previous.fecha || result.fecha_minima,
        }));
      })
      .catch((failure) => {
        if (active) {
          setConfigError(failure.message);
        }
      });

    return () => {
      active = false;
    };
  }, [configAttempt]);

  const availabilityKey = [
    form.fecha,
    form.clienteId,
    availabilityAttempt,
  ].join('|');

  useEffect(() => {
    if (!config || !form.fecha) return undefined;

    let active = true;

    const key = [
      form.fecha,
      form.clienteId,
      availabilityAttempt,
    ].join('|');

    obtenerDisponibilidadCitas(
      form.fecha,
      form.clienteId,
    )
      .then((result) => {
        if (active) {
          setAvailability({
            key,
            intervals: result.intervalos,
          });
        }
      })
      .catch((failure) => {
        if (active) {
          setAvailabilityError({
            key,
            message: failure.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [
    config,
    form.fecha,
    form.clienteId,
    availabilityAttempt,
  ]);

  const availabilityReady =
    availability?.key === availabilityKey;

  const currentAvailabilityError =
    availabilityError?.key === availabilityKey
      ? availabilityError.message
      : '';

  const intervals = availabilityReady
    ? availability.intervals
    : [];

  const clientesActivos = clientes.filter(
    (cliente) => cliente.activo,
  );

  const cliente = clientesActivos.find(
    (item) => item.id === form.clienteId,
  );

  const vehiculosCliente = vehiculos.filter(
    (vehiculo) => vehiculo.clienteId === form.clienteId,
  );

  const today = config
    ? localDateTime(config.zona_horaria, now).fecha
    : '';

  const minDate = config
    ? [today, config.fecha_minima].sort().at(-1)
    : '';

  const minimumStart = config && form.fecha
    ? getStartLimit(config, form.fecha, now)
    : null;

  const maximumStart = config
    ? toTime(
        toMinutes(config.hora_cierre) -
        config.duracion_minima_minutos,
      )
    : '';

  const endLimits =
    config &&
    form.horaInicio &&
    toMinutes(form.horaInicio) >=
      toMinutes(config.hora_apertura) &&
    toMinutes(form.horaInicio) <=
      toMinutes(maximumStart)
      ? getEndLimits(config, form.horaInicio)
      : null;

  const duration =
    form.horaInicio && form.horaFin
      ? toMinutes(form.horaFin) - toMinutes(form.horaInicio)
      : 0;

  const occupancy =
    availabilityReady &&
    form.fecha &&
    form.horaInicio &&
    form.horaFin &&
    duration > 0
      ? getOccupancy(
          timestamp(form.fecha, form.horaInicio),
          timestamp(form.fecha, form.horaFin),
          intervals,
        )
      : null;

  const scheduleError =
    config &&
    availabilityReady &&
    form.fecha &&
    form.horaInicio &&
    form.horaFin
      ? validateAppointmentSchedule(
          config,
          form,
          intervals,
          now,
        )
      : '';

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

    refreshAvailability();
  }

  function changeDate(fecha) {
    setForm((previous) => ({
      ...previous,
      fecha,
      horaInicio: '',
      horaFin: '',
    }));

    refreshAvailability();
  }

  function changeStart(horaInicio) {
    setForm((previous) => ({
      ...previous,
      horaInicio,
      horaFin: '',
    }));
  }

  function refreshAvailability() {
    setAvailability(null);
    setAvailabilityError(null);
    setAvailabilityAttempt((previous) => previous + 1);
  }

  function retryConfiguration() {
    setConfig(null);
    setConfigError('');
    setConfigAttempt((previous) => previous + 1);
    refreshAvailability();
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

    if (!config || configError) {
      return 'No se pudo obtener la configuración del taller.';
    }

    if (
      !availabilityReady ||
      currentAvailabilityError
    ) {
      return 'Actualice la disponibilidad antes de continuar.';
    }

    if (form.observaciones.length > 2000) {
      return 'Las observaciones admiten 2000 caracteres.';
    }

    return validateAppointmentSchedule(
      config,
      form,
      intervals,
      new Date(),
    );
  }

  async function save() {
    try {
      return await addCita({
        clienteId: form.clienteId,
        vehiculoId: form.vehiculoId,
        inicio: `${form.fecha}T${form.horaInicio}`,
        fin: `${form.fecha}T${form.horaFin}`,
        observaciones: form.observaciones,
      });
    } catch (failure) {
      if (
        failure instanceof ApiError &&
        [409, 422].includes(failure.status)
      ) {
        refreshAvailability();
      }

      throw failure;
    }
  }

  const saveDisabled =
    !config ||
    !availabilityReady ||
    Boolean(configError) ||
    Boolean(currentAvailabilityError) ||
    !cliente ||
    !form.vehiculoId ||
    !form.horaInicio ||
    !form.horaFin ||
    Boolean(scheduleError);

  return (
    <InventoryModal
      title="Registrar cita"
      onClose={onClose}
      validate={validate}
      saveLabel="Registrar cita"
      saveDisabled={saveDisabled}
      rejectedStatuses={[400, 401, 403, 404, 409, 422]}
      onSave={save}
    >
      <div className="form-grid">
        <div className="form-group full">
          <label
            className="form-label"
            htmlFor="appointment-client"
          >
            Cliente *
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
        </div>

        <div className="form-group full">
          <label
            className="form-label"
            htmlFor="appointment-vehicle"
          >
            Vehículo *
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

        {!config && !configError && (
          <div className="form-group full">
            <p>Cargando configuración del taller...</p>
          </div>
        )}

        {configError && (
          <div className="form-group full">
            <p className="form-error" role="alert">
              {configError}
            </p>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={retryConfiguration}
            >
              Reintentar
            </button>
          </div>
        )}

        {config && (
          <>
            <div className="form-group full">
              <label
                className="form-label"
                htmlFor="appointment-date"
              >
                Fecha de atención *
              </label>

              <input
                id="appointment-date"
                type="date"
                className="form-control"
                min={minDate}
                max={config.fecha_maxima}
                value={form.fecha}
                onChange={(event) =>
                  changeDate(event.target.value)
                }
                required
              />

              <span className="form-help">
                Última fecha permitida: {config.fecha_maxima}.
              </span>
            </div>

            {form.fecha &&
              !availabilityReady &&
              !currentAvailabilityError && (
                <div className="form-group full">
                  <p>Consultando disponibilidad...</p>
                </div>
              )}

            {currentAvailabilityError && (
              <div className="form-group full">
                <p className="form-error" role="alert">
                  {currentAvailabilityError}
                </p>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={refreshAvailability}
                >
                  Reintentar
                </button>
              </div>
            )}

            {availabilityReady && (
              <>
                <AgendaSummary
                  config={config}
                  fecha={form.fecha}
                  intervals={intervals}
                  now={now}
                />

                <div className="form-group full">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={refreshAvailability}
                  >
                    Actualizar disponibilidad
                  </button>
                </div>
              </>
            )}

            <div className="form-group">
              <label
                className="form-label"
                htmlFor="appointment-start"
              >
                Hora de inicio *
              </label>

              <input
                id="appointment-start"
                type="time"
                className="form-control"
                min={minimumStart || undefined}
                max={maximumStart}
                step={60}
                value={form.horaInicio}
                disabled={
                  !availabilityReady ||
                  minimumStart === null
                }
                onChange={(event) =>
                  changeStart(event.target.value)
                }
                required
              />
            </div>

            <div className="form-group">
              <label
                className="form-label"
                htmlFor="appointment-end"
              >
                Hora de fin *
              </label>

              <input
                id="appointment-end"
                type="time"
                className="form-control"
                min={endLimits?.min}
                max={endLimits?.max}
                step={60}
                value={form.horaFin}
                disabled={
                  !availabilityReady ||
                  minimumStart === null ||
                  !endLimits
                }
                onChange={(event) =>
                  change('horaFin', event.target.value)
                }
                required
              />
            </div>

            {minimumStart === null && form.fecha && (
              <div className="form-group full">
                <p className="form-error" role="alert">
                  Ya no hay tiempo suficiente para registrar
                  una cita en esta fecha.
                </p>
              </div>
            )}

            <div className="form-group full">
              <div
                className="card"
                style={{ padding: 12 }}
              >
                <p>
                  Horario del taller: {config.hora_apertura}
                  {' a '}
                  {config.hora_cierre}
                </p>

                <p>
                  Duración mínima:
                  {' '}
                  {config.duracion_minima_minutos} minutos.
                </p>

                <p>
                  Duración máxima:
                  {' '}
                  {config.duracion_maxima_minutos === null
                    ? 'Limitada por el cierre del taller.'
                    : `${config.duracion_maxima_minutos} minutos.`}
                </p>

                {duration > 0 && (
                  <p>
                    Duración seleccionada:
                    {' '}
                    <strong>{duration} minutos</strong>
                  </p>
                )}

                {occupancy && (
                  <p>
                    Cupos disponibles en el intervalo:
                    {' '}
                    <strong>
                      {Math.max(
                        0,
                        config.capacidad_simultanea -
                          occupancy.occupied,
                      )}
                      {' / '}
                      {config.capacidad_simultanea}
                    </strong>
                  </p>
                )}

                <span className="form-help">
                  Horario de Perú.
                </span>
              </div>
            </div>

            {scheduleError && (
              <div className="form-group full">
                <p className="form-error" role="alert">
                  {scheduleError}
                </p>
              </div>
            )}
          </>
        )}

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
            placeholder="Información adicional sobre la cita..."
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
