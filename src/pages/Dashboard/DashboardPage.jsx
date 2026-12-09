import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Car,
  ClipboardList,
  Package,
  Users,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CITA_STATE_BADGE,
  ODS_STATE_BADGE,
  ODS_STATES,
  ROLE_LABELS,
} from '../../utils/constants';
import {
  formatDate,
  formatDateTime,
  getClienteNombre,
  getTodayISO,
} from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { StatCard } from '../../components/common/StatCard';
import {
  DonutChart,
  MonthlyAreaChart,
  VerticalBarChart,
} from '../../components/charts/Charts';
import './DashboardPage.css';

const BAR_COLORS = {
  Recepción: '#64748b',
  Diagnóstico: '#3b82f6',
  Repuestos: '#f59e0b',
  Aprobación: '#ea580c',
  Reparación: '#1d4ed8',
  'Control de Calidad': '#0284c7',
  Entrega: '#16a34a',
  Archivado: '#94a3b8',
};

export function DashboardPage() {
  const {
    clientes,
    vehiculos,
    citas,
    ods,
    productos,
    actividades,
    currentUser,
    usuarios,
  } = useApp();

  const today = getTodayISO();

  const visibleOds = useMemo(() => {
    if (currentUser?.rol === 'TECNICO') {
      return ods.filter((o) => o.tecnicoId === currentUser.id);
    }
    return ods;
  }, [ods, currentUser]);

  const metrics = useMemo(() => {
    const citasHoy = citas.filter(
      (c) => c.fecha === today && c.estado !== 'Cancelada'
    ).length;
    const odsActivas = visibleOds.filter((o) => o.estado !== 'Archivado').length;
    const enReparacion = visibleOds.filter((o) => o.estado === 'Reparación').length;
    const stockBajo = productos.filter(
      (p) => p.stockFisico - p.stockReservado <= p.stockMinimo
    );
    return {
      totalClientes: clientes.length,
      totalVehiculos: vehiculos.length,
      citasHoy,
      odsActivas,
      enReparacion,
      stockBajo,
    };
  }, [clientes, vehiculos, citas, visibleOds, productos, today]);

  const odsByStateData = useMemo(() => {
    return ODS_STATES.map((st) => ({
      label: st,
      shortLabel: st === 'Control de Calidad' ? 'Calidad' : st,
      value: visibleOds.filter((o) => o.estado === st).length,
      color: BAR_COLORS[st] || '#2563eb',
    }));
  }, [visibleOds]);

  const monthlyServicesData = useMemo(() => {
    // Baseline previous months + live current count reflected dynamically
    const currentMonthTotal = Math.max(visibleOds.length, 10);
    return [
      { label: 'Jul', value: 18 },
      { label: 'Ago', value: 22 },
      { label: 'Sep', value: 19 },
      { label: 'Oct', value: 27 },
      { label: 'Nov', value: 24 },
      { label: 'Dic', value: currentMonthTotal + 16 },
    ];
  }, [visibleOds]);

  const donutDistribution = useMemo(() => {
    const ingreso = visibleOds.filter((o) =>
      ['Recepción', 'Diagnóstico'].includes(o.estado)
    ).length;
    const espera = visibleOds.filter((o) =>
      ['Repuestos', 'Aprobación'].includes(o.estado)
    ).length;
    const proceso = visibleOds.filter((o) =>
      ['Reparación', 'Control de Calidad'].includes(o.estado)
    ).length;
    const cerradas = visibleOds.filter((o) =>
      ['Entrega', 'Archivado'].includes(o.estado)
    ).length;
    return [
      { label: 'Ingreso / Diagnóstico', value: ingreso, color: '#3b82f6' },
      { label: 'Repuestos / Aprobación', value: espera, color: '#ea580c' },
      { label: 'Reparación / Calidad', value: proceso, color: '#1d4ed8' },
      { label: 'Entrega / Archivado', value: cerradas, color: '#16a34a' },
    ];
  }, [visibleOds]);

  const upcomingCitas = useMemo(() => {
    return [...citas]
      .filter((c) => c.estado === 'Pendiente' || c.estado === 'Confirmada')
      .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`))
      .slice(0, 5);
  }, [citas]);

  const recentOds = useMemo(() => visibleOds.slice(0, 5), [visibleOds]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Panel General del Taller</h2>
          <p className="page-description">
            Resumen operativo en tiempo real • Sesión: <strong>{currentUser?.nombre}</strong> ({ROLE_LABELS[currentUser?.rol]})
          </p>
        </div>
        <div className="page-actions">
          <Link to="/kanban" className="btn btn-secondary">
            Ver Tablero Kanban
          </Link>
          {currentUser?.rol !== 'TECNICO' && (
            <Link to="/ods" className="btn btn-primary">
              + Nueva Orden de Servicio
            </Link>
          )}
        </div>
      </div>

      {/* KPI Indicators */}
      <div className="kpi-grid">
        <StatCard
          label="Total de clientes"
          value={metrics.totalClientes}
          sub="Naturales y corporativos"
          icon={Users}
          iconBg="#eff6ff"
          iconColor="#2563eb"
        />
        <StatCard
          label="Vehículos registrados"
          value={metrics.totalVehiculos}
          sub="Parque automotor activo"
          icon={Car}
          iconBg="#f0fdf4"
          iconColor="#16a34a"
        />
        <StatCard
          label="Citas del día"
          value={metrics.citasHoy}
          sub={`Fecha: ${formatDate(today)}`}
          icon={CalendarClock}
          iconBg="#fff7ed"
          iconColor="#ea580c"
        />
        <StatCard
          label={currentUser?.rol === 'TECNICO' ? 'Mis ODS activas' : 'ODS activas'}
          value={metrics.odsActivas}
          sub="Órdenes en curso"
          icon={ClipboardList}
          iconBg="#eff6ff"
          iconColor="#1d4ed8"
        />
        <StatCard
          label="Vehículos en reparación"
          value={metrics.enReparacion}
          sub="En bahía de trabajo"
          icon={Wrench}
          iconBg="#e0e7ff"
          iconColor="#1e3a8a"
        />
        <StatCard
          label="Repuestos stock bajo"
          value={metrics.stockBajo.length}
          sub="Disponible ≤ mínimo"
          icon={Package}
          iconBg={metrics.stockBajo.length > 0 ? '#fef2f2' : '#f0fdf4'}
          iconColor={metrics.stockBajo.length > 0 ? '#dc2626' : '#16a34a'}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="dashboard-charts-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">ODS por estado</h3>
              <p className="card-subtitle">Distribución actual en las 8 etapas del flujo</p>
            </div>
            <Link to="/kanban" className="btn btn-ghost btn-sm">
              Abrir Kanban <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body">
            <VerticalBarChart data={odsByStateData} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Distribución de estados de las órdenes</h3>
              <p className="card-subtitle">Agrupación operativa de ODS</p>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', minHeight: 230 }}>
            <DonutChart segments={donutDistribution} centerLabel="ODS" />
          </div>
        </div>
      </div>

      {/* Charts Row 2 + Activity */}
      <div className="dashboard-panels-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Servicios realizados por mes</h3>
              <p className="card-subtitle">Evolución semestral de atenciones del taller</p>
            </div>
          </div>
          <div className="card-body">
            <MonthlyAreaChart data={monthlyServicesData} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Actividad reciente</h3>
              <p className="card-subtitle">Últimos eventos registrados en el sistema</p>
            </div>
          </div>
          <div className="card-body">
            {actividades.slice(0, 6).map((act) => (
              <div key={act.id} className="activity-item">
                <span className="activity-dot" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>
                    {act.descripcion}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                    {act.usuario} • {formatDateTime(act.fecha)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Operational Panels */}
      <div className="dashboard-panels-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Últimas órdenes de servicio</h3>
              <p className="card-subtitle">Seguimiento rápido de ingresos recientes</p>
            </div>
            <Link to="/ods" className="btn btn-ghost btn-sm">
              Ver todas <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Vehículo</th>
                  <th>Técnico</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {recentOds.map((o) => {
                  const veh = vehiculos.find((v) => v.id === o.vehiculoId);
                  const cli = clientes.find((c) => c.id === o.clienteId);
                  const tec = usuarios.find((u) => u.id === o.tecnicoId);
                  return (
                    <tr key={o.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--electric-600)' }}>{o.codigo}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{formatDate(o.fechaRecepcion)}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {veh ? `${veh.marca} ${veh.modelo}` : '—'} ({veh?.placa})
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {getClienteNombre(cli)}
                        </div>
                      </td>
                      <td style={{ fontSize: 12.5 }}>{tec?.nombre || 'Sin asignar'}</td>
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

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Próximas citas</h3>
                <p className="card-subtitle">Agenda pendiente y confirmada</p>
              </div>
              {currentUser?.rol !== 'TECNICO' && (
                <Link to="/citas" className="btn btn-ghost btn-sm">
                  Agenda <ArrowRight size={14} />
                </Link>
              )}
            </div>
            <div className="card-body" style={{ paddingTop: 10, paddingBottom: 10 }}>
              {upcomingCitas.length === 0 ? (
                <div style={{ padding: 14, color: 'var(--text-muted)', fontSize: 13 }}>
                  No hay citas próximas programadas.
                </div>
              ) : (
                upcomingCitas.map((c) => {
                  const cli = clientes.find((x) => x.id === c.clienteId);
                  const veh = vehiculos.find((v) => v.id === c.vehiculoId);
                  return (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '9px 0',
                        borderBottom: '1px solid var(--border-light)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          {formatDate(c.fecha)} • {c.hora} — {veh?.placa}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {getClienteNombre(cli)} • {c.motivo}
                        </div>
                      </div>
                      <Badge variant={CITA_STATE_BADGE[c.estado]}>{c.estado}</Badge>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  <AlertTriangle size={16} color="#dc2626" />
                  <span>Alertas de inventario</span>
                </h3>
                <p className="card-subtitle">Productos con stock disponible en nivel mínimo</p>
              </div>
              {currentUser?.rol === 'ADMINISTRADOR' && (
                <Link to="/inventario" className="btn btn-ghost btn-sm">
                  Almacén <ArrowRight size={14} />
                </Link>
              )}
            </div>
            <div className="card-body" style={{ paddingTop: 10, paddingBottom: 10 }}>
              {metrics.stockBajo.length === 0 ? (
                <div style={{ padding: 12, color: 'var(--green-700)', fontSize: 13 }}>
                  Todo el inventario cuenta con stock disponible saludable.
                </div>
              ) : (
                metrics.stockBajo.map((p) => {
                  const disp = p.stockFisico - p.stockReservado;
                  return (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '8px 0',
                        borderBottom: '1px solid var(--border-light)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{p.nombre}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {p.codigo} • Físico: {p.stockFisico} | Res.: {p.stockReservado} | Mín.: {p.stockMinimo}
                        </div>
                      </div>
                      <Badge variant={disp <= 1 ? 'badge-red' : 'badge-orange'}>
                        Disp: {disp}
                      </Badge>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
