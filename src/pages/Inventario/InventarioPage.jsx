import { useState } from 'react';
import {
  Package,
  Plus,
  Edit2,
  History,
  BookmarkCheck,
  LockOpen,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  FolderOpen,
  Truck,
} from 'lucide-react';

import { useApp } from '../../context/app-context';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { DataFeedback } from '../../components/common/DataFeedback';
import { InventoryModal } from '../../components/inventory/InventoryModal';
import { PartDeliveryModal } from '../../components/inventory/PartDeliveryModal';
import { canDeliverParts } from '../../utils/budgetWorkflow';

import {
  validateCategory,
  validateProduct,
  validateQuantity,
} from '../../utils/inventoryValidation';

import {
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

const emptyProduct = {
  tipo: 'REPUESTO',
  categoriaId: '',
  codigo: '',
  nombre: '',
  unidadMedida: 'Unidad',
  marca: '',
  precio: '0',
  costoCompra: '0',
  margenGanancia: '0',
  impuesto: '0',
  stockMinimo: '0',
  activo: true,
};

const emptyCategory = {
  nombre: '',
  descripcion: '',
  activo: true,
};

function Field({ label, children }) {
  return (
    <div className="form-group">
      <label className="form-label">
        {label}
      </label>
      {children}
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <Badge
      variant={
        active ? 'badge-green' : 'badge-slate'
      }
    >
      {active ? 'Activo' : 'Inactivo'}
    </Badge>
  );
}

export function InventarioPage() {
  const {
    currentUser,
    categorias,
    productos,
    movimientos,
    reservas,
    ods,
    cotizaciones,
    loadingData,
    dataErrors,
    loadBusinessData,
    addCategoria,
    updateCategoria,
    addProducto,
    updateProducto,
    registrarMovimientoStock,
    reservarStockManual,
    liberarReserva,
  } = useApp();

  const [tab, setTab] = useState('productos');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});

  const isAdmin =
    currentUser?.rol === 'ADMINISTRADOR';

  const canManageStock =
    isAdmin || currentUser?.rol === 'JEFE_TALLER';

  const categories = categorias || [];

  const filtered = productos.filter((item) => {
    const query = search.trim().toLowerCase();

    return (
      (!categoryFilter ||
        item.categoriaId === categoryFilter) &&
      (
        !query ||
        item.nombre.toLowerCase().includes(query) ||
        item.codigo.toLowerCase().includes(query)
      )
    );
  });

  function change(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openProduct(item = null) {
    setForm(
      item
        ? { ...item }
        : { ...emptyProduct },
    );

    setModal({
      type: 'product',
      item,
    });
  }

  function openCategory(item = null) {
    setForm(
      item
        ? { ...item }
        : { ...emptyCategory },
    );

    setModal({
      type: 'category',
      item,
    });
  }

  function openMovement(item, type = 'ENTRADA') {
    setForm({
      productoId: item.id,
      tipo: type,
      cantidad: '1',
      referencia: '',
      nota: '',
    });

    setModal({
      type: 'movement',
      item,
    });
  }

  function openReservation(item) {
    setForm({
      productoId: item.id,
      cantidad: '1',
      nota: '',
      odsId: null,
    });

    setModal({
      type: 'reservation',
      item,
    });
  }

  function canReleaseReservation(reservation) {
    if (
      !canManageStock ||
      reservation.estado !== 'Activa'
    ) {
      return false;
    }

    if (!reservation.cotizacionId) {
      return true;
    }

    const order = ods.find(
      (item) => item.id === reservation.odsId,
    );

    const budget = cotizaciones.find(
      (item) =>
        item.id === reservation.cotizacionId,
    );

    return (
      order?.estado === 'CONTROL_CALIDAD' &&
      order.presupuestoId ===
        reservation.cotizacionId &&
      budget?.estado === 'APROBADO'
    );
  }

  function openRelease(item) {
    setModal({
      type: 'release',
      item,
    });
  }

  function closeModal() {
    setModal(null);
  }

  function productName(id) {
    return productos.find(
      (item) => item.id === id,
    )?.nombre || id;
  }

  function categoryName(id) {
    return categories.find(
      (item) => item.id === id,
    )?.nombre || 'Sin categoría disponible';
  }

  function validateOperation() {
    if (!validateQuantity(form.cantidad)) {
      return 'Ingrese una cantidad positiva válida.';
    }

    if ((form.referencia || '').length > 100) {
      return 'La referencia admite hasta 100 caracteres.';
    }

    if ((form.nota || '').length > 2000) {
      return 'La nota admite hasta 2000 caracteres.';
    }

    if (
      modal.type === 'reservation' ||
      form.tipo === 'SALIDA'
    ) {
      if (
        Number(form.cantidad) >
        modal.item.stockDisponible
      ) {
        return 'La cantidad supera el stock disponible.';
      }
    }

    return '';
  }

  const tabs = [
    {
      id: 'productos',
      label: `Artículos (${productos.length})`,
      icon: Package,
    },
    {
      id: 'categorias',
      label: `Categorías (${categories.length})`,
      icon: FolderOpen,
    },
  ];

  if (canManageStock) {
    tabs.push(
      {
        id: 'reservas',
        label: `Reservas (${reservas.length})`,
        icon: BookmarkCheck,
      },
      {
        id: 'movimientos',
        label: `Movimientos (${movimientos.length})`,
        icon: History,
      },
    );
  }

  const input = (
    name,
    type = 'text',
    props = {},
  ) => (
    <input
      {...props}
      type={type}
      className="form-control"
      value={form[name] ?? ''}
      onChange={(event) =>
        change(name, event.target.value)
      }
    />
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            Control de Inventario y Repuestos
          </h2>

          <p className="page-description">
            Catálogo y disponibilidad del almacén
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loadingData}
            onClick={() => void loadBusinessData()}
          >
            <RefreshCw size={15} />
            Actualizar
          </button>

          {isAdmin && tab === 'productos' && (
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => openProduct()}
            >
              <Plus size={16} />
              Registrar artículo
            </button>
          )}

          {isAdmin && tab === 'categorias' && (
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => openCategory()}
            >
              <Plus size={16} />
              Nueva categoría
            </button>
          )}
        </div>
      </div>

      <div className="tabs-bar">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={
              `tab-btn ${tab === id ? 'active' : ''}`
            }
            onClick={() => setTab(id)}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      <DataFeedback
        loading={loadingData}
        error={dataErrors?.[tab]}
        onRetry={loadBusinessData}
      />

      {!loadingData && !dataErrors?.[tab] && (
        <>
          {tab === 'productos' && (
            <div className="card">
              <div className="toolbar">
                <div className="toolbar-filters">
                  <div className="search-input-wrap">
                    <Search size={15} />
                    <input
                      className="form-control"
                      placeholder="Buscar código o nombre..."
                      value={search}
                      onChange={(event) =>
                        setSearch(event.target.value)
                      }
                    />
                  </div>

                  <select
                    className="form-control"
                    value={categoryFilter}
                    onChange={(event) =>
                      setCategoryFilter(event.target.value)
                    }
                  >
                    <option value="">
                      Todas las categorías
                    </option>

                    {categories.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                      >
                        {item.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filtered.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No hay artículos"
                  description="No se encontraron registros."
                />
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Código / Artículo</th>
                        <th>Categoría</th>
                        <th>Precio</th>
                        <th>Físico</th>
                        <th>Reservado</th>
                        <th>Disponible</th>
                        <th>Mínimo</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filtered.map((item) => {
                        const physical =
                          item.tipo !== 'SERVICIO';

                        const low =
                          physical &&
                          item.stockDisponible <=
                            item.stockMinimo;

                        return (
                          <tr key={item.id}>
                            <td>
                              <strong>
                                {item.codigo}
                              </strong>
                              <div>{item.nombre}</div>
                              <small>
                                {item.tipoLabel}
                                {' · '}
                                {item.unidadMedida}
                              </small>
                            </td>

                            <td>
                              {categoryName(
                                item.categoriaId,
                              )}
                            </td>

                            <td>
                              {formatCurrency(item.precio)}
                            </td>

                            <td>
                              {physical
                                ? item.stockFisico
                                : '—'}
                            </td>

                            <td>
                              {physical
                                ? item.stockReservado
                                : '—'}
                            </td>

                            <td>
                              {physical ? (
                                <Badge
                                  variant={
                                    low
                                      ? 'badge-red'
                                      : 'badge-green'
                                  }
                                >
                                  {item.stockDisponible}
                                </Badge>
                              ) : '—'}
                            </td>

                            <td>
                              {physical
                                ? item.stockMinimo
                                : '—'}
                            </td>

                            <td>
                              <StatusBadge
                                active={item.activo}
                              />
                            </td>

                            <td>
                              <div className="table-actions">
                                {canManageStock &&
                                  item.activo &&
                                  physical && (
                                  <>
                                    <button
                                      type="button"
                                      className="icon-btn success"
                                      title="Registrar entrada"
                                      onClick={() =>
                                        openMovement(
                                          item,
                                          'ENTRADA',
                                        )
                                      }
                                    >
                                      <ArrowDownLeft size={15} />
                                    </button>

                                    <button
                                      type="button"
                                      className="icon-btn"
                                      title="Registrar salida"
                                      disabled={
                                        item.stockDisponible <= 0
                                      }
                                      onClick={() =>
                                        openMovement(
                                          item,
                                          'SALIDA',
                                        )
                                      }
                                    >
                                      <ArrowUpRight size={15} />
                                    </button>

                                    <button
                                      type="button"
                                      className="icon-btn"
                                      title="Registrar reingreso"
                                      onClick={() =>
                                        openMovement(
                                          item,
                                          'REINGRESO',
                                        )
                                      }
                                    >
                                      <RefreshCw size={15} />
                                    </button>

                                    <button
                                      type="button"
                                      className="icon-btn"
                                      title="Reservar stock"
                                      disabled={
                                        item.stockDisponible <= 0
                                      }
                                      onClick={() =>
                                        openReservation(item)
                                      }
                                    >
                                      <BookmarkCheck size={15} />
                                    </button>
                                  </>
                                )}

                                {canManageStock &&
                                  item.activo &&
                                  item.tipo !== 'SERVICIO' &&
                                  item.stockDisponible > 0 && (
                                  <button
                                    type="button"
                                    className="icon-btn primary"
                                    title="Entregar repuesto"
                                    onClick={() =>
                                      setModal({
                                        type: 'delivery',
                                        item,
                                        reservation: null,
                                      })
                                    }
                                  >
                                    <Truck size={15} />
                                  </button>
                                )}

                                {isAdmin && (
                                  <button
                                    type="button"
                                    className="icon-btn"
                                    title="Editar artículo"
                                    onClick={() =>
                                      openProduct(item)
                                    }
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
              )}
            </div>
          )}

          {tab === 'categorias' && (
            <div className="card">
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Descripción</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {categories.map((item) => (
                      <tr key={item.id}>
                        <td>{item.nombre}</td>
                        <td>{item.descripcion || '—'}</td>
                        <td>
                          <StatusBadge active={item.activo} />
                        </td>
                        <td>
                          {isAdmin && (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Editar categoría"
                              onClick={() =>
                                openCategory(item)
                              }
                            >
                              <Edit2 size={15} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}

                    {categories.length === 0 && (
                      <tr>
                        <td colSpan={4}>
                          No hay categorías registradas.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'movimientos' && canManageStock && (
            <div className="card">
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Artículo</th>
                      <th>Cantidad</th>
                      <th>Stock anterior</th>
                      <th>Stock nuevo</th>
                      <th>Referencia / Nota</th>
                    </tr>
                  </thead>

                  <tbody>
                    {movimientos.map((item) => (
                      <tr key={item.id}>
                        <td>{formatDate(item.fecha)}</td>
                        <td>{item.tipo}</td>
                        <td>
                          {productName(item.productoId)}
                        </td>
                        <td>{item.cantidad}</td>
                        <td>{item.stockAnterior}</td>
                        <td>{item.stockNuevo}</td>
                        <td>
                          {item.referencia || '—'}
                          <div>{item.nota}</div>
                        </td>
                      </tr>
                    ))}

                    {movimientos.length === 0 && (
                      <tr>
                        <td colSpan={7}>
                          No hay movimientos registrados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'reservas' && canManageStock && (
            <div className="card">
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Artículo</th>
                      <th>ODS / Presupuesto</th>
                      <th>Reservado</th>
                      <th>Entregado</th>
                      <th>Liberado</th>
                      <th>Pendiente</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {reservas.map((item) => (
                      <tr key={item.id}>
                        <td>{formatDate(item.fecha)}</td>

                        <td>
                          {productName(item.productoId)}
                        </td>

                        <td>
                          <div>
                            {ods.find(
                              (order) => order.id === item.odsId,
                            )?.codigo ||
                              (
                                item.odsId
                                  ? 'Orden asociada'
                                  : 'Reserva general'
                              )}
                          </div>

                          <small>
                            {cotizaciones.find(
                              (budget) =>
                                budget.id === item.cotizacionId,
                            )?.codigo ||
                              (
                                item.cotizacionId
                                  ? 'Presupuesto asociado'
                                  : 'Reserva manual'
                              )}
                          </small>
                        </td>

                        <td>{item.cantidadReservada}</td>
                        <td>{item.cantidadEntregada}</td>
                        <td>{item.cantidadLiberada}</td>
                        <td>{item.cantidadPendiente}</td>

                        <td>
                          <Badge
                            variant={
                              item.estado === 'Activa'
                                ? 'badge-orange'
                                : item.estado === 'Entregada'
                                  ? 'badge-green'
                                  : 'badge-slate'
                            }
                          >
                            {item.estado}
                          </Badge>
                        </td>

                        <td>
                          <div className="table-actions">
                            {item.estado === 'Activa' &&
                              item.cantidadPendiente > 0 &&
                              ods.some((order) => canDeliverParts(currentUser, order, item)) &&
                              productos.some(
                                (product) =>
                                  product.id === item.productoId &&
                                  product.activo &&
                                  product.tipo !== 'SERVICIO',
                              ) && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() =>
                                  setModal({
                                    type: 'delivery',

                                    item: productos.find(
                                      (product) =>
                                        product.id === item.productoId,
                                    ),

                                    reservation: item,
                                  })
                                }
                              >
                                <Truck size={13} />
                                Entregar
                              </button>
                            )}

                            {canReleaseReservation(item) && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  openRelease(item)
                                }
                              >
                                <LockOpen size={13} />
                                Liberar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {reservas.length === 0 && (
                      <tr>
                        <td colSpan={9}>
                          No hay reservas registradas.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {modal?.type === 'category' && (
        <InventoryModal
          title={
            modal.item
              ? 'Editar categoría'
              : 'Nueva categoría'
          }
          onClose={closeModal}
          validate={() => validateCategory(form)}
          onSave={() =>
            modal.item
              ? updateCategoria(modal.item.id, form)
              : addCategoria(form)
          }
        >
          <div className="form-grid">
            <Field label="Nombre">
              {input('nombre', 'text', {
                maxLength: 100,
                required: true,
              })}
            </Field>

            <Field label="Descripción">
              <textarea
                className="form-control"
                value={form.descripcion}
                maxLength={1000}
                onChange={(event) =>
                  change(
                    'descripcion',
                    event.target.value,
                  )
                }
              />
            </Field>

            <Field label="Estado">
              <select
                className="form-control"
                value={String(form.activo)}
                onChange={(event) =>
                  change(
                    'activo',
                    event.target.value === 'true',
                  )
                }
              >
                <option value="true">Activo</option>
                <option value="false">Inactivo</option>
              </select>
            </Field>
          </div>
        </InventoryModal>
      )}

      {modal?.type === 'product' && (
        <InventoryModal
          title={
            modal.item
              ? 'Editar artículo'
              : 'Registrar artículo'
          }
          onClose={closeModal}
          validate={() => validateProduct(form)}
          onSave={() =>
            modal.item
              ? updateProducto(modal.item.id, form)
              : addProducto(form)
          }
        >
          <div className="form-grid">
            <Field label="Tipo">
              <select
                className="form-control"
                value={form.tipo}
                disabled={Boolean(modal.item)}
                onChange={(event) =>
                  change('tipo', event.target.value)
                }
              >
                <option value="REPUESTO">
                  Repuesto
                </option>
                <option value="INSUMO">
                  Insumo
                </option>
                <option value="SERVICIO">
                  Servicio
                </option>
              </select>
            </Field>

            <Field label="Categoría">
              <select
                className="form-control"
                value={form.categoriaId}
                required
                onChange={(event) =>
                  change(
                    'categoriaId',
                    event.target.value,
                  )
                }
              >
                <option value="">
                  Seleccione categoría
                </option>

                {categories
                  .filter(
                    (item) =>
                      item.activo ||
                      item.id === form.categoriaId,
                  )
                  .map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                    >
                      {item.nombre}
                    </option>
                  ))}
              </select>
            </Field>

            <Field label="Código">
              {input('codigo', 'text', {
                required: true,
                maxLength: 100,
                disabled: Boolean(modal.item),
              })}
            </Field>

            <Field label="Nombre">
              {input('nombre', 'text', {
                maxLength: 200,
                required: true,
              })}
            </Field>

            <Field label="Unidad de medida">
              {input('unidadMedida', 'text', {
                maxLength: 30,
                required: true,
              })}
            </Field>

            <Field label="Marca">
              {input('marca', 'text', {
                maxLength: 100,
              })}
            </Field>

            {[
              ['costoCompra', 'Costo de compra'],
              ['precio', 'Precio de venta'],
              ['margenGanancia', 'Margen (%)'],
              ['impuesto', 'Impuesto (%)'],
              ['stockMinimo', 'Stock mínimo'],
            ].map(([name, label]) => (
              <Field key={name} label={label}>
                {input(name, 'number', {
                  min: '0',
                  step: '0.01',
                  required: true,
                  max:
                    name === 'impuesto'
                      ? '100'
                      : name === 'margenGanancia'
                        ? '999.99'
                        : '9999999999.99',
                })}
              </Field>
            ))}

            <Field label="Estado">
              <select
                className="form-control"
                value={String(form.activo)}
                onChange={(event) =>
                  change(
                    'activo',
                    event.target.value === 'true',
                  )
                }
              >
                <option value="true">Activo</option>
                <option value="false">Inactivo</option>
              </select>
            </Field>
          </div>

          <p style={{ fontSize: 12 }}>
            El stock inicial es cero.
            Registre una entrada después de crear
            el artículo.
          </p>
        </InventoryModal>
      )}

      {modal?.type === 'movement' && (
        <InventoryModal
          idempotent
          title={`${form.tipo} · ${modal.item.nombre}`}
          onClose={closeModal}
          validate={validateOperation}
          onSave={(operacionId) =>
            registrarMovimientoStock({
              ...form,
              operacionId,
            })
          }
          saveLabel="Registrar movimiento"
        >
          <div className="form-grid">
            <Field label="Cantidad">
              {input('cantidad', 'number', {
                min: '0.01',
                step: '0.01',
                required: true,
              })}
            </Field>

            <Field label="Referencia">
              {input('referencia', 'text', {
                maxLength: 100,
              })}
            </Field>

            <Field label="Observaciones">
              <textarea
                className="form-control"
                value={form.nota}
                maxLength={2000}
                onChange={(event) =>
                  change('nota', event.target.value)
                }
              />
            </Field>
          </div>
        </InventoryModal>
      )}

      {modal?.type === 'reservation' && (
        <InventoryModal
          idempotent
          title={`Reservar · ${modal.item.nombre}`}
          onClose={closeModal}
          validate={validateOperation}
          onSave={(operacionId) =>
            reservarStockManual({
              ...form,
              operacionId,
            })
          }
          saveLabel="Reservar stock"
        >
          <p>
            Disponible: {modal.item.stockDisponible}
          </p>

          <Field label="Cantidad">
            {input('cantidad', 'number', {
              min: '0.01',
              step: '0.01',
              required: true,
            })}
          </Field>

          <Field label="Orden de servicio (opcional)">
            <select
              className="form-control"
              value={form.odsId || ''}
              onChange={(event) =>
                change(
                  'odsId',
                  event.target.value || null,
                )
              }
            >
              <option value="">
                Reserva general
              </option>

              {ods
                .filter(
                  (order) =>
                    order.estado !== 'ENTREGADO',
                )
                .map((order) => (
                  <option
                    key={order.id}
                    value={order.id}
                  >
                    {order.codigo}
                  </option>
                ))}
            </select>
          </Field>

          <Field label="Observaciones">
            <textarea
              className="form-control"
              value={form.nota}
              maxLength={2000}
              onChange={(event) =>
                change('nota', event.target.value)
              }
            />
          </Field>
        </InventoryModal>
      )}

      {modal?.type === 'release' && (
        <InventoryModal
          idempotent
          title="Liberar reserva"
          onClose={closeModal}
          saveLabel="Confirmar liberación"
          validate={() => {
            const reservation = reservas.find((item) => item.id === modal.item.id);
            return reservation && canReleaseReservation(reservation)
              ? ''
              : 'Esta reserva ya no puede liberarse.';
          }}
          onSave={(operacionId) =>
            liberarReserva(
              modal.item.id,
              operacionId,
            )
          }
        >
          <p>
            Se liberarán las{' '}
            <strong>
              {modal.item.cantidadPendiente}
            </strong>
            {' '}unidades pendientes de la reserva.
          </p>

          <p>
            El stock físico no será modificado.
          </p>
        </InventoryModal>
      )}

      {modal?.type === 'delivery' && modal.item && (
        <PartDeliveryModal
          product={modal.item}
          reservation={modal.reservation}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
