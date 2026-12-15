import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  List,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/app-context';
import {
  CITA_STATES,
  CITA_STATE_BADGE,
} from '../../utils/constants';
import { formatDate, getClienteNombre } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { DataFeedback } from '../../components/common/DataFeedback';
import { OrderReceptionModal } from '../../components/orders/OrderReceptionModal';

import {
  AppointmentCreateModal,
} from '../../components/appointments/AppointmentCreateModal';

import { canReceiveVehicle } from '../../utils/orderWorkflow';
import { getLimaToday } from '../../utils/reportDates';

import {
  canAttendAppointment,
  canCancelAppointment,
  getReceptionError,
} from '../../utils/appointmentLifecycle';

import {
  cancelarCita,
} from '../../services/citas.service';

import {
  Modal,
} from '../../components/modals/Modal';

export function CitasPage() {
  const {
    currentUser,
    citas,
    clientes,
    vehiculos,
    loadingData,
    dataErrors,
    loadBusinessData,
    notify,
    savingData,
  } = useApp();

  const [viewMode, setViewMode] = useState('tabla');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [receptionCitaId, setReceptionCitaId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [today, setToday] = useState(getLimaToday);
  const [now, setNow] = useState(Date.now);

  const [cancellationTarget, setCancellationTarget] =
    useState(null);

  const [cancelling, setCancelling] =
    useState(false);

  const [cancellationError, setCancellationError] =
    useState('');

  const canReceive = canReceiveVehicle(currentUser);

  const canCreate = [
    'administrador',
    'recepcionista',
  ].includes(currentUser?.rol_id);

  const canCancel = canCancelAppointment(
    currentUser,
    { estado: 'Pendiente' },
  );

  const showActions = canReceive || canCancel;

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
      setToday(getLimaToday());
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  function openCancellation(cita) {
    if (
      cancelling ||
      !canCancelAppointment(currentUser, cita)
    ) {
      return;
    }

    setCancellationError('');
    setCancellationTarget(cita);
  }


  function closeCancellation() {
    if (cancelling) return;

    setCancellationTarget(null);
    setCancellationError('');
  }


  async function handleCancellation() {
    if (!cancellationTarget || cancelling) return;

    const currentAppointment = citas.find(
      (item) => item.id === cancellationTarget.id,
    );

    if (
      !canCancelAppointment(
        currentUser,
        currentAppointment,
      )
    ) {
      setCancellationError(
        'La cita ya no se encuentra pendiente.',
      );

      return;
    }

    setCancelling(true);
    setCancellationError('');

    try {
      await cancelarCita(cancellationTarget.id);

      setCancellationTarget(null);

      notify(
        'Cita cancelada correctamente.',
        'success',
      );

      await loadBusinessData();

    } catch (error) {
      setCancellationError(
        error.message ||
        'No se pudo cancelar la cita.',
      );
    } finally {
      setCancelling(false);
    }
  }

  function appointmentActions(cita) {
    if (
      cita.estado !== 'Pendiente' ||
      !showActions
    ) {
      return null;
    }

    const available = canAttendAppointment(
      cita,
      now,
    );

    const busy =
      loadingData ||
      savingData ||
      cancelling;

    return (
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
        }}
      >

        {canReceive && cita.vehiculoId && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={busy || !available}
            title={
              available
                ? 'Recepcionar vehículo'
                : getReceptionError(cita, now)
            }
            onClick={() => {
              if (
                canAttendAppointment(cita) &&
                !busy
              ) {
                setReceptionCitaId(cita.id);
              }
            }}
          >
            Recepcionar
          </button>
        )}

        {canCancelAppointment(currentUser, cita) && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={busy}
            onClick={() => openCancellation(cita)}
          >
            Cancelar
          </button>
        )}

      </div>
    );
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return [...citas]
      .filter((cita) => {
        if (
          statusFilter &&
          cita.estado !== statusFilter
        ) {
          return false;
        }

        if (!q) return true;

        const cliente = clientes.find(
          (item) => item.id === cita.clienteId,
        );

        const vehiculo = vehiculos.find(
          (item) => item.id === cita.vehiculoId,
        );

        return (
          getClienteNombre(cliente)
            .toLowerCase()
            .includes(q) ||
          (vehiculo?.placa || '')
            .toLowerCase()
            .includes(q) ||
          (cita.observaciones || '')
            .toLowerCase()
            .includes(q)
        );
      })
      .sort((a, b) =>
        `${b.fecha}${b.hora}`.localeCompare(
          `${a.fecha}${a.hora}`,
        ),
      );
  }, [
    citas,
    clientes,
    vehiculos,
    search,
    statusFilter,
  ]);

  const counts = {
    Pendiente: 0,
    Atendida: 0,
    Cancelada: 0,
  };

  for (const cita of citas) {
    if (CITA_STATES.includes(cita.estado)) {
      counts[cita.estado] += 1;
    }
  }

  const groupedByDate = useMemo(() => {
    const map = {};

    [...filtered]
      .sort((a, b) =>
        `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`)
      )
      .forEach((c) => {
        if (!map[c.fecha]) map[c.fecha] = [];
        map[c.fecha].push(c);
      });

    return Object.entries(map).sort(([d1], [d2]) => d1.localeCompare(d2));
  }, [filtered]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Citas</h2>
          <p className="page-description">
            Consulte y gestione las citas registradas y su historial de atención.
          </p>
        </div>

        <div className="page-actions">
          <div className="tabs-bar">
            <button
              type="button"
              className={`tab-btn ${viewMode === 'tabla' ? 'active' : ''}`}
              onClick={() => setViewMode('tabla')}
            >
              <List size={14} /> Tabla
            </button>

            <button
              type="button"
              className={`tab-btn ${viewMode === 'calendario' ? 'active' : ''}`}
              onClick={() => setViewMode('calendario')}
            >
              <Calendar size={14} /> Calendario
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadBusinessData}
            disabled={loadingData}
          >
            <RefreshCw size={16} /> Actualizar
          </button>

          {canCreate && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={
                loadingData ||
                Boolean(
                  dataErrors.clientes ||
                  dataErrors.vehiculos ||
                  dataErrors.citas
                )
              }
              onClick={() => setShowCreateModal(true)}
            >
              <Plus size={16} /> Nueva cita
            </button>
          )}
        </div>
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors.citas}
        onRetry={loadBusinessData}
      />

      {!loadingData && !dataErrors.citas && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div
            className="card"
            style={{ padding: 16 }}
          >
            <span className="form-help">
              Total de citas
            </span>

            <div
              style={{
                fontSize: 26,
                fontWeight: 700,
              }}
            >
              {citas.length}
            </div>
          </div>

          {CITA_STATES.map((estado) => (
            <div
              key={estado}
              className="card"
              style={{ padding: 16 }}
            >
              <Badge variant={CITA_STATE_BADGE[estado]}>
                {estado === 'Pendiente'
                  ? 'Pendientes'
                  : estado === 'Atendida'
                    ? 'Atendidas'
                    : 'Canceladas'}
              </Badge>

              <div
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  marginTop: 6,
                }}
              >
                {counts[estado]}
              </div>
            </div>
          ))}
        </div>
      )}

      {!loadingData && !dataErrors.citas && (
        <div className="card">
          <div className="toolbar">
            <div className="toolbar-filters">
              <div className="search-input-wrap">
                <Search size={15} />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar por cliente, placa u observaciones..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="form-control"
                aria-label="Filtrar citas por estado"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value)
                }
                style={{
                  minWidth: 160,
                  width: 'auto',
                }}
              >
                <option value="">
                  Todos los estados
                </option>

                {CITA_STATES.map((estado) => (
                  <option
                    key={estado}
                    value={estado}
                  >
                    {estado === 'Pendiente'
                      ? 'Pendientes'
                      : estado === 'Atendida'
                        ? 'Atendidas'
                        : 'Canceladas'}
                  </option>
                ))}
              </select>

              {(search || statusFilter) && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('');
                  }}
                >
                  Limpiar filtros
                </button>
              )}
            </div>

            <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {filtered.length} de {citas.length} cita(s)
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title={
                search || statusFilter
                  ? 'No hay citas con los filtros actuales'
                  : 'No hay citas registradas'
              }
              description={
                search || statusFilter
                  ? 'Modifica o limpia los filtros de búsqueda.'
                  : 'Las citas registradas aparecerán en esta agenda.'
              }
            />
          ) : viewMode === 'tabla' ? (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Hora de inicio</th>
                    <th>Hora de fin</th>
                    <th>Cliente</th>
                    <th>Vehículo</th>
                    <th>Observaciones</th>
                    <th>Estado</th>
                    {showActions && <th>Acciones</th>}
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((c) => {
                    const cli = clientes.find((x) => x.id === c.clienteId);
                    const veh = vehiculos.find((v) => v.id === c.vehiculoId);

                    return (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 700 }}>{formatDate(c.fecha)}</td>
                        <td style={{ color: 'var(--electric-600)', fontWeight: 600 }}>
                          {c.hora}
                        </td>
                        <td>
                          {c.fechaFin && c.fechaFin !== c.fecha
                            ? `${formatDate(c.fechaFin)} ${c.horaFin}`
                            : c.horaFin}
                        </td>

                        <td style={{ fontWeight: 600 }}>{getClienteNombre(cli)}</td>

                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {veh?.placa || '—'}
                          </div>
                          <div
                            style={{
                              fontSize: 11.5,
                              color: 'var(--text-muted)',
                            }}
                          >
                            {veh ? `${veh.marca} ${veh.modelo}` : ''}
                          </div>
                        </td>

                        <td style={{ maxWidth: 300 }}>{c.observaciones || '—'}</td>

                        <td>
                          <Badge variant={CITA_STATE_BADGE[c.estado] ?? 'badge-gray'}>
                            {c.estado}
                          </Badge>
                        </td>
                        {showActions && (
                          <td>{appointmentActions(c)}</td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card-body">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: 14,
                }}
              >
                {groupedByDate.map(([fecha, items]) => (
                  <div
                    key={fecha}
                    style={{
                      border: '1px solid var(--border-light)',
                      borderRadius: 12,
                      background: 'var(--bg-subtle)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        padding: '10px 14px',
                        background:
                          fecha === today
                            ? 'var(--electric-500)'
                            : '#0f1e36',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontWeight: 700,
                        fontSize: 13,
                      }}
                    >
                      <span>
                        {formatDate(fecha)} {fecha === today ? '• HOY' : ''}
                      </span>
                      <span>{items.length} cita(s)</span>
                    </div>

                    <div
                      style={{
                        padding: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      {items.map((c) => {
                        const cli = clientes.find((x) => x.id === c.clienteId);
                        const veh = vehiculos.find((v) => v.id === c.vehiculoId);

                        return (
                          <div
                            key={c.id}
                            style={{
                              background: '#ffffff',
                              border: '1px solid var(--border-light)',
                              borderRadius: 8,
                              padding: 10,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginBottom: 4,
                              }}
                            >
                              <strong
                                style={{
                                  fontSize: 13,
                                  color: 'var(--electric-600)',
                                }}
                              >
                                {c.hora}
                                {' – '}
                                {c.fechaFin && c.fechaFin !== c.fecha
                                  ? `${formatDate(c.fechaFin)} ${c.horaFin}`
                                  : c.horaFin}
                                {' • '}
                                {veh?.placa || '—'}
                              </strong>
                              <Badge variant={CITA_STATE_BADGE[c.estado] ?? 'badge-gray'}>
                                {c.estado}
                              </Badge>
                            </div>

                            <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                              {getClienteNombre(cli)}
                            </div>

                            <div
                              style={{
                                fontSize: 12,
                                color: 'var(--text-secondary)',
                                marginTop: 2,
                              }}
                            >
                              {c.observaciones || '—'}
                            </div>

                            {c.estado === 'Pendiente' && showActions && (
                              <div style={{ marginTop: 10 }}>
                                {appointmentActions(c)}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {canCreate && showCreateModal && (
        <AppointmentCreateModal
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {canReceive && receptionCitaId && (
        <OrderReceptionModal
          initialCitaId={receptionCitaId}
          onClose={() => setReceptionCitaId(null)}
        />
      )}

      <Modal
        isOpen={Boolean(cancellationTarget)}
        onClose={closeCancellation}
        title="Cancelar cita"
        size="sm"
        footer={
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              flexWrap: 'wrap',
              gap: 12,
              width: '100%',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              disabled={cancelling}
              onClick={closeCancellation}
            >
              Volver
            </button>

            <button
              type="button"
              className="btn btn-primary"
              disabled={cancelling}
              onClick={handleCancellation}
            >
              {cancelling
                ? 'Cancelando...'
                : 'Confirmar cancelación'}
            </button>
          </div>
        }
      >
        {cancellationTarget && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <p>
              ¿Está seguro de cancelar esta cita?
              Esta acción no se puede deshacer.
            </p>

            <div className="detail-grid">

              <div className="detail-item">
                <div className="detail-item-label">
                  Fecha
                </div>

                <div className="detail-item-value">
                  {formatDate(cancellationTarget.fecha)}
                </div>
              </div>

              <div className="detail-item">
                <div className="detail-item-label">
                  Horario
                </div>

                <div className="detail-item-value">
                  {cancellationTarget.hora}
                  {' - '}
                  {cancellationTarget.horaFin}
                </div>
              </div>

            </div>

            {cancellationError && (
              <span
                className="form-error"
                role="alert"
              >
                {cancellationError}
              </span>
            )}

          </div>
        )}
      </Modal>
    </div>
  );
}
