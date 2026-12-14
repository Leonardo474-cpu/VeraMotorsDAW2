import { useMemo, useState } from 'react';
import {
  Building2,
  Car,
  Edit2,
  Eye,
  Plus,
  Search,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/app-context';
import { PERSON_TYPES } from '../../utils/constants';
import { formatDate, getClienteNombre } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { DataFeedback } from '../../components/common/DataFeedback';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { Modal } from '../../components/modals/Modal';

const emptyForm = {
  tipoPersona: 'Persona natural',
  numeroDocumento: '',
  nombres: '',
  apellidos: '',
  razonSocial: '',
  telefono: '',
  correo: '',
  direccion: '',
};

export function ClientesPage() {
  const {
    clientes,
    vehiculos,
    addCliente,
    updateCliente,
    loadingData,
    dataErrors,
    savingData,
    loadBusinessData,
  } = useApp();

  const [search, setSearch] = useState('');
  const [filterTipo, setFilterTipo] = useState('Todos');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const [detailCliente, setDetailCliente] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clientes.filter((c) => {
      if (filterTipo !== 'Todos' && c.tipoPersona !== filterTipo) return false;
      if (!q) return true;
      const nombre = getClienteNombre(c).toLowerCase();
      return (
        nombre.includes(q) ||
        c.numeroDocumento.toLowerCase().includes(q) ||
        c.telefono.toLowerCase().includes(q)
      );
    });
  }, [clientes, search, filterTipo]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (cli) => {
    setEditingId(cli.id);
    setForm({
      tipoPersona: cli.tipoPersona,
      numeroDocumento: cli.numeroDocumento,
      nombres: cli.nombres || '',
      apellidos: '',
      razonSocial: cli.razonSocial || '',
      telefono: cli.telefono || '',
      correo: cli.correo || '',
      direccion: cli.direccion || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const tipoDocumento = form.tipoPersona === 'Persona jurídica' ? 'RUC' : 'DNI';

  const validate = () => {
    const next = {};

    if (!editingId) {
      const documento = form.numeroDocumento.trim();

      if (!documento) {
        next.numeroDocumento = 'Ingrese el número de documento.';
      } else if (tipoDocumento === 'DNI' && !/^\d{8}$/.test(documento)) {
        next.numeroDocumento = 'El DNI debe tener 8 dígitos.';
      } else if (tipoDocumento === 'RUC' && !/^\d{11}$/.test(documento)) {
        next.numeroDocumento = 'El RUC debe tener 11 dígitos.';
      }
    }

    // Validar nombre completo o razón social
    const textoRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/;

    if (form.tipoPersona === 'Persona natural') {
      if (!form.nombres.trim()) {
        next.nombres = 'Ingrese los nombres y apellidos.';
      } else if (!textoRegex.test(form.nombres.trim())) {
        next.nombres = 'Los nombres y apellidos no deben contener números ni caracteres especiales.';
      }
    } else if (!form.razonSocial.trim()) {
      next.razonSocial = 'Ingrese la razón social.';
    }

    // Validar teléfono
    if (form.telefono.trim() && !/^\d{9}$/.test(form.telefono.trim())) {
      next.telefono = 'El teléfono debe contener exactamente 9 dígitos.';
    }

    // Validar correo electrónico
    const correoRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!editingId) {
      const correo = form.correo.trim();

      if (!correo) {
        next.correo = 'Ingrese el correo electrónico.';
      } else if (!correoRegex.test(correo)) {
        next.correo = 'Ingrese un correo válido. No se permiten caracteres especiales no válidos.';
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (savingData || !validate()) return;

    const result = editingId
      ? await updateCliente(editingId, form)
      : await addCliente(form);

    if (result) {
      setFormOpen(false);
    }
  };

  const detailVehiculos = detailCliente
    ? vehiculos.filter((v) => v.clienteId === detailCliente.id)
    : [];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Gestión de Clientes</h2>
          <p className="page-description">
            Registro de personas naturales y empresas propietarias de vehículos
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Registrar Cliente
          </button>
        </div>
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors.clientes}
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
                placeholder="Buscar por nombre, documento o teléfono..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 190 }}
              value={filterTipo}
              onChange={(e) => {
                setFilterTipo(e.target.value);
                setPage(1);
              }}
            >
              <option value="Todos">Todos los tipos</option>
              {PERSON_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Total: <strong>{filtered.length}</strong> cliente(s)
          </span>
        </div>

        {paginated.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No se encontraron clientes"
            description="Prueba con otro término de búsqueda o registra un nuevo cliente."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                <Plus size={14} /> Nuevo cliente
              </button>
            }
          />
        ) : (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Cliente / Razón Social</th>
                    <th>Tipo</th>
                    <th>Documento</th>
                    <th>Contacto</th>
                    <th>Vehículos</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((c) => {
                    const countVeh = vehiculos.filter((v) => v.clienteId === c.id).length;
                    return (
                      <tr key={c.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 8,
                                background:
                                  c.tipoPersona === 'Persona jurídica' ? '#e0e7ff' : '#eff6ff',
                                color:
                                  c.tipoPersona === 'Persona jurídica' ? '#1e3a8a' : '#2563eb',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {c.tipoPersona === 'Persona jurídica' ? (
                                <Building2 size={16} />
                              ) : (
                                <User size={16} />
                              )}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600 }}>{getClienteNombre(c)}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                {c.direccion || 'Sin dirección'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <Badge
                            variant={
                              c.tipoPersona === 'Persona jurídica' ? 'badge-navy' : 'badge-blue'
                            }
                          >
                            {c.tipoPersona}
                          </Badge>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600 }}>{c.tipoDocumento}</span>{' '}
                          <span>{c.numeroDocumento}</span>
                        </td>
                        <td>
                          <div>{c.telefono}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {c.correo || '—'}
                          </div>
                        </td>
                        <td>
                          <Badge variant={countVeh > 0 ? 'badge-green' : 'badge-slate'}>
                            <Car size={12} /> {countVeh} unidad{countVeh === 1 ? '' : 'es'}
                          </Badge>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-btn primary"
                              title="Consultar detalle"
                              onClick={() => setDetailCliente(c)}
                            >
                              <Eye size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Editar cliente"
                              onClick={() => openEdit(c)}
                            >
                              <Edit2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              totalItems={filtered.length}
              pageSize={pageSize}
              currentPage={page}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
        subtitle="Complete los datos de identificación y contacto del propietario"
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </button>
            <button type="submit" form="cliente-form" className="btn btn-primary" disabled={savingData}>
              {savingData ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Registrar cliente'}
            </button>
          </>
        }
      >
        <form id="cliente-form" onSubmit={handleSave} noValidate>
          <div className="form-section">
            <div className="form-section-title">Identificación</div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">
                  Tipo de persona <span className="required">*</span>
                </label>
                <select
                  className="form-control"
                  value={form.tipoPersona}
                  disabled={Boolean(editingId)}
                  onChange={(e) => {
                    setForm({ ...form, tipoPersona: e.target.value });
                    setErrors({});
                  }}
                >
                  {PERSON_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group full">
                <label className="form-label">
                  Número de documento ({tipoDocumento}) <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className={`form-control ${errors.numeroDocumento ? 'has-error' : ''}`}
                  placeholder={tipoDocumento === 'RUC' ? '11 dígitos' : '8 dígitos'}
                  value={form.numeroDocumento}
                  disabled={Boolean(editingId)}
                  maxLength={tipoDocumento === 'RUC' ? 11 : 8}
                  onChange={(e) => setForm({ ...form, numeroDocumento: e.target.value })}
                />
                {errors.numeroDocumento && (
                  <span className="form-error">{errors.numeroDocumento}</span>
                )}
              </div>

              {form.tipoPersona === 'Persona natural' ? (
                <div className="form-group full">
                  <label className="form-label">
                    Nombres y apellidos <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    className={`form-control ${errors.nombres ? 'has-error' : ''}`}
                    value={form.nombres}
                    onChange={(e) => setForm({ ...form, nombres: e.target.value })}
                  />
                  {errors.nombres && <span className="form-error">{errors.nombres}</span>}
                </div>
              ) : (
                <div className="form-group full">
                  <label className="form-label">
                    Razón social <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    className={`form-control ${errors.razonSocial ? 'has-error' : ''}`}
                    placeholder="Ej. Transportes del Pacífico S.A.C."
                    value={form.razonSocial}
                    onChange={(e) => setForm({ ...form, razonSocial: e.target.value })}
                  />
                  {errors.razonSocial && <span className="form-error">{errors.razonSocial}</span>}
                </div>
              )}
            </div>
          </div>

          <div className="form-section" style={{ marginBottom: 0 }}>
            <div className="form-section-title">Datos de Contacto</div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Teléfono</label>
                <input
                  type="text"
                  className={`form-control ${errors.telefono ? 'has-error' : ''}`}
                  placeholder="999 000 111"
                  value={form.telefono}
                  maxLength={9}
                  onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                />
                {errors.telefono && <span className="form-error">{errors.telefono}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Correo electrónico {!editingId && <span className="required">*</span>}
                </label>
                <input
                  type="email"
                  className={`form-control ${errors.correo ? 'has-error' : ''}`}
                  placeholder="cliente@correo.com"
                  value={form.correo}
                  disabled={Boolean(editingId)}
                  onChange={(e) => setForm({ ...form, correo: e.target.value })}
                />
                {errors.correo && <span className="form-error">{errors.correo}</span>}
              </div>

              <div className="form-group full">
                <label className="form-label">Dirección</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Av. / Calle / Distrito"
                  value={form.direccion}
                  onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                />
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailCliente)}
        onClose={() => setDetailCliente(null)}
        title={detailCliente ? getClienteNombre(detailCliente) : ''}
        subtitle={
          detailCliente
            ? `${detailCliente.tipoPersona} • ${detailCliente.tipoDocumento} ${detailCliente.numeroDocumento}`
            : ''
        }
        size="lg"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setDetailCliente(null)}>
            Cerrar
          </button>
        }
      >
        {detailCliente && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-item-label">Teléfono</div>
                <div className="detail-item-value">{detailCliente.telefono}</div>
              </div>
              <div className="detail-item">
                <div className="detail-item-label">Correo</div>
                <div className="detail-item-value">{detailCliente.correo || 'No registrado'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-item-label">Dirección</div>
                <div className="detail-item-value">{detailCliente.direccion || 'No registrada'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-item-label">Fecha de registro</div>
                <div className="detail-item-value">{formatDate(detailCliente.fechaRegistro)}</div>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>
                Vehículos del cliente ({detailVehiculos.length})
              </h4>
              {detailVehiculos.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Este cliente aún no tiene vehículos asociados.
                </div>
              ) : (
                <div className="table-responsive" style={{ border: '1px solid var(--border-light)', borderRadius: 8 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Placa</th>
                        <th>Marca / Modelo</th>
                        <th>Año</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailVehiculos.map((v) => (
                        <tr key={v.id}>
                          <td><strong>{v.placa}</strong></td>
                          <td>{v.marca} {v.modelo} ({v.color})</td>
                          <td>{v.año}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <h4 style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>
                Órdenes de servicio
              </h4>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                El historial de servicios estará disponible al integrar las órdenes de servicio.
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
