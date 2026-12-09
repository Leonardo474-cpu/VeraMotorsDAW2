import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ODS_STATES, PRIORITY_BADGE } from '../../utils/constants';
import { formatDate, getClienteNombre } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import './KanbanPage.css';

const COLUMN_DOT_COLOR = {
  Recepción: '#64748b',
  Diagnóstico: '#3b82f6',
  Repuestos: '#f59e0b',
  Aprobación: '#ea580c',
  Reparación: '#1d4ed8',
  'Control de Calidad': '#0284c7',
  Entrega: '#16a34a',
  Archivado: '#94a3b8',
};

export function KanbanPage() {
  const {
    ods,
    clientes,
    vehiculos,
    usuarios,
    currentUser,
    changeOdsEstado,
  } = useApp();

  const [search, setSearch] = useState('');
  const [draggedOdsId, setDraggedOdsId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const visibleOds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ods.filter((o) => {
      if (currentUser?.rol === 'TECNICO' && o.tecnicoId !== currentUser.id) {
        return false;
      }
      if (!q) return true;
      const cli = clientes.find((c) => c.id === o.clienteId);
      const veh = vehiculos.find((v) => v.id === o.vehiculoId);
      return (
        o.codigo.toLowerCase().includes(q) ||
        getClienteNombre(cli).toLowerCase().includes(q) ||
        (veh?.placa || '').toLowerCase().includes(q)
      );
    });
  }, [ods, clientes, vehiculos, currentUser, search]);

  const handleDragStart = (e, odsId) => {
    setDraggedOdsId(odsId);
    e.dataTransfer.setData('text/plain', odsId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e, targetEstado) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedOdsId;
    if (id) {
      changeOdsEstado(id, targetEstado);
    }
    setDraggedOdsId(null);
    setDragOverCol(null);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Tablero Kanban de Taller</h2>
          <p className="page-description">
            Arrastra tarjetas entre etapas o usa los controles rápidos para actualizar el estado compartido de cada ODS
          </p>
        </div>

        <div className="search-input-wrap" style={{ minWidth: 260 }}>
          <Search size={15} />
          <input
            type="text"
            className="form-control"
            placeholder="Filtrar por código, placa o cliente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="kanban-board">
        {ODS_STATES.map((colEstado, colIdx) => {
          const colCards = visibleOds.filter((o) => o.estado === colEstado);
          return (
            <div
              key={colEstado}
              className={`kanban-column ${dragOverCol === colEstado ? 'drag-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== colEstado) setDragOverCol(colEstado);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => handleDrop(e, colEstado)}
            >
              <div className="kanban-col-header">
                <div className="kanban-col-title">
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: COLUMN_DOT_COLOR[colEstado],
                    }}
                  />
                  <span>{colEstado}</span>
                </div>
                <span className="kanban-col-count">{colCards.length}</span>
              </div>

              <div className="kanban-col-body">
                {colCards.length === 0 ? (
                  <div
                    style={{
                      padding: '22px 10px',
                      textAlign: 'center',
                      fontSize: 12,
                      color: 'var(--text-muted)',
                      border: '1px dashed var(--border-medium)',
                      borderRadius: 8,
                    }}
                  >
                    Sin órdenes en esta etapa
                  </div>
                ) : (
                  colCards.map((o) => {
                    const cli = clientes.find((c) => c.id === o.clienteId);
                    const veh = vehiculos.find((v) => v.id === o.vehiculoId);
                    const tec = usuarios.find((u) => u.id === o.tecnicoId);

                    return (
                      <div
                        key={o.id}
                        className="kanban-card"
                        draggable
                        onDragStart={(e) => handleDragStart(e, o.id)}
                        onDragEnd={() => {
                          setDraggedOdsId(null);
                          setDragOverCol(null);
                        }}
                      >
                        <div className="kanban-card-top">
                          <span className="kanban-card-code">{o.codigo}</span>
                          <Badge variant={PRIORITY_BADGE[o.prioridad]}>{o.prioridad}</Badge>
                        </div>

                        <div className="kanban-card-vehicle">
                          {veh?.placa} • {veh ? `${veh.marca} ${veh.modelo}` : ''}
                        </div>

                        <div className="kanban-card-meta">
                          <span>{getClienteNombre(cli)}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <Wrench size={12} color="#64748b" />
                            {tec?.nombre || 'Sin técnico'}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            Ingreso: {formatDate(o.fechaRecepcion)}
                          </span>
                        </div>

                        <div className="kanban-card-controls">
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 26, height: 26 }}
                            disabled={colIdx === 0}
                            title="Retroceder etapa"
                            onClick={() => changeOdsEstado(o.id, ODS_STATES[colIdx - 1])}
                          >
                            <ChevronLeft size={14} />
                          </button>

                          <select
                            className="form-control"
                            style={{
                              padding: '3px 6px',
                              fontSize: 11.5,
                              flex: 1,
                              minWidth: 0,
                            }}
                            value={o.estado}
                            onChange={(e) => changeOdsEstado(o.id, e.target.value)}
                          >
                            {ODS_STATES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 26, height: 26 }}
                            disabled={colIdx === ODS_STATES.length - 1}
                            title="Avanzar etapa"
                            onClick={() => changeOdsEstado(o.id, ODS_STATES[colIdx + 1])}
                          >
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
