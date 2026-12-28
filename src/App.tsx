import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

// Public customer menu & QR resolver stay ultra-lightweight via route-level lazy loading
const HomePage = lazy(() =>
  import('@/pages/marketing/HomePage').then((m) => ({ default: m.HomePage }))
);
const FeaturesPage = lazy(() =>
  import('@/pages/marketing/FeaturesPage').then((m) => ({ default: m.FeaturesPage }))
);
const HowItWorksPage = lazy(() =>
  import('@/pages/marketing/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage }))
);
const PricingPage = lazy(() =>
  import('@/pages/marketing/PricingPage').then((m) => ({ default: m.PricingPage }))
);
const PrivacyPage = lazy(() =>
  import('@/pages/marketing/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import('@/pages/marketing/TermsPage').then((m) => ({ default: m.TermsPage }))
);

const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import('@/pages/auth/SignupPage').then((m) => ({ default: m.SignupPage }))
);

const DashboardOverviewPage = lazy(() =>
  import('@/pages/dashboard/DashboardOverviewPage').then((m) => ({
    default: m.DashboardOverviewPage,
  }))
);
const RestaurantProfilePage = lazy(() =>
  import('@/pages/dashboard/RestaurantProfilePage').then((m) => ({
    default: m.RestaurantProfilePage,
  }))
);
const MenusListPage = lazy(() =>
  import('@/pages/dashboard/MenusListPage').then((m) => ({ default: m.MenusListPage }))
);
const MenuEditorPage = lazy(() =>
  import('@/pages/dashboard/MenuEditorPage').then((m) => ({ default: m.MenuEditorPage }))
);
const MenuQrPage = lazy(() =>
  import('@/pages/dashboard/MenuQrPage').then((m) => ({ default: m.MenuQrPage }))
);
const AppearancePage = lazy(() =>
  import('@/pages/dashboard/AppearancePage').then((m) => ({ default: m.AppearancePage }))
);
const AnalyticsPage = lazy(() =>
  import('@/pages/dashboard/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const OrdersPage = lazy(() =>
  import('@/pages/dashboard/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const PrintersPage = lazy(() =>
  import('@/pages/dashboard/PrintersPage').then((m) => ({ default: m.PrintersPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/dashboard/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const StaffPortalPage = lazy(() =>
  import('@/pages/staff/StaffPortalPage').then((m) => ({ default: m.StaffPortalPage }))
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const PublicMenuPage = lazy(() =>
  import('@/pages/public/PublicMenuPage').then((m) => ({ default: m.PublicMenuPage }))
);
const QrResolverPage = lazy(() =>
  import('@/pages/public/QrResolverPage').then((m) => ({ default: m.QrResolverPage }))
);

function RouteLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-slate-50">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
        Loading...
      </div>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            {/* Main Marketing Platform */}
            <Route element={<MarketingLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
            </Route>

            {/* Restaurant Owner Sub-Platform (Installable PWA Dashboard) */}
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardOverviewPage />} />
              <Route path="restaurant" element={<RestaurantProfilePage />} />
              <Route path="menus" element={<MenusListPage />} />
              <Route path="menus/new" element={<Navigate to="/app/menus" replace />} />
              <Route path="menus/:menuId" element={<MenuEditorPage />} />
              <Route path="menus/:menuId/categories" element={<MenuEditorPage />} />
              <Route path="menus/:menuId/items" element={<MenuEditorPage />} />
              <Route path="menus/:menuId/qr" element={<MenuQrPage />} />
              <Route path="appearance" element={<AppearancePage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="printers" element={<PrintersPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Staff Sub-Platform (Role-Based Portal) */}
            <Route path="/staff" element={<StaffPortalPage />} />
            <Route
              path="/staff/orders"
              element={
                <ProtectedRoute>
                  <div className="mx-auto max-w-6xl p-4 sm:p-6">
                    <OrdersPage />
                  </div>
                </ProtectedRoute>
              }
            />

            {/* Superadmin Console */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireSuperAdmin>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
            </Route>

            {/* Public Customer Menu & Permanent QR Resolver */}
            <Route path="/r/:restaurantSlug/:menuSlug" element={<PublicMenuPage />} />
            <Route path="/qr/:qrCodeId" element={<QrResolverPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
