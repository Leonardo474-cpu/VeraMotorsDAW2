import { useMemo, useState } from 'react';
import { MessageSquare, Search, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDate, getClienteNombre } from '../../utils/formatters';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

const STAR_COLOR = '#f59e0b';

function Stars({ value, size = 16 }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          color={n <= value ? STAR_COLOR : '#cbd5e1'}
          fill={n <= value ? STAR_COLOR : 'none'}
        />
      ))}
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, hint, bg, color }) {
  return (
    <div
      className="card"
      style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          background: bg,
          color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={22} />
      </div>
      <div>
        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{label}</div>
        <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.2 }}>{value}</div>
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{hint}</div>
      </div>
    </div>
  );
}

export function CalificacionesPage() {
  const { calificaciones, clientes, ods } = useApp();

  const [search, setSearch] = useState('');
  const [filterPuntos, setFilterPuntos] = useState('Todas');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const stats = useMemo(() => {
    const total = calificaciones.length;
    const suma = calificaciones.reduce((acc, c) => acc + c.puntuacion, 0);
    const promedio = total ? suma / total : 0;
    const satisfechos = calificaciones.filter((c) => c.puntuacion >= 4).length;
    const bajas = calificaciones.filter((c) => c.puntuacion <= 2).length;
    const distribucion = [5, 4, 3, 2, 1].map((n) => ({
      estrellas: n,
      cantidad: calificaciones.filter((c) => c.puntuacion === n).length,
    }));
    return {
      total,
      promedio,
      satisfechos,
      bajas,
      porcentajeSatisfechos: total ? Math.round((satisfechos / total) * 100) : 0,
      distribucion,
    };
  }, [calificaciones]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return calificaciones.filter((c) => {
      if (filterPuntos !== 'Todas' && c.puntuacion !== Number(filterPuntos)) return false;
      if (!q) return true;
      const cliente = clientes.find((cl) => cl.id === c.clienteId);
      const nombre = cliente ? getClienteNombre(cliente).toLowerCase() : '';
      return nombre.includes(q) || (c.comentario || '').toLowerCase().includes(q);
    });
  }, [calificaciones, clientes, search, filterPuntos]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Calificaciones de Clientes</h2>
          <p className="page-description">
            Opiniones y puntuaciones que los clientes dejan desde la app móvil
          </p>
        </div>
      </div>

      {/* Tarjetas resumen */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
          marginBottom: 16,
        }}
      >
        <SummaryCard
          icon={Star}
          label="Promedio general"
          value={stats.promedio.toFixed(1)}
          hint="sobre 5 estrellas"
          bg="#fef3c7"
          color="#d97706"
        />
        <SummaryCard
          icon={MessageSquare}
          label="Total de calificaciones"
          value={stats.total}
          hint="recibidas en total"
          bg="#eff6ff"
          color="#2563eb"
        />
        <SummaryCard
          icon={ThumbsUp}
          label="Clientes satisfechos"
          value={`${stats.porcentajeSatisfechos}%`}
          hint="calificaron 4 o 5 estrellas"
          bg="#dcfce7"
          color="#16a34a"
        />
        <SummaryCard
          icon={ThumbsDown}
          label="Calificaciones bajas"
          value={stats.bajas}
          hint="1 o 2 estrellas"
          bg="#fee2e2"
          color="#dc2626"
        />
      </div>

      {/* Distribución por estrellas */}
      <div className="card" style={{ padding: 18, marginBottom: 16 }}>
        <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>
          Distribución por estrellas
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {stats.distribucion.map((d) => {
            const pct = stats.total ? (d.cantidad / stats.total) * 100 : 0;
            return (
              <div key={d.estrellas} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 44, fontSize: 13, fontWeight: 600 }}>
                  {d.estrellas} ★
                </span>
                <div
                  style={{
                    flex: 1,
                    height: 10,
                    borderRadius: 999,
                    background: '#e2e8f0',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: STAR_COLOR,
                    }}
                  />
                </div>
                <span style={{ width: 28, fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {d.cantidad}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Listado */}
      <div className="card">
        <div className="toolbar">
          <div className="toolbar-filters">
            <div className="search-input-wrap">
              <Search size={15} />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por cliente o comentario..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 190 }}
              value={filterPuntos}
              onChange={(e) => {
                setFilterPuntos(e.target.value);
                setPage(1);
              }}
            >
              <option value="Todas">Todas las puntuaciones</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} estrella{n === 1 ? '' : 's'}
                </option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Total: <strong>{filtered.length}</strong> calificación(es)
          </span>
        </div>

        {paginated.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No se encontraron calificaciones"
            description="Prueba con otro término de búsqueda o cambia el filtro."
          />
        ) : (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: 14,
                padding: 16,
              }}
            >
              {paginated.map((c) => {
                const cliente = clientes.find((cl) => cl.id === c.clienteId);
                const orden = ods.find((o) => o.id === c.odsId);
                const nombre = cliente ? getClienteNombre(cliente) : 'Cliente';
                return (
                  <div
                    key={c.id}
                    style={{
                      border: '1px solid var(--border-light)',
                      borderRadius: 12,
                      padding: 16,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: '50%',
                          background: '#eff6ff',
                          color: '#2563eb',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {nombre.charAt(0).toUpperCase()}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600 }}>{nombre}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {orden ? orden.codigo : 'Sin ODS'} • {formatDate(c.fecha)}
                        </div>
                      </div>
                      <strong style={{ fontSize: 18 }}>{c.puntuacion}.0</strong>
                    </div>

                    <Stars value={c.puntuacion} />

                    <p
                      style={{
                        fontSize: 13.5,
                        color: 'var(--text-secondary)',
                        margin: 0,
                        fontStyle: 'italic',
                      }}
                    >
                      “{c.comentario || 'Sin comentario'}”
                    </p>
                  </div>
                );
              })}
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
    </div>
  );
}