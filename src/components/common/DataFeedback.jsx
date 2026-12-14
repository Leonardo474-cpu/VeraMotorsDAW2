import { AlertCircle, RefreshCw } from 'lucide-react';

export function DataFeedback({
  loading,
  error,
  onRetry,
}) {
  if (loading) {
    return (
      <div
        className="card"
        style={{
          padding: 24,
          marginBottom: 16,
          textAlign: 'center',
          color: 'var(--text-secondary)',
        }}
      >
        Cargando registros...
      </div>
    );
  }

  if (!error) return null;

  return (
    <div
      className="card"
      role="alert"
      style={{
        padding: 18,
        marginBottom: 16,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 12,
        }}
      >
        <AlertCircle size={18} color="#dc2626" />
        <span>{error}</span>
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        onClick={onRetry}
      >
        <RefreshCw size={15} />
        Reintentar
      </button>
    </div>
  );
}
