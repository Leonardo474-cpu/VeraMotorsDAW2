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
  ROLE_LABELS,
  ROLE_PERMISSIONS,
} from '../../utils/constants';
import {
  formatDate,
  getClienteNombre,
  getTodayISO,
} from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { StatCard } from '../../components/common/StatCard';
import { canReceiveVehicle } from '../../utils/orderWorkflow';
import './DashboardPage.css';

const DASHBOARD_PENDING = 'Integración con el panel operativo pendiente.';

export function DashboardPage() {
  const {
    clientes,
    vehiculos,
    citas,
    productos,
    currentUser,
    dataErrors,
    loadingData,
  } = useApp();

  const today = getTodayISO();

  const allowed = ROLE_PERMISSIONS[currentUser?.rol] || [];
  const canSeeClients = allowed.includes('/clientes');
  const canSeeVehicles = allowed.includes('/vehiculos');
  const canSeeAppointments = allowed.includes('/citas');
  const canSeeInventory = allowed.includes('/inventario');

  const appointmentsToday = citas.filter((item) => item.fecha === today).length;
  const lowStock = productos.filter(
    (item) => item.activo && item.tipo !== 'SERVICIO' && item.stockDisponible <= item.stockMinimo,
  );

  function metricValue(collection, permitted, value) {
    if (!permitted || loadingData || dataErrors[collection]) return '—';
    return value;
  }

  const upcomingCitas = useMemo(() => {
    return [...citas]
      .filter((c) => c.fecha >= today && c.estado === 'Pendiente')
      .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`))
      .slice(0, 5);
  }, [citas, today]);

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
          {canReceiveVehicle(currentUser) && (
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
          value={metricValue('clientes', canSeeClients, clientes.length)}
          sub="Naturales y corporativos"
          icon={Users}
          iconBg="#eff6ff"
          iconColor="#2563eb"
        />
        <StatCard
          label="Vehículos registrados"
          value={metricValue('vehiculos', canSeeVehicles, vehiculos.length)}
          sub="Parque automotor activo"
          icon={Car}
          iconBg="#f0fdf4"
          iconColor="#16a34a"
        />
        <StatCard
          label="Citas del día"
          value={metricValue('citas', canSeeAppointments, appointmentsToday)}
          sub={`Fecha: ${formatDate(today)}`}
          icon={CalendarClock}
          iconBg="#fff7ed"
          iconColor="#ea580c"
        />
        <StatCard
          label={currentUser?.rol === 'TECNICO' ? 'Mis ODS activas' : 'ODS activas'}
          value="—"
          sub={DASHBOARD_PENDING}
          icon={ClipboardList}
          iconBg="#eff6ff"
          iconColor="#1d4ed8"
        />
        <StatCard
          label="Vehículos en reparación"
          value="—"
          sub={DASHBOARD_PENDING}
          icon={Wrench}
          iconBg="#e0e7ff"
          iconColor="#1e3a8a"
        />
        <StatCard
          label="Repuestos stock bajo"
          value={metricValue('productos', canSeeInventory, lowStock.length)}
          sub="Disponible ≤ mínimo"
          icon={Package}
          iconBg={lowStock.length > 0 ? '#fef2f2' : '#f0fdf4'}
          iconColor={lowStock.length > 0 ? '#dc2626' : '#16a34a'}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="dashboard-charts-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">ODS por estado</h3>
              <p className="card-subtitle">Resumen de órdenes por etapa</p>
            </div>
            <Link to="/kanban" className="btn btn-ghost btn-sm">
              Abrir Kanban <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body">
            <p className="card-subtitle">{DASHBOARD_PENDING}</p>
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
            <p className="card-subtitle">{DASHBOARD_PENDING}</p>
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
            <p className="card-subtitle">{DASHBOARD_PENDING}</p>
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
            <p className="card-subtitle">{DASHBOARD_PENDING}</p>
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
          <div className="card-body">
            <p className="card-subtitle">{DASHBOARD_PENDING}</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Próximas citas</h3>
                <p className="card-subtitle">Agenda pendiente y confirmada</p>
              </div>
              {canSeeAppointments && (
                <Link to="/citas" className="btn btn-ghost btn-sm">
                  Agenda <ArrowRight size={14} />
                </Link>
              )}
            </div>
            <div className="card-body" style={{ paddingTop: 10, paddingBottom: 10 }}>
              {!canSeeAppointments || loadingData || dataErrors.citas ? (
                <p className="card-subtitle">
                  {canSeeAppointments ? dataErrors.citas || 'Cargando citas…' : 'Agenda no disponible para este rol.'}
                </p>
              ) : upcomingCitas.length === 0 ? (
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
              {canSeeInventory && (
                <Link to="/inventario" className="btn btn-ghost btn-sm">
                  Almacén <ArrowRight size={14} />
                </Link>
              )}
            </div>
            <div className="card-body" style={{ paddingTop: 10, paddingBottom: 10 }}>
              {!canSeeInventory || loadingData || dataErrors.productos ? (
                <p className="card-subtitle">
                  {canSeeInventory ? dataErrors.productos || 'Cargando inventario…' : 'Inventario no disponible para este rol.'}
                </p>
              ) : lowStock.length === 0 ? (
                <div style={{ padding: 12, color: 'var(--green-700)', fontSize: 13 }}>
                  Todo el inventario cuenta con stock disponible saludable.
                </div>
              ) : (
                lowStock.map((p) => {
                  const disp = p.stockDisponible;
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
