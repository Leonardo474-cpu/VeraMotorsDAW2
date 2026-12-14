import { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Filter,
  Package,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ORDER_LABELS, ORDER_STATES } from '../../utils/orderWorkflow';
import {
  addDaysISO,
  exportToCsv,
  formatDate,
  getClienteNombre,
  getTodayISO,
} from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { OrderStatusBadge } from '../../components/orders/OrderStatusBadge';
import { StatCard } from '../../components/common/StatCard';
import { VerticalBarChart } from '../../components/charts/Charts';

const limaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Lima' });

function dateForFilter(value) {
  if (!value) return '';
  if (value.length === 10) return value;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : limaDate.format(date);
}

export function ReportesPage() {
  const {
    ods,
    clientes,
    vehiculos,
    usuarios,
    productos,
    movimientos,
    notify,
  } = useApp();

  const today = getTodayISO();
  const [fechaInicio, setFechaInicio] = useState(addDaysISO(today, -30));
  const [fechaFin, setFechaFin] = useState(today);
  const [filterEstado, setFilterEstado] = useState('Todos');

  const filteredOds = useMemo(() => {
    return ods.filter((o) => {
      if (filterEstado !== 'Todos' && o.estado !== filterEstado) return false;
      const date = dateForFilter(o.fechaRecepcion);
      if (fechaInicio && date < fechaInicio) return false;
      if (fechaFin && date > fechaFin) return false;
      return true;
    });
  }, [ods, filterEstado, fechaInicio, fechaFin]);

  const filteredMovimientos = useMemo(() => {
    return movimientos.filter((m) => {
      const date = dateForFilter(m.fecha);
      if (fechaInicio && date < fechaInicio) return false;
      if (fechaFin && date > fechaFin) return false;
      return true;
    });
  }, [movimientos, fechaInicio, fechaFin]);

  const odsByEstado = useMemo(() => {
    return ORDER_STATES.map((st) => ({
      label: ORDER_LABELS[st],
      shortLabel: st === 'CONTROL_CALIDAD' ? 'Calidad' : ORDER_LABELS[st],
      value: filteredOds.filter((o) => o.estado === st).length,
      color: '#2563eb',
    }));
  }, [filteredOds]);

  const techProductivity = useMemo(() => {
    const techs = usuarios.filter((u) => u.rol === 'TECNICO');
    return techs.map((t) => {
      const assigned = filteredOds.filter((o) => o.tecnicoId === t.id);
      const completed = assigned.filter((o) =>
        ['CONTROL_CALIDAD', 'ENTREGADO'].includes(o.estado)
      ).length;
      const inProgress = assigned.filter((o) =>
        ['DIAGNOSTICO', 'PRESUPUESTO', 'EN_REPARACION'].includes(o.estado)
      ).length;
      const partsUsed = filteredMovimientos
        .filter((m) => m.tipo === 'Salida' && m.tecnicoId === t.id)
        .reduce((acc, m) => acc + Number(m.cantidad || 0), 0);
      return {
        tecnico: t,
        total: assigned.length,
        completed,
        inProgress,
        partsUsed,
      };
    });
  }, [usuarios, filteredOds, filteredMovimientos]);

  const partsUsage = useMemo(() => {
    const map = {};
    filteredMovimientos
      .filter((m) => m.tipo === 'Salida')
      .forEach((m) => {
        map[m.productoId] = (map[m.productoId] || 0) + Number(m.cantidad || 0);
      });
    return productos
      .map((p) => ({
        producto: p,
        salidas: map[p.id] || 0,
      }))
      .sort((a, b) => b.salidas - a.salidas);
  }, [productos, filteredMovimientos]);

  const uniqueVehiclesCount = useMemo(
    () => new Set(filteredOds.map((o) => o.vehiculoId)).size,
    [filteredOds]
  );

  const handleExportOdsCsv = () => {
    const headers = [
      'Codigo ODS',
      'Fecha Recepcion',
      'Cliente',
      'Placa',
      'Vehiculo',
      'Tecnico',
      'Estado',
      'Motivo',
    ];
    const rows = filteredOds.map((o) => {
      const cli = clientes.find((c) => c.id === o.clienteId);
      const veh = vehiculos.find((v) => v.id === o.vehiculoId);
      const tec = usuarios.find((u) => u.id === o.tecnicoId);
      return [
        o.codigo,
        o.fechaRecepcion,
        getClienteNombre(cli),
        veh?.placa || '',
        veh ? `${veh.marca} ${veh.modelo}` : '',
        tec?.nombre || (o.tecnicoId ? '' : 'Sin asignar'),
        ORDER_LABELS[o.estado] || o.estado,
        o.motivoIngreso,
      ];
    });
    exportToCsv(`veramotors_reporte_ods_${today}.csv`, headers, rows);
    notify('Reporte CSV de ODS exportado.');
  };

  const handleExportMovCsv = () => {
    const headers = ['Fecha', 'Tipo', 'Codigo Producto', 'Producto', 'Cantidad', 'ODS', 'Nota'];
    const rows = filteredMovimientos.map((m) => {
      const prod = productos.find((p) => p.id === m.productoId);
      const odsObj = ods.find((o) => o.id === m.odsId);
      return [
        m.fecha,
        m.tipo,
        prod?.codigo || '',
        prod?.nombre || '',
        m.cantidad,
        odsObj?.codigo || '',
        m.nota,
      ];
    });
    exportToCsv(`veramotors_movimientos_${today}.csv`, headers, rows);
    notify('Reporte CSV de movimientos exportado.');
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Reportes Operativos</h2>
          <p className="page-description">
            Indicadores calculados en tiempo real sobre órdenes, técnicos e inventario
          </p>
          <p className="card-subtitle">Integración con el reporte operativo pendiente.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExportMovCsv}>
            <Download size={15} /> Exportar Movimientos CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExportOdsCsv}>
            <Download size={15} /> Exportar ODS CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body" style={{ display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontWeight: 600, paddingBottom: 8 }}>
            <Filter size={16} /> Filtros:
          </div>
          <div className="form-group">
            <label className="form-label">Fecha desde</label>
            <input
              type="date"
              className="form-control"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Fecha hasta</label>
            <input
              type="date"
              className="form-control"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Estado ODS</label>
            <select
              className="form-control"
              value={filterEstado}
              onChange={(e) => setFilterEstado(e.target.value)}
            >
              <option value="Todos">Todos los estados</option>
              {ORDER_STATES.map((st) => (
                <option key={st} value={st}>
                  {ORDER_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setFechaInicio(addDaysISO(today, -30));
              setFechaFin(today);
              setFilterEstado('Todos');
            }}
          >
            Restablecer
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard
          label="ODS en el período"
          value={filteredOds.length}
          sub="Según filtros activos"
          icon={BarChart3}
        />
        <StatCard
          label="Vehículos atendidos"
          value={uniqueVehiclesCount}
          sub="Unidades distintas"
          icon={Wrench}
          iconBg="#f0fdf4"
          iconColor="#16a34a"
        />
        <StatCard
          label="Presupuestos aprobados"
          value="—"
          sub="Presupuestos pendientes de integración"
          icon={BarChart3}
          iconBg="#eff6ff"
          iconColor="#1d4ed8"
        />
        <StatCard
          label="Movimientos de almacén"
          value={filteredMovimientos.length}
          sub="Movimientos físicos registrados"
          icon={Package}
          iconBg="#fff7ed"
          iconColor="#ea580c"
        />
      </div>

      {/* ODS by State Chart + Tech Productivity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Cantidad de ODS por Estado</h3>
          </div>
          <div className="card-body">
            <VerticalBarChart data={odsByEstado} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Productividad Básica de Técnicos</h3>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Técnico</th>
                  <th>Asignadas</th>
                  <th>En curso</th>
                  <th>Finalizadas / Calidad</th>
                  <th>Unidades de salida asignadas</th>
                </tr>
              </thead>
              <tbody>
                {techProductivity.map((row) => (
                  <tr key={row.tecnico.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{row.tecnico.nombre}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {row.tecnico.especialidad}
                      </div>
                    </td>
                    <td><strong>{row.total}</strong></td>
                    <td><Badge variant="badge-orange">{row.inProgress}</Badge></td>
                    <td><Badge variant="badge-green">{row.completed}</Badge></td>
                    <td>{row.partsUsed} unid.</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Services & Parts Used */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Detalle de Servicios y Vehículos Atendidos</h3>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ODS</th>
                  <th>Fecha</th>
                  <th>Vehículo / Cliente</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {filteredOds.map((o) => {
                  const veh = vehiculos.find((v) => v.id === o.vehiculoId);
                  const cli = clientes.find((c) => c.id === o.clienteId);
                  return (
                    <tr key={o.id}>
                      <td><strong>{o.codigo}</strong></td>
                      <td>{formatDate(dateForFilter(o.fechaRecepcion))}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{veh?.placa} — {veh?.marca} {veh?.modelo}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{getClienteNombre(cli)}</div>
                      </td>
                      <td>
                        <OrderStatusBadge status={o.estado} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Repuestos Utilizados y Stock Actual</h3>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Repuesto</th>
                  <th>Entregados (Salidas)</th>
                  <th>Reservados</th>
                  <th>Disponible</th>
                </tr>
              </thead>
              <tbody>
                {partsUsage.map(({ producto, salidas }) => (
                  <tr key={producto.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{producto.nombre}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{producto.codigo}</div>
                    </td>
                    <td><strong>{salidas}</strong> unid.</td>
                    <td>{producto.stockReservado}</td>
                    <td>{producto.stockDisponible}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
