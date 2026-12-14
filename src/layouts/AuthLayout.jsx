import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="auth-layout">
      <video
        className="auth-video-background"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
      >
        <source
          src="/videos/auto-fondo.mp4"
          type="video/mp4"
        />
      </video>

      <div
        className="auth-video-overlay"
        aria-hidden="true"
      />

      <div className="auth-content">
        <Outlet />
      </div>
    </div>
  );
}
