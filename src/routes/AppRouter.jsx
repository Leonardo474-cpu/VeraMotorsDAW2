import { lazy } from 'react';

import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

import {
  AuthLayout,
} from '../layouts/AuthLayout';

import {
  MainLayout,
} from '../layouts/MainLayout';

import {
  LoginPage,
} from '../pages/Login/LoginPage';

import {
  ProtectedRoute,
  PublicRoute,
} from './ProtectedRoute';

const DashboardPage = lazy(() =>
  import('../pages/Dashboard/DashboardPage')
    .then((module) => ({
      default: module.DashboardPage,
    })),
);

const ClientesPage = lazy(() =>
  import('../pages/Clientes/ClientesPage')
    .then((module) => ({
      default: module.ClientesPage,
    })),
);

const VehiculosPage = lazy(() =>
  import('../pages/Vehiculos/VehiculosPage')
    .then((module) => ({
      default: module.VehiculosPage,
    })),
);

const CitasPage = lazy(() =>
  import('../pages/Citas/CitasPage')
    .then((module) => ({
      default: module.CitasPage,
    })),
);

const OdsPage = lazy(() =>
  import('../pages/ODS/OdsPage')
    .then((module) => ({
      default: module.OdsPage,
    })),
);

const KanbanPage = lazy(() =>
  import('../pages/Kanban/KanbanPage')
    .then((module) => ({
      default: module.KanbanPage,
    })),
);

const DiagnosticosPage = lazy(() =>
  import('../pages/Diagnosticos/DiagnosticosPage')
    .then((module) => ({
      default: module.DiagnosticosPage,
    })),
);

const CotizacionesPage = lazy(() =>
  import('../pages/Cotizaciones/CotizacionesPage')
    .then((module) => ({
      default: module.CotizacionesPage,
    })),
);

const ReclamosPage = lazy(() =>
  import('../pages/Reclamos/ReclamosPage')
    .then((module) => ({
      default: module.ReclamosPage,
    })),
);

const CalificacionesPage = lazy(() =>
  import('../pages/Calificaciones/CalificacionesPage')
    .then((module) => ({
      default: module.CalificacionesPage,
    })),
);

const InventarioPage = lazy(() =>
  import('../pages/Inventario/InventarioPage')
    .then((module) => ({
      default: module.InventarioPage,
    })),
);

const UsuariosPage = lazy(() =>
  import('../pages/Usuarios/UsuariosPage')
    .then((module) => ({
      default: module.UsuariosPage,
    })),
);

const MarcasPage = lazy(() =>
  import('../pages/Marcas/MarcasPage')
    .then((module) => ({
      default: module.MarcasPage,
    })),
);

const ReportesPage = lazy(() =>
  import('../pages/Reportes/ReportesPage')
    .then((module) => ({
      default: module.ReportesPage,
    })),
);

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route element={<AuthLayout />}>
            <Route
              path="/login"
              element={<LoginPage />}
            />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route
              path="/"
              element={<DashboardPage />}
            />

            <Route
              path="/clientes"
              element={<ClientesPage />}
            />

            <Route
              path="/vehiculos"
              element={<VehiculosPage />}
            />

            <Route
              path="/citas"
              element={<CitasPage />}
            />

            <Route
              path="/ods"
              element={<OdsPage />}
            />

            <Route
              path="/kanban"
              element={<KanbanPage />}
            />

            <Route
              path="/diagnosticos"
              element={<DiagnosticosPage />}
            />

            <Route
              path="/cotizaciones"
              element={<CotizacionesPage />}
            />

            <Route
              path="/reclamos"
              element={<ReclamosPage />}
            />

            <Route
              path="/calificaciones"
              element={<CalificacionesPage />}
            />

            <Route
              path="/inventario"
              element={<InventarioPage />}
            />

            <Route
              path="/usuarios"
              element={<UsuariosPage />}
            />

            <Route
              path="/marcas"
              element={<MarcasPage />}
            />

            <Route
              path="/reportes"
              element={<ReportesPage />}
            />
          </Route>
        </Route>

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
