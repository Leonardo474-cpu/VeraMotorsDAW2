import {
  useEffect,
  useState,
} from 'react';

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
  RefreshCw,
} from 'lucide-react';

import { useApp } from '../../context/app-context';

import {
  ROLE_LABELS,
  ROLE_PERMISSIONS,
} from '../../utils/constants';

import {
  formatDate,
  getClienteNombre,
  getVehiculoLabel,
} from '../../utils/formatters';

import {
  formatLimaDateTime,
} from '../../utils/reportDates';

import {
  getOrderChartData,
  getDonutData,
  getMonthlyChartData,
} from '../../utils/reportMetrics';

import {
  obtenerDashboard,
} from '../../services/reportes.service';

import {
  mapOrden,
} from '../../services/ordenes.service';

import {
  Badge,
} from '../../components/common/Badge';

import {
  StatCard,
} from '../../components/common/StatCard';

import {
  DataFeedback,
} from '../../components/common/DataFeedback';

import {
  OrderStatusBadge,
} from '../../components/orders/OrderStatusBadge';

import {
  DonutChart,
  MonthlyAreaChart,
  VerticalBarChart,
} from '../../components/charts/Charts';

import './DashboardPage.css';

function EmptyMessage({ children }) {
  return (
    <div
      style={{
        padding: 14,
        color: 'var(--text-muted)',
        fontSize: 13,
      }}
    >
      {children}
    </div>
  );
}

