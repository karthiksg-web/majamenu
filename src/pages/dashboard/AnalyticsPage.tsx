import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
import {
  BookOpen,
  Clock,
  Download,
  Eye,
  IndianRupee,
  QrCode,
  Receipt,
  ShoppingBag,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { fetchRestaurantViews } from '@/services/analyticsService';
import {
  fetchRestaurantCategoryCounts,
  fetchRestaurantItemCounts,
  fetchRestaurantMenus,
} from '@/services/menuService';
import { fetchRestaurantOrders } from '@/services/orderService';
import { fetchRestaurantQrCodes } from '@/services/qrService';
import { buildSalesGstCsv, computeAnalytics, type AnalyticsRange } from '@/lib/analytics';
import { formatCurrency } from '@/lib/utils';
import type { OrderStatus } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

const ANALYTICS_ORDERS_LIMIT = 500;

const RANGE_OPTIONS: Array<{ id: AnalyticsRange; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 Days' },
  { id: '14d', label: '14 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'all', label: 'All Time' },
];

const STATUS_META: Array<{
  key: OrderStatus;
  label: string;
  variant: 'warning' | 'brand' | 'info' | 'success' | 'danger';
}> = [
  { key: 'pending', label: 'Pending Approval', variant: 'warning' },
  { key: 'new', label: 'New', variant: 'brand' },
  { key: 'preparing', label: 'Preparing', variant: 'warning' },
  { key: 'ready', label: 'Ready', variant: 'info' },
  { key: 'completed', label: 'Completed', variant: 'success' },
  { key: 'cancelled', label: 'Cancelled', variant: 'danger' },
];

export function AnalyticsPage() {
  const { activeRestaurant } = useAuth();
  const [range, setRange] = useState<AnalyticsRange>('14d');
  const [orderChartMode, setOrderChartMode] = useState<'orders' | 'revenue'>('orders');

  const restaurantId = activeRestaurant?.id;
  const currency = activeRestaurant?.currency ?? 'INR';

  const viewsQuery = useQuery({
    queryKey: ['views', restaurantId],
    queryFn: () => fetchRestaurantViews(restaurantId!),
    enabled: Boolean(restaurantId),
  });

  const ordersQuery = useQuery({
    queryKey: ['analyticsOrders', restaurantId],
    queryFn: () => fetchRestaurantOrders(restaurantId!, ANALYTICS_ORDERS_LIMIT),
    enabled: Boolean(restaurantId),
  });

  const menusQuery = useQuery({
    queryKey: ['menus', restaurantId],
    queryFn: () => fetchRestaurantMenus(restaurantId!),
    enabled: Boolean(restaurantId),
  });

  const catCountsQuery = useQuery({
    queryKey: ['catCounts', restaurantId],
    queryFn: () => fetchRestaurantCategoryCounts(restaurantId!),
    enabled: Boolean(restaurantId),
  });

  const itemCountsQuery = useQuery({
    queryKey: ['itemCounts', restaurantId],
    queryFn: () => fetchRestaurantItemCounts(restaurantId!),
    enabled: Boolean(restaurantId),
  });

  const qrQuery = useQuery({
    queryKey: ['restaurantQrCodes', restaurantId],
    queryFn: () => fetchRestaurantQrCodes(restaurantId!),
    enabled: Boolean(restaurantId),
  });

  const isLoading =
    viewsQuery.isLoading ||
    ordersQuery.isLoading ||
    menusQuery.isLoading ||
    catCountsQuery.isLoading ||
    itemCountsQuery.isLoading;

  const stats = useMemo(
    () =>
      computeAnalytics({
        views: viewsQuery.data ?? [],
        orders: ordersQuery.data ?? [],
        menus: menusQuery.data ?? [],
        categoryCountsByMenu: catCountsQuery.data ?? {},
        itemCountsByMenu: itemCountsQuery.data?.byMenu ?? {},
        qrCodes: qrQuery.data ?? [],
        range,
      }),
    [
      viewsQuery.data,
      ordersQuery.data,
      menusQuery.data,
      catCountsQuery.data,
      itemCountsQuery.data,
      qrQuery.data,
      range,
    ]
  );

  if (!activeRestaurant) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-sm text-slate-600">
            Create your restaurant profile first to view analytics.
          </p>
          <Link to="/app/restaurant" className="mt-4 inline-block">
            <Button>Go to Restaurant Profile</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const maxMenuViews = Math.max(1, ...stats.viewsByMenu.map((m) => m.views));
  const hitOrderCap = (ordersQuery.data?.length ?? 0) >= ANALYTICS_ORDERS_LIMIT;
  const rangeLabel = RANGE_OPTIONS.find((r) => r.id === range)?.label ?? '14 Days';

  const handleExportCsv = () => {
    if (stats.filteredOrders.length === 0) {
      toast.info('No orders in this date range to export.');
      return;
    }
    const csv = buildSalesGstCsv(stats.filteredOrders, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `majamenu-sales-gst-${activeRestaurant.slug}-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${stats.filteredOrders.length} order(s) to CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Header + Date Range Filter */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics &amp; Insights</h1>
          <p className="mt-1 text-sm text-slate-600">
            Orders, revenue, menu entries, top dishes, QR scans, and privacy-safe page views.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                range === opt.id
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <p className="text-xs text-slate-500">Refreshing latest orders, menu entries &amp; views...</p>
      )}

      {/* Sales & GST Summary Card */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row">
          <div>
            <CardTitle className="text-base">Sales &amp; GST Summary ({rangeLabel})</CardTitle>
            <CardDescription>
              Non-cancelled orders · Taxable: {formatCurrency(stats.taxableSales, currency)}
              {stats.totalDiscounts > 0 && (
                <> · Discounts: {formatCurrency(stats.totalDiscounts, currency)}</>
              )}
              {' · '}Net Billed: {formatCurrency(stats.totalRevenue, currency)}
            </CardDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={stats.filteredOrders.length === 0}
            onClick={handleExportCsv}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-medium text-slate-500">Gross Sales</p>
              <p className="mt-1.5 font-display text-2xl font-extrabold text-slate-900">
                {formatCurrency(stats.grossSales, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-medium text-slate-500">Orders</p>
              <p className="mt-1.5 font-display text-2xl font-extrabold text-brand-700">
                {stats.validOrders}
              </p>
              {stats.cancelledOrders > 0 && (
                <p className="mt-0.5 text-[11px] text-slate-500">
                  +{stats.cancelledOrders} cancelled excluded
                </p>
              )}
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <p className="text-xs font-medium text-emerald-800">GST Collected</p>
              <p className="mt-1.5 font-display text-2xl font-extrabold text-emerald-700">
                {formatCurrency(stats.gstCollected, currency)}
              </p>
            </div>
          </div>

          {stats.gstBreakdown.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">GST Rate</th>
                    <th className="px-3 py-2 text-right font-semibold">Orders</th>
                    <th className="px-3 py-2 text-right font-semibold">Taxable Value</th>
                    <th className="px-3 py-2 text-right font-semibold">GST Collected</th>
                    <th className="px-3 py-2 text-right font-semibold">Total Billed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {stats.gstBreakdown.map((row) => (
                    <tr key={row.taxPercent}>
                      <td className="px-3 py-2 font-semibold text-slate-800">
                        {row.taxPercent}% GST
                      </td>
                      <td className="px-3 py-2 text-right text-slate-600">{row.ordersCount}</td>
                      <td className="px-3 py-2 text-right text-slate-600">
                        {formatCurrency(row.taxableAmount, currency)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-emerald-700">
                        {formatCurrency(row.gstAmount, currency)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-900">
                        {formatCurrency(row.totalAmount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Primary KPIs: Orders & Revenue */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Total Orders ({rangeLabel})</p>
              <ShoppingBag className="h-4 w-4 text-brand-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900">
              {stats.totalOrders}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              QR: <strong>{stats.qrOrders}</strong> · Counter/Staff:{' '}
              <strong>{stats.staffOrders}</strong>
              {stats.pendingOrders > 0 && (
                <span className="ml-1.5 font-semibold text-amber-700">
                  ({stats.pendingOrders} pending)
                </span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Total Revenue ({rangeLabel})</p>
              <IndianRupee className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-emerald-700">
              {formatCurrency(stats.totalRevenue, currency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Paid: <strong>{formatCurrency(stats.paidRevenue, currency)}</strong> · Unpaid:{' '}
              <strong>{formatCurrency(stats.unpaidRevenue, currency)}</strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Avg. Order Value</p>
              <Receipt className="h-4 w-4 text-sky-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900">
              {formatCurrency(stats.avgOrderValue, currency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              <strong>{stats.totalItemsOrdered}</strong> dish qty ordered ·{' '}
              <strong>{stats.validOrders}</strong> valid order(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">QR View → Order Rate</p>
              <TrendingUp className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900">
              {stats.viewToQrOrderRate}%
            </p>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
              <Clock className="h-3 w-3" />
              Peak hour: <strong>{stats.peakHourLabel}</strong>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary KPIs: Total Menu Entries, Views, QR & Top Menu */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Total Menu Entries</p>
              <UtensilsCrossed className="h-4 w-4 text-brand-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900">
              {stats.totalMenuEntries}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              <strong>{stats.totalCategories}</strong> categories ·{' '}
              <strong>{stats.liveMenus}</strong>/{stats.totalMenus} menus live
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Menu Page Views ({rangeLabel})</p>
              <Eye className="h-4 w-4 text-sky-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900">
              {stats.totalViews}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Today: <strong>{stats.todayViews}</strong> · QR: <strong>{stats.qrViews}</strong> ·
              Direct: <strong>{stats.directViews}</strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Active QR Codes</p>
              <QrCode className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900">
              {stats.activeQrCodes}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Lifetime QR scans logged: <strong>{stats.totalQrScanCount}</strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Most Viewed Menu</p>
              <BookOpen className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 truncate font-display text-xl font-bold text-brand-700">
              {stats.viewsByMenu[0]?.name ?? '—'}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {stats.viewsByMenu[0] ? `${stats.viewsByMenu[0].views} views in range` : 'No menus yet'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-wrap items-start justify-between gap-2 sm:flex-row">
            <div>
              <CardTitle className="text-base">
                Daily {orderChartMode === 'orders' ? 'Orders' : 'Revenue'} ({rangeLabel})
              </CardTitle>
              <CardDescription>Excludes cancelled orders.</CardDescription>
            </div>
            <div className="flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setOrderChartMode('orders')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                  orderChartMode === 'orders' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Orders
              </button>
              <button
                type="button"
                onClick={() => setOrderChartMode('revenue')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                  orderChartMode === 'revenue' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Revenue
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {stats.dailySeries.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                No order activity recorded yet.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis
                      allowDecimals={orderChartMode === 'revenue'}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(val) =>
                        orderChartMode === 'revenue'
                          ? [formatCurrency(Number(val) || 0, currency), 'Revenue']
                          : [Number(val) || 0, 'Orders']
                      }
                    />
                    <Bar
                      dataKey={orderChartMode}
                      fill={orderChartMode === 'revenue' ? '#059669' : '#2B2A7B'}
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daily Menu Page Views ({rangeLabel})</CardTitle>
            <CardDescription>Aggregate views across all published menus.</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.dailySeries.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                No public menu views recorded yet. Share or scan your QR code to begin tracking.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => [Number(val) || 0, 'Views']} />
                    <Bar dataKey="views" fill="#0284C7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Breakdowns Row */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Order Status Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {STATUS_META.map((s) => (
              <div key={s.key} className="flex items-center justify-between text-sm">
                <Badge variant={s.variant}>{s.label}</Badge>
                <span className="font-semibold text-slate-900">{stats.statusCounts[s.key]}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Order Source &amp; Type</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="space-y-1.5 border-b border-slate-100 pb-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Online QR Menu Orders</span>
                <span className="font-semibold text-brand-700">{stats.qrOrders}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Staff / Counter Punched</span>
                <span className="font-semibold text-slate-900">{stats.staffOrders}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Dine-In</span>
                <span className="font-semibold text-slate-900">
                  {stats.orderTypeCounts['Dine-In']}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Takeaway</span>
                <span className="font-semibold text-slate-900">
                  {stats.orderTypeCounts.Takeaway}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Counter</span>
                <span className="font-semibold text-slate-900">
                  {stats.orderTypeCounts.Counter}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-1.5 text-sm">
              <Wallet className="h-4 w-4 text-emerald-600" />
              Payment Summary (Counter / UPI)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-emerald-800">Paid Orders</span>
                <Badge variant="success">{stats.paidOrders}</Badge>
              </div>
              <p className="mt-1 font-display text-xl font-bold text-emerald-900">
                {formatCurrency(stats.paidRevenue, currency)}
              </p>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-amber-800">Unpaid / Open Orders</span>
                <Badge variant="warning">{stats.unpaidOrders}</Badge>
              </div>
              <p className="mt-1 font-display text-xl font-bold text-amber-900">
                {formatCurrency(stats.unpaidRevenue, currency)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Selling Dishes + Views by Menu */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Selling Dishes ({rangeLabel})</CardTitle>
            <CardDescription>Ranked by total quantity ordered (non-cancelled).</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.topDishes.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No dish sales recorded in this period yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.topDishes.map((dish, idx) => (
                  <div
                    key={dish.name}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{dish.name}</p>
                        <p className="text-[11px] text-slate-500">
                          In {dish.ordersCount} order(s)
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-semibold text-brand-700">{dish.quantity} sold</p>
                      <p className="text-[11px] text-slate-500">
                        {formatCurrency(dish.revenue, currency)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Views by Menu ({rangeLabel})</CardTitle>
            <CardDescription>
              Total entries: <strong>{stats.totalMenuEntries}</strong> across{' '}
              <strong>{stats.totalMenus}</strong> menu(s).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.viewsByMenu.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No menus created yet.</p>
            ) : (
              <div className="space-y-3">
                {stats.viewsByMenu.map((m) => {
                  const pct = Math.round((m.views / maxMenuViews) * 100);
                  return (
                    <div key={m.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-medium text-slate-800">{m.name}</span>
                          <Badge variant={m.isLive ? 'success' : 'default'}>
                            {m.isLive ? 'Live' : 'Hidden'}
                          </Badge>
                        </div>
                        <span className="shrink-0 font-semibold text-brand-700">
                          {m.views} views
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-brand-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Privacy & Data Note */}
      <p className="text-xs text-slate-500">
        Privacy-conscious analytics: no raw IP addresses or personal customer data are stored.
        {hitOrderCap &&
          ` Order KPIs reflect your most recent ${ANALYTICS_ORDERS_LIMIT} orders.`}
      </p>
    </div>
  );
}
