import { useState } from 'react';

import {
  InventoryModal,
} from '../inventory/InventoryModal';

import {
  validateDecimal,
} from '../../utils/inventoryValidation';

import {
  crearDiagnostico,
  actualizarDiagnostico,
} from '../../services/diagnosticos.service';

import { useApp } from '../../context/app-context';

export function DiagnosisModal({
  order,
  diagnosis = null,
  onClose,
  onSaved,
}) {
  const { notify } = useApp();

  const [form, setForm] = useState({
    fallaReportada:
      diagnosis?.fallaReportada || '',

    comentariosTecnico:
      diagnosis?.comentariosTecnico || '',

    tiempoEstimado:
      diagnosis?.tiempoEstimado ?? '',

    horasHombre:
      diagnosis?.horasHombre ?? '',
  });

  function change(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function validate() {
    if (
      !form.fallaReportada.trim() ||
      form.fallaReportada.length > 2000
    ) {
      return 'Ingrese una falla reportada válida.';
    }

    if (form.comentariosTecnico.length > 2000) {
      return 'Los comentarios admiten 2000 caracteres.';
    }

    for (const key of [
      'tiempoEstimado',
      'horasHombre',
    ]) {
      if (
        form[key] !== '' &&
        !validateDecimal(form[key], 0, 9999.99)
      ) {
        return 'Ingrese una cantidad de horas válida.';
      }
    }

    return '';
  }

  async function save(operacionId) {
    const item = diagnosis
      ? await actualizarDiagnostico(
          diagnosis.id,
          form,
        )
      : await crearDiagnostico({
          ...form,
          odsId: order.id,
          operacionId,
        });

    onSaved(item);

    notify(
      'Diagnóstico guardado correctamente.',
      'success',
    );

    return item;
  }

  return (
    <InventoryModal
      idempotent={!diagnosis}
      title={
        diagnosis
          ? 'Editar diagnóstico'
          : 'Registrar diagnóstico'
      }
      onClose={onClose}
      validate={validate}
      onSave={save}
    >
      <div className="form-grid">
        <div className="form-group full">
          <label className="form-label">
            Falla reportada
          </label>

          <textarea
            className="form-control"
            required
            maxLength={2000}
            value={form.fallaReportada}
            onChange={(event) =>
              change(
                'fallaReportada',
                event.target.value,
              )
            }
          />
        </div>

        <div className="form-group full">
          <label className="form-label">
            Comentarios del técnico
          </label>

          <textarea
            className="form-control"
            maxLength={2000}
            value={form.comentariosTecnico}
            onChange={(event) =>
              change(
                'comentariosTecnico',
                event.target.value,
              )
            }
          />
        </div>

        {[
          ['tiempoEstimado', 'Tiempo estimado (h)'],
          ['horasHombre', 'Horas hombre'],
        ].map(([name, label]) => (
          <div
            key={name}
            className="form-group"
          >
            <label className="form-label">
              {label}
            </label>

            <input
              type="number"
              className="form-control"
              min="0"
              max="9999.99"
              step="0.01"
              value={form[name]}
              onChange={(event) =>
                change(name, event.target.value)
              }
            />
          </div>
        ))}
      </div>
    </InventoryModal>
  );
}
