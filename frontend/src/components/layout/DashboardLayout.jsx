import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Sparkles,
  History,
  BarChart3,
  Map,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Compass,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import ThemeToggle from '../ui/ThemeToggle';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/setup', label: 'New Interview', icon: Sparkles },
  { path: '/history', label: 'Interview History', icon: History },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/roadmap', label: 'AI Roadmap', icon: Map },
  { path: '/features', label: 'Features', icon: Compass },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const SidebarContent = ({
  isMobile = false,
  collapsed,
  setCollapsed,
  setMobileOpen,
  pathname,
  user,
  isDemoUser,
  initials,
  logout,
}) => {
  const isCompact = collapsed && !isMobile;

  return (
    <div className="flex flex-col h-full bg-surface border-r border-border">
      {/* Top Brand + Collapse */}
      <div
        className={`flex items-center h-16 px-4 border-b border-border ${
          isCompact ? 'justify-center' : 'justify-between'
        }`}
      >
        <Link
          to="/dashboard"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center text-white font-bold text-xs shadow-accent flex-shrink-0">
            IF
          </div>
          {!isCompact && (
            <span className="font-bold text-[15px] tracking-tight text-text-primary truncate">
              Interview<span className="text-accent">Forge</span>
            </span>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated transition-colors"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        ) : (
          !isCompact && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated transition-colors"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose size={16} />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed */}
      {isCompact && (
        <div className="px-3 pt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated transition-colors"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeftOpen size={16} />
          </button>
        </div>
      )}

      {/* Nav Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main Navigation">
        {!isCompact && (
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
            Workspace
          </p>
        )}
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
          const active =
            pathname === path ||
            (path === '/history' && pathname === '/feedback');

          return (
            <Link
              key={path}
              to={path}
              onClick={() => isMobile && setMobileOpen(false)}
              title={isCompact ? label : undefined}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 ${
                isCompact ? 'justify-center' : ''
              } ${
                active
                  ? 'bg-accent-subtle text-accent font-semibold'
                  : 'text-text-muted font-medium hover:text-text-primary hover:bg-elevated/80'
              }`}
            >
              <Icon
                size={18}
                className={`flex-shrink-0 transition-colors ${
                  active ? 'text-accent' : 'text-text-subtle group-hover:text-text-primary'
                }`}
              />
              {!isCompact && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Theme Switcher + User Profile + Sign Out */}
      <div className="p-3 border-t border-border space-y-2.5">
        <div className={isCompact ? 'flex justify-center' : ''}>
          {isCompact ? <ThemeToggle variant="icon" /> : <ThemeToggle variant="segmented" />}
        </div>

        <div
          className={`flex items-center gap-2.5 p-2 rounded-xl bg-base border border-border ${
            isCompact ? 'justify-center' : ''
          }`}
        >
          <div className="w-8 h-8 rounded-lg border tone-accent flex items-center justify-center text-xs font-bold flex-shrink-0">
            {initials}
          </div>
          {!isCompact && (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-semibold text-text-primary truncate">
                  {user?.name || 'User'}
                </p>
                {isDemoUser && (
                  <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-md border tone-success flex-shrink-0">
                    Demo
                  </span>
                )}
              </div>
              <p className="text-[11px] text-text-muted truncate">{user?.email}</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={logout}
          title={isCompact ? 'Sign out' : undefined}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-text-muted hover:text-danger hover:bg-danger-subtle transition-colors ${
            isCompact ? 'justify-center' : ''
          }`}
        >
          <LogOut size={15} className="flex-shrink-0" />
          {!isCompact && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );
};

const DashboardLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDemoUser = user?.email === 'demo@interviewforge.ai';
  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sidebarProps = {
    collapsed,
    setCollapsed,
    setMobileOpen,
    pathname: location.pathname,
    user,
    isDemoUser,
    initials,
    logout,
  };

  return (
    <div className="min-h-screen bg-base flex flex-col lg:flex-row">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block flex-shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        <div
          className={`fixed top-0 left-0 bottom-0 z-30 transition-all duration-200 ${
            collapsed ? 'w-[74px]' : 'w-64'
          }`}
        >
          <SidebarContent {...sidebarProps} />
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-surface/95 backdrop-blur border-b border-border px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated transition-colors"
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center text-white font-bold text-xs">
              IF
            </div>
            <span className="font-bold text-sm text-text-primary">
              Interview<span className="text-accent">Forge</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle variant="icon" />
          <Link
            to="/setup"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-medium shadow-sm"
          >
            <Sparkles size={13} />
            Practice
          </Link>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[84vw] h-full z-10 animate-slide-in">
            <SidebarContent {...sidebarProps} isMobile />
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
