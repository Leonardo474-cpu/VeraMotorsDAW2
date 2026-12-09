import { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Filter,
  Package,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ODS_STATE_BADGE, ODS_STATES } from '../../utils/constants';
import {
  addDaysISO,
  exportToCsv,
  formatCurrency,
  formatDate,
  getClienteNombre,
  getTodayISO,
} from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { StatCard } from '../../components/common/StatCard';
import { VerticalBarChart } from '../../components/charts/Charts';

export function ReportesPage() {
  const {
    ods,
    clientes,
    vehiculos,
    usuarios,
    cotizaciones,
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
      if (fechaInicio && o.fechaRecepcion < fechaInicio) return false;
      if (fechaFin && o.fechaRecepcion > fechaFin) return false;
      return true;
    });
  }, [ods, filterEstado, fechaInicio, fechaFin]);

  const filteredMovimientos = useMemo(() => {
    return movimientos.filter((m) => {
      if (fechaInicio && m.fecha < fechaInicio) return false;
      if (fechaFin && m.fecha > fechaFin) return false;
      return true;
    });
  }, [movimientos, fechaInicio, fechaFin]);

  const odsByEstado = useMemo(() => {
    return ODS_STATES.map((st) => ({
      label: st,
      shortLabel: st === 'Control de Calidad' ? 'Calidad' : st,
      value: filteredOds.filter((o) => o.estado === st).length,
      color: '#2563eb',
    }));
  }, [filteredOds]);

  const techProductivity = useMemo(() => {
    const techs = usuarios.filter((u) => u.rol === 'TECNICO');
    return techs.map((t) => {
      const assigned = filteredOds.filter((o) => o.tecnicoId === t.id);
      const completed = assigned.filter((o) =>
        ['Control de Calidad', 'Entrega', 'Archivado'].includes(o.estado)
      ).length;
      const inProgress = assigned.filter((o) =>
        ['Diagnóstico', 'Repuestos', 'Aprobación', 'Reparación'].includes(o.estado)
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

  const calcQuoteTotal = (cot) => {
    const subServ = (cot.servicios || []).reduce((s, i) => s + i.cantidad * i.precioUnitario, 0);
    const subRep = (cot.repuestos || []).reduce((s, i) => s + i.cantidad * i.precioUnitario, 0);
    const sub = subServ + subRep;
    const base = sub * (1 - (cot.descuentoPorcentaje || 0) / 100);
    return base * (1 + (cot.impuestoPorcentaje || 0) / 100);
  };

  const approvedRevenue = useMemo(() => {
    const odsIds = new Set(filteredOds.map((o) => o.id));
    return cotizaciones
      .filter((c) => c.estado === 'Aprobada' && odsIds.has(c.odsId))
      .reduce((sum, c) => sum + calcQuoteTotal(c), 0);
  }, [cotizaciones, filteredOds]);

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
        tec?.nombre || 'Sin asignar',
        o.estado,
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
              {ODS_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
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
          value={formatCurrency(approvedRevenue)}
          sub="Total cotizaciones aprobadas"
          icon={BarChart3}
          iconBg="#eff6ff"
          iconColor="#1d4ed8"
        />
        <StatCard
          label="Movimientos de almacén"
          value={filteredMovimientos.length}
          sub="Entradas, reservas y salidas"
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
                  <th>Rep. entregados</th>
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
                      <td>{formatDate(o.fechaRecepcion)}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{veh?.placa} — {veh?.marca} {veh?.modelo}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{getClienteNombre(cli)}</div>
                      </td>
                      <td>
                        <Badge variant={ODS_STATE_BADGE[o.estado]}>{o.estado}</Badge>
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
                    <td>{producto.stockFisico - producto.stockReservado}</td>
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
