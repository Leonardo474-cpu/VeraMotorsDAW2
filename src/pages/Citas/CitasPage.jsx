import { useMemo, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  Edit2,
  List,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CITA_STATE_BADGE, CITA_STATES } from '../../utils/constants';
import {
  formatDate,
  getClienteNombre,
  getTodayISO,
} from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/modals/Modal';

const emptyForm = {
  clienteId: '',
  vehiculoId: '',
  fecha: getTodayISO(),
  hora: '09:00',
  motivo: '',
  observaciones: '',
  estado: 'Pendiente',
};

export function CitasPage() {
  const {
    citas,
    clientes,
    vehiculos,
    addCita,
    updateCita,
    deleteCita,
  } = useApp();

  const [viewMode, setViewMode] = useState('tabla');
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState('Todos');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const clientVehiculos = useMemo(
    () => vehiculos.filter((v) => v.clienteId === form.clienteId),
    [vehiculos, form.clienteId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...citas]
      .filter((c) => {
        if (filterEstado !== 'Todos' && c.estado !== filterEstado) return false;
        if (!q) return true;
        const cli = clientes.find((x) => x.id === c.clienteId);
        const veh = vehiculos.find((v) => v.id === c.vehiculoId);
        return (
          getClienteNombre(cli).toLowerCase().includes(q) ||
          (veh?.placa || '').toLowerCase().includes(q) ||
          c.motivo.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));
  }, [citas, clientes, vehiculos, search, filterEstado]);

  // Group citas by date for simple calendar view
  const groupedByDate = useMemo(() => {
    const map = {};
    [...filtered]
      .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`))
      .forEach((c) => {
        if (!map[c.fecha]) map[c.fecha] = [];
        map[c.fecha].push(c);
      });
    return Object.entries(map).sort(([d1], [d2]) => d1.localeCompare(d2));
  }, [filtered]);

  const openCreate = () => {
    const firstCli = clientes[0]?.id || '';
    const firstVeh = vehiculos.find((v) => v.clienteId === firstCli)?.id || '';
    setEditingId(null);
    setForm({
      ...emptyForm,
      clienteId: firstCli,
      vehiculoId: firstVeh,
      fecha: getTodayISO(),
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (cita) => {
    setEditingId(cita.id);
    setForm({
      clienteId: cita.clienteId,
      vehiculoId: cita.vehiculoId,
      fecha: cita.fecha,
      hora: cita.hora,
      motivo: cita.motivo,
      observaciones: cita.observaciones || '',
      estado: cita.estado,
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleClienteChange = (clienteId) => {
    const firstVeh = vehiculos.find((v) => v.clienteId === clienteId)?.id || '';
    setForm((prev) => ({ ...prev, clienteId, vehiculoId: firstVeh }));
  };

  const validate = () => {
    const next = {};
    if (!form.clienteId) next.clienteId = 'Seleccione un cliente.';
    if (!form.vehiculoId) next.vehiculoId = 'Seleccione un vehículo del cliente.';
    if (!form.fecha) next.fecha = 'Ingrese la fecha.';
    if (!form.hora) next.hora = 'Ingrese la hora.';
    if (!form.motivo.trim()) next.motivo = 'Ingrese el motivo de la cita.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      ...form,
      motivo: form.motivo.trim(),
      observaciones: form.observaciones.trim(),
    };

    if (editingId) {
      updateCita(editingId, payload);
    } else {
      addCita(payload);
    }
    setFormOpen(false);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Programación de Citas</h2>
          <p className="page-description">
            Agenda de recepción y atención programada por cliente y vehículo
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

          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Programar Cita
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-filters">
            <div className="search-input-wrap">
              <Search size={15} />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por cliente, placa o motivo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 180 }}
              value={filterEstado}
              onChange={(e) => setFilterEstado(e.target.value)}
            >
              <option value="Todos">Todos los estados</option>
              {CITA_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {filtered.length} cita(s)
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No hay citas con los filtros actuales"
            description="Registra una nueva cita o limpia los filtros de búsqueda."
          />
        ) : viewMode === 'tabla' ? (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha y Hora</th>
                  <th>Cliente</th>
                  <th>Vehículo</th>
                  <th>Motivo / Observaciones</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const cli = clientes.find((x) => x.id === c.clienteId);
                  const veh = vehiculos.find((v) => v.id === c.vehiculoId);
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{formatDate(c.fecha)}</div>
                        <div style={{ fontSize: 12, color: 'var(--electric-600)', fontWeight: 600 }}>
                          {c.hora} hrs
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{getClienteNombre(cli)}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{cli?.telefono}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{veh?.placa || '—'}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {veh ? `${veh.marca} ${veh.modelo}` : ''}
                        </div>
                      </td>
                      <td style={{ maxWidth: 300 }}>
                        <div style={{ fontWeight: 500 }}>{c.motivo}</div>
                        {c.observaciones && (
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {c.observaciones}
                          </div>
                        )}
                      </td>
                      <td>
                        <select
                          className="form-control"
                          style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                          value={c.estado}
                          onChange={(e) => updateCita(c.id, { estado: e.target.value })}
                        >
                          {CITA_STATES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Editar cita"
                            onClick={() => openEdit(c)}
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Eliminar cita"
                            onClick={() => deleteCita(c.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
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
                      background: fecha === getTodayISO() ? 'var(--electric-500)' : '#0f1e36',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontWeight: 700,
                      fontSize: 13,
                    }}
                  >
                    <span>
                      {formatDate(fecha)} {fecha === getTodayISO() ? '• HOY' : ''}
                    </span>
                    <span>{items.length} cita(s)</span>
                  </div>
                  <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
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
                            <strong style={{ fontSize: 13, color: 'var(--electric-600)' }}>
                              {c.hora} hrs • {veh?.placa}
                            </strong>
                            <Badge variant={CITA_STATE_BADGE[c.estado]}>{c.estado}</Badge>
                          </div>
                          <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                            {getClienteNombre(cli)}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                            {c.motivo}
                          </div>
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

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Editar Cita' : 'Programar Nueva Cita'}
        subtitle="Seleccione el cliente y uno de sus vehículos registrados"
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </button>
            <button type="submit" form="cita-form" className="btn btn-primary">
              {editingId ? 'Guardar cambios' : 'Registrar cita'}
            </button>
          </>
        }
      >
        <form id="cita-form" onSubmit={handleSave} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">
                Cliente <span className="required">*</span>
              </label>
              <select
                className={`form-control ${errors.clienteId ? 'has-error' : ''}`}
                value={form.clienteId}
                onChange={(e) => handleClienteChange(e.target.value)}
              >
                <option value="">-- Seleccione cliente --</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getClienteNombre(c)}
                  </option>
                ))}
              </select>
              {errors.clienteId && <span className="form-error">{errors.clienteId}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Vehículo del cliente <span className="required">*</span>
              </label>
              <select
                className={`form-control ${errors.vehiculoId ? 'has-error' : ''}`}
                value={form.vehiculoId}
                onChange={(e) => setForm({ ...form, vehiculoId: e.target.value })}
                disabled={clientVehiculos.length === 0}
              >
                {clientVehiculos.length === 0 ? (
                  <option value="">El cliente no tiene vehículos registrados</option>
                ) : (
                  clientVehiculos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.placa} — {v.marca} {v.modelo}
                    </option>
                  ))
                )}
              </select>
              {errors.vehiculoId && <span className="form-error">{errors.vehiculoId}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Fecha <span className="required">*</span>
              </label>
              <input
                type="date"
                className={`form-control ${errors.fecha ? 'has-error' : ''}`}
                value={form.fecha}
                onChange={(e) => setForm({ ...form, fecha: e.target.value })}
              />
              {errors.fecha && <span className="form-error">{errors.fecha}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Hora <span className="required">*</span>
              </label>
              <input
                type="time"
                className={`form-control ${errors.hora ? 'has-error' : ''}`}
                value={form.hora}
                onChange={(e) => setForm({ ...form, hora: e.target.value })}
              />
              {errors.hora && <span className="form-error">{errors.hora}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Estado</label>
              <select
                className="form-control"
                value={form.estado}
                onChange={(e) => setForm({ ...form, estado: e.target.value })}
              >
                {CITA_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group full">
              <label className="form-label">
                Motivo de la cita <span className="required">*</span>
              </label>
              <input
                type="text"
                className={`form-control ${errors.motivo ? 'has-error' : ''}`}
                placeholder="Ej. Mantenimiento preventivo 30,000 km"
                value={form.motivo}
                onChange={(e) => setForm({ ...form, motivo: e.target.value })}
              />
              {errors.motivo && <span className="form-error">{errors.motivo}</span>}
            </div>

            <div className="form-group full">
              <label className="form-label">Observaciones</label>
              <textarea
                rows={3}
                className="form-control"
                placeholder="Comentarios adicionales del cliente..."
                value={form.observaciones}
                onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
