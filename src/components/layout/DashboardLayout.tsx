import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  BarChart3,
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

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, restaurants, activeRestaurant, setActiveRestaurantId, isSuperAdmin, signOut } =
    useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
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
              {item.label}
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
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <span className="font-display text-base font-bold text-brand-600">
              Menu<span className="text-crimson-600">Media</span>
            </span>
            <InstallAppButton size="sm" variant="ghost" />
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
