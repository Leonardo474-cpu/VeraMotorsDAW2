import { api } from './api';
import { getAllPages } from './pagination';

export function mapDiagnostico(item) {
  return {
    id: item.id,
    odsId: item.ods_id,
    tecnicoId: item.tecnico_id,
    fallaReportada: item.falla_reportada,
    comentariosTecnico:
      item.comentarios_tecnico || '',
    tiempoEstimado:
      item.tiempo_estimado_horas == null
        ? null
        : Number(item.tiempo_estimado_horas),

    horasHombre:
      item.horas_hombre == null
        ? null
        : Number(item.horas_hombre),

    fecha: item.fecha_diagnostico,
    revision: item.revision,
  };
}

function diagnosisPayload(form) {
  return {
    falla_reportada:
      form.fallaReportada.trim(),

    comentarios_tecnico:
      form.comentariosTecnico?.trim() || null,

    tiempo_estimado_horas:
      form.tiempoEstimado === '' ||
      form.tiempoEstimado == null
        ? null
        : String(form.tiempoEstimado),

    horas_hombre:
      form.horasHombre === '' ||
      form.horasHombre == null
        ? null
        : String(form.horasHombre),
  };
}

export async function listarDiagnosticos(ordenId) {
  const items = await getAllPages(
    `/diagnosticos-tecnicos/por-orden/${ordenId}`,
  );

  return items.map(mapDiagnostico);
}

export async function crearDiagnostico(form) {
  const result = await api.post(
    '/diagnosticos-tecnicos',
    {
      operacion_id: form.operacionId,
      ods_id: form.odsId,
      ...diagnosisPayload(form),
    },
  );

  return mapDiagnostico(result);
}

export async function actualizarDiagnostico(
  id,
  form,
) {
  const result = await api.patch(
    `/diagnosticos-tecnicos/${id}`,
    diagnosisPayload(form),
  );

  return mapDiagnostico(result);
}
