import { ToastContainer } from './components/common/ToastContainer';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/auth-context';
import { AppRouter } from './routes/AppRouter';

function Application() {
  const { user } = useAuth();

  return (
    <AppProvider key={user?.id || 'anonymous'}>
      <AppRouter />
      <ToastContainer />
    </AppProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Application />
    </AuthProvider>
  );
}
