import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import {
  INITIAL_ACTIVIDADES,
  INITIAL_CALIFICACIONES,
  INITIAL_COTIZACIONES,
  INITIAL_MOVIMIENTOS,
  INITIAL_ODS,
  INITIAL_PRODUCTOS,
  INITIAL_RECLAMOS,
  INITIAL_RESERVAS,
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
  productos: INITIAL_PRODUCTOS,
  reservas: INITIAL_RESERVAS,
  movimientos: INITIAL_MOVIMIENTOS,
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

    // INVENTARIO
    case 'ADD_PRODUCTO':
      return {
        ...state,
        productos: [action.payload, ...state.productos],
      };
    case 'UPDATE_PRODUCTO':
      return {
        ...state,
        productos: state.productos.map((p) => (p.id === action.payload.id ? { ...p, ...action.payload } : p)),
      };
    case 'SET_INVENTARIO_BUNDLE':
      return {
        ...state,
        productos: action.payload.productos ?? state.productos,
        reservas: action.payload.reservas ?? state.reservas,
        movimientos: action.payload.movimientos ?? state.movimientos,
        cotizaciones: action.payload.cotizaciones ?? state.cotizaciones,
      };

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

  // COTIZACIONES + INVENTORY RESERVATION RULES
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

  const aprobarCotizacion = useCallback(
    (cotId) => {
      const cot = state.cotizaciones.find((c) => c.id === cotId);
      if (!cot) return false;
      if (cot.estado === 'Aprobada') {
        notify('Esta cotización ya se encuentra aprobada.', 'warning');
        return false;
      }

      // Prevent duplicate reservations
      const alreadyReserved = state.reservas.some(
        (r) => r.cotizacionId === cotId && r.estado === 'Activa'
      );
      if (alreadyReserved) {
        notify('Ya existen reservas activas para esta cotización.', 'error');
        return false;
      }

      // Aggregate requested spare parts quantities per productId
      const reqByProd = {};
      for (const item of cot.repuestos || []) {
        const qty = Number(item.cantidad || 0);
        if (qty > 0 && item.productoId) {
          reqByProd[item.productoId] = (reqByProd[item.productoId] || 0) + qty;
        }
      }

      // Validate available stock
      for (const [prodId, qtyNeeded] of Object.entries(reqByProd)) {
        const prod = state.productos.find((p) => p.id === prodId);
        if (!prod) {
          notify('Uno de los repuestos de la cotización no existe en inventario.', 'error');
          return false;
        }
        const disponible = prod.stockFisico - prod.stockReservado;
        if (qtyNeeded > disponible) {
          notify(
            `Stock disponible insuficiente para "${prod.nombre}". Solicitado: ${qtyNeeded}, Disponible: ${disponible}.`,
            'error'
          );
          return false;
        }
      }

      // Reserve stock
      const updatedProductos = state.productos.map((p) => {
        const addRes = reqByProd[p.id] || 0;
        if (!addRes) return p;
        return { ...p, stockReservado: p.stockReservado + addRes };
      });

      const newReservas = Object.entries(reqByProd).map(([productoId, cantidadReservada]) => ({
        id: makeId('res'),
        cotizacionId: cot.id,
        odsId: cot.odsId,
        productoId,
        cantidadReservada,
        cantidadEntregada: 0,
        fecha: getTodayISO(),
        estado: 'Activa',
      }));

      const newMovimientos = Object.entries(reqByProd).map(([productoId, cantidad]) => ({
        id: makeId('mov'),
        tipo: 'Reserva',
        productoId,
        cantidad,
        odsId: cot.odsId,
        tecnicoId: null,
        fecha: getTodayISO(),
        nota: `Reserva automática por aprobación ${cot.codigo}`,
      }));

      const updatedCots = state.cotizaciones.map((c) =>
        c.id === cotId ? { ...c, estado: 'Aprobada' } : c
      );

      dispatch({
        type: 'SET_INVENTARIO_BUNDLE',
        payload: {
          productos: updatedProductos,
          reservas: [...newReservas, ...state.reservas],
          movimientos: [...newMovimientos, ...state.movimientos],
          cotizaciones: updatedCots,
        },
      });

      const odsObj = state.ods.find((o) => o.id === cot.odsId);
      if (odsObj) {
        const historial = [
          ...(odsObj.historial || []),
          {
            fecha: nowTimestamp(),
            usuario: currentUser?.nombre || 'Sistema',
            accion: `Cotización ${cot.codigo} aprobada (${Object.keys(reqByProd).length} repuesto(s) reservados en inventario)`,
          },
        ];
        dispatch({ type: 'UPDATE_ODS', payload: { id: odsObj.id, historial } });
      }

      pushActividad(
        'Cotización',
        `${cot.codigo} aprobada${Object.keys(reqByProd).length ? ' y stock reservado en inventario' : ''}`
      );
      notify(`Cotización ${cot.codigo} aprobada correctamente.`);
      return true;
    },
    [state.cotizaciones, state.reservas, state.productos, state.movimientos, state.ods, currentUser, notify, pushActividad]
  );

  const rechazarCotizacion = useCallback(
    (cotId) => {
      const cot = state.cotizaciones.find((c) => c.id === cotId);
      if (!cot) return false;

      // Release any active undelivered reservations linked to this quote
      const activeRes = state.reservas.filter(
        (r) => r.cotizacionId === cotId && r.estado === 'Activa'
      );

      const releaseByProd = {};
      for (const r of activeRes) {
        const pending = Math.max(0, r.cantidadReservada - r.cantidadEntregada);
        if (pending > 0) {
          releaseByProd[r.productoId] = (releaseByProd[r.productoId] || 0) + pending;
        }
      }

      const updatedProductos = state.productos.map((p) => {
        const rel = releaseByProd[p.id] || 0;
        if (!rel) return p;
        return { ...p, stockReservado: Math.max(0, p.stockReservado - rel) };
      });

      const updatedReservas = state.reservas.map((r) =>
        r.cotizacionId === cotId && r.estado === 'Activa'
          ? { ...r, estado: 'Liberada' }
          : r
      );

      const newMovimientos = Object.entries(releaseByProd).map(([productoId, cantidad]) => ({
        id: makeId('mov'),
        tipo: 'Liberación',
        productoId,
        cantidad,
        odsId: cot.odsId,
        tecnicoId: null,
        fecha: getTodayISO(),
        nota: `Liberación de reserva por rechazo/anulación de ${cot.codigo}`,
      }));

      const updatedCots = state.cotizaciones.map((c) =>
        c.id === cotId ? { ...c, estado: 'Rechazada' } : c
      );

      dispatch({
        type: 'SET_INVENTARIO_BUNDLE',
        payload: {
          productos: updatedProductos,
          reservas: updatedReservas,
          movimientos: [...newMovimientos, ...state.movimientos],
          cotizaciones: updatedCots,
        },
      });

      pushActividad('Cotización', `${cot.codigo} marcada como Rechazada`);
      notify(
        Object.keys(releaseByProd).length > 0
          ? `Cotización ${cot.codigo} rechazada y reservas liberadas.`
          : `Cotización ${cot.codigo} marcada como rechazada.`,
        'warning'
      );
      return true;
    },
    [state.cotizaciones, state.reservas, state.productos, state.movimientos, notify, pushActividad]
  );

  // INVENTARIO ACTIONS
  const addProducto = useCallback(
    (data) => {
      const codeNorm = data.codigo.trim().toUpperCase();
      if (state.productos.some((p) => p.codigo.toUpperCase() === codeNorm)) {
        notify(`Ya existe un producto con el código ${codeNorm}.`, 'error');
        return null;
      }
      const nuevo = {
        ...data,
        codigo: codeNorm,
        id: makeId('prod'),
        precio: Number(data.precio),
        stockFisico: Number(data.stockFisico),
        stockReservado: 0,
        stockMinimo: Number(data.stockMinimo),
      };
      dispatch({ type: 'ADD_PRODUCTO', payload: nuevo });
      if (nuevo.stockFisico > 0) {
        const mov = {
          id: makeId('mov'),
          tipo: 'Entrada',
          productoId: nuevo.id,
          cantidad: nuevo.stockFisico,
          odsId: null,
          tecnicoId: null,
          fecha: getTodayISO(),
          nota: 'Stock inicial al registrar producto',
        };
        dispatch({
          type: 'SET_INVENTARIO_BUNDLE',
          payload: { movimientos: [mov, ...state.movimientos] },
        });
      }
      pushActividad('Inventario', `Producto ${codeNorm} - ${nuevo.nombre} registrado`);
      notify('Producto registrado en inventario.');
      return nuevo;
    },
    [state.productos, state.movimientos, notify, pushActividad]
  );

  const updateProducto = useCallback(
    (id, data) => {
      const codeNorm = data.codigo.trim().toUpperCase();
      if (state.productos.some((p) => p.id !== id && p.codigo.toUpperCase() === codeNorm)) {
        notify(`Otro producto ya utiliza el código ${codeNorm}.`, 'error');
        return false;
      }
      dispatch({
        type: 'UPDATE_PRODUCTO',
        payload: {
          id,
          ...data,
          codigo: codeNorm,
          precio: Number(data.precio),
          stockMinimo: Number(data.stockMinimo),
        },
      });
      notify('Producto actualizado correctamente.');
      return true;
    },
    [state.productos, notify]
  );

  const registrarEntradaStock = useCallback(
    ({ productoId, cantidad, nota }) => {
      const qty = Number(cantidad);
      if (!qty || qty <= 0) {
        notify('La cantidad de entrada debe ser mayor a 0.', 'error');
        return false;
      }
      const prod = state.productos.find((p) => p.id === productoId);
      if (!prod) return false;

      const updatedProductos = state.productos.map((p) =>
        p.id === productoId ? { ...p, stockFisico: p.stockFisico + qty } : p
      );
      const mov = {
        id: makeId('mov'),
        tipo: 'Entrada',
        productoId,
        cantidad: qty,
        odsId: null,
        tecnicoId: null,
        fecha: getTodayISO(),
        nota: nota || 'Ingreso de mercadería a almacén',
      };
      dispatch({
        type: 'SET_INVENTARIO_BUNDLE',
        payload: {
          productos: updatedProductos,
          movimientos: [mov, ...state.movimientos],
        },
      });
      pushActividad('Inventario', `Entrada de +${qty} unid. de ${prod.nombre}`);
      notify(`Entrada de +${qty} unidades registrada para ${prod.nombre}.`);
      return true;
    },
    [state.productos, state.movimientos, notify, pushActividad]
  );

  const reservarStockManual = useCallback(
    ({ productoId, cantidad, odsId, nota }) => {
      const qty = Number(cantidad);
      if (!qty || qty <= 0) {
        notify('La cantidad a reservar debe ser mayor a 0.', 'error');
        return false;
      }
      const prod = state.productos.find((p) => p.id === productoId);
      if (!prod) return false;
      const disponible = prod.stockFisico - prod.stockReservado;
      if (qty > disponible) {
        notify(`Stock disponible insuficiente. Disponible: ${disponible}.`, 'error');
        return false;
      }
      const updatedProductos = state.productos.map((p) =>
        p.id === productoId ? { ...p, stockReservado: p.stockReservado + qty } : p
      );
      const newRes = {
        id: makeId('res'),
        cotizacionId: null,
        odsId: odsId || null,
        productoId,
        cantidadReservada: qty,
        cantidadEntregada: 0,
        fecha: getTodayISO(),
        estado: 'Activa',
      };
      const mov = {
        id: makeId('mov'),
        tipo: 'Reserva',
        productoId,
        cantidad: qty,
        odsId: odsId || null,
        tecnicoId: null,
        fecha: getTodayISO(),
        nota: nota || 'Reserva manual de almacén',
      };
      dispatch({
        type: 'SET_INVENTARIO_BUNDLE',
        payload: {
          productos: updatedProductos,
          reservas: [newRes, ...state.reservas],
          movimientos: [mov, ...state.movimientos],
        },
      });
      notify(`Se reservaron ${qty} unidades de ${prod.nombre}.`);
      return true;
    },
    [state.productos, state.reservas, state.movimientos, notify]
  );

  const liberarReserva = useCallback(
    (reservaId) => {
      const res = state.reservas.find((r) => r.id === reservaId);
      if (!res || res.estado !== 'Activa') return false;
      const pendiente = Math.max(0, res.cantidadReservada - res.cantidadEntregada);
      const prod = state.productos.find((p) => p.id === res.productoId);

      const updatedProductos = state.productos.map((p) =>
        p.id === res.productoId
          ? { ...p, stockReservado: Math.max(0, p.stockReservado - pendiente) }
          : p
      );
      const updatedReservas = state.reservas.map((r) =>
        r.id === reservaId ? { ...r, estado: 'Liberada' } : r
      );
      const mov = {
        id: makeId('mov'),
        tipo: 'Liberación',
        productoId: res.productoId,
        cantidad: pendiente,
        odsId: res.odsId,
        tecnicoId: null,
        fecha: getTodayISO(),
        nota: 'Liberación manual de reserva no utilizada',
      };
      dispatch({
        type: 'SET_INVENTARIO_BUNDLE',
        payload: {
          productos: updatedProductos,
          reservas: updatedReservas,
          movimientos: pendiente > 0 ? [mov, ...state.movimientos] : state.movimientos,
        },
      });
      notify(`Reserva liberada (${pendiente} unid. devueltas a disponible de ${prod?.nombre || ''}).`);
      return true;
    },
    [state.reservas, state.productos, state.movimientos, notify]
  );

  const entregarRepuesto = useCallback(
    ({ reservaId, productoId, cantidad, odsId, tecnicoId, nota }) => {
      const qty = Number(cantidad);
      if (!qty || qty <= 0) {
        notify('La cantidad a entregar debe ser mayor a 0.', 'error');
        return false;
      }
      if (!odsId || !tecnicoId) {
        notify('Debe especificar la ODS y el técnico que recibe el repuesto.', 'error');
        return false;
      }

      const prod = state.productos.find((p) => p.id === productoId);
      if (!prod) return false;

      if (qty > prod.stockFisico) {
        notify(`Stock físico insuficiente (${prod.stockFisico} disponibles físicamente).`, 'error');
        return false;
      }

      let updatedReservas = state.reservas;
      let reservedReduction = 0;

      if (reservaId) {
        const res = state.reservas.find((r) => r.id === reservaId);
        if (!res || res.estado !== 'Activa') {
          notify('La reserva seleccionada no está activa.', 'error');
          return false;
        }
        const pendiente = res.cantidadReservada - res.cantidadEntregada;
        if (qty > pendiente) {
          notify(`La entrega (${qty}) excede lo pendiente reservado (${pendiente}).`, 'error');
          return false;
        }
        reservedReduction = Math.min(qty, prod.stockReservado);
        const nuevaEntregada = res.cantidadEntregada + qty;
        const nuevoEstado = nuevaEntregada >= res.cantidadReservada ? 'Entregada' : 'Activa';
        updatedReservas = state.reservas.map((r) =>
          r.id === reservaId
            ? { ...r, cantidadEntregada: nuevaEntregada, estado: nuevoEstado }
            : r
        );
      } else {
        const disponible = prod.stockFisico - prod.stockReservado;
        if (qty > disponible) {
          notify(
            `Entrega directa supera stock disponible (${disponible}). Use una reserva activa o ingrese stock.`,
            'error'
          );
          return false;
        }
      }

      const updatedProductos = state.productos.map((p) =>
        p.id === productoId
          ? {
              ...p,
              stockFisico: p.stockFisico - qty,
              stockReservado: Math.max(0, p.stockReservado - reservedReduction),
            }
          : p
      );

      const odsObj = state.ods.find((o) => o.id === odsId);
      const tecObj = state.usuarios.find((u) => u.id === tecnicoId);

      const mov = {
        id: makeId('mov'),
        tipo: 'Salida',
        productoId,
        cantidad: qty,
        odsId,
        tecnicoId,
        fecha: getTodayISO(),
        nota:
          nota ||
          `Entrega a técnico ${tecObj?.nombre || ''} para ${odsObj?.codigo || ''}`,
      };

      dispatch({
        type: 'SET_INVENTARIO_BUNDLE',
        payload: {
          productos: updatedProductos,
          reservas: updatedReservas,
          movimientos: [mov, ...state.movimientos],
        },
      });

      if (odsObj) {
        const historial = [
          ...(odsObj.historial || []),
          {
            fecha: nowTimestamp(),
            usuario: currentUser?.nombre || 'Sistema',
            accion: `Entrega de ${qty}x ${prod.nombre} al técnico ${tecObj?.nombre || ''}`,
          },
        ];
        dispatch({ type: 'UPDATE_ODS', payload: { id: odsObj.id, historial } });
      }

      pushActividad('Inventario', `Salida de ${qty}x ${prod.nombre} para ${odsObj?.codigo || ''}`);
      notify(`Entrega de ${qty} unid. de ${prod.nombre} registrada.`);
      return true;
    },
    [state.productos, state.reservas, state.movimientos, state.ods, state.usuarios, currentUser, notify, pushActividad]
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
    aprobarCotizacion,
    rechazarCotizacion,
    addProducto,
    updateProducto,
    registrarEntradaStock,
    reservarStockManual,
    liberarReserva,
    entregarRepuesto,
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
