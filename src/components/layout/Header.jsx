import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  ChevronDown,
  FileText,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../../utils/constants';
import { getClienteNombre, getTodayISO } from '../../utils/formatters';
import { MENU_ITEMS } from './menuItems';
import './Header.css';

export function Header({ onOpenMobileMenu }) {
  const {
    currentUser,
    usuarios,
    switchUser,
    productos,
    cotizaciones,
    citas,
    ods,
    clientes,
    vehiculos,
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const currentModule =
    MENU_ITEMS.find((m) => (m.path === '/' ? location.pathname === '/' : location.pathname.startsWith(m.path))) ||
    MENU_ITEMS[0];

  const today = getTodayISO();

  const notifications = useMemo(() => {
    const list = [];
    const lowStock = productos.filter((p) => p.stockFisico - p.stockReservado <= p.stockMinimo);
    lowStock.forEach((p) => {
      list.push({
        id: `low-${p.id}`,
        title: `Stock bajo: ${p.nombre}`,
        subtitle: `Disponible: ${p.stockFisico - p.stockReservado} (mín. ${p.stockMinimo})`,
        route: '/inventario',
        type: 'warning',
      });
    });

    const pendingQuotes = cotizaciones.filter((c) => c.estado === 'Pendiente de aprobación');
    pendingQuotes.forEach((c) => {
      list.push({
        id: `cot-${c.id}`,
        title: `${c.codigo} pendiente de aprobación`,
        subtitle: 'Requiere confirmación del cliente',
        route: '/cotizaciones',
        type: 'info',
      });
    });

    const todayCitas = citas.filter((c) => c.fecha === today && (c.estado === 'Pendiente' || c.estado === 'Confirmada'));
    if (todayCitas.length > 0) {
      list.push({
        id: 'citas-hoy',
        title: `${todayCitas.length} cita(s) programadas para hoy`,
        subtitle: 'Revisar agenda del taller',
        route: '/citas',
        type: 'calendar',
      });
    }
    return list;
  }, [productos, cotizaciones, citas, today]);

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
          o.motivoIngreso.toLowerCase().includes(q) ||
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
                <span className="badge badge-blue">{notifications.length}</span>
              </div>
              <div className="topbar-notif-list">
                {notifications.length === 0 ? (
                  <div style={{ padding: 18, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12.5 }}>
                    No hay alertas pendientes.
                  </div>
                ) : (
                  notifications.map((n) => (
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
                  ))
                )}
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

              <div style={{ padding: '8px 14px 4px', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Cambiar usuario demo (Rol)
              </div>
              <div style={{ maxHeight: 190, overflowY: 'auto' }}>
                {usuarios
                  .filter((u) => u.activo && u.rol !== 'CLIENTE')
                  .map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className="topbar-menu-item"
                      onClick={() => {
                        switchUser(u.id);
                        setProfileOpen(false);
                        navigate('/');
                      }}
                    >
                      <UserCheck
                        size={15}
                        color={u.id === currentUser?.id ? '#2563eb' : '#94a3b8'}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: u.id === currentUser?.id ? 700 : 500, fontSize: 12.5 }}>
                          {u.nombre}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {ROLE_LABELS[u.rol]}
                        </div>
                      </div>
                    </button>
                  ))}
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
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/login');
                  }}
                >
                  <LogOut size={15} />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
