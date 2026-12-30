import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Eye,
  Plus,
  QrCode,
  Store,
  UtensilsCrossed,
  CheckCircle2,
  ArrowRight,
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useOptionalOrderAlerts } from '@/contexts/OrderAlertContext';
import { fetchRestaurantMenus, fetchRestaurantItemCounts } from '@/services/menuService';
import { fetchRestaurantViews } from '@/services/analyticsService';
import { computeLiveOpsSnapshot } from '@/lib/liveOps';
import { LiveOpsFromSnapshot } from '@/components/orders/LiveOpsPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { evaluateMenuVisibility } from '@/lib/visibility';

export function DashboardOverviewPage() {
  const { activeRestaurant, profile } = useAuth();
  const orderAlerts = useOptionalOrderAlerts();

  const liveOpsSnapshot = useMemo(
    () => computeLiveOpsSnapshot(orderAlerts?.orders ?? []),
    [orderAlerts?.orders]
  );

  const menusQuery = useQuery({
    queryKey: ['menus', activeRestaurant?.id],
    queryFn: () => fetchRestaurantMenus(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const itemCountsQuery = useQuery({
    queryKey: ['itemCounts', activeRestaurant?.id],
    queryFn: () => fetchRestaurantItemCounts(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const viewsQuery = useQuery({
    queryKey: ['views', activeRestaurant?.id],
    queryFn: () => fetchRestaurantViews(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  if (!activeRestaurant) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome{profile?.displayName ? `, ${profile.displayName}` : ''}!
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Let’s create your restaurant profile first so you can build menus and generate QR codes.
          </p>
        </div>

        <Card className="border-2 border-dashed border-brand-200 bg-brand-50/40">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <Store className="h-7 w-7" />
            </div>
            <div className="max-w-md space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">Create your first business profile</h2>
              <p className="text-sm text-slate-600">
                Add your restaurant name, unique public URL slug, phone, and logo. You can run multiple
                menus (Breakfast, Lunch, Dinner, Drinks) under one business.
              </p>
            </div>
            <Link to="/app/restaurant">
              <Button size="lg">
                <Plus className="h-4 w-4" />
                Set Up Restaurant Profile
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const menus = menusQuery.data ?? [];
  const publishedCount = menus.filter((m) => m.isPublished).length;
  const activeCount = menus.filter((m) => m.isPublished && m.isActive).length;
  const totalItems = itemCountsQuery.data?.totalItems ?? 0;
  const totalViews = viewsQuery.data?.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{activeRestaurant.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span>Public slug: /r/{activeRestaurant.slug}</span>
            {profile?.registrationNumber && (
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(profile.registrationNumber);
                  toast.success('Registration number copied!');
                }}
                className="inline-flex items-center gap-1 rounded bg-brand-50 px-2 py-0.5 font-mono text-xs font-medium text-brand-700 hover:bg-brand-100"
              >
                Reg ID: {profile.registrationNumber}
                <Copy className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/app/menus">
            <Button>
              <Plus className="h-4 w-4" />
              Create Menu
            </Button>
          </Link>
          <Link to="/app/restaurant">
            <Button variant="outline">Edit Profile</Button>
          </Link>
        </div>
      </div>

      {/* Live Restaurant Operations Panel */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <h2 className="text-sm font-semibold text-slate-800">
              Live Operations — QR Orders &amp; Kitchen KOT
            </h2>
          </div>
          <Link
            to="/app/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
          >
            Open Orders &amp; KOT
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <LiveOpsFromSnapshot
          snapshot={liveOpsSnapshot}
          currency={activeRestaurant.currency}
          linkTo="/app/orders"
        />
      </section>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Total Menus', value: menus.length, icon: BookOpen },
          { label: 'Published', value: publishedCount, icon: CheckCircle2 },
          { label: 'Active Live', value: activeCount, icon: Eye },
          { label: 'Total Dishes', value: totalItems, icon: UtensilsCrossed },
          { label: 'Menu Page Views', value: totalViews, icon: QrCode },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{stat.label}</span>
                  <Icon className="h-4 w-4 text-brand-600" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-slate-900">{stat.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Menus snapshot */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Your Menus</CardTitle>
            <p className="text-xs text-slate-500">
              Publish, activate, or generate permanent QR codes independently for each menu.
            </p>
          </div>
          <Link to="/app/menus" className="text-sm font-medium text-brand-600 hover:underline">
            Manage all
          </Link>
        </CardHeader>
        <CardContent>
          {menusQuery.isLoading ? (
            <p className="py-6 text-center text-sm text-slate-500">Loading menus...</p>
          ) : menus.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
              <p className="text-sm font-medium text-slate-700">No menus yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Create your first menu (e.g., Breakfast, Main Menu, or Beverages).
              </p>
              <Link to="/app/menus" className="mt-4 inline-block">
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Create your first menu
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {menus.slice(0, 5).map((menu) => {
                const vis = evaluateMenuVisibility(menu, activeRestaurant);
                return (
                  <div
                    key={menu.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900">{menu.name}</p>
                        <Badge variant={menu.isPublished ? 'brand' : 'default'}>
                          {menu.isPublished ? 'Published' : 'Draft'}
                        </Badge>
                        <Badge variant={vis.visible ? 'success' : 'warning'}>
                          {vis.ownerLabel}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {itemCountsQuery.data?.byMenu[menu.id] ?? 0} dishes · /r/{activeRestaurant.slug}/{menu.slug}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link to={`/app/menus/${menu.id}/qr`}>
                        <Button variant="outline" size="sm">
                          <QrCode className="h-3.5 w-3.5" />
                          QR
                        </Button>
                      </Link>
                      <Link to={`/app/menus/${menu.id}`}>
                        <Button size="sm">
                          Edit
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
