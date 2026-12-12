import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Settings, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useIsMobile } from '../hooks/useIsMobile.ts';
import { useI18n } from '../i18n/LanguageContext.tsx';
import { SettingsModal } from './SettingsModal.tsx';

export function TopBar({
  onNotify,
}: {
  onNotify?: (type: 'success' | 'error', text: string) => void;
}) {
  const { user } = useAuth();
  const { t } = useI18n();
  const isMobile = useIsMobile(768);
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  if (!user) {
    return null;
  }

  const isAdmin = user.role === 'admin';
  const navItems = isAdmin
    ? [
        { to: '/admin', label: t.nav.adminDashboard },
        { to: '/events', label: t.nav.events },
        { to: '/bookings', label: t.nav.bookings },
      ]
    : [
        { to: '/events', label: t.nav.events },
        { to: '/bookings', label: t.nav.bookings },
      ];

  return (
    <>
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link
            to={isAdmin ? '/admin' : '/events'}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {t.brand}
          </Link>

          {!isMobile ? (
            <>
              <nav className="flex items-center gap-6 text-sm font-medium">
                {navItems.map((item) => {
                  const active =
                    location.pathname === item.to ||
                    (item.to === '/events' && location.pathname.startsWith('/events/'));
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                        active
                          ? 'border-indigo-600 text-slate-900'
                          : 'border-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm text-slate-600 max-w-[160px] truncate">
                  {user.displayName}
                </span>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                >
                  <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.nav.settings}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label={t.nav.settings}
                onClick={() => setSettingsOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={t.nav.menu}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="w-11 h-11 flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          )}
        </div>

        {isMobile && menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="text-xs text-slate-500 pb-2 border-b border-slate-100">
              {user.displayName} · {user.email}
            </div>
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="min-h-[44px] flex items-center px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSettingsOpen(true);
                }}
                className="min-h-[44px] flex items-center gap-2 px-3 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-100 text-left"
              >
                <Settings className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>{t.nav.settings}</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onNotify={onNotify}
        />
      )}
    </>
  );
}
