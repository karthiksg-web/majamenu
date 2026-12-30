import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { CookieConsentBanner } from './CookieConsentBanner';
import { FirebaseBanner } from './FirebaseBanner';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';

const navLinks = [
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/pricing', label: 'Free Plan' },
];

export function MarketingLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <FirebaseBanner />
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav className="hidden items-center gap-6 md:flex">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive ? 'text-brand-600' : 'text-slate-600 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <InstallAppButton />
            {user ? (
              <Link to="/app">
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm">Create Free Menu</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  {item.label}
                </Link>
              ))}
              <hr className="border-slate-200" />
              <InstallAppButton className="w-full justify-center" />
              {user ? (
                <Link to="/app" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Open Dashboard</Button>
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/signup" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full">Sign Up</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div className="space-y-2">
              <BrandLogo />
              <p className="max-w-sm text-sm text-slate-500">
                Free, open-source QR digital menus for hotels, restaurants, cafés, bakeries, juice
                shops, and food trucks. Zero ads on customer menus.
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-sm text-slate-600">
              <Link to="/features" className="hover:text-brand-600">
                Features
              </Link>
              <Link to="/how-it-works" className="hover:text-brand-600">
                How It Works
              </Link>
              <Link to="/pricing" className="hover:text-brand-600">
                Free Plan
              </Link>
              <Link to="/staff" className="hover:text-brand-600">
                Staff Portal
              </Link>
              <Link to="/privacy" className="hover:text-brand-600">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-brand-600">
                Terms
              </Link>
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-2 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Maja Menu. Released under the MIT License.</span>
            <span>
              Built by <strong className="font-semibold text-slate-600">Karthik Sulakhe</strong> ·
              Contribute or send love:{' '}
              <a
                href="mailto:projects.karthiksulakhe@gmail.com"
                className="font-medium text-brand-600 hover:underline"
              >
                projects.karthiksulakhe@gmail.com
              </a>
            </span>
          </div>
        </div>
      </footer>
      <CookieConsentBanner />
    </div>
  );
}
