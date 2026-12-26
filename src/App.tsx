import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

import { HomePage } from '@/pages/marketing/HomePage';
import { FeaturesPage } from '@/pages/marketing/FeaturesPage';
import { HowItWorksPage } from '@/pages/marketing/HowItWorksPage';
import { PricingPage } from '@/pages/marketing/PricingPage';
import { PrivacyPage } from '@/pages/marketing/PrivacyPage';
import { TermsPage } from '@/pages/marketing/TermsPage';

import { LoginPage } from '@/pages/auth/LoginPage';
import { SignupPage } from '@/pages/auth/SignupPage';

import { DashboardOverviewPage } from '@/pages/dashboard/DashboardOverviewPage';
import { RestaurantProfilePage } from '@/pages/dashboard/RestaurantProfilePage';
import { MenusListPage } from '@/pages/dashboard/MenusListPage';
import { MenuEditorPage } from '@/pages/dashboard/MenuEditorPage';
import { MenuQrPage } from '@/pages/dashboard/MenuQrPage';
import { AppearancePage } from '@/pages/dashboard/AppearancePage';
import { AnalyticsPage } from '@/pages/dashboard/AnalyticsPage';
import { PrintersPage } from '@/pages/dashboard/PrintersPage';
import { SettingsPage } from '@/pages/dashboard/SettingsPage';

import { StaffPortalPage } from '@/pages/staff/StaffPortalPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { PublicMenuPage } from '@/pages/public/PublicMenuPage';
import { QrResolverPage } from '@/pages/public/QrResolverPage';

export function App() {
  return (
    <BrowserRouter>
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
          <Route path="printers" element={<PrintersPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        {/* Staff Sub-Platform (Phase 2 Role-Based Portal) */}
        <Route path="/staff" element={<StaffPortalPage />} />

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
    </BrowserRouter>
  );
}

export default App;
