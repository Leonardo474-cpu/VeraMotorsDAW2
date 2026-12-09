import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ROLE_LABELS } from '../../utils/constants';
import { BrandLogo } from '../../components/common/BrandLogo';
import './LoginPage.css';

export function LoginPage() {
  const { usuarios, switchUser, notify } = useApp();
  const navigate = useNavigate();

  const [correo, setCorreo] = useState('cmendoza@veramotors.com');
  const [password, setPassword] = useState('demo1234');
  const [showPass, setShowPass] = useState(false);
  const [selectedRole, setSelectedRole] = useState('ADMINISTRADOR');
  const [errors, setErrors] = useState({});

  const staffDemoUsers = usuarios.filter((u) => u.activo && u.rol !== 'CLIENTE');

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!correo.trim()) {
      nextErrors.correo = 'Ingrese su correo electrónico.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      nextErrors.correo = 'Ingrese un correo electrónico válido.';
    }
    if (!password.trim()) {
      nextErrors.password = 'Ingrese su contraseña.';
    } else if (password.trim().length < 4) {
      nextErrors.password = 'La contraseña debe tener al menos 4 caracteres.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const byEmail = usuarios.find(
      (u) => u.correo.toLowerCase() === correo.trim().toLowerCase()
    );
    const target =
      byEmail ||
      usuarios.find((u) => u.rol === selectedRole && u.activo) ||
      usuarios[0];

    if (!target.activo) {
      setErrors({ general: 'Este usuario se encuentra desactivado en la demostración.' });
      return;
    }

    switchUser(target.id);
    navigate('/');
  };

  const handleDemoQuickLogin = (user) => {
    setCorreo(user.correo);
    setSelectedRole(user.rol);
    setErrors({});
    switchUser(user.id);
    navigate('/');
  };

  const handleRoleSelectChange = (rol) => {
    setSelectedRole(rol);
    const match = usuarios.find((u) => u.rol === rol && u.activo);
    if (match) {
      setCorreo(match.correo);
      notify(`Formulario completado para rol ${ROLE_LABELS[rol]}`, 'info');
    }
  };

  return (
    <div className="login-card">
      <div className="login-form-side">
        <div style={{ marginBottom: 24 }}>
          <BrandLogo dark />
        </div>

        <h1 style={{ fontSize: 23, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>
          Bienvenido a VERAMOTORS ERP
        </h1>
        <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 22 }}>
          Sistema de gestión integral para operaciones de taller automotriz. Acceso simulado de demostración.
        </p>

        {errors.general && (
          <div className="alert-banner danger" style={{ marginBottom: 16 }}>
            {errors.general}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-role">
              Simular rol de acceso
            </label>
            <select
              id="login-role"
              className="form-control"
              value={selectedRole}
              onChange={(e) => handleRoleSelectChange(e.target.value)}
            >
              <option value="ADMINISTRADOR">Administrador (Acceso completo)</option>
              <option value="RECEPCIONISTA">Recepcionista / Asesor</option>
              <option value="TECNICO">Técnico Automotriz</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              Correo electrónico <span className="required">*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={16}
                color="#64748b"
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="login-email"
                type="email"
                className={`form-control ${errors.correo ? 'has-error' : ''}`}
                style={{ paddingLeft: 36 }}
                placeholder="usuario@veramotors.com"
                value={correo}
                onChange={(e) => {
                  setCorreo(e.target.value);
                  setErrors((prev) => ({ ...prev, correo: '', general: '' }));
                }}
              />
            </div>
            {errors.correo && <span className="form-error">{errors.correo}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-pass">
              Contraseña <span className="required">*</span>
            </label>
            <div className="password-wrap">
              <Lock
                size={16}
                color="#64748b"
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="login-pass"
                type={showPass ? 'text' : 'password'}
                className={`form-control ${errors.password ? 'has-error' : ''}`}
                style={{ paddingLeft: 36, paddingRight: 38 }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, password: '', general: '' }));
                }}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary" style={{ padding: '10px 16px', marginTop: 4 }}>
            <span>Iniciar sesión</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border-light)', textAlign: 'center' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/')}
          >
            Volver directamente al Dashboard sin cambiar sesión
          </button>
        </div>
      </div>

      <div className="login-demo-side">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#93c5fd', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
            <ShieldCheck size={16} />
            <span>Acceso rápido de demostración</span>
          </div>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>
            Prueba los permisos por rol
          </h2>
          <p style={{ fontSize: 12.5, color: '#cbd5e1', marginBottom: 16 }}>
            Selecciona cualquier perfil para ingresar al ERP y verificar cómo se adaptan el menú lateral y las acciones permitidas.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {staffDemoUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                className="demo-user-btn"
                onClick={() => handleDemoQuickLogin(u)}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{u.nombre}</div>
                  <div style={{ fontSize: 11.5, color: '#93c5fd' }}>
                    {ROLE_LABELS[u.rol]} • {u.correo}
                  </div>
                </div>
                <ArrowRight size={16} color="#93c5fd" />
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 11.5, color: '#94a3b8', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 14 }}>
          Demo Frontend en memoria • Sin autenticación real ni conexión a servidor externo.
        </div>
      </div>
    </div>
  );
}
