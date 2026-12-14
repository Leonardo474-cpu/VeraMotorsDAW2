import { useEffect, useState } from 'react';

import {
  useApp,
} from '../../context/app-context';

import {
  listarRepuestosOrden,
} from '../../services/entregas.service';

import {
  DataFeedback,
} from '../common/DataFeedback';

import {
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

export function OrderPartsTable({ orderId }) {
  const { productos } = useApp();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    listarRepuestosOrden(orderId)
      .then((result) => {
        if (active) setItems(result);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId, attempt]);

  function retry() {
    setError('');
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  return (
    <>
      <h3 style={{ margin: '24px 0 12px' }}>
        Repuestos entregados
      </h3>

      <DataFeedback
        loading={loading}
        error={error}
        onRetry={retry}
      />

      {!loading && !error && (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Artículo</th>
                <th>Cantidad</th>
                <th>Precio unitario</th>
                <th>Total</th>
              </tr>
            </thead>

            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    {formatDate(item.fecha)}
                  </td>

                  <td>
                    {productos.find(
                      (product) =>
                        product.id ===
                          item.productoId,
                    )?.nombre || item.productoId}
                  </td>

                  <td>{item.cantidad}</td>

                  <td>
                    {formatCurrency(item.precioUnitario)}
                  </td>

                  <td>
                    {formatCurrency(item.total)}
                  </td>
                </tr>
              ))}

              {items.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    No hay repuestos entregados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
