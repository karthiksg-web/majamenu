import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { fetchRestaurantViews } from '@/services/analyticsService';
import { fetchRestaurantMenus } from '@/services/menuService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

export function AnalyticsPage() {
  const { activeRestaurant } = useAuth();

  const viewsQuery = useQuery({
    queryKey: ['views', activeRestaurant?.id],
    queryFn: () => fetchRestaurantViews(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const menusQuery = useQuery({
    queryKey: ['menus', activeRestaurant?.id],
    queryFn: () => fetchRestaurantMenus(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const dailyData = useMemo(() => {
    const map: Record<string, number> = {};
    (viewsQuery.data ?? []).forEach((v) => {
      map[v.dateKey] = (map[v.dateKey] ?? 0) + 1;
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, views]) => ({ date, views }));
  }, [viewsQuery.data]);

  const byMenu = useMemo(() => {
    const counts: Record<string, number> = {};
    (viewsQuery.data ?? []).forEach((v) => {
      counts[v.menuId] = (counts[v.menuId] ?? 0) + 1;
    });
    return (menusQuery.data ?? [])
      .map((m) => ({ name: m.name, views: counts[m.id] ?? 0 }))
      .sort((a, b) => b.views - a.views);
  }, [viewsQuery.data, menusQuery.data]);

  if (!activeRestaurant) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-slate-600">
          Create your restaurant profile first to view menu analytics.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Basic Analytics</h1>
        <p className="mt-1 text-sm text-slate-600">
          Privacy-conscious aggregate page views. No raw IP addresses or personal customer data are
          stored. Note: page views do not always equal unique people or confirmed QR scans.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-slate-500">Total Menu Page Views</p>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900">
              {viewsQuery.data?.length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-slate-500">Most Viewed Menu</p>
            <p className="mt-2 truncate font-display text-xl font-bold text-brand-700">
              {byMenu[0]?.name ?? '—'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-slate-500">Active QR Visits Logged</p>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900">
              {(viewsQuery.data ?? []).filter((v) => Boolean(v.qrCode)).length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daily Page Views (Last 14 Active Days)</CardTitle>
          <CardDescription>Aggregate views across all published menus.</CardDescription>
        </CardHeader>
        <CardContent>
          {dailyData.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No public menu views recorded yet. Share or scan your QR code to begin tracking.
            </p>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="views" fill="#2B2A7B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Views by Menu</CardTitle>
        </CardHeader>
        <CardContent>
          {byMenu.length === 0 ? (
            <p className="text-sm text-slate-500">No menus created yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {byMenu.map((m) => (
                <div key={m.name} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="font-medium text-slate-800">{m.name}</span>
                  <span className="font-semibold text-brand-700">{m.views} views</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
