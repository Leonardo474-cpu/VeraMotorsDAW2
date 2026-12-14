import { LoaderCircle } from 'lucide-react';

export function PageLoading() {
  return (
    <div className="page-container">
      <div
        className="card"
        role="status"
        aria-live="polite"
        style={{
          minHeight: 180,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          padding: 24,
          color: 'var(--text-muted)',
          fontSize: 14,
        }}
      >
        <LoaderCircle
          size={22}
          aria-hidden="true"
        />

        <span>
          Cargando módulo...
        </span>
      </div>
    </div>
  );
}
