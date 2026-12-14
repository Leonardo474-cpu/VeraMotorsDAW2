import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';

export class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      failed: false,
    };
  }

  static getDerivedStateFromError() {
    return {
      failed: true,
    };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="page-container">
          <div
            className="card"
            style={{
              maxWidth: 560,
              padding: 28,
              margin: '30px auto',
              textAlign: 'center',
            }}
          >
            <AlertTriangle
              size={30}
              color="#dc2626"
            />

            <h3 style={{ margin: '12px 0' }}>
              No se pudo cargar el módulo
            </h3>

            <p
              style={{
                color: 'var(--text-muted)',
                marginBottom: 18,
              }}
            >
              Actualice la página para volver
              a cargar la aplicación.
            </p>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                window.location.reload()
              }
            >
              Actualizar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
