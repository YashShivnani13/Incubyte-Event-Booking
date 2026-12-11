import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthSession } from '../services/AuthService.ts';
import { useServices } from './ServicesContext.tsx';

interface AuthContextValue {
  session: AuthSession | null;
  authReady: boolean;
  registerWithEmail: (displayName: string, email: string, password: string) => Promise<AuthSession>;
  signInWithEmail: (email: string, password: string) => Promise<AuthSession>;
  signInWithGoogle: () => Promise<AuthSession>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { authService } = useServices();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = authService.subscribeAuthSession((nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [authService]);

  const registerWithEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      const next = await authService.registerWithEmail(displayName, email, password);
      setSession(next);
      setAuthReady(true);
      return next;
    },
    [authService],
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const next = await authService.signInWithEmail(email, password);
      setSession(next);
      setAuthReady(true);
      return next;
    },
    [authService],
  );

  const signInWithGoogle = useCallback(async () => {
    const next = await authService.signInWithGoogle();
    setSession(next);
    setAuthReady(true);
    return next;
  }, [authService]);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setSession(null);
  }, [authService]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      authReady,
      registerWithEmail,
      signInWithEmail,
      signInWithGoogle,
      signOut,
    }),
    [session, authReady, registerWithEmail, signInWithEmail, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
