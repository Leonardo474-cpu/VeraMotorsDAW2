import { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/auth-context';
import { getAuthErrorMessage } from '../../services/auth.service';
import { BrandLogo } from '../../components/common/BrandLogo';
import './LoginPage.css';

export function LoginPage() {
  const { signIn, sessionError } = useAuth();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    const nextErrors = {};

    if (!correo.trim()) {
      nextErrors.correo = 'Ingrese su correo electrónico.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      nextErrors.correo = 'Ingrese un correo electrónico válido.';
    }

    if (!password) {
      nextErrors.password = 'Ingrese su contraseña.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      await signIn(correo, password);
    } catch (error) {
      setErrors({
        general: getAuthErrorMessage(error),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-card">
      <div className="login-form-side">
        <div style={{ marginBottom: 24 }}>
          <BrandLogo dark />
        </div>

        <h1
          style={{
            fontSize: 23,
            fontWeight: 800,
            color: 'var(--text-primary)',
            marginBottom: 6,
          }}
        >
          Bienvenido a VERAMOTORS ERP
        </h1>

        <p
          style={{
            fontSize: 13.5,
            color: 'var(--text-muted)',
            marginBottom: 22,
          }}
        >
          Ingrese sus credenciales para acceder al sistema de
          gestión del taller automotriz.
        </p>

        {(errors.general || sessionError) && (
          <div
            className="alert-banner danger"
            style={{ marginBottom: 16 }}
            role="alert"
          >
            {errors.general || sessionError}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 15,
          }}
        >
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              Correo electrónico <span className="required">*</span>
            </label>

            <div style={{ position: 'relative' }}>
              <Mail
                size={16}
                color="#64748b"
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              />

              <input
                id="login-email"
                type="email"
                autoComplete="username"
                className={`form-control ${errors.correo ? 'has-error' : ''}`}
                style={{ paddingLeft: 36 }}
                placeholder="usuario@veramotors.com"
                value={correo}
                disabled={submitting}
                onChange={(event) => {
                  setCorreo(event.target.value);
                  setErrors({});
                }}
              />
            </div>

            {errors.correo && (
              <span className="form-error">{errors.correo}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-pass">
              Contraseña <span className="required">*</span>
            </label>

            <div className="password-wrap">
              <Lock
                size={16}
                color="#64748b"
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              />

              <input
                id="login-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                className={`form-control ${errors.password ? 'has-error' : ''}`}
                style={{ paddingLeft: 36, paddingRight: 38 }}
                placeholder="••••••••"
                value={password}
                disabled={submitting}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setErrors({});
                }}
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPass((value) => !value)}
                aria-label={
                  showPass
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {errors.password && (
              <span className="form-error">{errors.password}</span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ padding: '10px 16px', marginTop: 4 }}
          >
            <span>
              {submitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </span>
            <ArrowRight size={16} />
          </button>
        </form>
      </div>

      <div className="login-demo-side">
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: '#93c5fd',
              fontSize: 12,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: 8,
            }}
          >
            <ShieldCheck size={16} />
            <span>Portal administrativo</span>
          </div>

          <h2
            style={{
              fontSize: 18,
              fontWeight: 700,
              marginBottom: 12,
            }}
          >
            Gestión integral del taller
          </h2>

          <p
            style={{
              fontSize: 13,
              lineHeight: 1.7,
              color: '#cbd5e1',
              marginBottom: 20,
            }}
          >
            Administre las órdenes de servicio, clientes,
            inventario y operaciones de VeraMotors desde
            una única plataforma.
          </p>

          {[
            'Administrador',
            'Recepcionista / Asesor',
            'Jefe de taller',
            'Técnico automotriz',
          ].map((role) => (
            <div
              key={role}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 0',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
                fontSize: 13,
              }}
            >
              <ShieldCheck size={17} color="#93c5fd" />
              <span>{role}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            fontSize: 11.5,
            color: '#94a3b8',
            borderTop: '1px solid rgba(255,255,255,0.1)',
            paddingTop: 14,
          }}
        >
          Acceso exclusivo para personal autorizado.
        </div>
      </div>
    </div>
  );
}
