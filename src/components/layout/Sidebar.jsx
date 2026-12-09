import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../../utils/constants';
import { BrandLogo } from '../common/BrandLogo';
import { MENU_ITEMS } from './menuItems';
import './Sidebar.css';

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { currentUser } = useApp();
  const allowedRoutes = ROLE_PERMISSIONS[currentUser?.rol] || ROLE_PERMISSIONS.ADMINISTRADOR;
  const visibleItems = MENU_ITEMS.filter((item) => allowedRoutes.includes(item.path));

  return (
    <>
      {mobileOpen && <div className="sidebar-overlay" onClick={onCloseMobile} />}
      <aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
      >
        <div className="sidebar-top">
          <BrandLogo collapsed={collapsed} />
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title="Colapsar menú"
            aria-label="Colapsar menú"
          >
            <ChevronLeft size={16} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Menú principal">
          {visibleItems.map((item, idx) => {
            const Icon = item.icon;
            const showSection = idx === 0 || visibleItems[idx - 1].section !== item.section;

            return (
              <div key={item.path}>
                {showSection && <div className="sidebar-section-label">{item.section}</div>}
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  onClick={onCloseMobile}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={18} />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {collapsed ? (
            <button
              type="button"
              className="sidebar-expand-btn"
              onClick={onToggleCollapse}
              title="Expandir menú"
              aria-label="Expandir menú"
            >
              <ChevronRight size={16} />
            </button>
          ) : (
            <div className="sidebar-role-pill">
              <span>Rol activo</span>
              <strong style={{ color: '#fff' }}>
                {ROLE_LABELS[currentUser?.rol] || currentUser?.rol}
              </strong>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
