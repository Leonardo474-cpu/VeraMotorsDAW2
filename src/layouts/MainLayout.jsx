import { Suspense, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../context/app-context';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../utils/constants';
import { Header } from '../components/layout/Header';
import { Sidebar } from '../components/layout/Sidebar';
import { PageLoading } from '../components/common/PageLoading';
import { RouteErrorBoundary } from '../components/common/RouteErrorBoundary';
import './MainLayout.css';

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { currentUser } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const allowed = ROLE_PERMISSIONS[currentUser?.rol] || [];
  const hasAccess = allowed.includes(location.pathname);

  return (
    <div className={`main-layout ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="main-content-wrap">
        <Header onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="main-body">
          {hasAccess ? (
            <RouteErrorBoundary key={location.pathname}>
              <Suspense fallback={<PageLoading />}>
                <Outlet />
              </Suspense>
            </RouteErrorBoundary>
          ) : (
            <div
              className="card"
              style={{
                maxWidth: 560,
                margin: '40px auto',
                padding: 32,
                textAlign: 'center',
              }}
            >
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

              <h2 style={{ fontSize: 18, marginBottom: 8 }}>
                Acceso restringido
              </h2>

              <p
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: 13.5,
                  marginBottom: 18,
                }}
              >
                El rol <strong>{ROLE_LABELS[currentUser?.rol]}</strong>
                {' '}no tiene acceso a este módulo.
              </p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('/')}
              >
                Ir al Dashboard
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
