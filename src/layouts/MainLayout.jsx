import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../utils/constants';
import { Header } from '../components/layout/Header';
import { Sidebar } from '../components/layout/Sidebar';
import './MainLayout.css';

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser, switchUser, usuarios } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const allowed = ROLE_PERMISSIONS[currentUser?.rol] || [];
  const hasAccess = allowed.some((route) =>
    route === '/' ? location.pathname === '/' : location.pathname.startsWith(route)
  );

  return (
    <div className={`main-layout ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="main-content-wrap">
        <Header onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="main-body">
          {hasAccess ? (
            <Outlet />
          ) : (
            <div className="card" style={{ maxWidth: 560, margin: '40px auto', padding: 32, textAlign: 'center' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  background: 'var(--orange-50)',
                  color: 'var(--orange-600)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px',
                }}
              >
                <ShieldAlert size={28} />
              </div>
              <h2 style={{ fontSize: 18, marginBottom: 8 }}>Acceso restringido en modo demostración</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 18 }}>
                El rol actual <strong>{ROLE_LABELS[currentUser?.rol]}</strong> no tiene acceso al módulo{' '}
                <code>{location.pathname}</code> en esta simulación de permisos.
                {currentUser?.rol === 'CLIENTE' &&
                  ' La experiencia para clientes finales corresponde a la app móvil fuera de este portal administrativo.'}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                {currentUser?.rol !== 'CLIENTE' ? (
                  <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>
                    Ir al Dashboard
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    const admin = usuarios.find((u) => u.rol === 'ADMINISTRADOR' && u.activo);
                    if (admin) switchUser(admin.id);
                    navigate('/');
                  }}
                >
                  Cambiar a Administrador Demo
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
