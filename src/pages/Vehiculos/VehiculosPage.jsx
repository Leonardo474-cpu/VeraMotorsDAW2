import { useMemo, useState } from 'react';
import { Car, Edit2, Eye, Plus, Search, User } from 'lucide-react';
import { useApp } from '../../context/app-context';
import { getClienteNombre } from '../../utils/formatters';
import {
  MIN_VEHICLE_YEAR,
  VIN_LENGTH,
  getMaxVehicleYear,
  normalizeVin,
  validateVehicleYear,
  validateVin,
} from '../../utils/vehicleValidation';
import { DataFeedback } from '../../components/common/DataFeedback';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import {
  VehicleCatalogFields,
} from '../../components/common/VehicleCatalogFields';
import { Modal } from '../../components/modals/Modal';

const emptyForm = {
  clienteId: '',
  tipoVehiculo: '',
  placa: '',
  marca: '',
  modelo: '',
  año: '',
  color: '',
  vin: '',
};

export function VehiculosPage() {
  const {
    vehiculos,
    clientes,
    currentUser,
    loadingData,
    dataErrors,
    savingData,
    loadBusinessData,
    addVehiculo,
    updateVehiculo,
  } = useApp();
  const canEdit = ['ADMINISTRADOR', 'RECEPCIONISTA'].includes(currentUser?.rol);

  const [search, setSearch] = useState('');
  const [filterMarca, setFilterMarca] = useState('Todas');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [originalPlate, setOriginalPlate] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const [detailVehiculo, setDetailVehiculo] = useState(null);

  const marcas = useMemo(() => {
    const set = new Set(vehiculos.map((v) => v.marca).filter(Boolean));
    return Array.from(set).sort();
  }, [vehiculos]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehiculos.filter((v) => {
      if (filterMarca !== 'Todas' && v.marca !== filterMarca) return false;
      if (!q) return true;
      const owner = clientes.find((c) => c.id === v.clienteId);
      const ownerName = getClienteNombre(owner).toLowerCase();
      return (
        v.placa.toLowerCase().includes(q) ||
        v.marca.toLowerCase().includes(q) ||
        v.modelo.toLowerCase().includes(q) ||
        ownerName.includes(q)
      );
    });
  }, [vehiculos, clientes, search, filterMarca]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const openCreate = () => {
    setEditingId(null);
    setOriginalPlate('');
    setForm({
      ...emptyForm,
      clienteId: clientes[0]?.id || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (veh) => {
    setEditingId(veh.id);
    setOriginalPlate(veh.placa);
    setForm({
      clienteId: veh.clienteId,
      tipoVehiculo: veh.tipoVehiculo,
      placa: veh.placa,
      marca: veh.marca,
      modelo: veh.modelo,
      año: veh.año,
      color: veh.color,
      vin: veh.vin || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const validate = () => {
    const next = {};
    const placaRegex = /^[A-Z0-9]{3}-[A-Z0-9]{3}$/;
    const placa = form.placa.trim().toUpperCase();

    const plateChanged =
      !editingId ||
      placa !== originalPlate.trim().toUpperCase();

    if (!editingId && !form.clienteId) {
      next.clienteId =
        'Seleccione un cliente propietario existente.';
    }

    if (plateChanged) {
      if (!placa) {
        next.placa = 'Ingrese la placa del vehículo.';
      } else if (!placaRegex.test(placa)) {
        next.placa =
          'Formato inválido. Utilice el formato ABC-123.';
      } else {
        const duplicatedPlate = vehiculos.some(
          (vehicle) =>
            vehicle.id !== editingId &&
            vehicle.placa.trim().toUpperCase() === placa,
        );

        if (duplicatedPlate) {
          next.placa =
            'La placa ya está registrada en otro vehículo.';
        }
      }
    }
    if (!form.tipoVehiculo.trim()) {
      next.tipoVehiculo = 'Ingrese el tipo de vehículo.';
    }
    if (!form.marca.trim()) next.marca = 'Ingrese la marca.';
    if (!form.modelo.trim()) next.modelo = 'Ingrese el modelo.';

    if (form.marca.trim().length > 80) {
      next.marca = 'Máximo 80 caracteres.';
    }

    if (form.modelo.trim().length > 80) {
      next.modelo = 'Máximo 80 caracteres.';
    }

    const yearError = validateVehicleYear(form.año);

    if (yearError) {
      next.año = yearError;
    }

    const vinError = validateVin(form.vin);

    if (vinError) {
      next.vin = vinError;
    }

    const vin = normalizeVin(form.vin);

    if (vin && !vinError) {
      const duplicatedVin = vehiculos.some(
        (vehicle) =>
          vehicle.id !== editingId &&
          normalizeVin(vehicle.vin) === vin,
      );

      if (duplicatedVin) {
        next.vin = 'El VIN ya está registrado en otro vehículo.';
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canEdit || savingData || !validate()) return;

    const payload = {
      clienteId: form.clienteId,
      tipoVehiculo: form.tipoVehiculo.trim(),
      placa: form.placa.trim().toUpperCase(),
      marca: form.marca.trim(),
      modelo: form.modelo.trim(),
      año: form.año ? Number(form.año) : null,
      color: form.color.trim(),
      vin: normalizeVin(form.vin),
    };

    if (
      editingId &&
      payload.placa === originalPlate.trim().toUpperCase()
    ) {
      delete payload.placa;
    }

    const result = editingId
      ? await updateVehiculo(editingId, payload)
      : await addVehiculo(payload);

    if (result) {
      setFormOpen(false);
    }
  };

  const detailOwner = detailVehiculo
    ? clientes.find((c) => c.id === detailVehiculo.clienteId)
    : null;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Gestión de Vehículos</h2>
          <p className="page-description">
            Un mismo cliente puede tener múltiples unidades asociadas a su historial
          </p>
        </div>
        {canEdit && (
          <div className="page-actions">
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Registrar Vehículo
            </button>
          </div>
        )}
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors.vehiculos}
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
                placeholder="Buscar por placa, marca, modelo o propietario..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 170 }}
              value={filterMarca}
              onChange={(e) => {
                setFilterMarca(e.target.value);
                setPage(1);
              }}
            >
              <option value="Todas">Todas las marcas</option>
              {marcas.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Total: <strong>{filtered.length}</strong> vehículo(s)
          </span>
        </div>

        {paginated.length === 0 ? (
          <EmptyState
            icon={Car}
            title="No se encontraron vehículos"
            description={canEdit
              ? 'Ajusta los filtros o registra una nueva unidad vinculada a un cliente.'
              : 'Ajusta los filtros de búsqueda.'}
          />
        ) : (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Placa</th>
                    <th>Vehículo</th>
                    <th>Propietario</th>
                    <th>Año / Color</th>
                    <th>Tipo de vehículo</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((v) => {
                    const owner = clientes.find((c) => c.id === v.clienteId);
                    return (
                      <tr key={v.id}>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 9px',
                              borderRadius: 6,
                              background: '#0f1e36',
                              color: '#ffffff',
                              fontWeight: 700,
                              fontSize: 12.5,
                              letterSpacing: '0.04em',
                            }}
                          >
                            {v.placa}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {v.marca} {v.modelo}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            VIN: {v.vin || 'No registrado'}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <User size={14} color="#64748b" />
                            <span style={{ fontWeight: 500 }}>{owner ? getClienteNombre(owner) : '—'}</span>
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {owner && `${owner.tipoDocumento}: ${owner.numeroDocumento}`}
                          </div>
                        </td>
                        <td>
                          <div>{v.año}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{v.color}</div>
                        </td>
                        <td>{v.tipoVehiculo}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-btn primary"
                              title="Consultar vehículo e historial"
                              onClick={() => setDetailVehiculo(v)}
                            >
                              <Eye size={16} />
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                className="icon-btn"
                                title="Editar vehículo"
                                onClick={() => openEdit(v)}
                              >
                                <Edit2 size={15} />
                              </button>
                            )}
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

      {/* Form Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Editar Vehículo' : 'Registrar Nuevo Vehículo'}
        subtitle="Asocie la unidad a un cliente previamente registrado"
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </button>
            <button type="submit" form="vehiculo-form" className="btn btn-primary" disabled={savingData}>
              {savingData ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Registrar vehículo'}
            </button>
          </>
        }
      >
        <form id="vehiculo-form" onSubmit={handleSave} noValidate>
          <div className="form-section">
            <div className="form-section-title">Propietario</div>
            <div className="form-group">
              <label className="form-label">
                Cliente propietario <span className="required">*</span>
              </label>
              <select
                className={`form-control ${errors.clienteId ? 'has-error' : ''}`}
                value={form.clienteId}
                disabled={Boolean(editingId)}
                onChange={(e) => setForm({ ...form, clienteId: e.target.value })}
              >
                <option value="">-- Seleccione un cliente existente --</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getClienteNombre(c)} ({c.tipoDocumento} {c.numeroDocumento})
                  </option>
                ))}
              </select>
              {errors.clienteId && <span className="form-error">{errors.clienteId}</span>}
              <span className="form-help">
                Un cliente puede tener múltiples vehículos asociados sin duplicar su registro.
              </span>
            </div>
          </div>

          <div className="form-section" style={{ marginBottom: 0 }}>
            <div className="form-section-title">Datos de la Unidad</div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">
                  Placa <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className={`form-control ${errors.placa ? 'has-error' : ''}`}
                  placeholder="ABC-123"
                  value={form.placa}
                  disabled={savingData}
                  maxLength={7}
                  onChange={(e) => {
                    const caracteres = e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 6);

                    const placa = caracteres.length > 3
                      ? `${caracteres.slice(0, 3)}-${caracteres.slice(3)}`
                      : caracteres;

                    setForm((previous) => ({
                      ...previous,
                      placa,
                    }));

                    setErrors((previous) => ({
                      ...previous,
                      placa: undefined,
                    }));
                  }}
                />
                {errors.placa && <span className="form-error">{errors.placa}</span>}
              </div>

              <VehicleCatalogFields
                initialBrand={form.marca}
                initialModel={form.modelo}
                disabled={savingData}
                errors={errors}
                onChange={(marca, modelo) => {
                  setForm((previous) => ({
                    ...previous,
                    marca,
                    modelo,
                  }));

                  setErrors((previous) => ({
                    ...previous,
                    marca: undefined,
                    modelo: undefined,
                  }));
                }}
              />

              <div className="form-group">
                <label className="form-label" htmlFor="vehicle-year">
                  Año del vehículo
                </label>

                <input
                  id="vehicle-year"
                  type="number"
                  inputMode="numeric"
                  min={MIN_VEHICLE_YEAR}
                  max={getMaxVehicleYear()}
                  step={1}
                  className={`form-control ${
                    errors.año ? 'has-error' : ''
                  }`}
                  value={form.año ?? ''}
                  disabled={savingData}
                  placeholder="Ej. 2024"
                  onChange={(event) => {
                    setForm((previous) => ({
                      ...previous,
                      año: event.target.value,
                    }));

                    setErrors((previous) => ({
                      ...previous,
                      año: undefined,
                    }));
                  }}
                />

                {errors.año ? (
                  <span className="form-error">{errors.año}</span>
                ) : (
                  <span
                    style={{
                      fontSize: 11.5,
                      color: 'var(--text-muted)',
                    }}
                  >
                    Desde {MIN_VEHICLE_YEAR} hasta {getMaxVehicleYear()}.
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Color</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Blanco, Plata, Azul..."
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Tipo de vehículo <span className="required">*</span>
                </label>

                <input
                  type="text"
                  className={`form-control ${errors.tipoVehiculo ? 'has-error' : ''}`}
                  value={form.tipoVehiculo}
                  maxLength={50}
                  placeholder="Ej. Automóvil, camioneta"
                  onChange={(event) =>
                    setForm({
                      ...form,
                      tipoVehiculo: event.target.value,
                    })
                  }
                />

                {errors.tipoVehiculo && (
                  <span className="form-error">
                    {errors.tipoVehiculo}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="vehicle-vin">
                  VIN (Número de identificación vehicular)
                </label>

                <input
                  id="vehicle-vin"
                  type="text"
                  maxLength={VIN_LENGTH}
                  autoComplete="off"
                  spellCheck={false}
                  className={`form-control ${
                    errors.vin ? 'has-error' : ''
                  }`}
                  value={form.vin || ''}
                  disabled={savingData}
                  placeholder="17 caracteres"
                  onChange={(event) => {
                    setForm((previous) => ({
                      ...previous,
                      vin: event.target.value.toUpperCase(),
                    }));

                    setErrors((previous) => ({
                      ...previous,
                      vin: undefined,
                    }));
                  }}
                />

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 11.5,
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>Opcional. No admite I, O ni Q.</span>
                  <span>
                    {(form.vin || '').length}/{VIN_LENGTH}
                  </span>
                </div>

                {errors.vin && (
                  <span className="form-error">{errors.vin}</span>
                )}
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailVehiculo)}
        onClose={() => setDetailVehiculo(null)}
        title={
          detailVehiculo
            ? `${detailVehiculo.marca} ${detailVehiculo.modelo} — ${detailVehiculo.placa}`
            : ''
        }
        subtitle="Ficha técnica del vehículo e historial de órdenes de servicio"
        size="lg"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setDetailVehiculo(null)}>
            Cerrar
          </button>
        }
      >
        {detailVehiculo && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-item-label">Propietario</div>
                <div className="detail-item-value">{detailOwner ? getClienteNombre(detailOwner) : '—'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-item-label">Contacto propietario</div>
                <div className="detail-item-value">
                  {detailOwner ? [detailOwner.telefono, detailOwner.correo].filter(Boolean).join(' • ') || '—' : '—'}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-item-label">Año / Color</div>
                <div className="detail-item-value">
                  {detailVehiculo.año} • {detailVehiculo.color}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-item-label">Tipo de vehículo / VIN</div>
                <div className="detail-item-value">
                  {detailVehiculo.tipoVehiculo} • {detailVehiculo.vin || '—'}
                </div>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>
                Historial de órdenes de servicio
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
