import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  fetchCurrentUser,
  getCurrentUser,
  getToken,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getCurrentUser());

  // On first load, check the stored token with the backend.
  // Only a 401 signs the user out, so a stopped backend does not log you out.
  useEffect(() => {
    if (!getToken()) return undefined;
    let cancelled = false;

    fetchCurrentUser().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setUser(result.user);
      } else if (result.unauthorized) {
        logoutUser();
        setUser(null);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const result = await loginUser(credentials);
    if (result.ok) setUser(result.user);
    return result;
  }, []);

  const register = useCallback(async (details) => {
    const result = await registerUser(details);
    if (result.ok) setUser(result.user);
    return result;
  }, []);

  const logout = useCallback(() => {
    logoutUser();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
