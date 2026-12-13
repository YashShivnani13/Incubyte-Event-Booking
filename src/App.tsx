import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { HttpApiClient } from './client/api/httpClient.ts';
import type { IApiClient } from './client/api/types.ts';
import { LoadingSpinner } from './client/components/LoadingSpinner.tsx';
import { SiteFooter } from './client/components/SiteFooter.tsx';
import { Toast, type ToastMessage } from './client/components/Toast.tsx';
import { TopBar } from './client/components/TopBar.tsx';
import { AuthProvider, useAuth } from './client/context/AuthContext.tsx';
import { LanguageProvider } from './client/i18n/LanguageContext.tsx';
import { AdminDashboardPage } from './client/pages/AdminDashboardPage.tsx';
import { AdminScannerPage } from './client/pages/AdminScannerPage.tsx';
import { AuthPage } from './client/pages/AuthPage.tsx';
import { BookingsPage } from './client/pages/BookingsPage.tsx';
import { EventDetailPage } from './client/pages/EventDetailPage.tsx';
import { EventsPage } from './client/pages/EventsPage.tsx';

function FullscreenLoading() {
  return (
    <main className="min-h-screen flex items-center justify-center stagepass-doodle-bg">
      <LoadingSpinner size="lg" centered />
    </main>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  if (!authReady) {
    return <FullscreenLoading />;
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  if (!authReady) {
    return <FullscreenLoading />;
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  if (user.role !== 'admin') {
    return <Navigate to="/events" replace />;
  }
  return <>{children}</>;
}

function RequireAttendee({ children }: { children: ReactNode }) {
  const { user, authReady } = useAuth();
  if (!authReady) {
    return <FullscreenLoading />;
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  if (user.role === 'admin') {
    return <Navigate to="/scanner" replace />;
  }
  return <>{children}</>;
}

function HomeRedirect() {
  const { user, authReady } = useAuth();
  if (!authReady) {
    return <FullscreenLoading />;
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  return <Navigate to={user.role === 'admin' ? '/admin' : '/events'} replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  const location = useLocation();
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleNotify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showUserFooter = Boolean(user) && location.pathname === '/events';

  return (
    <div className="min-h-screen flex flex-col stagepass-doodle-bg text-slate-900">
      <TopBar onNotify={handleNotify} />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/events"
            element={
              <RequireAuth>
                <EventsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/events/:eventId"
            element={
              <RequireAuth>
                <EventDetailPage onNotify={handleNotify} />
              </RequireAuth>
            }
          />
          <Route
            path="/bookings"
            element={
              <RequireAttendee>
                <BookingsPage onNotify={handleNotify} />
              </RequireAttendee>
            }
          />
          <Route
            path="/scanner"
            element={
              <RequireAdmin>
                <AdminScannerPage onNotify={handleNotify} />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminDashboardPage onNotify={handleNotify} />
              </RequireAdmin>
            }
          />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </div>
      {showUserFooter && <SiteFooter onNotify={handleNotify} />}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export function StagepassRoot({ apiClient }: { apiClient?: IApiClient }) {
  const client = useMemo(() => apiClient ?? new HttpApiClient(), [apiClient]);
  return (
    <LanguageProvider>
      <AuthProvider api={client}>
        <AppRoutes />
      </AuthProvider>
    </LanguageProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StagepassRoot />
    </BrowserRouter>
  );
}
