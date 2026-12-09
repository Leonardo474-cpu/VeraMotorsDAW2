import { useState } from 'react';
import {
  CheckCircle2,
  Edit2,
  Plus,
  Power,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ROLE_LABELS, ROLES } from '../../utils/constants';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/modals/Modal';

const emptyUserForm = {
  nombre: '',
  correo: '',
  telefono: '',
  rol: 'TECNICO',
  especialidad: '',
  activo: true,
};

const ROLE_BADGE = {
  ADMINISTRADOR: 'badge-navy',
  RECEPCIONISTA: 'badge-blue',
  TECNICO: 'badge-green',
  CLIENTE: 'badge-slate',
};

export function UsuariosPage() {
  const {
    usuarios,
    currentUser,
    switchUser,
    addUsuario,
    updateUsuario,
    toggleUsuarioActivo,
  } = useApp();

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyUserForm);
  const [errors, setErrors] = useState({});

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyUserForm);
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (u) => {
    setEditingId(u.id);
    setForm({
      nombre: u.nombre,
      correo: u.correo,
      telefono: u.telefono || '',
      rol: u.rol,
      especialidad: u.especialidad || '',
      activo: u.activo,
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const next = {};
    if (!form.nombre.trim()) next.nombre = 'Ingrese el nombre completo.';
    if (!form.correo.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) {
      next.correo = 'Ingrese un correo electrónico válido.';
    }
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    if (editingId) {
      updateUsuario(editingId, form);
      setFormOpen(false);
    } else {
      const created = addUsuario(form);
      if (created) setFormOpen(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Usuarios y Roles del Sistema</h2>
          <p className="page-description">
            Administra usuarios de demostración y cambia de perfil activo para probar los permisos visuales
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Registrar Usuario Demo
          </button>
        </div>
      </div>

      <div className="alert-banner info">
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Nota de Demostración:</strong> Los permisos mostrados en esta interfaz son simulados para validar los flujos por rol (Administrador, Recepcionista, Técnico y referencia de Cliente). No representan seguridad real de servidor.
        </div>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Correo / Teléfono</th>
                <th>Rol</th>
                <th>Especialidad / Área</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => {
                const isCurrent = u.id === currentUser?.id;
                return (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 9,
                            background: u.avatarColor || '#2563eb',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: 12.5,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {u.nombre
                            .split(' ')
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join('')
                            .toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700 }}>
                            {u.nombre}{' '}
                            {isCurrent && (
                              <Badge variant="badge-green">
                                <CheckCircle2 size={11} /> Sesión actual
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div>{u.correo}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {u.telefono || '—'}
                      </div>
                    </td>
                    <td>
                      <Badge variant={ROLE_BADGE[u.rol] || 'badge-slate'}>
                        {ROLE_LABELS[u.rol] || u.rol}
                      </Badge>
                    </td>
                    <td>{u.especialidad || '—'}</td>
                    <td>
                      <Badge variant={u.activo ? 'badge-green' : 'badge-red'}>
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td>
                      <div className="table-actions">
                        {!isCurrent && u.activo && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => switchUser(u.id)}
                          >
                            <UserCheck size={13} /> Usar sesión
                          </button>
                        )}
                        <button
                          type="button"
                          className="icon-btn"
                          title="Editar usuario"
                          onClick={() => openEdit(u)}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          className={`icon-btn ${u.activo ? 'danger' : 'success'}`}
                          title={u.activo ? 'Desactivar usuario' : 'Activar usuario'}
                          onClick={() => toggleUsuarioActivo(u.id)}
                        >
                          <Power size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Summary Matrix */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Matriz de Permisos Visuales Simulados</h3>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <div className="detail-item">
            <div className="detail-item-label">ADMINISTRADOR</div>
            <div className="detail-item-value" style={{ fontSize: 12.5 }}>
              Acceso total: Dashboard, Clientes, Vehículos, Citas, ODS, Kanban, Diagnósticos, Cotizaciones, Inventario, Usuarios y Reportes.
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">RECEPCIONISTA</div>
            <div className="detail-item-value" style={{ fontSize: 12.5 }}>
              Acceso a Clientes, Vehículos, Citas, ODS (con asignación de técnicos), Kanban, Diagnósticos y Cotizaciones.
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">TECNICO</div>
            <div className="detail-item-value" style={{ fontSize: 12.5 }}>
              Acceso filtrado a sus ODS asignadas, tablero Kanban de sus órdenes y registro de Diagnósticos técnicos.
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">CLIENTE</div>
            <div className="detail-item-value" style={{ fontSize: 12.5 }}>
              Sin portal web en esta demo administrativa; la experiencia del cliente final corresponde a aplicación móvil fuera de alcance.
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Editar Usuario' : 'Registrar Usuario de Demostración'}
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </button>
            <button type="submit" form="user-form" className="btn btn-primary">
              {editingId ? 'Guardar cambios' : 'Crear usuario'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSave} noValidate>
          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label">
                Nombre completo <span className="required">*</span>
              </label>
              <input
                type="text"
                className={`form-control ${errors.nombre ? 'has-error' : ''}`}
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              />
              {errors.nombre && <span className="form-error">{errors.nombre}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Correo <span className="required">*</span>
              </label>
              <input
                type="email"
                className={`form-control ${errors.correo ? 'has-error' : ''}`}
                value={form.correo}
                onChange={(e) => setForm({ ...form, correo: e.target.value })}
              />
              {errors.correo && <span className="form-error">{errors.correo}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Teléfono</label>
              <input
                type="text"
                className="form-control"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Rol del sistema</label>
              <select
                className="form-control"
                value={form.rol}
                onChange={(e) => setForm({ ...form, rol: e.target.value })}
              >
                {Object.values(ROLES).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Especialidad / Área</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. Motor, Electrónica, Asesoría..."
                value={form.especialidad}
                onChange={(e) => setForm({ ...form, especialidad: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
