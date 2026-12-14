import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  FileText,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/app-context';
import { useAuth } from '../../context/auth-context';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../../utils/constants';
import { getClienteNombre } from '../../utils/formatters';
import { getLimaToday } from '../../utils/reportDates';
import { MENU_ITEMS } from './menuItems';
import './Header.css';

export function Header({ onOpenMobileMenu }) {
  const { signOut } = useAuth();
  const { notify } = useApp();
  const {
    currentUser,
    productos,
    citas,
    cotizaciones,
    ods,
    clientes,
    vehiculos,
    dataErrors,
    loadingData,
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [today, setToday] = useState(getLimaToday);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  async function handleLogout() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch {
      notify('No se pudo cerrar la sesión', 'error');
    } finally {
      setSigningOut(false);
    }
  }

  useEffect(() => {
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setToday(getLimaToday());
    }, 60000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const currentModule =
    MENU_ITEMS.find((m) => (m.path === '/' ? location.pathname === '/' : location.pathname.startsWith(m.path))) ||
    MENU_ITEMS[0];

  const allowed = ROLE_PERMISSIONS[currentUser?.rol] || [];
  const canViewInventory = allowed.includes('/inventario');
  const canViewAppointments = allowed.includes('/citas');
  const canViewBudgets = allowed.includes('/cotizaciones');

  const showInventoryAlerts = !loadingData && canViewInventory && !dataErrors.productos;
  const showAppointmentAlerts = !loadingData && canViewAppointments && !dataErrors.citas;
  const showBudgetAlerts = !loadingData && canViewBudgets && !dataErrors.cotizaciones;
  const alertsUnavailable = (
    (canViewInventory && dataErrors.productos) ||
    (canViewAppointments && dataErrors.citas) ||
    (canViewBudgets && dataErrors.cotizaciones)
  );

  const notifications = useMemo(() => {
    const list = [];

    if (showInventoryAlerts) {
      productos
        .filter((item) => item.activo && item.tipo !== 'SERVICIO' && item.stockDisponible <= item.stockMinimo)
        .forEach((item) => {
          list.push({
            id: `low-${item.id}`,
            title: `Stock bajo: ${item.nombre}`,
            subtitle: `Disponible: ${item.stockDisponible} (mín. ${item.stockMinimo})`,
            route: '/inventario',
            type: 'warning',
          });
        });
    }

    if (showAppointmentAlerts) {
      const count = citas.filter((cita) => cita.fecha === today && cita.estado === 'Pendiente').length;
      if (count > 0) {
        list.push({
          id: 'citas-hoy',
          title: `${count} cita(s) programadas para hoy`,
          subtitle: 'Revisar agenda del taller',
          route: '/citas',
          type: 'calendar',
        });
      }
    }

    if (showBudgetAlerts) {
      cotizaciones.filter((item) => item.estado === 'PENDIENTE').forEach((item) => {
        list.push({
          id: `presupuesto-${item.id}`,
          title: `${item.codigo} pendiente de aprobación`,
          subtitle: 'Decisión del cliente pendiente',
          route: '/cotizaciones',
          type: 'budget',
        });
      });
    }

    return list;
  }, [productos, citas, cotizaciones, today, showInventoryAlerts, showAppointmentAlerts, showBudgetAlerts]);

  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    const allowed = ROLE_PERMISSIONS[currentUser?.rol] || [];
    const results = [];

    if (allowed.includes('/ods')) {
      ods.forEach((o) => {
        const veh = vehiculos.find((v) => v.id === o.vehiculoId);
        if (
          o.codigo.toLowerCase().includes(q) ||
          String(o.numeroTicket ?? '').toLowerCase().includes(q) ||
          o.motivoIngreso?.toLowerCase().includes(q) ||
          veh?.placa.toLowerCase().includes(q)
        ) {
          results.push({
            id: `s-ods-${o.id}`,
            label: `${o.codigo} — ${veh?.placa || ''}`,
            tag: 'ODS',
            route: '/ods',
          });
        }
      });
    }

    if (allowed.includes('/clientes')) {
      clientes.forEach((c) => {
        const nom = getClienteNombre(c);
        if (nom.toLowerCase().includes(q) || c.numeroDocumento.includes(q)) {
          results.push({
            id: `s-cli-${c.id}`,
            label: `${nom} (${c.numeroDocumento})`,
            tag: 'Cliente',
            route: '/clientes',
          });
        }
      });
    }

    if (allowed.includes('/vehiculos')) {
      vehiculos.forEach((v) => {
        if (v.placa.toLowerCase().includes(q) || `${v.marca} ${v.modelo}`.toLowerCase().includes(q)) {
          results.push({
            id: `s-veh-${v.id}`,
            label: `${v.placa} — ${v.marca} ${v.modelo}`,
            tag: 'Vehículo',
            route: '/vehiculos',
          });
        }
      });
    }

    if (allowed.includes('/inventario')) {
      productos.forEach((p) => {
        if (p.nombre.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q)) {
          results.push({
            id: `s-prod-${p.id}`,
            label: `${p.codigo} — ${p.nombre}`,
            tag: 'Repuesto',
            route: '/inventario',
          });
        }
      });
    }

    return results.slice(0, 8);
  }, [searchTerm, currentUser, ods, clientes, vehiculos, productos]);

  const initials = (currentUser?.nombre || 'VM')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="topbar-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú"
        >
          <Menu size={19} />
        </button>
        <h1 className="topbar-module-title">{currentModule.label}</h1>
      </div>

      <div className="topbar-search" ref={searchRef}>
        <Search size={15} className="topbar-search-icon" />
        <input
          type="text"
          className="topbar-search-input"
          placeholder="Buscar ODS, placa, cliente o repuesto..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setSearchOpen(true);
          }}
          onFocus={() => setSearchOpen(true)}
        />
        {searchOpen && searchTerm.trim() && (
          <div className="topbar-search-dropdown">
            {searchResults.length === 0 ? (
              <div style={{ padding: '10px 12px', fontSize: 12.5, color: 'var(--text-muted)' }}>
                Sin resultados para "{searchTerm}"
              </div>
            ) : (
              searchResults.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  className="topbar-search-item"
                  onClick={() => {
                    navigate(res.route);
                    setSearchOpen(false);
                    setSearchTerm('');
                  }}
                >
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{res.label}</span>
                  <span className="badge badge-blue">{res.tag}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <div className="topbar-right">
        <div className="topbar-dropdown-wrap" ref={notifRef}>
          <button
            type="button"
            className="topbar-bell-btn"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            aria-label="Notificaciones"
          >
            <Bell size={18} />
            {notifications.length > 0 && (
              <span className="topbar-bell-badge">{notifications.length}</span>
            )}
          </button>

          {notifOpen && (
            <div className="topbar-popover">
              <div className="topbar-popover-header">
                <span>Notificaciones del Taller</span>
                {!loadingData && !alertsUnavailable && (
                  <span className="badge badge-blue">{notifications.length}</span>
                )}
              </div>
              <div className="topbar-notif-list">
                {(loadingData || alertsUnavailable || notifications.length === 0) && (
                  <div style={{ padding: 18, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12.5 }}>
                    {loadingData
                      ? 'Cargando alertas...'
                      : alertsUnavailable
                        ? 'Algunas alertas no están disponibles.'
                        : 'No hay alertas pendientes.'}
                  </div>
                )}
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className="topbar-notif-item"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate(n.route);
                    }}
                  >
                    {n.type === 'warning' ? (
                      <AlertTriangle size={16} color="#ea580c" style={{ flexShrink: 0, marginTop: 2 }} />
                    ) : n.type === 'calendar' ? (
                      <CalendarClock size={16} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
                    ) : (
                      <FileText size={16} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
                    )}
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{n.title}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{n.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="topbar-dropdown-wrap" ref={profileRef}>
          <button
            type="button"
            className="topbar-profile-btn"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
          >
            <div
              className="topbar-avatar"
              style={{ background: currentUser?.avatarColor || '#2563eb' }}
            >
              {initials}
            </div>
            <div className="topbar-user-info">
              <div className="topbar-user-name">{currentUser?.nombre}</div>
              <div className="topbar-user-role">
                {ROLE_LABELS[currentUser?.rol] || currentUser?.rol}
              </div>
            </div>
            <ChevronDown size={15} color="#64748b" />
          </button>

          {profileOpen && (
            <div className="topbar-popover" style={{ width: 280 }}>
              <div className="topbar-popover-header">
                <div>
                  <div style={{ fontSize: 13 }}>{currentUser?.nombre}</div>
                  <div style={{ fontSize: 11.5, fontWeight: 400, color: 'var(--text-muted)' }}>
                    {currentUser?.correo}
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-light)', marginTop: 4 }}>
                {(ROLE_PERMISSIONS[currentUser?.rol] || []).includes('/usuarios') && (
                  <button
                    type="button"
                    className="topbar-menu-item"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/usuarios');
                    }}
                  >
                    <ShieldCheck size={15} />
                    <span>Gestionar usuarios y roles</span>
                  </button>
                )}
                <button
                  type="button"
                  className="topbar-menu-item danger"
                  disabled={signingOut}
                  onClick={handleLogout}
                >
                  <LogOut size={15} />
                  <span>
                    {signingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
