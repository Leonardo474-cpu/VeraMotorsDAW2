import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookmarkCheck,
  Edit2,
  History,
  LockOpen,
  Package,
  Plus,
  Search,
  Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PRODUCT_CATEGORIES } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/modals/Modal';

const emptyProdForm = {
  codigo: '',
  nombre: '',
  categoria: PRODUCT_CATEGORIES[0],
  descripcion: '',
  precio: '',
  stockFisico: 0,
  stockMinimo: 3,
};

export function InventarioPage() {
  const {
    productos,
    reservas,
    movimientos,
    ods,
    cotizaciones,
    usuarios,
    addProducto,
    updateProducto,
    registrarEntradaStock,
    reservarStockManual,
    liberarReserva,
    entregarRepuesto,
  } = useApp();

  const [tab, setTab] = useState('productos');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('Todas');

  // Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProdId, setEditingProdId] = useState(null);
  const [prodForm, setProdForm] = useState(emptyProdForm);
  const [prodErrors, setProdErrors] = useState({});

  // Stock Entry modal
  const [entradaModalProd, setEntradaModalProd] = useState(null);
  const [entradaQty, setEntradaQty] = useState(5);
  const [entradaNota, setEntradaNota] = useState('');

  // Manual Reserve modal
  const [reservaModalProd, setReservaModalProd] = useState(null);
  const [reservaQty, setReservaQty] = useState(1);
  const [reservaOdsId, setReservaOdsId] = useState('');
  const [reservaNota, setReservaNota] = useState('');

  // Delivery to Technician modal
  const [entregaModal, setEntregaModal] = useState(null); // { reservaId?, productoId, maxQty, odsId, tecnicoId }
  const [entregaQty, setEntregaQty] = useState(1);
  const [entregaOdsId, setEntregaOdsId] = useState('');
  const [entregaTecId, setEntregaTecId] = useState('');
  const [entregaNota, setEntregaNota] = useState('');

  const tecnicos = useMemo(
    () => usuarios.filter((u) => u.activo && u.rol === 'TECNICO'),
    [usuarios]
  );

  const filteredProductos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return productos.filter((p) => {
      if (filterCat !== 'Todas' && p.categoria !== filterCat) return false;
      if (!q) return true;
      return (
        p.codigo.toLowerCase().includes(q) ||
        p.nombre.toLowerCase().includes(q) ||
        (p.descripcion || '').toLowerCase().includes(q)
      );
    });
  }, [productos, search, filterCat]);

  const openCreateProd = () => {
    setEditingProdId(null);
    setProdForm(emptyProdForm);
    setProdErrors({});
    setProdModalOpen(true);
  };

  const openEditProd = (prod) => {
    setEditingProdId(prod.id);
    setProdForm({
      codigo: prod.codigo,
      nombre: prod.nombre,
      categoria: prod.categoria,
      descripcion: prod.descripcion || '',
      precio: prod.precio,
      stockFisico: prod.stockFisico,
      stockMinimo: prod.stockMinimo,
    });
    setProdErrors({});
    setProdModalOpen(true);
  };

  const handleSaveProd = (e) => {
    e.preventDefault();
    const next = {};
    if (!prodForm.codigo.trim()) next.codigo = 'Ingrese el código.';
    if (!prodForm.nombre.trim()) next.nombre = 'Ingrese el nombre.';
    if (prodForm.precio === '' || Number(prodForm.precio) < 0) next.precio = 'Precio inválido.';
    if (prodForm.stockMinimo === '' || Number(prodForm.stockMinimo) < 0) {
      next.stockMinimo = 'Stock mínimo inválido.';
    }
    if (!editingProdId && (prodForm.stockFisico === '' || Number(prodForm.stockFisico) < 0)) {
      next.stockFisico = 'Stock inicial inválido.';
    }
    if (Object.keys(next).length > 0) {
      setProdErrors(next);
      return;
    }

    if (editingProdId) {
      const ok = updateProducto(editingProdId, prodForm);
      if (ok) setProdModalOpen(false);
    } else {
      const created = addProducto(prodForm);
      if (created) setProdModalOpen(false);
    }
  };

  const openEntregaFromReserva = (res) => {
    const pendiente = res.cantidadReservada - res.cantidadEntregada;
    const odsObj = ods.find((o) => o.id === res.odsId);
    setEntregaModal({ reservaId: res.id, productoId: res.productoId, maxQty: pendiente });
    setEntregaQty(pendiente);
    setEntregaOdsId(res.odsId || ods[0]?.id || '');
    setEntregaTecId(odsObj?.tecnicoId || tecnicos[0]?.id || '');
    setEntregaNota('');
  };

  const openDirectEntrega = (prod) => {
    const disponible = prod.stockFisico - prod.stockReservado;
    const firstOds = ods.find((o) => o.estado !== 'Archivado') || ods[0];
    setEntregaModal({ reservaId: null, productoId: prod.id, maxQty: disponible });
    setEntregaQty(Math.min(1, Math.max(0, disponible)));
    setEntregaOdsId(firstOds?.id || '');
    setEntregaTecId(firstOds?.tecnicoId || tecnicos[0]?.id || '');
    setEntregaNota('');
  };

  const movBadge = (tipo) => {
    switch (tipo) {
      case 'Entrada':
        return 'badge-green';
      case 'Reserva':
        return 'badge-orange';
      case 'Liberación':
        return 'badge-blue';
      case 'Salida':
        return 'badge-red';
      default:
        return 'badge-slate';
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Control de Inventario y Repuestos</h2>
          <p className="page-description">
            Stock disponible = Stock físico - Stock reservado • Reservas por cotización y entregas parciales/totales
          </p>
        </div>
        <div className="page-actions">
          <div className="tabs-bar">
            <button
              type="button"
              className={`tab-btn ${tab === 'productos' ? 'active' : ''}`}
              onClick={() => setTab('productos')}
            >
              <Package size={14} /> Productos ({productos.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'reservas' ? 'active' : ''}`}
              onClick={() => setTab('reservas')}
            >
              <BookmarkCheck size={14} /> Reservas ({reservas.filter((r) => r.estado === 'Activa').length})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'movimientos' ? 'active' : ''}`}
              onClick={() => setTab('movimientos')}
            >
              <History size={14} /> Movimientos ({movimientos.length})
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={openCreateProd}>
            <Plus size={16} /> Registrar Producto
          </button>
        </div>
      </div>

      {tab === 'productos' && (
        <div className="card">
          <div className="toolbar">
            <div className="toolbar-filters">
              <div className="search-input-wrap">
                <Search size={15} />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar por código o nombre de repuesto..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="form-control"
                style={{ width: 'auto', minWidth: 190 }}
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
              >
                <option value="Todas">Todas las categorías</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {filteredProductos.length} producto(s)
            </span>
          </div>

          {filteredProductos.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No se encontraron productos"
              description="Ajusta los filtros o registra un nuevo repuesto."
            />
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Código / Producto</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Físico</th>
                    <th>Reservado</th>
                    <th>Disponible</th>
                    <th>Mínimo</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProductos.map((p) => {
                    const disponible = p.stockFisico - p.stockReservado;
                    const isLow = disponible <= p.stockMinimo;
                    return (
                      <tr key={p.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--electric-600)' }}>
                            {p.codigo}
                          </div>
                          <div style={{ fontWeight: 600 }}>{p.nombre}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {p.descripcion}
                          </div>
                        </td>
                        <td>
                          <Badge variant="badge-slate">{p.categoria}</Badge>
                        </td>
                        <td>{formatCurrency(p.precio)}</td>
                        <td><strong>{p.stockFisico}</strong></td>
                        <td>
                          <Badge variant={p.stockReservado > 0 ? 'badge-orange' : 'badge-slate'}>
                            {p.stockReservado}
                          </Badge>
                        </td>
                        <td>
                          <Badge variant={isLow ? 'badge-red' : 'badge-green'}>
                            {disponible} {isLow ? '(Bajo)' : ''}
                          </Badge>
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{p.stockMinimo}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-btn success"
                              title="Registrar entrada de stock"
                              onClick={() => {
                                setEntradaModalProd(p);
                                setEntradaQty(5);
                                setEntradaNota('');
                              }}
                            >
                              <ArrowDownLeft size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Reservar stock manualmente"
                              disabled={disponible <= 0}
                              onClick={() => {
                                setReservaModalProd(p);
                                setReservaQty(1);
                                setReservaOdsId(ods[0]?.id || '');
                                setReservaNota('');
                              }}
                            >
                              <BookmarkCheck size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn primary"
                              title="Entregar repuesto directo a técnico"
                              disabled={disponible <= 0}
                              onClick={() => openDirectEntrega(p)}
                            >
                              <Truck size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Editar producto"
                              onClick={() => openEditProd(p)}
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
          )}
        </div>
      )}

      {tab === 'reservas' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Reservas de Repuestos</h3>
              <p className="card-subtitle">
                Entrega parcial o total al técnico, o liberación de unidades no utilizadas
              </p>
            </div>
          </div>
          {reservas.length === 0 ? (
            <EmptyState
              icon={BookmarkCheck}
              title="No hay reservas registradas"
              description="Las reservas se crean al aprobar cotizaciones o de manera manual."
            />
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Producto</th>
                    <th>ODS / Cotización</th>
                    <th>Reservado</th>
                    <th>Entregado</th>
                    <th>Pendiente</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {reservas.map((r) => {
                    const prod = productos.find((p) => p.id === r.productoId);
                    const odsObj = ods.find((o) => o.id === r.odsId);
                    const cotObj = cotizaciones.find((c) => c.id === r.cotizacionId);
                    const pendiente = Math.max(0, r.cantidadReservada - r.cantidadEntregada);
                    return (
                      <tr key={r.id}>
                        <td>{formatDate(r.fecha)}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{prod?.nombre || r.productoId}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {prod?.codigo}
                          </div>
                        </td>
                        <td>
                          <div><strong>{odsObj?.codigo || 'Reserva manual'}</strong></div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {cotObj ? cotObj.codigo : 'Sin cotización'}
                          </div>
                        </td>
                        <td>{r.cantidadReservada}</td>
                        <td>{r.cantidadEntregada}</td>
                        <td><strong>{pendiente}</strong></td>
                        <td>
                          <Badge
                            variant={
                              r.estado === 'Activa'
                                ? 'badge-orange'
                                : r.estado === 'Entregada'
                                  ? 'badge-green'
                                  : 'badge-slate'
                            }
                          >
                            {r.estado}
                          </Badge>
                        </td>
                        <td>
                          {r.estado === 'Activa' && pendiente > 0 && (
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => openEntregaFromReserva(r)}
                              >
                                <Truck size={13} /> Entregar
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                title="Liberar reserva pendiente"
                                onClick={() => liberarReserva(r.id)}
                              >
                                <LockOpen size={13} /> Liberar
                              </button>
                            </div>
                          )}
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

      {tab === 'movimientos' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Historial de Movimientos de Inventario</h3>
              <p className="card-subtitle">Trazabilidad completa de entradas, reservas, liberaciones y salidas a taller</p>
            </div>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>ODS</th>
                  <th>Técnico</th>
                  <th>Detalle / Nota</th>
                </tr>
              </thead>
              <tbody>
                {movimientos.map((m) => {
                  const prod = productos.find((p) => p.id === m.productoId);
                  const odsObj = ods.find((o) => o.id === m.odsId);
                  const tecObj = usuarios.find((u) => u.id === m.tecnicoId);
                  return (
                    <tr key={m.id}>
                      <td>{formatDate(m.fecha)}</td>
                      <td>
                        <Badge variant={movBadge(m.tipo)}>
                          {m.tipo === 'Entrada' ? <ArrowDownLeft size={11} /> : <ArrowUpRight size={11} />}
                          {m.tipo}
                        </Badge>
                      </td>
                      <td>
                        <strong>{prod?.codigo}</strong> — {prod?.nombre}
                      </td>
                      <td><strong>{m.cantidad}</strong></td>
                      <td>{odsObj?.codigo || '—'}</td>
                      <td>{tecObj?.nombre || '—'}</td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{m.nota}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Create / Edit Modal */}
      <Modal
        isOpen={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        title={editingProdId ? 'Editar Producto' : 'Registrar Nuevo Repuesto'}
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setProdModalOpen(false)}>
              Cancelar
            </button>
            <button type="submit" form="prod-form" className="btn btn-primary">
              {editingProdId ? 'Guardar cambios' : 'Registrar producto'}
            </button>
          </>
        }
      >
        <form id="prod-form" onSubmit={handleSaveProd} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">
                Código <span className="required">*</span>
              </label>
              <input
                type="text"
                className={`form-control ${prodErrors.codigo ? 'has-error' : ''}`}
                placeholder="REP-009"
                value={prodForm.codigo}
                onChange={(e) => setProdForm({ ...prodForm, codigo: e.target.value.toUpperCase() })}
              />
              {prodErrors.codigo && <span className="form-error">{prodErrors.codigo}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Categoría</label>
              <select
                className="form-control"
                value={prodForm.categoria}
                onChange={(e) => setProdForm({ ...prodForm, categoria: e.target.value })}
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group full">
              <label className="form-label">
                Nombre del repuesto <span className="required">*</span>
              </label>
              <input
                type="text"
                className={`form-control ${prodErrors.nombre ? 'has-error' : ''}`}
                value={prodForm.nombre}
                onChange={(e) => setProdForm({ ...prodForm, nombre: e.target.value })}
              />
              {prodErrors.nombre && <span className="form-error">{prodErrors.nombre}</span>}
            </div>

            <div className="form-group full">
              <label className="form-label">Descripción</label>
              <input
                type="text"
                className="form-control"
                value={prodForm.descripcion}
                onChange={(e) => setProdForm({ ...prodForm, descripcion: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Precio unitario (S/) <span className="required">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                className={`form-control ${prodErrors.precio ? 'has-error' : ''}`}
                value={prodForm.precio}
                onChange={(e) => setProdForm({ ...prodForm, precio: e.target.value })}
              />
              {prodErrors.precio && <span className="form-error">{prodErrors.precio}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Stock mínimo <span className="required">*</span>
              </label>
              <input
                type="number"
                className={`form-control ${prodErrors.stockMinimo ? 'has-error' : ''}`}
                value={prodForm.stockMinimo}
                onChange={(e) => setProdForm({ ...prodForm, stockMinimo: e.target.value })}
              />
              {prodErrors.stockMinimo && <span className="form-error">{prodErrors.stockMinimo}</span>}
            </div>

            {!editingProdId && (
              <div className="form-group full">
                <label className="form-label">
                  Stock físico inicial <span className="required">*</span>
                </label>
                <input
                  type="number"
                  className={`form-control ${prodErrors.stockFisico ? 'has-error' : ''}`}
                  value={prodForm.stockFisico}
                  onChange={(e) => setProdForm({ ...prodForm, stockFisico: e.target.value })}
                />
                {prodErrors.stockFisico && <span className="form-error">{prodErrors.stockFisico}</span>}
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Stock Entry Modal */}
      <Modal
        isOpen={Boolean(entradaModalProd)}
        onClose={() => setEntradaModalProd(null)}
        title={`Registrar Entrada — ${entradaModalProd?.codigo || ''}`}
        subtitle={entradaModalProd?.nombre}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setEntradaModalProd(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-success"
              onClick={() => {
                const ok = registrarEntradaStock({
                  productoId: entradaModalProd.id,
                  cantidad: entradaQty,
                  nota: entradaNota,
                });
                if (ok) setEntradaModalProd(null);
              }}
            >
              Confirmar entrada
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Cantidad que ingresa</label>
            <input
              type="number"
              min="1"
              className="form-control"
              value={entradaQty}
              onChange={(e) => setEntradaQty(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Nota / Referencia</label>
            <input
              type="text"
              className="form-control"
              placeholder="Ej. Reposición almacén central"
              value={entradaNota}
              onChange={(e) => setEntradaNota(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      {/* Manual Reservation Modal */}
      <Modal
        isOpen={Boolean(reservaModalProd)}
        onClose={() => setReservaModalProd(null)}
        title={`Reservar Stock — ${reservaModalProd?.codigo || ''}`}
        subtitle={
          reservaModalProd
            ? `${reservaModalProd.nombre} (Disponible: ${reservaModalProd.stockFisico - reservaModalProd.stockReservado})`
            : ''
        }
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setReservaModalProd(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const ok = reservarStockManual({
                  productoId: reservaModalProd.id,
                  cantidad: reservaQty,
                  odsId: reservaOdsId,
                  nota: reservaNota,
                });
                if (ok) setReservaModalProd(null);
              }}
            >
              Reservar unidades
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">ODS asociada</label>
            <select
              className="form-control"
              value={reservaOdsId}
              onChange={(e) => setReservaOdsId(e.target.value)}
            >
              <option value="">-- Reserva general sin ODS --</option>
              {ods.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.codigo} ({o.estado})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Cantidad a reservar</label>
            <input
              type="number"
              min="1"
              className="form-control"
              value={reservaQty}
              onChange={(e) => setReservaQty(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Nota</label>
            <input
              type="text"
              className="form-control"
              placeholder="Motivo de reserva..."
              value={reservaNota}
              onChange={(e) => setReservaNota(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      {/* Delivery to Technician Modal */}
      <Modal
        isOpen={Boolean(entregaModal)}
        onClose={() => setEntregaModal(null)}
        title="Entregar Repuesto al Técnico"
        subtitle={
          entregaModal
            ? `${productos.find((p) => p.id === entregaModal.productoId)?.nombre || ''} • Máximo permitido: ${entregaModal.maxQty}`
            : ''
        }
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setEntregaModal(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const ok = entregarRepuesto({
                  reservaId: entregaModal.reservaId,
                  productoId: entregaModal.productoId,
                  cantidad: entregaQty,
                  odsId: entregaOdsId,
                  tecnicoId: entregaTecId,
                  nota: entregaNota,
                });
                if (ok) setEntregaModal(null);
              }}
            >
              Registrar entrega
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="alert-banner info" style={{ fontSize: 12 }}>
            Si entregas una cantidad parcial, solo se descontará lo entregado del stock físico y el resto permanecerá reservado.
          </div>

          <div className="form-group">
            <label className="form-label">Orden de Servicio (ODS)</label>
            <select
              className="form-control"
              value={entregaOdsId}
              onChange={(e) => setEntregaOdsId(e.target.value)}
            >
              <option value="">-- Seleccione ODS --</option>
              {ods.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.codigo} — {o.estado}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Técnico que recibe</label>
            <select
              className="form-control"
              value={entregaTecId}
              onChange={(e) => setEntregaTecId(e.target.value)}
            >
              <option value="">-- Seleccione técnico --</option>
              {tecnicos.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Cantidad a entregar</label>
            <input
              type="number"
              min="1"
              max={entregaModal?.maxQty || 1}
              className="form-control"
              value={entregaQty}
              onChange={(e) => setEntregaQty(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Observación</label>
            <input
              type="text"
              className="form-control"
              placeholder="Entrega parcial / completa..."
              value={entregaNota}
              onChange={(e) => setEntregaNota(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
