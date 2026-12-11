import { useCallback, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Toast, type ToastMessage } from './components/Toast.tsx';
import { TopBar } from './components/TopBar.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { AdminConsolePage } from './pages/AdminConsolePage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { EventDetailsPage } from './pages/EventDetailsPage.tsx';
import { MarketplacePage } from './pages/MarketplacePage.tsx';
import { MyBookingsPage } from './pages/MyBookingsPage.tsx';

export function StagepassAppShell() {
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <div className="min-h-screen bg-[#FAFAFB] text-slate-900 flex flex-col">
          <TopBar onNotify={(msg) => notify('success', msg)} />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<MarketplacePage onNotify={notify} />} />
              <Route path="/events/:eventId" element={<EventDetailsPage onNotify={notify} />} />
              <Route path="/auth" element={<AuthPage onNotify={notify} />} />
              <Route path="/bookings" element={<MyBookingsPage onNotify={notify} />} />
              <Route path="/admin" element={<AdminConsolePage onNotify={notify} />} />
            </Routes>
          </div>
          <footer className="border-t border-slate-200 bg-white mt-12">
            <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <span>Stagepass Event Ticketing</span>
              <span>Verified seat inventory · INR pricing</span>
            </div>
          </footer>
          <Toast toast={toast} onDismiss={() => setToast(null)} />
        </div>
      </AuthProvider>
    </ErrorBoundary>
  );
}
