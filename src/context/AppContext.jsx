import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import {
  INITIAL_ACTIVIDADES,
  INITIAL_CALIFICACIONES,
  INITIAL_COTIZACIONES,
  INITIAL_ODS,
  INITIAL_RECLAMOS,
} from '../data/initialData';
import { getTodayISO, padCode } from '../utils/formatters';
import { RECLAMO_NEXT_STATE } from '../utils/constants';
import { useAuth } from './auth-context';
import {
  listarClientes,
  registrarCliente,
  editarCliente,
} from '../services/clientes.service';

import {
  listarVehiculos,
  registrarVehiculo,
  editarVehiculo,
} from '../services/vehiculos.service';

import {
  listarCitasPendientes,
} from '../services/citas.service';

import {
  listarUsuarios,
  listarTecnicos,
  registrarUsuario,
  editarUsuario,
  cambiarEstadoUsuario,
} from '../services/usuarios.service';

import {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  listarProductos,
  crearProducto,
  actualizarProducto,
  listarMovimientos,
  registrarMovimiento,
  listarReservas,
  crearReserva,
  liberarReservaApi,
} from '../services/inventario.service';

const AppContext = createContext(null);

const nowTimestamp = () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${getTodayISO()}T${hh}:${mm}`;
};

const makeId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const initialState = {
  clientes: [],
  vehiculos: [],
  citas: [],
  ods: INITIAL_ODS,
  cotizaciones: INITIAL_COTIZACIONES,
  categorias: [],
  productos: [],
  movimientos: [],
  reservas: [],
  usuarios: [],
  actividades: INITIAL_ACTIVIDADES,
  reclamos: INITIAL_RECLAMOS,
  calificaciones: INITIAL_CALIFICACIONES,
  nextOdsNumber: 11,
  nextCotNumber: 6,
};

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_COLLECTION':
      return {
        ...state,
        [action.collection]: action.payload,
      };

    case 'ADD_ACTIVIDAD':
      return {
        ...state,
        actividades: [action.payload, ...state.actividades].slice(0, 60),
      };

    // CLIENTES
    case 'ADD_CLIENTE':
      return {
        ...state,
        clientes: [action.payload, ...state.clientes],
      };
    case 'UPDATE_CLIENTE':
      return {
        ...state,
        clientes: state.clientes.map((c) => (c.id === action.payload.id ? { ...c, ...action.payload } : c)),
      };
    case 'DELETE_CLIENTE':
      return {
        ...state,
        clientes: state.clientes.filter((c) => c.id !== action.payload),
      };

    // VEHICULOS
    case 'ADD_VEHICULO':
      return {
        ...state,
        vehiculos: [action.payload, ...state.vehiculos],
      };
    case 'UPDATE_VEHICULO':
      return {
        ...state,
        vehiculos: state.vehiculos.map((v) => (v.id === action.payload.id ? { ...v, ...action.payload } : v)),
      };

    // CITAS
    case 'ADD_CITA':
      return {
        ...state,
        citas: [action.payload, ...state.citas],
      };
    case 'UPDATE_CITA':
      return {
        ...state,
        citas: state.citas.map((c) => (c.id === action.payload.id ? { ...c, ...action.payload } : c)),
      };
    case 'DELETE_CITA':
      return {
        ...state,
        citas: state.citas.filter((c) => c.id !== action.payload),
      };

    // ODS
    case 'ADD_ODS':
      return {
        ...state,
        ods: [action.payload, ...state.ods],
        nextOdsNumber: state.nextOdsNumber + 1,
      };
    case 'UPDATE_ODS':
      return {
        ...state,
        ods: state.ods.map((o) => (o.id === action.payload.id ? { ...o, ...action.payload } : o)),
      };

    // COTIZACIONES
    case 'ADD_COTIZACION':
      return {
        ...state,
        cotizaciones: [action.payload, ...state.cotizaciones],
        nextCotNumber: state.nextCotNumber + 1,
      };
    case 'UPDATE_COTIZACION':
      return {
        ...state,
        cotizaciones: state.cotizaciones.map((c) => (c.id === action.payload.id ? { ...c, ...action.payload } : c)),
      };

    case 'UPSERT_INVENTORY_RECORD': {
      const { collection, item } = action.payload;
      const records = state[collection];

      const exists = records.some(
        (record) => record.id === item.id,
      );

      return {
        ...state,
        [collection]: exists
          ? records.map((record) =>
              record.id === item.id ? item : record,
            )
          : [item, ...records],
      };
    }

    // USUARIOS
    case 'ADD_USUARIO':
      return {
        ...state,
        usuarios: [action.payload, ...state.usuarios],
      };
    case 'UPDATE_USUARIO':
      return {
        ...state,
        usuarios: state.usuarios.map((u) => (u.id === action.payload.id ? { ...u, ...action.payload } : u)),
      };

    // RECLAMOS
    case 'UPDATE_RECLAMO':
      return {
        ...state,
        reclamos: state.reclamos.map((r) => (r.id === action.payload.id ? { ...r, ...action.payload } : r)),
      };

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const { user } = useAuth();
  const [loadingData, setLoadingData] = useState(false);
  const [dataErrors, setDataErrors] = useState({});
  const [savingData, setSavingData] = useState(false);
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message, type = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const loadBusinessData = useCallback(async () => {
    if (!user) return;

    const role = user.rol_id;

    const requests = [];

    if (['administrador', 'recepcionista'].includes(role)) {
      requests.push(
        ['clientes', listarClientes],
        ['citas', listarCitasPendientes],
      );
    }

    if (
      ['administrador', 'recepcionista', 'jefe_taller']
        .includes(role)
    ) {
      requests.push(['vehiculos', listarVehiculos]);
    }

    if (role === 'administrador') {
      requests.push(['usuarios', listarUsuarios]);
    }

    if (role === 'jefe_taller') {
      requests.push(['usuarios', listarTecnicos]);
    }

    if (['administrador', 'jefe_taller', 'tecnico'].includes(role)) {
      requests.push(
        ['categorias', listarCategorias],
        ['productos', listarProductos],
      );
    }

    if (['administrador', 'jefe_taller'].includes(role)) {
      requests.push(
        ['movimientos', listarMovimientos],
        ['reservas', listarReservas],
      );
    }

    setLoadingData(true);

    try {
      const results = await Promise.allSettled(
        requests.map(async ([collection, loader]) => ({
          collection,
          items: await loader(),
        })),
      );

      const errors = {};

      results.forEach((result, index) => {
        const [collection] = requests[index];

        if (result.status === 'fulfilled') {
          dispatch({
            type: 'SET_COLLECTION',
            collection,
            payload: result.value.items,
          });
        } else {
          errors[collection] =
            result.reason?.message ||
            'No se pudieron cargar los registros';
        }
      });

      setDataErrors(errors);
    } catch (error) {
      const message = error.message || 'No se pudieron cargar los registros';
      setDataErrors(
        Object.fromEntries(requests.map(([collection]) => [collection, message])),
      );
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    void loadBusinessData();
  }, [loadBusinessData]);

  const currentUser = useMemo(
    () =>
      user
        ? {
            ...user,
            correo: user.email,
            rol: user.rol_id.toUpperCase(),
            activo: true,
            avatarColor: '#2563eb',
          }
        : null,
    [user],
  );

  const pushActividad = useCallback(
    (tipo, descripcion, usuarioNombre) => {
      dispatch({
        type: 'ADD_ACTIVIDAD',
        payload: {
          id: makeId('act'),
          fecha: nowTimestamp(),
          tipo,
          descripcion,
          usuario: usuarioNombre || currentUser?.nombre || 'Sistema',
        },
      });
    },
    [currentUser]
  );

  // CLIENTES Y VEHICULOS
  const addCliente = useCallback(
    async (data) => {
      if (savingData) return null;

      setSavingData(true);

      try {
        const result = await registrarCliente(data);

        dispatch({
          type: 'ADD_CLIENTE',
          payload: result.cliente,
        });

        if (result.credencialesEnviadas) {
          notify('Cliente registrado y credenciales enviadas.');
        } else {
          notify(
            'Cliente registrado. No se pudo confirmar el envío de credenciales.',
            'warning',
          );
        }

        return result.cliente;
      } catch (error) {
        notify(error.message, 'error');
        return null;
      } finally {
        setSavingData(false);
      }
    },
    [notify, savingData],
  );

  const updateCliente = useCallback(
    async (id, data) => {
      if (savingData) return false;

      setSavingData(true);

      try {
        const cliente = await editarCliente(id, data);

        dispatch({
          type: 'UPDATE_CLIENTE',
          payload: cliente,
        });

        notify('Datos del cliente actualizados.');

        return true;
      } catch (error) {
        notify(error.message, 'error');
        return false;
      } finally {
        setSavingData(false);
      }
    },
    [notify, savingData],
  );

  const deleteCliente = useCallback(() => {
    notify(
      'La eliminación de clientes no está habilitada.',
      'warning',
    );

    return false;
  }, [notify]);

  const addVehiculo = useCallback(
    async (data) => {
      if (savingData) return null;

      setSavingData(true);

      try {
        const vehiculo = await registrarVehiculo(data);

        dispatch({
          type: 'ADD_VEHICULO',
          payload: vehiculo,
        });

        notify('Vehículo registrado correctamente.');

        return vehiculo;
      } catch (error) {
        notify(error.message, 'error');
        return null;
      } finally {
        setSavingData(false);
      }
    },
    [notify, savingData],
  );

  const updateVehiculo = useCallback(
    async (id, data) => {
      if (savingData) return false;

      setSavingData(true);

      try {
        const vehiculo = await editarVehiculo(id, data);

        dispatch({
          type: 'UPDATE_VEHICULO',
          payload: vehiculo,
        });

        notify('Vehículo actualizado correctamente.');

        return true;
      } catch (error) {
        notify(error.message, 'error');
        return false;
      } finally {
        setSavingData(false);
      }
    },
    [notify, savingData],
  );

  // CITAS
  const addCita = useCallback(() => {
    notify(
      'Las citas se solicitan desde la aplicación móvil.',
      'info',
    );

    return null;
  }, [notify]);

  const updateCita = useCallback(() => {
    notify(
      'La atención de citas se realizará mediante la recepción del vehículo.',
      'info',
    );

    return false;
  }, [notify]);

  const deleteCita = useCallback(() => {
    notify(
      'La eliminación administrativa de citas no está habilitada.',
      'warning',
    );

    return false;
  }, [notify]);

  // ODS CRUD & WORKFLOW
  const addOds = useCallback(
    (data) => {
      const codigo = padCode('ODS', state.nextOdsNumber);
      const nueva = {
        ...data,
        id: makeId('ods'),
        codigo,
        estado: data.estado || 'Recepción',
        diagnostico: null,
        historial: [
          {
            fecha: nowTimestamp(),
            usuario: currentUser?.nombre || 'Sistema',
            accion: `Creación de orden ${codigo} en Recepción`,
          },
        ],
      };
      dispatch({ type: 'ADD_ODS', payload: nueva });
      pushActividad('ODS', `Nueva orden ${codigo} creada`);
      notify(`Orden de servicio ${codigo} creada correctamente.`);
      return nueva;
    },
    [state.nextOdsNumber, currentUser, notify, pushActividad]
  );

  const updateOds = useCallback(
    (id, data, logMessage) => {
      const existing = state.ods.find((o) => o.id === id);
      if (!existing) return;
      const historial = [...(existing.historial || [])];
      if (logMessage) {
        historial.push({
          fecha: nowTimestamp(),
          usuario: currentUser?.nombre || 'Sistema',
          accion: logMessage,
        });
      }
      dispatch({ type: 'UPDATE_ODS', payload: { id, ...data, historial } });
      notify('Orden de servicio actualizada.');
    },
    [state.ods, currentUser, notify]
  );

  const changeOdsEstado = useCallback(
    (id, nuevoEstado) => {
      const existing = state.ods.find((o) => o.id === id);
      if (!existing || existing.estado === nuevoEstado) return;
      const accion = `Estado cambiado de "${existing.estado}" a "${nuevoEstado}"`;
      const historial = [
        ...(existing.historial || []),
        {
          fecha: nowTimestamp(),
          usuario: currentUser?.nombre || 'Sistema',
          accion,
        },
      ];
      dispatch({ type: 'UPDATE_ODS', payload: { id, estado: nuevoEstado, historial } });
      pushActividad('Kanban', `${existing.codigo} movida a ${nuevoEstado}`);
      notify(`${existing.codigo} actualizada a ${nuevoEstado}.`);
    },
    [state.ods, currentUser, notify, pushActividad]
  );

  const assignOdsResponsables = useCallback(
    (id, asesorId, tecnicoId) => {
      const existing = state.ods.find((o) => o.id === id);
      if (!existing) return;
      const asesor = state.usuarios.find((u) => u.id === asesorId);
      const tecnico = state.usuarios.find((u) => u.id === tecnicoId);
      const historial = [
        ...(existing.historial || []),
        {
          fecha: nowTimestamp(),
          usuario: currentUser?.nombre || 'Sistema',
          accion: `Responsables asignados — Asesor: ${asesor?.nombre || 'Sin asignar'}, Técnico: ${tecnico?.nombre || 'Sin asignar'}`,
        },
      ];
      dispatch({ type: 'UPDATE_ODS', payload: { id, asesorId, tecnicoId, historial } });
      pushActividad('ODS', `Responsables actualizados en ${existing.codigo}`);
      notify(`Responsables actualizados en ${existing.codigo}.`);
    },
    [state.ods, state.usuarios, currentUser, notify, pushActividad]
  );

  const saveDiagnostico = useCallback(
    (odsId, diagData) => {
      const existing = state.ods.find((o) => o.id === odsId);
      if (!existing) return;
      const historial = [
        ...(existing.historial || []),
        {
          fecha: nowTimestamp(),
          usuario: currentUser?.nombre || 'Sistema',
          accion: 'Diagnóstico técnico registrado / actualizado',
        },
      ];
      dispatch({
        type: 'UPDATE_ODS',
        payload: {
          id: odsId,
          diagnostico: {
            ...diagData,
            fechaActualizacion: getTodayISO(),
          },
          historial,
        },
      });
      pushActividad('Diagnóstico', `Diagnóstico actualizado en ${existing.codigo}`);
      notify(`Diagnóstico guardado para ${existing.codigo}.`);
    },
    [state.ods, currentUser, notify, pushActividad]
  );

  // COTIZACIONES
  const addCotizacion = useCallback(
    (data) => {
      const codigo = padCode('COT', state.nextCotNumber);
      const nueva = {
        ...data,
        id: makeId('cot'),
        codigo,
        fecha: getTodayISO(),
        estado: data.estado || 'Borrador',
      };
      dispatch({ type: 'ADD_COTIZACION', payload: nueva });
      pushActividad('Cotización', `Cotización ${codigo} creada`);
      notify(`Cotización ${codigo} registrada.`);
      return nueva;
    },
    [state.nextCotNumber, notify, pushActividad]
  );

  const updateCotizacion = useCallback(
    (id, data) => {
      dispatch({ type: 'UPDATE_COTIZACION', payload: { id, ...data } });
      notify('Cotización actualizada.');
    },
    [notify]
  );

  // INVENTARIO
  const saveInventoryRecord = useCallback(
    async (collection, request, message) => {
      try {
        const item = await request();

        dispatch({
          type: 'UPSERT_INVENTORY_RECORD',
          payload: {
            collection,
            item,
          },
        });

        notify(message, 'success');

        return item;
      } catch (error) {
        notify(error.message, 'error');
        return null;
      }
    },
    [notify],
  );

  const addCategoria = useCallback(
    (form) =>
      saveInventoryRecord(
        'categorias',
        () => crearCategoria(form),
        'Categoría registrada correctamente.',
      ),
    [saveInventoryRecord],
  );

  const updateCategoria = useCallback(
    (id, form) =>
      saveInventoryRecord(
        'categorias',
        () => actualizarCategoria(id, form),
        'Categoría actualizada correctamente.',
      ),
    [saveInventoryRecord],
  );

  const addProducto = useCallback(
    (form) =>
      saveInventoryRecord(
        'productos',
        () => crearProducto(form),
        'Artículo registrado correctamente.',
      ),
    [saveInventoryRecord],
  );

  const updateProducto = useCallback(
    (id, form) =>
      saveInventoryRecord(
        'productos',
        () => actualizarProducto(id, form),
        'Artículo actualizado correctamente.',
      ),
    [saveInventoryRecord],
  );

  const registrarMovimientoStock = useCallback(
    async (form) => {
      try {
        const result = await registrarMovimiento(form);

        dispatch({
          type: 'UPSERT_INVENTORY_RECORD',
          payload: {
            collection: 'movimientos',
            item: result,
          },
        });

        notify('Movimiento registrado correctamente.', 'success');

        await loadBusinessData();

        return result;
      } catch (error) {
        notify(error.message, 'error');
        return null;
      }
    },
    [loadBusinessData, notify],
  );

  const reservarStockManual = useCallback(
    async (form) => {
      try {
        const result = await crearReserva(form);

        dispatch({
          type: 'UPSERT_INVENTORY_RECORD',
          payload: {
            collection: 'reservas',
            item: result,
          },
        });

        notify('Reserva registrada correctamente.', 'success');

        await loadBusinessData();

        return result;
      } catch (error) {
        notify(error.message, 'error');
        return null;
      }
    },
    [loadBusinessData, notify],
  );

  const liberarReserva = useCallback(
    async (id, operacionId) => {
      try {
        const result = await liberarReservaApi(
          id,
          operacionId,
        );

        dispatch({
          type: 'UPSERT_INVENTORY_RECORD',
          payload: {
            collection: 'reservas',
            item: result,
          },
        });

        notify('Reserva liberada correctamente.', 'success');

        await loadBusinessData();

        return result;
      } catch (error) {
        notify(error.message, 'error');
        return null;
      }
    },
    [loadBusinessData, notify],
  );

  // USUARIOS
  const addUsuario = useCallback(
    async (data) => {
      if (savingData) return null;

      setSavingData(true);

      try {
        const usuario = await registrarUsuario(data);

        dispatch({
          type: 'ADD_USUARIO',
          payload: usuario,
        });

        notify('Trabajador registrado correctamente.');

        return usuario;
      } catch (error) {
        notify(error.message, 'error');

        return null;
      } finally {
        setSavingData(false);
      }
    },
    [notify, savingData],
  );

  const updateUsuario = useCallback(
    async (id, data) => {
      if (savingData) return false;

      setSavingData(true);

      try {
        const usuario = await editarUsuario(id, data);

        dispatch({
          type: 'UPDATE_USUARIO',
          payload: usuario,
        });

        notify('Datos del trabajador actualizados.');

        return true;
      } catch (error) {
        notify(error.message, 'error');

        return false;
      } finally {
        setSavingData(false);
      }
    },
    [notify, savingData],
  );

  const toggleUsuarioActivo = useCallback(
    async (id) => {
      if (savingData) return false;

      if (id === currentUser?.id) {
        notify(
          'No puede desactivar su propia cuenta.',
          'warning',
        );

        return false;
      }

      const target = state.usuarios.find(
        (usuario) => usuario.id === id,
      );

      if (!target) return false;

      setSavingData(true);

      try {
        const usuario = await cambiarEstadoUsuario(
          id,
          !target.activo,
        );

        dispatch({
          type: 'UPDATE_USUARIO',
          payload: usuario,
        });

        notify(
          usuario.activo
            ? 'Trabajador activado correctamente.'
            : 'Trabajador desactivado correctamente.',
        );

        return true;
      } catch (error) {
        notify(error.message, 'error');

        return false;
      } finally {
        setSavingData(false);
      }
    },
    [state.usuarios, currentUser, notify, savingData],
  );

  // RECLAMOS
  const changeReclamoEstado = useCallback(
    (id, nuevoEstado) => {
      const existing = state.reclamos.find((r) => r.id === id);
      if (!existing || existing.estado === nuevoEstado) return;
      
      if (RECLAMO_NEXT_STATE[existing.estado] !== nuevoEstado) {
        notify(
          'Cambio no permitido: el reclamo solo avanza de Pendiente a En proceso y luego a Atendido.',
          'error'
        );
        return;
      }
      dispatch({ type: 'UPDATE_RECLAMO', payload: { id, estado: nuevoEstado } });
      pushActividad('Reclamo', `${existing.codigo} cambió a ${nuevoEstado}`);
      notify(`${existing.codigo} actualizado a ${nuevoEstado}.`);
    },
    [state.reclamos, notify, pushActividad]
  );

  const value = {
    ...state,
    currentUser,
    toasts,
    notify,
    removeToast,
    loadingData,
    dataErrors,
    savingData,
    loadBusinessData,
    addCliente,
    updateCliente,
    deleteCliente,
    addVehiculo,
    updateVehiculo,
    addCita,
    updateCita,
    deleteCita,
    addOds,
    updateOds,
    changeOdsEstado,
    assignOdsResponsables,
    saveDiagnostico,
    addCotizacion,
    updateCotizacion,
    addCategoria,
    updateCategoria,
    addProducto,
    updateProducto,
    registrarMovimientoStock,
    reservarStockManual,
    liberarReserva,
    addUsuario,
    updateUsuario,
    toggleUsuarioActivo,
    changeReclamoEstado,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe utilizarse dentro de AppProvider');
  return ctx;
}
