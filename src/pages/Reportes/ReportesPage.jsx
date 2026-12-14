import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ClipboardList,
  Car,
  FileText,
  Package,
  Download,
  Search,
  RefreshCw,
} from 'lucide-react';

import {
  useApp,
} from '../../context/app-context';

import {
  obtenerReporteOperativo,
} from '../../services/reportes.service';

import {
  ORDER_STATES,
  ORDER_LABELS,
} from '../../utils/orderWorkflow';

import {
  getDefaultReportRange,
  validateReportRange,
  formatLimaDateTime,
} from '../../utils/reportDates';

import {
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

import {
  getOrderChartData,
  getDonutData,
} from '../../utils/reportMetrics';

import {
  getReportSections,
  exportReportCsv,
  exportOperationalReportPdf,
} from '../../utils/operationalReportExport';

import {
  StatCard,
} from '../../components/common/StatCard';

import {
  DataFeedback,
} from '../../components/common/DataFeedback';

import {
  VerticalBarChart,
  DonutChart,
} from '../../components/charts/Charts';

import {
  ReportDataTable,
} from '../../components/reports/ReportDataTable';

import '../Dashboard/DashboardPage.css';

const TABS = [
  ['productividad', 'Productividad'],
  ['consumo', 'Consumo de repuestos'],
  ['entregas', 'Entregas por técnico'],
  ['ordenes', 'Órdenes de servicio'],
  ['movimientos', 'Movimientos'],
];

export function ReportesPage() {
  const {
    clientes,
    vehiculos,
    usuarios,
    productos,
    currentUser,
    notify,
  } = useApp();

  const [filters, setFilters] = useState(
    getDefaultReportRange,
  );

  const [request, setRequest] = useState(
    () => ({
      ...filters,
      attempt: 0,
    }),
  );

  const [report, setReport] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [validationError, setValidationError] =
    useState('');

  const [tab, setTab] =
    useState('productividad');

  const [exporting, setExporting] =
    useState(false);

  const exportLock = useRef(false);

  const canView =
    currentUser?.rol === 'ADMINISTRADOR';

  useEffect(() => {
    if (!canView) return;

    let active = true;

    obtenerReporteOperativo({
      inicio: request.inicio,
      fin: request.fin,
      estado: request.estado,
    })
      .then((result) => {
        if (active) {
          setReport(result);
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
  }, [request, canView]);

  function change(name, value) {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));

    setValidationError('');
  }

  function consult(event) {
    event.preventDefault();

    const failure = validateReportRange(
      filters,
    );

    if (failure) {
      setValidationError(failure);
      return;
    }

    setValidationError('');
    setError('');
    setLoading(true);
    setReport(null);

    setRequest((previous) => ({
      ...filters,
      attempt: previous.attempt + 1,
    }));
  }

  function retry() {
    setError('');
    setLoading(true);

    setRequest((previous) => ({
      ...previous,
      attempt: previous.attempt + 1,
    }));
  }

  const references = {
    clientes,
    vehiculos,
    usuarios,
    productos,
  };

  const sections = report
    ? getReportSections(
        report,
        references,
      )
    : null;

  async function downloadPdf() {
    if (
      exportLock.current ||
      !report ||
      loading ||
      error
    ) {
      return;
    }

    exportLock.current = true;
    setExporting(true);

    try {
      await exportOperationalReportPdf(
        report,
        references,
      );

      notify(
        'Reporte PDF generado.',
        'success',
      );
    } catch {
      notify(
        'No se pudo generar el PDF.',
        'error',
      );
    } finally {
      exportLock.current = false;
      setExporting(false);
    }
  }

  function downloadCsv() {
    if (!report || loading || error) {
      return;
    }

    try {
      exportReportCsv(
        report,
        tab,
        references,
      );

      notify(
        'Reporte CSV generado.',
        'success',
      );
    } catch {
      notify(
        'No se pudo generar el CSV.',
        'error',
      );
    }
  }

  if (!canView) {
    return (
      <div className="page-container">
        <div
          className="card"
          style={{ padding: 24 }}
        >
          No tiene permiso para consultar
          los reportes operativos.
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            Reportes operativos
          </h2>

          <p className="page-description">
            Indicadores, productividad y consumo de inventario
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading}
            onClick={retry}
          >
            <RefreshCw size={15} />
            Actualizar
          </button>

          <button
            type="button"
            className="btn btn-primary"
            disabled={
              !report ||
              loading ||
              Boolean(error) ||
              exporting
            }
            onClick={downloadPdf}
          >
            <Download size={15} />

            {exporting
              ? 'Generando PDF...'
              : 'Exportar PDF'}
          </button>
        </div>
      </div>

      <div
        className="card"
        style={{
          padding: 18,
          marginBottom: 18,
        }}
      >
        <form onSubmit={consult}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">
                Fecha inicial
              </label>

              <input
                className="form-control"
                type="date"
                required
                value={filters.inicio}
                onChange={(event) =>
                  change(
                    'inicio',
                    event.target.value,
                  )
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Fecha final
              </label>

              <input
                className="form-control"
                type="date"
                required
                min={filters.inicio}
                value={filters.fin}
                onChange={(event) =>
                  change(
                    'fin',
                    event.target.value,
                  )
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Estado de órdenes
              </label>

              <select
                className="form-control"
                value={filters.estado}
                onChange={(event) =>
                  change(
                    'estado',
                    event.target.value,
                  )
                }
              >
                <option value="">
                  Todos los estados
                </option>

                {ORDER_STATES.map((state) => (
                  <option
                    key={state}
                    value={state}
                  >
                    {ORDER_LABELS[state]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {validationError && (
            <p
              className="form-error"
              role="alert"
            >
              {validationError}
            </p>
          )}

          <button
            className="btn btn-primary"
            type="submit"
            disabled={loading}
            style={{ marginTop: 12 }}
          >
            <Search size={15} />
            Consultar reporte
          </button>
        </form>

        <p
          style={{
            fontSize: 12,
            color: 'var(--text-muted)',
            marginTop: 12,
          }}
        >
          Período máximo de 366 días.
          El filtro de estado se aplica a las
          órdenes de servicio. Los movimientos
          se consultan por su propia fecha.
        </p>
      </div>

      <DataFeedback
        loading={loading}
        error={error}
        onRetry={retry}
      />

      {!loading && !error && report && (
        <>
          <div
            style={{
              marginBottom: 12,
              color: 'var(--text-muted)',
              fontSize: 12,
            }}
          >
            Período consultado:
            {' '}
            {formatDate(report.inicio)}
            {' al '}
            {formatDate(report.fin)}
            {' · Estado: '}
            {ORDER_LABELS[report.estado] || 'Todos'}
            {' · Generado: '}
            {formatLimaDateTime(
              report.generado_en,
            )}
          </div>

          <div className="kpi-grid">
            <StatCard
              label="Órdenes registradas"
              value={report.total_ordenes}
              sub="En el período consultado"
              icon={ClipboardList}
              iconBg="#eff6ff"
              iconColor="#2563eb"
            />

            <StatCard
              label="Vehículos atendidos"
              value={report.vehiculos_atendidos}
              sub="Vehículos distintos"
              icon={Car}
              iconBg="#f0fdf4"
              iconColor="#16a34a"
            />

            <StatCard
              label="Importe de presupuestos aprobados"
              value={report.total_presupuestos_aprobados == null
                ? '—'
                : formatCurrency(report.total_presupuestos_aprobados)}
              sub="En el período consultado"
              icon={FileText}
              iconBg="#fff7ed"
              iconColor="#ea580c"
            />

            <StatCard
              label="Movimientos de inventario"
              value={report.total_movimientos}
              sub="Registrados en el período"
              icon={Package}
              iconBg="#eff6ff"
              iconColor="#2563eb"
            />
          </div>

          <div
            className="dashboard-charts-grid"
            style={{ marginBottom: 18 }}
          >
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  Órdenes por estado
                </h3>
              </div>

              <div className="card-body">
                <VerticalBarChart
                  data={getOrderChartData(
                    report.ordenes_por_estado,
                  )}
                />
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  Distribución operativa
                </h3>
              </div>

              <div className="card-body">
                <DonutChart
                  segments={getDonutData(
                    report.ordenes_por_estado,
                  )}
                  centerLabel="ODS"
                />
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div className="tabs-bar">
              {TABS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={
                    `tab-btn ${tab === id ? 'active' : ''}`
                  }
                  onClick={() =>
                    setTab(id)
                  }
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              className="btn btn-secondary"
              type="button"
              onClick={downloadCsv}
            >
              <Download size={15} />
              Exportar sección CSV
            </button>
          </div>

          {tab === 'consumo' && (
            <p
              style={{
                fontSize: 12,
                color: 'var(--text-muted)',
                marginBottom: 12,
              }}
            >
              Las salidas corresponden al período
              seleccionado. El stock mostrado es
              el stock actual del inventario.
            </p>
          )}

          <ReportDataTable
            section={sections[tab]}
          />
        </>
      )}
    </div>
  );
}
