import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { PublicUser } from '../../shared/types.ts';
import type { IApiClient } from '../api/types.ts';

interface AuthContextValue {
  api: IApiClient;
  user: PublicUser | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<PublicUser>;
  demoUserLogin: () => Promise<PublicUser>;
  register: (input: { displayName: string; email: string; password: string }) => Promise<PublicUser>;
  updateProfile: (input: { displayName: string }) => Promise<PublicUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  api,
  children,
}: {
  api: IApiClient;
  children: ReactNode;
}) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    void api
      .getSessionUser()
      .then((sessionUser) => {
        if (active) {
          setUser(sessionUser);
          setAuthReady(true);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setAuthReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [api]);

  const login = useCallback(
    async (email: string, password: string) => {
      const next = await api.login(email, password);
      setUser(next);
      return next;
    },
    [api],
  );

  const demoUserLogin = useCallback(async () => {
    const next = await api.demoUserLogin();
    setUser(next);
    return next;
  }, [api]);

  const register = useCallback(
    async (input: { displayName: string; email: string; password: string }) => {
      const next = await api.register(input);
      setUser(next);
      return next;
    },
    [api],
  );

  const updateProfile = useCallback(
    async (input: { displayName: string }) => {
      const next = await api.updateProfile(input);
      setUser(next);
      return next;
    },
    [api],
  );

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, [api]);

  return (
    <AuthContext.Provider
      value={{ api, user, authReady, login, demoUserLogin, register, updateProfile, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider.');
  }
  return ctx;
}
