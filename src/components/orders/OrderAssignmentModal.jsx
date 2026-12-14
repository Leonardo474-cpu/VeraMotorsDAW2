import { useState } from 'react';
import { useApp } from '../../context/app-context';
import { canAssignTechnician } from '../../utils/orderWorkflow';

import {
  InventoryModal,
} from '../inventory/InventoryModal';

export function OrderAssignmentModal({
  order,
  onClose,
}) {
  const {
    currentUser,
    usuarios,
    assignOdsResponsables,
  } = useApp();

  const technicians = usuarios.filter(
    (item) =>
      item.activo &&
      item.rol === 'TECNICO',
  );

  const [technicianId, setTechnicianId] =
    useState(order.tecnicoId || '');

  return (
    <InventoryModal
      title={`Asignar técnico · ${order.codigo}`}
      onClose={onClose}
      saveLabel="Asignar técnico"
      validate={() => {
        if (!canAssignTechnician(currentUser, order)) {
          return 'No se puede asignar un técnico a esta orden.';
        }

        return technicians.some((item) => item.id === technicianId)
          ? ''
          : 'Seleccione un técnico activo.';
      }}
      onSave={() =>
        assignOdsResponsables(
          order.id,
          technicianId,
        )
      }
    >
      <div className="form-group">
        <label className="form-label">
          Técnico responsable
        </label>

        <select
          className="form-control"
          value={technicianId}
          required
          onChange={(event) =>
            setTechnicianId(event.target.value)
          }
        >
          <option value="">
            Seleccione técnico
          </option>

          {technicians.map((item) => (
            <option
              key={item.id}
              value={item.id}
            >
              {item.nombre}
            </option>
          ))}
        </select>
      </div>
    </InventoryModal>
  );
}
