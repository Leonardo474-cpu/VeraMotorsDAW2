import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { useApp } from '../../context/app-context';

import {
  InventoryModal,
} from '../inventory/InventoryModal';

import {
  validateBudget,
} from '../../utils/budgetValidation';

import {
  formatCurrency,
} from '../../utils/formatters';

function createLine() {
  return {
    key: crypto.randomUUID(),
    productoId: '',
    descripcion: '',
    cantidad: '1',
    precioUnitario: '0',
    descuento: '0',
    impuesto: '0',
  };
}

export function BudgetCreateModal({
  onClose,
  initialOrderId = '',
}) {
  const {
    ods,
    productos,
    currentUser,
    addCotizacion,
  } = useApp();

  const orders = ods.filter(
    (item) =>
      item.estado === 'PRESUPUESTO' &&
      item.estadoAprobacion !== 'APROBADO',
  );

  const products =
    currentUser?.rol === 'ADMINISTRADOR'
      ? productos.filter((item) => item.activo)
      : [];

  const [form, setForm] = useState(() => ({
    odsId: initialOrderId,
    observaciones: '',
    detalles: [createLine()],
  }));

  function change(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function changeLine(key, name, value) {
    setForm((previous) => ({
      ...previous,

      detalles: previous.detalles.map((line) =>
        line.key === key
          ? { ...line, [name]: value }
          : line,
      ),
    }));
  }

  function addLine() {
    const line = createLine();

    setForm((previous) => ({
      ...previous,
      detalles: [...previous.detalles, line],
    }));
  }

  function removeLine(key) {
    setForm((previous) => ({
      ...previous,

      detalles: previous.detalles.filter(
        (line) => line.key !== key,
      ),
    }));
  }

  function validate() {
    if (
      !orders.some(
        (item) => item.id === form.odsId,
      )
    ) {
      return 'Seleccione una orden en presupuesto.';
    }

    return validateBudget(form, products);
  }

  function input(line, name, props = {}) {
    return (
      <input
        {...props}
        className="form-control"
        value={line[name]}
        onChange={(event) =>
          changeLine(
            line.key,
            name,
            event.target.value,
          )
        }
      />
    );
  }

  return (
    <InventoryModal
      title="Registrar presupuesto"
      idempotent
      onClose={onClose}
      validate={validate}
      saveLabel="Crear presupuesto"
      onSave={(operacionId) =>
        addCotizacion({
          ...form,
          operacionId,
        })
      }
    >
      <div className="form-group">
        <label className="form-label">
          Orden de servicio
        </label>

        <select
          className="form-control"
          required
          value={form.odsId}
          onChange={(event) =>
            change(
              'odsId',
              event.target.value,
            )
          }
        >
          <option value="">
            Seleccione una orden
          </option>

          {orders.map((item) => (
            <option
              key={item.id}
              value={item.id}
            >
              {item.codigo}
              {' · '}
              {item.motivoIngreso}
            </option>
          ))}
        </select>
      </div>

      <h3 style={{ margin: '18px 0 12px' }}>
        Conceptos del presupuesto
      </h3>

      {form.detalles.map((line, index) => {
        const product = products.find(
          (item) =>
            item.id === line.productoId,
        );

        return (
          <div
            key={line.key}
            className="card"
            style={{
              padding: 14,
              marginBottom: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <strong>
                Concepto {index + 1}
              </strong>

              <button
                type="button"
                className="icon-btn danger"
                title="Eliminar concepto"
                disabled={form.detalles.length === 1}
                onClick={() =>
                  removeLine(line.key)
                }
              >
                <Trash2 size={15} />
              </button>
            </div>

            <div className="form-grid">
              {products.length > 0 && (
                <div className="form-group full">
                  <label className="form-label">
                    Artículo del catálogo
                  </label>

                  <select
                    className="form-control"
                    value={line.productoId}
                    onChange={(event) =>
                      changeLine(
                        line.key,
                        'productoId',
                        event.target.value,
                      )
                    }
                  >
                    <option value="">
                      Concepto manual
                    </option>

                    {products.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                      >
                        {item.codigo}
                        {' · '}
                        {item.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {product ? (
                <div className="form-group full">
                  <strong>{product.nombre}</strong>

                  <p>
                    Precio catálogo:
                    {' '}
                    {formatCurrency(product.precio)}
                  </p>

                  <p>
                    Impuesto: {product.impuesto}%
                  </p>
                </div>
              ) : (
                <>
                  <div className="form-group full">
                    <label className="form-label">
                      Descripción
                    </label>

                    {input(line, 'descripcion', {
                      required: true,
                      maxLength: 255,
                    })}
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Precio unitario (S/)
                    </label>

                    {input(line, 'precioUnitario', {
                      type: 'number',
                      min: '0',
                      step: '0.01',
                      required: true,
                    })}
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Impuesto (%)
                    </label>

                    {input(line, 'impuesto', {
                      type: 'number',
                      min: '0',
                      max: '100',
                      step: '0.01',
                      required: true,
                    })}
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="form-label">
                  Cantidad
                </label>

                {input(line, 'cantidad', {
                  type: 'number',
                  min: '0.01',
                  max: '99999999.99',
                  step: '0.01',
                  required: true,
                })}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Descuento (S/)
                </label>

                {input(line, 'descuento', {
                  type: 'number',
                  min: '0',
                  step: '0.01',
                  required: true,
                })}
              </div>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        className="btn btn-secondary"
        disabled={form.detalles.length >= 100}
        onClick={addLine}
      >
        <Plus size={15} />
        Agregar concepto
      </button>

      <div
        className="form-group"
        style={{ marginTop: 18 }}
      >
        <label className="form-label">
          Observaciones
        </label>

        <textarea
          className="form-control"
          maxLength={2000}
          value={form.observaciones}
          onChange={(event) =>
            change(
              'observaciones',
              event.target.value,
            )
          }
        />
      </div>

      <p style={{ fontSize: 12 }}>
        El backend calculará los importes,
        descuentos, impuestos y total oficial.
        Los conceptos quedarán registrados
        al crear el presupuesto.
      </p>
    </InventoryModal>
  );
}
