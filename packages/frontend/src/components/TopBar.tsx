import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

export function TopBar({ onNotify }: { onNotify?: (msg: string) => void }) {
  const { session, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const linkClass = (path: string) => {
    const active = location.pathname === path;
    return `whitespace-nowrap shrink-0 text-sm font-medium transition-colors pb-0.5 ${
      active
        ? 'text-indigo-600 border-b-2 border-indigo-600'
        : 'text-slate-600 hover:text-slate-900'
    }`;
  };

  async function handleSignOut() {
    await signOut();
    onNotify?.('Signed out.');
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Stagepass
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-6">
          <Link to="/" className={linkClass('/')}>
            Events
          </Link>
          <Link to="/bookings" className={linkClass('/bookings')}>
            My Bookings
          </Link>
          {session?.isAdmin && (
            <Link to="/admin" className={linkClass('/admin')}>
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {session ? (
            <>
              <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
                {session.profile.displayName}
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
