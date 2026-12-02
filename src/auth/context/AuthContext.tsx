import { useState, useEffect, useMemo, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { User, Credentials } from '../types/auth.types';
import { ApiAuthStrategy } from '../services/ApiAuthService';
import { ensureFreshToken, expireStoredSession, isAccessTokenValid, scheduleSessionRefresh } from '../../services/api/http';
import { AuthContext } from './auth-context';
import type { AuthContextValue } from './auth-context';

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const authStrategy = useMemo(() => new ApiAuthStrategy(), []);
  
  useEffect(() => {
    const SESSION_EXPIRED_EVENT = 'auth:session-expired';

    const onSessionExpired = () => setUser(null);
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);

    const loadSession = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        const userStr = localStorage.getItem('auth_user');

        if (token && userStr) {
          // Si el access token expiró con la app cerrada, intentar
          // refrescar antes de restaurar la sesión.
          await ensureFreshToken().catch(() => {});
          // F-08: si el refresh no produjo un token vigente, NO restaurar
          // la sesión — quedaría "logueado" con un JWT inválido y todas
          // las llamadas fallarían con 401->session-expired después.
          if (isAccessTokenValid()) {
            setUser(JSON.parse(userStr));
            scheduleSessionRefresh();
          } else {
            expireStoredSession();
          }
        }
      } catch (error) {
        console.error('Error cargando sesión:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSession();

    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
  }, []);
  
  const login = useCallback(async (credentials: Credentials) => {
    const result = await authStrategy.login(credentials);
    if (result.success && result.user) {
      setUser(result.user);
    } else {
      throw new Error(result.error || 'Error al iniciar sesión');
    }
  }, [authStrategy]);
  
  const register = useCallback(async (name: string, username: string, email: string, password: string) => {
    const result = await authStrategy.register(name, username, email, password);
    if (result.success && result.user) {
      setUser(result.user);
    } else {
      throw new Error(result.error || 'Error al registrar usuario');
    }
  }, [authStrategy]);
  
  const logout = useCallback(async () => {
    await authStrategy.logout();
    setUser(null);
  }, [authStrategy]);

  const updateProfile = useCallback(async (data: { email?: string; full_name?: string; password?: string }) => {
    const updatedUser = await authStrategy.updateProfile(data);
    setUser(updatedUser);
    return updatedUser;
  }, [authStrategy]);

  const value: AuthContextValue = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    register,
    updateProfile
  };
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
