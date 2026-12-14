import { useEffect, useState } from 'react';
import { AuthContext } from './auth-context';
import {
  getCurrentUser,
  login,
  logout,
  subscribeToAuth,
} from '../services/auth.service';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');

  useEffect(() => {
    let active = true;
    let version = 0;

    const unsubscribe = subscribeToAuth(async (firebaseUser) => {
      const currentVersion = ++version;

      if (!firebaseUser) {
        if (active) {
          setUser(null);
          setLoading(false);
        }

        return;
      }

      try {
        const profile = await getCurrentUser();

        if (active && currentVersion === version) {
          setUser(profile);
          setSessionError('');
        }
      } catch (error) {
        if (active && currentVersion === version) {
          setUser(null);
          setSessionError(
            error.message || 'No se pudo recuperar la sesión',
          );

          await logout().catch(() => {});
        }
      } finally {
        if (active && currentVersion === version) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function signIn(email, password) {
    setSessionError('');

    const profile = await login(email, password);

    setUser(profile);

    return profile;
  }

  async function signOut() {
    await logout();

    setUser(null);
    setSessionError('');
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionError,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