export function DashboardPage() {
  const {
    clientes,
    vehiculos,
    citas,
    usuarios,
    currentUser,
    loadingData,
    dataErrors,
  } = useApp();

  const [dashboard, setDashboard] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [attempt, setAttempt] =
    useState(0);

  const userId = currentUser?.id;
  const allowed = ROLE_PERMISSIONS[currentUser?.rol] || [];
  const canView = allowed.includes('/');

  useEffect(() => {
    if (!userId || !canView) return;

    let active = true;

    obtenerDashboard()
      .then((result) => {
        if (active) {
          setDashboard(result);
        }
      })
      .catch((failure) => {
        if (active) {
          setError(failure.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [attempt, userId, canView]);

  function refresh() {
    setLoading(true);
    setError('');
    setAttempt((value) => value + 1);
  }

  const canAccess = (path) =>
    allowed.includes(path);

  const recentOrders = (
    dashboard?.ordenes_recientes || []
  ).map(mapOrden);

  const upcomingAppointments = citas
    .filter(
      (item) =>
        item.estado === 'Pendiente' &&
        item.fecha >= dashboard?.fecha,
    )
    .sort((a, b) =>
      `${a.fecha}${a.hora}`.localeCompare(
        `${b.fecha}${b.hora}`,
      ),
    )
    .slice(0, 5);

  const metrics = dashboard
    ? [
        {
          label: 'Total de clientes',
          value: dashboard.total_clientes,
          sub: 'Naturales y corporativos',
          icon: Users,
          iconBg: '#eff6ff',
          iconColor: '#2563eb',
        },

        {
          label: 'Vehículos registrados',
          value: dashboard.total_vehiculos,
          sub: 'Vehículos registrados en el sistema',
          icon: Car,
          iconBg: '#f0fdf4',
          iconColor: '#16a34a',
        },

        {
          label: 'Citas del día',
          value: dashboard.citas_hoy,
          sub: `Fecha: ${formatDate(dashboard.fecha)}`,
          icon: CalendarClock,
          iconBg: '#fff7ed',
          iconColor: '#ea580c',
        },

        {
          label:
            currentUser?.rol === 'TECNICO'
              ? 'Mis ODS activas'
              : 'ODS activas',

          value: dashboard.ordenes_activas,
          sub: 'Órdenes en curso',
          icon: ClipboardList,
          iconBg: '#eff6ff',
          iconColor: '#1d4ed8',
        },

        {
          label: 'Órdenes en reparación',
          value: dashboard.en_reparacion,
          sub: 'En bahía de trabajo',
          icon: Wrench,
          iconBg: '#e0e7ff',
          iconColor: '#1e3a8a',
        },

        {
          label: 'Artículos con stock bajo',
          value: dashboard.total_stock_bajo,
          sub: 'Disponible ≤ mínimo',
          icon: Package,

          iconBg:
            dashboard.total_stock_bajo > 0
              ? '#fef2f2'
              : '#f0fdf4',

          iconColor:
            dashboard.total_stock_bajo > 0
              ? '#dc2626'
              : '#16a34a',
        },
      ]
    : [];

  const orderMetrics = dashboard?.ordenes_por_estado;
  const monthlyMetrics = dashboard?.servicios_mensuales;
  const inventoryAlerts = dashboard?.alertas_inventario;

  const canViewAppointments =
    dashboard?.citas_hoy != null &&
    canAccess('/citas');

  const canViewInventory =
    canAccess('/inventario') && dashboard?.total_stock_bajo != null;

  function technicianName(order) {
    if (
      order.tecnicoId && order.tecnicoId === currentUser?.id
    ) {
      return currentUser.nombre;
    }

    const technician = usuarios.find(
      (item) =>
        item.id === order.tecnicoId,
    );

    return technician?.nombre ||
      (
        order.tecnicoId
          ? 'Técnico asignado'
          : 'Sin asignar'
      );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            Panel General del Taller
          </h2>

          <p className="page-description">
            Resumen operativo
            {' · Sesión: '}

            <strong>
              {currentUser?.nombre}
            </strong>

            {' ('}
            {ROLE_LABELS[currentUser?.rol]}
            {')'}
          </p>

          {dashboard && !loading && !error && (
            <small
              style={{
                color: 'var(--text-muted)',
              }}
            >
              Actualizado:
              {' '}
              {formatLimaDateTime(
                dashboard.generado_en,
              )}
            </small>
          )}
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading}
            onClick={refresh}
          >
            <RefreshCw size={15} />
            Actualizar
          </button>

          {canAccess('/kanban') && (
            <Link
              to="/kanban"
              className="btn btn-secondary"
            >
              Ver Tablero Kanban
            </Link>
          )}

          {canAccess('/ods') &&
            [
              'ADMINISTRADOR',
              'RECEPCIONISTA',
            ].includes(currentUser?.rol) && (
            <Link
              to="/ods"
              className="btn btn-primary"
            >
              + Recepcionar vehículo
            </Link>
          )}
        </div>
      </div>

      <DataFeedback
        loading={loading}
        error={error}
        onRetry={refresh}
      />

      {!loading && !error && dashboard && (
        <>
          <div className="kpi-grid">
            {metrics
              .filter(
                (item) => item.value != null,
              )
              .map((item) => (
                <StatCard
                  key={item.label}
                  {...item}
                />
              ))}
          </div>

          <div className="dashboard-charts-grid">
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">
                    ODS por estado
                  </h3>

                  <p className="card-subtitle">
                    Distribución actual en las 6 etapas del flujo
                  </p>
                </div>

                {canAccess('/kanban') && (
                  <Link
                    to="/kanban"
                    className="btn btn-ghost btn-sm"
                  >
                    Abrir Kanban
                    <ArrowRight size={14} />
                  </Link>
                )}
              </div>

              <div className="card-body">
                {orderMetrics == null ? (
                  <EmptyMessage>Indicador no disponible para este rol.</EmptyMessage>
                ) : (
                  <VerticalBarChart data={getOrderChartData(orderMetrics)} />
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">
                    Distribución de estados de las órdenes
                  </h3>

                  <p className="card-subtitle">
                    Agrupación operativa de ODS
                  </p>
                </div>
              </div>

              <div
                className="card-body"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  minHeight: 230,
                }}
              >
                {orderMetrics == null ? (
                  <EmptyMessage>Indicador no disponible para este rol.</EmptyMessage>
                ) : (
                  <DonutChart segments={getDonutData(orderMetrics)} centerLabel="ODS" />
                )}
              </div>
            </div>
          </div>

          <div className="dashboard-panels-grid">
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">
                    Servicios realizados por mes
                  </h3>

                  <p className="card-subtitle">
                    Servicios entregados en los últimos seis meses
                  </p>
                </div>
              </div>

              <div className="card-body">
                {monthlyMetrics == null ? (
                  <EmptyMessage>Indicador no disponible para este rol.</EmptyMessage>
                ) : monthlyMetrics.length === 0 ? (
                  <EmptyMessage>No hay servicios entregados en el período.</EmptyMessage>
                ) : (
                  <MonthlyAreaChart data={getMonthlyChartData(monthlyMetrics)} />
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">
                    Recepciones recientes
                  </h3>

                  <p className="card-subtitle">
                    Últimos ingresos registrados
                  </p>
                </div>
              </div>

              <div className="card-body">
                {recentOrders.length === 0 ? (
                  <EmptyMessage>
                    {dashboard.ordenes_recientes == null
                      ? 'Recepciones no disponibles para este rol.'
                      : 'No hay recepciones registradas.'}
                  </EmptyMessage>
                ) : (
                  recentOrders.map((order) => (
                    <div
                      key={order.id}
                      className="activity-item"
                    >
                      <span className="activity-dot" />

                      <div
                        style={{
                          flex: 1,
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 500,
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {order.codigo}
                          {' · '}
                          {order.motivoIngreso}
                        </div>

                        <div
                          style={{
                            fontSize: 11.5,
                            color: 'var(--text-muted)',
                            marginTop: 2,
                          }}
                        >
                          {formatLimaDateTime(
                            order.fechaRecepcion,
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="dashboard-panels-grid">
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">
                    Últimas órdenes de servicio
                  </h3>

                  <p className="card-subtitle">
                    Seguimiento de ingresos recientes
                  </p>
                </div>

                {canAccess('/ods') && (
                  <Link
                    to="/ods"
                    className="btn btn-ghost btn-sm"
                  >
                    Ver todas
                    <ArrowRight size={14} />
                  </Link>
                )}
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
                    {recentOrders.map((order) => {
                      const vehicle = vehiculos.find(
                        (item) =>
                          item.id === order.vehiculoId,
                      );

                      const client = clientes.find(
                        (item) =>
                          item.id === order.clienteId,
                      );

                      return (
                        <tr key={order.id}>
                          <td>
                            <strong>
                              {order.codigo}
                            </strong>

                            <div
                              style={{
                                fontSize: 11.5,
                                color: 'var(--text-muted)',
                              }}
                            >
                              {formatLimaDateTime(
                                order.fechaRecepcion,
                              )}
                            </div>
                          </td>

                          <td>
                            <strong>
                              {getVehiculoLabel(vehicle)}
                            </strong>

                            {client && (
                              <div>
                                {getClienteNombre(client)}
                              </div>
                            )}
                          </td>

                          <td>
                            {technicianName(order)}
                          </td>

                          <td>
                            <OrderStatusBadge
                              status={order.estado}
                            />
                          </td>
                        </tr>
                      );
                    })}

                    {recentOrders.length === 0 && (
                      <tr>
                        <td colSpan={4}>
                          {dashboard.ordenes_recientes == null
                            ? 'Órdenes recientes no disponibles para este rol.'
                            : 'No hay órdenes registradas.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              {canViewAppointments && (
                <div className="card">
                  <div className="card-header">
                    <div>
                      <h3 className="card-title">
                        Próximas citas
                      </h3>

                      <p className="card-subtitle">
                        Agenda pendiente del taller
                      </p>
                    </div>

                    <Link
                      to="/citas"
                      className="btn btn-ghost btn-sm"
                    >
                      Agenda
                      <ArrowRight size={14} />
                    </Link>
                  </div>

                  <div className="card-body">
                    {loadingData ? (
                      <EmptyMessage>
                        Cargando citas...
                      </EmptyMessage>
                    ) : dataErrors?.citas ? (
                      <p className="form-error">
                        {dataErrors.citas}
                      </p>
                    ) : upcomingAppointments.length === 0 ? (
                      <EmptyMessage>
                        No hay citas próximas programadas.
                      </EmptyMessage>
                    ) : (
                      upcomingAppointments.map((item) => {
                        const vehicle = vehiculos.find(
                          (value) =>
                            value.id === item.vehiculoId,
                        );

                        const client = clientes.find(
                          (value) =>
                            value.id === item.clienteId,
                        );

                        return (
                          <div
                            key={item.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              padding: '10px 0',
                              borderBottom:
                                '1px solid var(--border-light)',
                            }}
                          >
                            <div>
                              <strong>
                                {formatDate(item.fecha)}
                                {' · '}
                                {item.hora}
                              </strong>

                              <div>
                                {getVehiculoLabel(vehicle)}
                              </div>

                              <small>
                                {getClienteNombre(client)}
                              </small>
                            </div>

                            <Badge variant="badge-orange">
                              Pendiente
                            </Badge>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {canViewInventory && (
                <div className="card">
                  <div className="card-header">
                    <div>
                      <h3 className="card-title">
                        <AlertTriangle
                          size={16}
                          color="#dc2626"
                        />

                        <span>
                          Alertas de inventario
                        </span>
                      </h3>

                      <p className="card-subtitle">
                        {dashboard.total_stock_bajo}
                        {' artículos con stock bajo'}
                      </p>
                    </div>

                    {canAccess('/inventario') && (
                      <Link
                        to="/inventario"
                        className="btn btn-ghost btn-sm"
                      >
                        Almacén
                        <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>

                  <div className="card-body">
                    {inventoryAlerts == null ? (
                      <EmptyMessage>Alertas no disponibles para este rol.</EmptyMessage>
                    ) : inventoryAlerts.length === 0 ? (
                      <EmptyMessage>
                        No hay alertas de inventario.
                      </EmptyMessage>
                    ) : (
                      inventoryAlerts.map((item) => (
                        <div
                          key={item.item_id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            padding: '9px 0',
                            borderBottom:
                              '1px solid var(--border-light)',
                          }}
                        >
                          <div>
                            <strong>
                              {item.nombre}
                            </strong>

                            <div
                              style={{
                                fontSize: 11.5,
                                color: 'var(--text-muted)',
                              }}
                            >
                              {item.codigo}
                              {' · Físico: '}
                              {item.stock_actual == null ? '—' : Number(item.stock_actual)}
                              {' | Res.: '}
                              {item.stock_reservado == null ? '—' : Number(item.stock_reservado)}
                              {' | Mín.: '}
                              {item.stock_minimo == null ? '—' : Number(item.stock_minimo)}
                            </div>
                          </div>

                          <Badge variant="badge-red">
                            Disp:
                            {' '}
                            {item.stock_disponible == null ? '—' : Number(item.stock_disponible)}
                          </Badge>
                        </div>
                      ))
                    )}

                    {inventoryAlerts && dashboard.total_stock_bajo > inventoryAlerts.length && (
                      <small>
                        Se muestran las primeras
                        {' '}
                        {inventoryAlerts.length}
                        {' alertas.'}
                      </small>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
