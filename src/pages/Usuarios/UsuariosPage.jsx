import { useState } from 'react';
import {
  Edit2,
  Eye,
  EyeOff,
  Plus,
  Power,
  ShieldCheck,
} from 'lucide-react';

import { useApp } from '../../context/app-context';
import { ROLE_LABELS } from '../../utils/constants';
import { Badge } from '../../components/common/Badge';
import { DataFeedback } from '../../components/common/DataFeedback';
import { Modal } from '../../components/modals/Modal';

const STAFF_ROLES = [
  'RECEPCIONISTA',
  'JEFE_TALLER',
  'TECNICO',
];

const emptyUserForm = {
  nombre: '',
  correo: '',
  rol: 'TECNICO',
  contrasena: '',
};

const ROLE_BADGE = {
  ADMINISTRADOR: 'badge-navy',
  RECEPCIONISTA: 'badge-blue',
  JEFE_TALLER: 'badge-navy',
  TECNICO: 'badge-green',
};

export function UsuariosPage() {
  const {
    usuarios,
    currentUser,
    addUsuario,
    updateUsuario,
    toggleUsuarioActivo,
    loadingData,
    dataErrors,
    savingData,
    loadBusinessData,
  } = useApp();

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyUserForm);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [confirmUser, setConfirmUser] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const query = search.trim().toLowerCase();

  const filteredUsers = usuarios.filter((usuario) => {
    const matchesSearch =
      usuario.nombre.toLowerCase().includes(query) ||
      (usuario.correo || '').toLowerCase().includes(query);

    const matchesRole =
      !roleFilter || usuario.rol === roleFilter;

    return matchesSearch && matchesRole;
  });

  const activeUsers = usuarios.filter(
    (usuario) => usuario.activo,
  ).length;

  const activeTechnicians = usuarios.filter(
    (usuario) =>
      usuario.rol === 'TECNICO' && usuario.activo,
  ).length;

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyUserForm });
    setErrors({});
    setShowPassword(false);
    setFormOpen(true);
  }

  function openEdit(usuario) {
    setEditingId(usuario.id);

    setForm({
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      contrasena: '',
    });

    setErrors({});
    setShowPassword(false);
    setFormOpen(true);
  }

  function closeForm() {
    if (savingData) return;

    setFormOpen(false);
    setForm({ ...emptyUserForm });
    setErrors({});
    setShowPassword(false);
    setEditingId(null);
  }

  function changeField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
  }

  function validateForm() {
    const next = {};

    if (!form.nombre.trim()) {
      next.nombre = 'Ingrese el nombre completo.';
    } else if (form.nombre.trim().length > 150) {
      next.nombre = 'El nombre admite hasta 150 caracteres.';
    }

    if (!editingId) {
      if (
        !form.correo.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          form.correo.trim(),
        )
      ) {
        next.correo = 'Ingrese un correo electrónico válido.';
      }

      if (
        !form.contrasena.trim() ||
        form.contrasena.length < 8
      ) {
        next.contrasena =
          'Ingrese una contraseña de al menos 8 caracteres.';
      } else if (form.contrasena.length > 128) {
        next.contrasena =
          'La contraseña admite hasta 128 caracteres.';
      }
    }

    if (!STAFF_ROLES.includes(form.rol)) {
      next.rol = 'Seleccione un rol válido.';
    }

    setErrors(next);

    return Object.keys(next).length === 0;
  }

  async function handleSave(event) {
    event.preventDefault();

    if (savingData || !validateForm()) return;

    const result = editingId
      ? await updateUsuario(editingId, {
          nombre: form.nombre,
          rol: form.rol,
        })
      : await addUsuario(form);

    if (result) {
      setFormOpen(false);
      setForm({ ...emptyUserForm });
      setErrors({});
      setShowPassword(false);
      setEditingId(null);
    }
  }

  async function handleStatusChange() {
    if (!confirmUser || savingData) return;

    const success = await toggleUsuarioActivo(
      confirmUser.id,
    );

    if (success) {
      setConfirmUser(null);
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            Gestión de Trabajadores
          </h2>

          <p className="page-description">
            Administre las cuentas y roles del personal
            de VeraMotors.
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreate}
            disabled={savingData || loadingData}
          >
            <Plus size={16} />
            Registrar trabajador
          </button>
        </div>
      </div>

      <div className="alert-banner info">
        <ShieldCheck
          size={18}
          style={{ flexShrink: 0 }}
        />

        <div>
          <strong>Administrador del sistema</strong>

          <div>
            {currentUser?.nombre} · {currentUser?.correo}
          </div>

          <div style={{ fontSize: 12, marginTop: 4 }}>
            Las cuentas del personal se gestionan mediante
            Firebase Authentication y los permisos del backend.
          </div>
        </div>
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors.usuarios}
        onRetry={loadBusinessData}
      />

      {!loadingData && !dataErrors.usuarios && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 14,
              marginBottom: 16,
            }}
          >
            {[
              ['Total de trabajadores', usuarios.length],
              ['Trabajadores activos', activeUsers],
              ['Técnicos activos', activeTechnicians],
            ].map(([label, value]) => (
              <div
                key={label}
                className="card"
                style={{ padding: 18 }}
              >
                <div
                  style={{
                    color: 'var(--text-secondary)',
                    fontSize: 12,
                    marginBottom: 8,
                  }}
                >
                  {label}
                </div>

                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 800,
                  }}
                >
                  {value}
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                padding: 16,
                alignItems: 'center',
              }}
            >
              <input
                type="search"
                className="form-control"
                placeholder="Buscar por nombre o correo..."
                value={search}
                style={{ maxWidth: 300 }}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />

              <select
                className="form-control"
                value={roleFilter}
                style={{ maxWidth: 220 }}
                onChange={(event) =>
                  setRoleFilter(event.target.value)
                }
              >
                <option value="">Todos los roles</option>

                {STAFF_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>

              <span
                style={{
                  marginLeft: 'auto',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                }}
              >
                Total: {filteredUsers.length} trabajador(es)
              </span>
            </div>

            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Trabajador</th>
                    <th>Correo electrónico</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        style={{
                          textAlign: 'center',
                          padding: 32,
                          color: 'var(--text-muted)',
                        }}
                      >
                        {usuarios.length === 0
                          ? 'No hay trabajadores registrados.'
                          : 'No se encontraron coincidencias.'}
                      </td>
                    </tr>
                  )}

                  {filteredUsers.map((usuario) => (
                    <tr key={usuario.id}>
                      <td>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 9,
                              background: '#2563eb',
                              color: '#fff',
                              fontWeight: 700,
                              fontSize: 12.5,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {usuario.nombre
                              .trim()
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((word) => word[0])
                              .join('')
                              .toUpperCase()}
                          </div>

                          <strong>{usuario.nombre}</strong>
                        </div>
                      </td>

                      <td>{usuario.correo}</td>

                      <td>
                        <Badge
                          variant={
                            ROLE_BADGE[usuario.rol] ||
                            'badge-slate'
                          }
                        >
                          {ROLE_LABELS[usuario.rol]}
                        </Badge>
                      </td>

                      <td>
                        <Badge
                          variant={
                            usuario.activo
                              ? 'badge-green'
                              : 'badge-red'
                          }
                        >
                          {usuario.activo
                            ? 'Activo'
                            : 'Inactivo'}
                        </Badge>
                      </td>

                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Editar trabajador"
                            aria-label="Editar trabajador"
                            disabled={savingData}
                            onClick={() => openEdit(usuario)}
                          >
                            <Edit2 size={15} />
                          </button>

                          <button
                            type="button"
                            className={`icon-btn ${
                              usuario.activo
                                ? 'danger'
                                : 'success'
                            }`}
                            title={
                              usuario.activo
                                ? 'Desactivar trabajador'
                                : 'Activar trabajador'
                            }
                            aria-label={
                              usuario.activo
                                ? 'Desactivar trabajador'
                                : 'Activar trabajador'
                            }
                            disabled={savingData}
                            onClick={() =>
                              setConfirmUser(usuario)
                            }
                          >
                            <Power size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal
        isOpen={formOpen}
        onClose={closeForm}
        title={
          editingId
            ? 'Editar trabajador'
            : 'Registrar nuevo trabajador'
        }
        subtitle={
          editingId
            ? 'Actualice los datos y el rol del trabajador.'
            : 'Complete los datos para crear una cuenta de acceso.'
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={savingData}
              onClick={closeForm}
            >
              Cancelar
            </button>

            <button
              type="submit"
              form="user-form"
              className="btn btn-primary"
              disabled={savingData}
            >
              {savingData
                ? 'Guardando...'
                : editingId
                  ? 'Guardar cambios'
                  : 'Registrar trabajador'}
            </button>
          </>
        }
      >
        <form
          id="user-form"
          onSubmit={handleSave}
          noValidate
        >
          <div className="form-grid">
            <div className="form-group full">
              <label
                className="form-label"
                htmlFor="staff-name"
              >
                Nombre completo{' '}
                <span className="required">*</span>
              </label>

              <input
                id="staff-name"
                type="text"
                maxLength={150}
                className={`form-control ${
                  errors.nombre ? 'has-error' : ''
                }`}
                value={form.nombre}
                disabled={savingData}
                onChange={(event) =>
                  changeField(
                    'nombre',
                    event.target.value,
                  )
                }
              />

              {errors.nombre && (
                <span className="form-error">
                  {errors.nombre}
                </span>
              )}
            </div>

            <div className="form-group full">
              <label
                className="form-label"
                htmlFor="staff-email"
              >
                Correo electrónico{' '}
                <span className="required">*</span>
              </label>

              <input
                id="staff-email"
                type="email"
                autoComplete="off"
                className={`form-control ${
                  errors.correo ? 'has-error' : ''
                }`}
                value={form.correo}
                disabled={Boolean(editingId) || savingData}
                onChange={(event) =>
                  changeField(
                    'correo',
                    event.target.value,
                  )
                }
              />

              {errors.correo && (
                <span className="form-error">
                  {errors.correo}
                </span>
              )}
            </div>

            <div className="form-group full">
              <label
                className="form-label"
                htmlFor="staff-role"
              >
                Rol del sistema{' '}
                <span className="required">*</span>
              </label>

              <select
                id="staff-role"
                className="form-control"
                value={form.rol}
                disabled={savingData}
                onChange={(event) =>
                  changeField(
                    'rol',
                    event.target.value,
                  )
                }
              >
                {STAFF_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>

              {errors.rol && (
                <span className="form-error">
                  {errors.rol}
                </span>
              )}
            </div>

            {!editingId && (
              <div className="form-group full">
                <label
                  className="form-label"
                  htmlFor="staff-password"
                >
                  Contraseña inicial{' '}
                  <span className="required">*</span>
                </label>

                <div style={{ position: 'relative' }}>
                  <input
                    id="staff-password"
                    type={
                      showPassword ? 'text' : 'password'
                    }
                    autoComplete="new-password"
                    maxLength={128}
                    className={`form-control ${
                      errors.contrasena
                        ? 'has-error'
                        : ''
                    }`}
                    style={{ paddingRight: 42 }}
                    placeholder="Mínimo 8 caracteres"
                    value={form.contrasena}
                    disabled={savingData}
                    onChange={(event) =>
                      changeField(
                        'contrasena',
                        event.target.value,
                      )
                    }
                  />

                  <button
                    type="button"
                    className="icon-btn"
                    style={{
                      position: 'absolute',
                      right: 5,
                      top: '50%',
                      transform: 'translateY(-50%)',
                    }}
                    aria-label={
                      showPassword
                        ? 'Ocultar contraseña'
                        : 'Mostrar contraseña'
                    }
                    onClick={() =>
                      setShowPassword(
                        (previous) => !previous,
                      )
                    }
                  >
                    {showPassword
                      ? <EyeOff size={16} />
                      : <Eye size={16} />}
                  </button>
                </div>

                {errors.contrasena && (
                  <span className="form-error">
                    {errors.contrasena}
                  </span>
                )}

                <span
                  style={{
                    fontSize: 12,
                    color: 'var(--text-muted)',
                  }}
                >
                  Entregue las credenciales al trabajador
                  mediante un canal seguro.
                </span>
              </div>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(confirmUser)}
        onClose={() => {
          if (!savingData) {
            setConfirmUser(null);
          }
        }}
        title={
          confirmUser?.activo
            ? 'Desactivar trabajador'
            : 'Activar trabajador'
        }
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={savingData}
              onClick={() => setConfirmUser(null)}
            >
              Cancelar
            </button>

            <button
              type="button"
              className="btn btn-primary"
              disabled={savingData}
              onClick={handleStatusChange}
            >
              {savingData
                ? 'Procesando...'
                : 'Confirmar'}
            </button>
          </>
        }
      >
        <p>
          ¿Desea{' '}
          {confirmUser?.activo
            ? 'desactivar'
            : 'activar'}{' '}
          la cuenta de{' '}
          <strong>{confirmUser?.nombre}</strong>?
        </p>

        <p
          style={{
            marginTop: 10,
            color: 'var(--text-secondary)',
            fontSize: 13,
          }}
        >
          {confirmUser?.activo
            ? 'El trabajador perderá el acceso al sistema.'
            : 'El trabajador podrá volver a iniciar sesión.'}
        </p>
      </Modal>
    </div>
  );
}
