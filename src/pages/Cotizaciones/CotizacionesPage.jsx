import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit2,
  Eye,
  FileDown,
  FileSpreadsheet,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { COTIZACION_STATE_BADGE, COTIZACION_STATES } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/modals/Modal';

export function CotizacionesPage() {
  const { cotizaciones } = useApp();

  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState('Todos');

  const [detailCotId, setDetailCotId] = useState(null);

  const calcTotals = (cot) => {
    const subServ = (cot.servicios || []).reduce(
      (s, i) => s + Number(i.cantidad || 0) * Number(i.precioUnitario || 0),
      0
    );
    const subRep = (cot.repuestos || []).reduce(
      (s, i) => s + Number(i.cantidad || 0) * Number(i.precioUnitario || 0),
      0
    );
    const subtotal = subServ + subRep;
    const descuento = subtotal * (Number(cot.descuentoPorcentaje || 0) / 100);
    const base = Math.max(0, subtotal - descuento);
    const impuesto = base * (Number(cot.impuestoPorcentaje || 0) / 100);
    const total = base + impuesto;
    return { subServ, subRep, subtotal, descuento, base, impuesto, total };
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cotizaciones.filter((c) => {
      if (filterEstado !== 'Todos' && c.estado !== filterEstado) return false;
      if (!q) return true;
      return c.codigo.toLowerCase().includes(q) || (c.odsId || '').toLowerCase().includes(q);
    });
  }, [cotizaciones, search, filterEstado]);

  const detailCot = useMemo(
    () => cotizaciones.find((c) => c.id === detailCotId) || null,
    [cotizaciones, detailCotId]
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Cotizaciones y Presupuestos</h2>
          <p className="page-description">
            Cotizaciones de demostración. La integración de presupuestos está pendiente.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" disabled>
            <Plus size={16} /> Nueva Cotización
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
                placeholder="Buscar por código o referencia de ODS..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 200 }}
              value={filterEstado}
              onChange={(e) => setFilterEstado(e.target.value)}
            >
              <option value="Todos">Todos los estados</option>
              {COTIZACION_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {filtered.length} cotización(es)
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={FileSpreadsheet}
            title="No se encontraron cotizaciones"
            description="Crea una nueva cotización vinculada a una Orden de Servicio."
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cotización</th>
                  <th>ODS / Vehículo</th>
                  <th>Cliente</th>
                  <th>Detalle</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const totals = calcTotals(c);

                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--electric-600)' }}>
                          {c.codigo}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {formatDate(c.fecha)}
                        </div>
                      </td>
                      <td>{c.odsId || '—'}</td>
                      <td>—</td>
                      <td style={{ fontSize: 12.5 }}>
                        {(c.servicios || []).length} servicio(s) / {(c.repuestos || []).length} repuesto(s)
                      </td>
                      <td>
                        <strong>{formatCurrency(totals.total)}</strong>
                      </td>
                      <td>
                        <Badge variant={COTIZACION_STATE_BADGE[c.estado]}>{c.estado}</Badge>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-btn primary"
                            title="Ver detalle"
                            onClick={() => setDetailCotId(c.id)}
                          >
                            <Eye size={16} />
                          </button>
                          {(c.estado === 'Borrador' || c.estado === 'Pendiente de aprobación') && (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Editar cotización"
                              disabled
                            >
                              <Edit2 size={15} />
                            </button>
                          )}
                          {(c.estado === 'Borrador' || c.estado === 'Pendiente de aprobación') && (
                            <button
                              type="button"
                              className="icon-btn success"
                              title="Aprobación pendiente de integración"
                              disabled
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          )}
                          {c.estado !== 'Rechazada' && (
                            <button
                              type="button"
                              className="icon-btn danger"
                              title="Rechazo y anulación pendientes de integración"
                              disabled
                            >
                              <XCircle size={15} />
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

      {/* Detalle de solo lectura */}
      <Modal
        isOpen={Boolean(detailCot)}
        onClose={() => setDetailCotId(null)}
        title={detailCot ? `Detalle de Cotización ${detailCot.codigo}` : ''}
        subtitle={detailCot ? `Fecha: ${formatDate(detailCot.fecha)}` : ''}
        size="lg"
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {detailCot && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled
                >
                  <FileDown size={15} /> Descargar PDF
                </button>
              )}
              {detailCot &&
                (detailCot.estado === 'Borrador' ||
                  detailCot.estado === 'Pendiente de aprobación') && (
                  <button
                    type="button"
                    className="btn btn-success"
                    disabled
                  >
                    <CheckCircle2 size={15} /> Aprobar cotización
                  </button>
                )}
              {detailCot && detailCot.estado !== 'Rechazada' && (
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled
                >
                  <XCircle size={15} /> {detailCot.estado === 'Aprobada' ? 'Anular y Liberar Reserva' : 'Rechazar cotización'}
                </button>
              )}
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => setDetailCotId(null)}>
              Cerrar
            </button>
          </div>
        }
      >
        {detailCot && (() => {
          const totals = calcTotals(detailCot);

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="alert-banner info">
                <div>
                  Este presupuesto de demostración está disponible para consulta.
                </div>
              </div>

              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-item-label">Orden de Servicio</div>
                  <div className="detail-item-value">
                    {detailCot.odsId || '—'}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-item-label">Estado</div>
                  <div className="detail-item-value" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Badge variant={COTIZACION_STATE_BADGE[detailCot.estado]}>
                      {detailCot.estado}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="table-responsive" style={{ border: '1px solid var(--border-light)', borderRadius: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tipo</th>
                      <th>Descripción</th>
                      <th>Cant.</th>
                      <th>P. Unitario</th>
                      <th>Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detailCot.servicios || []).map((s) => (
                      <tr key={s.id}>
                        <td><Badge variant="badge-blue">Servicio</Badge></td>
                        <td>{s.descripcion}</td>
                        <td>{s.cantidad}</td>
                        <td>{formatCurrency(s.precioUnitario)}</td>
                        <td><strong>{formatCurrency(s.cantidad * s.precioUnitario)}</strong></td>
                      </tr>
                    ))}
                    {(detailCot.repuestos || []).map((r) => {
                      return (
                        <tr key={r.id}>
                          <td><Badge variant="badge-orange">Repuesto</Badge></td>
                          <td>{r.productoId || '—'}</td>
                          <td>{r.cantidad}</td>
                          <td>{formatCurrency(r.precioUnitario)}</td>
                          <td><strong>{formatCurrency(r.cantidad * r.precioUnitario)}</strong></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', maxWidth: 380 }}>
                  <strong>Observaciones:</strong> {detailCot.observaciones || 'Ninguna'}
                </div>
                <div style={{ width: 260, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Subtotal:</span>
                    <span>{formatCurrency(totals.subtotal)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Descuento ({detailCot.descuentoPorcentaje}%):</span>
                    <span>- {formatCurrency(totals.descuento)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Impuesto ({detailCot.impuestoPorcentaje}%):</span>
                    <span>{formatCurrency(totals.impuesto)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 15.5, borderTop: '1px solid var(--border-medium)', paddingTop: 6 }}>
                    <span>Total:</span>
                    <span style={{ color: 'var(--electric-600)' }}>{formatCurrency(totals.total)}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
