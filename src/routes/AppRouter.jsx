import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { MainLayout } from '../layouts/MainLayout';
import { CalificacionesPage } from '../pages/Calificaciones/CalificacionesPage';
import { CitasPage } from '../pages/Citas/CitasPage';
import { ClientesPage } from '../pages/Clientes/ClientesPage';
import { CotizacionesPage } from '../pages/Cotizaciones/CotizacionesPage';
import { DashboardPage } from '../pages/Dashboard/DashboardPage';
import { DiagnosticosPage } from '../pages/Diagnosticos/DiagnosticosPage';
import { InventarioPage } from '../pages/Inventario/InventarioPage';
import { KanbanPage } from '../pages/Kanban/KanbanPage';
import { LoginPage } from '../pages/Login/LoginPage';
import { OdsPage } from '../pages/ODS/OdsPage';
import { ReclamosPage } from '../pages/Reclamos/ReclamosPage';
import { ReportesPage } from '../pages/Reportes/ReportesPage';
import { UsuariosPage } from '../pages/Usuarios/UsuariosPage';
import { VehiculosPage } from '../pages/Vehiculos/VehiculosPage';
import { ProtectedRoute, PublicRoute } from './ProtectedRoute';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/clientes" element={<ClientesPage />} />
            <Route path="/vehiculos" element={<VehiculosPage />} />
            <Route path="/citas" element={<CitasPage />} />
            <Route path="/ods" element={<OdsPage />} />
            <Route path="/kanban" element={<KanbanPage />} />
            <Route path="/diagnosticos" element={<DiagnosticosPage />} />
            <Route path="/cotizaciones" element={<CotizacionesPage />} />
            <Route path="/reclamos" element={<ReclamosPage />} />
            <Route path="/calificaciones" element={<CalificacionesPage />} />
            <Route path="/inventario" element={<InventarioPage />} />
            <Route path="/usuarios" element={<UsuariosPage />} />
            <Route path="/reportes" element={<ReportesPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
