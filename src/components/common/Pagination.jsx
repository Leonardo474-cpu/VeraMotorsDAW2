import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({
  totalItems,
  pageSize = 8,
  currentPage,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="table-footer">
      <span>
        Mostrando {start}–{end} de {totalItems} registro{totalItems === 1 ? '' : 's'}
      </span>
      <div className="pagination">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          <ChevronLeft size={14} /> Anterior
        </button>
        <span style={{ padding: '0 6px', fontWeight: 600, color: 'var(--text-primary)' }}>
          {safePage} / {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          Siguiente <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
