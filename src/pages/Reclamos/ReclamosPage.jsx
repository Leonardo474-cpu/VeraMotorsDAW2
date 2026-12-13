import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, MessageSquareWarning, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RECLAMO_NEXT_STATE, RECLAMO_STATES, RECLAMO_STATE_BADGE } from '../../utils/constants';
import { formatDate, getClienteNombre } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export function ReclamosPage() {
  const { reclamos, clientes, ods, changeReclamoEstado } = useApp();

  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState('Todos');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reclamos.filter((r) => {
      if (filterEstado !== 'Todos' && r.estado !== filterEstado) return false;
      if (!q) return true;
      const cliente = clientes.find((c) => c.id === r.clienteId);
      const nombre = cliente ? getClienteNombre(cliente).toLowerCase() : '';
      return (
        r.codigo.toLowerCase().includes(q) ||
        r.asunto.toLowerCase().includes(q) ||
        nombre.includes(q)
      );
    });
  }, [reclamos, clientes, search, filterEstado]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Reclamos de Clientes</h2>
          <p className="page-description">
            Listado de reclamos enviados por los clientes desde la app móvil
          </p>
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
                placeholder="Buscar por código, asunto o cliente..."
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
              value={filterEstado}
              onChange={(e) => {
                setFilterEstado(e.target.value);
                setPage(1);
              }}
            >
              <option value="Todos">Todos los estados</option>
              {RECLAMO_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Total: <strong>{filtered.length}</strong> reclamo(s)
          </span>
        </div>

        {paginated.length === 0 ? (
          <EmptyState
            icon={MessageSquareWarning}
            title="No se encontraron reclamos"
            description="Prueba con otro término de búsqueda o cambia el filtro de estado."
          />
        ) : (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Cliente</th>
                    <th>Asunto</th>
                    <th>ODS</th>
                    <th>Fecha</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((r) => {
                    const cliente = clientes.find((c) => c.id === r.clienteId);
                    const orden = ods.find((o) => o.id === r.odsId);
                    return (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.codigo}</strong>
                        </td>
                        <td>{cliente ? getClienteNombre(cliente) : '—'}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{r.asunto}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {r.descripcion}
                          </div>
                        </td>
                        <td>{orden ? orden.codigo : '—'}</td>
                        <td>{formatDate(r.fecha)}</td>
                        <td>
                          <Badge variant={RECLAMO_STATE_BADGE[r.estado]}>{r.estado}</Badge>
                        </td>
                        <td>
                          {RECLAMO_NEXT_STATE[r.estado] ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => changeReclamoEstado(r.id, RECLAMO_NEXT_STATE[r.estado])}
                            >
                              <ArrowRight size={14} /> Pasar a {RECLAMO_NEXT_STATE[r.estado]}
                            </button>
                          ) : (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: 12.5,
                                color: 'var(--text-muted)',
                              }}
                            >
                              <CheckCircle2 size={14} /> Finalizado
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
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