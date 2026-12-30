import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BellOff,
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Palette,
  Printer,
  Settings,
  ShieldCheck,
  Store,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { FirebaseBanner } from './FirebaseBanner';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';
import { useAuth } from '@/contexts/AuthContext';
import { OrderAlertProvider, useOptionalOrderAlerts } from '@/contexts/OrderAlertContext';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/restaurant', label: 'Restaurant Profile', icon: Store },
  { to: '/app/menus', label: 'Menus', icon: BookOpen },
  { to: '/app/appearance', label: 'Appearance', icon: Palette },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/orders', label: 'Orders & KOT', icon: ClipboardList },
  { to: '/app/printers', label: 'Thermal Printers', icon: Printer },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

function DashboardShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, restaurants, activeRestaurant, setActiveRestaurantId, isSuperAdmin, signOut } =
    useAuth();
  const orderAlerts = useOptionalOrderAlerts();
  const pendingCount = orderAlerts?.pendingCount ?? 0;
  const soundEnabled = orderAlerts?.prefs.enabled ?? true;
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const handleToggleSound = () => {
    if (!orderAlerts) return;
    orderAlerts.updatePrefs({ enabled: !soundEnabled });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <BrandLogo to="/app" />
        <button
          type="button"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {restaurants.length > 0 && (
        <div className="border-b border-slate-200 p-3">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Active Business
          </label>
          <select
            value={activeRestaurant?.id ?? ''}
            onChange={(e) => setActiveRestaurantId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm font-medium text-slate-800 focus:border-brand-600 focus:outline-none"
          >
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isOrdersItem = item.to === '/app/orders';
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {isOrdersItem && pendingCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white animate-pulse">
                  {pendingCount}
                </span>
              )}
            </NavLink>
          );
        })}

        <div className="pt-4">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Sub-Platforms
          </p>
          <Link
            to="/staff"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <Users className="h-4 w-4 shrink-0" />
            Staff Portal
          </Link>
          {isSuperAdmin && (
            <Link
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" />
              Platform Admin
            </Link>
          )}
        </div>
      </nav>

      <div className="border-t border-slate-200 p-3 space-y-2">
        {orderAlerts && activeRestaurant && (
          <button
            type="button"
            onClick={handleToggleSound}
            className={cn(
              'flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
              soundEnabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            )}
          >
            <span className="flex items-center gap-2">
              {soundEnabled ? (
                <Bell className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <BellOff className="h-3.5 w-3.5 text-slate-400" />
              )}
              QR Order Sound
            </span>
            <span className="font-semibold">{soundEnabled ? 'ON' : 'Muted'}</span>
          </button>
        )}
        <InstallAppButton className="w-full justify-center" />
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <p className="truncate text-sm font-semibold text-slate-800">
            {profile?.displayName || 'Restaurant Owner'}
          </p>
          {profile?.registrationNumber && (
            <p className="font-mono text-[11px] text-brand-700">
              Reg ID: {profile.registrationNumber}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
        <p className="px-3 pt-1 text-center text-[10px] text-slate-400">
          Built by{' '}
          <a
            href="mailto:projects.karthiksulakhe@gmail.com"
            className="font-medium text-slate-500 hover:text-brand-600 hover:underline"
            title="Contribute or contact Karthik Sulakhe"
          >
            Karthik Sulakhe
          </a>
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <FirebaseBanner />
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block">
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 lg:hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSidebarOpen(false);
            }}
          >
            <aside className="h-full w-72 max-w-[85vw] shadow-xl">{sidebarContent}</aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <MenuIcon className="h-5 w-5" />
              {pendingCount > 0 && (
                <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
              )}
            </button>
            <span className="font-display text-base font-bold text-brand-600">
              Maja<span className="text-crimson-600">Menu</span>
            </span>
            <div className="flex items-center gap-1">
              {orderAlerts && activeRestaurant && (
                <button
                  type="button"
                  onClick={handleToggleSound}
                  aria-label={soundEnabled ? 'Mute QR order sound' : 'Enable QR order sound'}
                  className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                >
                  {soundEnabled ? (
                    <Bell className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <BellOff className="h-4 w-4 text-slate-400" />
                  )}
                </button>
              )}
              <InstallAppButton size="sm" variant="ghost" />
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

export function DashboardLayout() {
  return (
    <OrderAlertProvider>
      <DashboardShell />
    </OrderAlertProvider>
  );
}
