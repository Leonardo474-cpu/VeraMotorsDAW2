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
import { CITA_STATE_BADGE } from '../../utils/constants';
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

export function CitasPage() {
  const {
    currentUser,
    citas,
    clientes,
    vehiculos,
    loadingData,
    dataErrors,
    loadBusinessData,
  } = useApp();

  const [viewMode, setViewMode] = useState('tabla');
  const [search, setSearch] = useState('');
  const [receptionCitaId, setReceptionCitaId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [today, setToday] = useState(getLimaToday);
  const canReceive = canReceiveVehicle(currentUser);

  const canCreate = [
    'administrador',
    'recepcionista',
  ].includes(currentUser?.rol_id);

  useEffect(() => {
    const interval = setInterval(() => {
      setToday(getLimaToday());
    }, 60000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  function receptionAction(cita) {
    if (!canReceive || cita.estado !== 'Pendiente') return null;

    return (
      <button
        type="button"
        className="btn btn-primary btn-sm"
        disabled={loadingData}
        onClick={() => setReceptionCitaId(cita.id)}
      >
        Recepcionar
      </button>
    );
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return [...citas]
      .filter((c) => {
        if (!q) return true;

        const cli = clientes.find((x) => x.id === c.clienteId);
        const veh = vehiculos.find((v) => v.id === c.vehiculoId);

        return (
          getClienteNombre(cli).toLowerCase().includes(q) ||
          (veh?.placa || '').toLowerCase().includes(q) ||
          c.observaciones.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`)
      );
  }, [citas, clientes, vehiculos, search]);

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
          <h2 className="page-title">Citas pendientes</h2>
          <p className="page-description">
            Gestione las citas registradas para la atención de vehículos.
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
          </div>

          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {filtered.length} cita(s)
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No hay citas con los filtros actuales"
            description="Prueba con otro término de búsqueda o actualiza la agenda."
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
                  {canReceive && <th>Acciones</th>}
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
                        <Badge variant={CITA_STATE_BADGE[c.estado]}>
                          {c.estado}
                        </Badge>
                      </td>
                      {canReceive && <td>{receptionAction(c)}</td>}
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
                            <Badge variant={CITA_STATE_BADGE[c.estado]}>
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

                          {receptionAction(c)}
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
    </div>
  );
}
