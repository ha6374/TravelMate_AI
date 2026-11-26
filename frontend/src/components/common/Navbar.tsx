import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
  MapPin,
  MessageSquare,
  CloudSun,
  Navigation,
  Wallet,
  ShieldAlert,
  Calendar,
  Image,
  LayoutDashboard,
  Sun,
  Moon,
  Monitor,
  Settings,
  User,
  LogOut,
  Menu,
  X,
  Briefcase
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUIStore, ThemeMode } from '../../store/uiStore';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuthStore();
  const { theme, resolvedTheme, setTheme, toggleTheme, openSettings, openSOSModal } = useUIStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close drawer automatically on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'AI Planner', path: '/planner', icon: Calendar },
    { name: 'Live Travel', path: '/live', icon: Navigation },
    { name: 'AI Chat', path: '/chat', icon: MessageSquare },
    { name: 'Nearby POIs', path: '/explore', icon: MapPin },
    { name: 'Routes', path: '/routes', icon: Compass },
    { name: 'Weather', path: '/weather', icon: CloudSun },
    { name: 'Budget', path: '/budget', icon: Wallet },
    { name: 'Safety Hub', path: '/safety', icon: ShieldAlert },
    { name: 'My Trips', path: '/trips', icon: Briefcase },
    { name: 'Memories', path: '/memories', icon: Image },
  ];

  const themeOptions: { mode: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { mode: 'light', label: 'Light', icon: Sun },
    { mode: 'dark', label: 'Dark', icon: Moon },
    { mode: 'system', label: 'System', icon: Monitor },
  ];

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-brand-surface/95 dark:bg-dark-card/95 backdrop-blur-md border-b border-brand-border dark:border-dark-border transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Row: Brand + Action Controls */}
        <div className="flex items-center justify-between h-16 gap-1.5 sm:gap-2">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
            <div className="w-8 h-8 xs:w-9 xs:h-9 sm:w-10 sm:h-10 rounded-xl bg-brand-navy dark:bg-brand-blue flex items-center justify-center text-white shrink-0 border border-brand-navy/10 dark:border-blue-400/20">
              <Compass className="w-4 h-4 xs:w-5 xs:h-5 text-brand-teal dark:text-white" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-sm xs:text-base sm:text-lg tracking-tight text-brand-navy dark:text-dark-text flex items-center gap-1 truncate">
                TravelMate <span className="text-brand-blue dark:text-blue-400">AI</span>
              </span>
              <span className="hidden sm:block text-[10px] tracking-wider uppercase text-brand-muted dark:text-dark-muted font-semibold -mt-0.5 truncate">
                Explore Smarter. Travel Better.
              </span>
            </div>
          </Link>

          {/* Desktop Right Action Controls (lg+) */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            {/* Theme Switcher: Light / Dark / System */}
            <div
              role="group"
              aria-label="Theme preference"
              className="inline-flex items-center p-1 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border"
            >
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => setTheme(opt.mode)}
                    aria-label={`Use ${opt.label} theme`}
                    aria-pressed={active}
                    title={`${opt.label} theme`}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-brand-surface dark:bg-dark-card text-brand-navy dark:text-dark-text shadow-xs border border-brand-border dark:border-dark-border'
                        : 'text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 ${
                        active && opt.mode === 'light'
                          ? 'text-amber-500'
                          : active && opt.mode === 'dark'
                          ? 'text-blue-400'
                          : active && opt.mode === 'system'
                          ? 'text-brand-teal'
                          : ''
                      }`}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={openSOSModal}
              title="Immediate SOS Emergency Assistance"
              aria-label="Open Emergency SOS Modal"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>SOS</span>
            </button>

            <button
              type="button"
              onClick={openSettings}
              aria-label="System Settings"
              title="System Settings & Integration Status"
              className="p-2 rounded-xl text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text hover:bg-brand-bg dark:hover:bg-dark-subtle border border-transparent hover:border-brand-border dark:hover:border-dark-border transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-2 ml-0.5">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:border-brand-blue transition-colors"
                >
                  {user?.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user.full_name || 'User avatar'}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-brand-blue text-white text-[11px] font-bold flex items-center justify-center">
                      {(user?.full_name || 'U').charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-brand-text dark:text-dark-text truncate max-w-[110px]">
                    {user?.full_name?.split(' ')[0] || 'Profile'}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  aria-label="Logout"
                  className="p-2 rounded-xl text-brand-muted dark:text-dark-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-navy dark:bg-brand-blue text-white text-xs font-bold hover:opacity-90 transition-opacity"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile & Tablet Action Cluster (< 1024px) */}
          <div className="flex lg:hidden items-center gap-1 xs:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-w-[36px] min-h-[36px] xs:min-w-[40px] xs:min-h-[40px] flex items-center justify-center rounded-xl text-brand-text dark:text-dark-text bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-brand-navy" />
              )}
            </button>
            <button
              type="button"
              onClick={openSOSModal}
              aria-label="Open Emergency SOS Modal"
              className="min-h-[36px] xs:min-h-[40px] px-2 xs:px-2.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>SOS</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="min-w-[36px] min-h-[36px] xs:min-w-[40px] xs:min-h-[40px] flex items-center justify-center rounded-xl text-brand-text dark:text-dark-text bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Desktop Sub-Nav Strip */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center justify-between gap-1 py-2 border-t border-brand-border dark:border-dark-border overflow-x-auto no-scrollbar"
        >
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.path ||
              (item.path === '/trips' && location.pathname.startsWith('/trips/'));
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-brand-blue text-white shadow-xs'
                    : 'text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text hover:bg-brand-bg dark:hover:bg-dark-subtle'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile & Tablet Drawer (< 1024px) */}
      {mobileMenuOpen && (
        <div
          data-testid="mobile-nav-drawer"
          className="lg:hidden border-t border-brand-border dark:border-dark-border bg-brand-surface dark:bg-dark-card px-4 pt-3 pb-6 space-y-1.5 max-h-[82vh] overflow-y-auto shadow-lg"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                location.pathname === item.path ||
                (item.path === '/trips' && location.pathname.startsWith('/trips/'));
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-brand-blue text-white'
                      : 'text-brand-text dark:text-dark-text hover:bg-brand-bg dark:hover:bg-dark-subtle'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>

          {/* Auth & Profile Controls */}
          <div className="pt-3 mt-3 border-t border-brand-border dark:border-dark-border space-y-3">
            {isAuthenticated ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-brand-text dark:text-dark-text bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex-1 min-w-0"
                >
                  <User className="w-4 h-4 shrink-0 text-brand-blue" />
                  <span className="truncate">{user?.full_name || 'Profile'}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-950/60"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 w-full px-4 py-3 min-h-[44px] rounded-xl bg-brand-navy dark:bg-brand-blue text-white text-sm font-bold"
                >
                  <User className="w-4 h-4" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 w-full px-4 py-3 min-h-[44px] rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text text-sm font-bold"
                >
                  <span>Create Account</span>
                </Link>
              </div>
            )}

            {/* Theme Selector & Settings inside Mobile Drawer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <div
                role="group"
                aria-label="Mobile theme preference"
                className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex-1"
              >
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = theme === opt.mode;
                  return (
                    <button
                      key={opt.mode}
                      type="button"
                      onClick={() => setTheme(opt.mode)}
                      aria-label={`Use ${opt.label} theme in menu`}
                      aria-pressed={active}
                      className={`flex items-center justify-center gap-1.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-brand-surface dark:bg-dark-card text-brand-text dark:text-dark-text shadow-xs border border-brand-border dark:border-dark-border'
                          : 'text-brand-muted dark:text-dark-muted'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openSettings();
                }}
                className="flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-brand-text dark:text-dark-text bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border"
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
