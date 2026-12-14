import { auth } from "../config/firebase";

const API_URL = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  constructor(message, status, detail = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

function getValidationMessage(detail) {
  if (!Array.isArray(detail)) {
    return 'Los datos enviados no son válidos';
  }

  const first = detail[0];

  if (!first) {
    return 'Los datos enviados no son válidos';
  }

  const field = Array.isArray(first.loc)
    ? first.loc.slice(1).join('.')
    : '';

  const message =
    first.msg ||
    'Valor inválido';

  return field
    ? `${field}: ${message}`
    : message;
}

async function request(path, options = {}) {
  const user = auth.currentUser;

  if (!user) {
    throw new ApiError("No existe una sesión activa", 401);
  }

  const token = await user.getIdToken();
  const headers = new Headers(options.headers);

  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";

  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const detail = data?.detail;

    const message =
      typeof detail === 'string'
        ? detail
        : response.status === 422
          ? getValidationMessage(detail)
          : response.status === 401
            ? 'La sesión no es válida o ha expirado'
            : response.status === 403
              ? 'No tiene permiso para realizar esta operación'
              : response.status === 404
                ? 'El registro solicitado no existe'
                : response.status === 429
                  ? 'Demasiadas solicitudes. Intente nuevamente'
                  : response.status >= 500
                    ? 'El servicio no está disponible temporalmente'
                    : 'No se pudo completar la solicitud';

    throw new ApiError(message, response.status, detail);
  }

  return data;
}

export const api = {
  get(path) {
    return request(path);
  },

  post(path, body) {
    return request(path, {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },

  patch(path, body) {
    return request(path, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },

  put(path, body) {
    return request(path, {
      method: "PUT",
      body: JSON.stringify(body),
    });
  },

  delete(path) {
    return request(path, {
      method: "DELETE",
    });
  },
};
