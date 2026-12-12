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
        { to: '/scanner', label: t.nav.qrScanner },
      ]
    : [
        { to: '/events', label: t.nav.events },
        { to: '/bookings', label: t.nav.bookings },
      ];

  return (
    <>
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">
          <Link
            to={isAdmin ? '/admin' : '/events'}
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <svg
              viewBox="0 0 28 28"
              className="w-7 h-7 text-blue-700 shrink-0"
              fill="none"
              aria-hidden="true"
            >
              <rect width="28" height="28" rx="7" fill="currentColor" />
              <path
                d="M8.5 10.5h11a1 1 0 0 1 1 1v1.25a1.25 1.25 0 0 0 0 2.5v1.25a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-1.25a1.25 1.25 0 0 0 0-2.5V11.5a1 1 0 0 1 1-1Z"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M12.5 10.5v7" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="2 2" />
            </svg>
            <span>{t.brand}</span>
          </Link>

          {!isMobile ? (
            <>
              <nav className="flex items-center gap-6 text-sm font-semibold">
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
                          ? 'border-blue-700 text-slate-900'
                          : 'border-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold inline-flex items-center justify-center shrink-0 uppercase"
                  >
                    {user.displayName
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join('') || 'U'}
                  </span>
                  <span className="text-sm font-medium text-slate-800 max-w-[160px] truncate">
                    {user.displayName}
                  </span>
                  {isAdmin && (
                    <span className="text-[11px] font-semibold text-blue-700">
                      {t.nav.adminTag}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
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
                className="w-11 h-11 flex items-center justify-center rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={t.nav.menu}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="w-11 h-11 flex items-center justify-center rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          )}
        </div>

        {isMobile && menuOpen && (
          <div className="border-t border-slate-200 bg-white px-3 py-3 space-y-2.5">
            <div className="text-xs font-medium text-slate-600 pb-2 border-b border-slate-200 truncate">
              {user.displayName} · {user.email}
            </div>
            <nav className="flex flex-col gap-1.5">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="min-h-[44px] flex items-center px-3 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-100"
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
                className="min-h-[44px] flex items-center gap-2 px-3 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-100 text-left cursor-pointer"
              >
                <Settings className="w-4 h-4 text-slate-700" aria-hidden="true" />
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
