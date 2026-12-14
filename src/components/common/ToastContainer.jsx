import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useApp } from '../../context/app-context';
import './ToastContainer.css';

export function ToastContainer() {
  const { toasts, removeToast } = useApp();

  if (!toasts.length) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={18} color="#4ade80" style={{ flexShrink: 0, marginTop: 1 }} />;
      case 'error':
        return <XCircle size={18} color="#f87171" style={{ flexShrink: 0, marginTop: 1 }} />;
      case 'warning':
        return <AlertTriangle size={18} color="#fb923c" style={{ flexShrink: 0, marginTop: 1 }} />;
      default:
        return <Info size={18} color="#60a5fa" style={{ flexShrink: 0, marginTop: 1 }} />;
    }
  };

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item ${t.type}`}>
          {getIcon(t.type)}
          <span className="toast-msg">{t.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => removeToast(t.id)}
            aria-label="Cerrar notificación"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
