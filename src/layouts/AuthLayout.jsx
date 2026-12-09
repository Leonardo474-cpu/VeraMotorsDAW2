import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #091324 0%, #162b4d 55%, #1e3a66 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <Outlet />
    </div>
  );
}
