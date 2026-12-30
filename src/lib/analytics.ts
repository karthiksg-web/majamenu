import { format, startOfDay, subDays } from 'date-fns';
import type { Menu, MenuViewRecord, OrderRecord, OrderStatus, QRCodeRecord } from '@/types';

export type AnalyticsRange = 'today' | '7d' | '14d' | '30d' | 'all';

export interface DailyMetricPoint {
  dateKey: string;
  label: string;
  views: number;
  orders: number;
  revenue: number;
}

export interface TopDishEntry {
  name: string;
  quantity: number;
  revenue: number;
  ordersCount: number;
}

export interface MenuViewBreakdown {
  id: string;
  name: string;
  views: number;
  isLive: boolean;
}

export interface ComputedAnalytics {
  // Views & Traffic
  totalViews: number;
  todayViews: number;
  qrViews: number;
  directViews: number;
  peakHourLabel: string;
  // Orders & Revenue
  totalOrders: number;
  validOrders: number;
  cancelledOrders: number;
  pendingOrders: number;
  completedOrders: number;
  qrOrders: number;
  staffOrders: number;
  totalItemsOrdered: number;
  totalRevenue: number;
  paidRevenue: number;
  unpaidRevenue: number;
  paidOrders: number;
  unpaidOrders: number;
  avgOrderValue: number;
  viewToQrOrderRate: number;
  // Order breakdowns
  statusCounts: Record<OrderStatus, number>;
  orderTypeCounts: Record<'Dine-In' | 'Takeaway' | 'Counter', number>;
  // Catalog & QR totals (all-time snapshot)
  totalMenus: number;
  publishedMenus: number;
  liveMenus: number;
  totalCategories: number;
  totalMenuEntries: number;
  activeQrCodes: number;
  totalQrScanCount: number;
  // Charts & tables
  dailySeries: DailyMetricPoint[];
  viewsByMenu: MenuViewBreakdown[];
  topDishes: TopDishEntry[];
}

export function getRangeStartTimestamp(range: AnalyticsRange, nowTs = Date.now()): number {
  if (range === 'all') return 0;
  const todayStart = startOfDay(new Date(nowTs));
  if (range === 'today') return todayStart.getTime();
  const days = range === '7d' ? 6 : range === '14d' ? 13 : 29;
  return subDays(todayStart, days).getTime();
}

function formatHourLabel(hour: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:00 ${period}`;
}

export function computeAnalytics(params: {
  views: MenuViewRecord[];
  orders: OrderRecord[];
  menus: Menu[];
  categoryCountsByMenu: Record<string, number>;
  itemCountsByMenu: Record<string, number>;
  qrCodes: QRCodeRecord[];
  range: AnalyticsRange;
  nowTs?: number;
}): ComputedAnalytics {
  const nowTs = params.nowTs ?? Date.now();
  const rangeStart = getRangeStartTimestamp(params.range, nowTs);
  const todayKey = format(new Date(nowTs), 'yyyy-MM-dd');

  const views = params.views.filter((v) => v.createdAt >= rangeStart);
  const orders = params.orders.filter((o) => o.createdAt >= rangeStart);

  // Views & Traffic
  let todayViews = 0;
  let qrViews = 0;
  const hourBuckets = new Array<number>(24).fill(0);
  const viewsByMenuId: Record<string, number> = {};

  for (const v of params.views) {
    if (v.dateKey === todayKey) todayViews += 1;
  }

  for (const v of views) {
    if (v.qrCode) qrViews += 1;
    viewsByMenuId[v.menuId] = (viewsByMenuId[v.menuId] ?? 0) + 1;
    const hour = new Date(v.createdAt).getHours();
    if (hour >= 0 && hour < 24) hourBuckets[hour] += 1;
  }

  // Orders & Revenue
  const statusCounts: Record<OrderStatus, number> = {
    pending: 0,
    new: 0,
    preparing: 0,
    ready: 0,
    completed: 0,
    cancelled: 0,
  };
  const orderTypeCounts: Record<'Dine-In' | 'Takeaway' | 'Counter', number> = {
    'Dine-In': 0,
    Takeaway: 0,
    Counter: 0,
  };

  let qrOrders = 0;
  let staffOrders = 0;
  let totalItemsOrdered = 0;
  let totalRevenue = 0;
  let paidRevenue = 0;
  let unpaidRevenue = 0;
  let paidOrders = 0;
  let unpaidOrders = 0;

  const dishMap = new Map<
    string,
    { name: string; quantity: number; revenue: number; ordersCount: number }
  >();

  for (const order of orders) {
    statusCounts[order.status] = (statusCounts[order.status] ?? 0) + 1;
    orderTypeCounts[order.orderType] = (orderTypeCounts[order.orderType] ?? 0) + 1;

    if (order.source === 'customer_qr') qrOrders += 1;
    else staffOrders += 1;

    // Exclude cancelled orders from revenue, AOV, and top-selling dishes
    if (order.status === 'cancelled') continue;

    const amount = Number.isFinite(order.total) ? order.total : 0;
    totalRevenue += amount;

    if (order.paymentStatus === 'paid') {
      paidOrders += 1;
      paidRevenue += amount;
    } else {
      unpaidOrders += 1;
      unpaidRevenue += amount;
    }

    const hour = new Date(order.createdAt).getHours();
    if (hour >= 0 && hour < 24) hourBuckets[hour] += 1;

    const seenInOrder = new Set<string>();
    for (const item of order.items) {
      const qty = Math.max(0, Number(item.quantity) || 0);
      const lineRev = qty * (Number(item.unitPrice) || 0);
      totalItemsOrdered += qty;

      const key = item.name.trim().toLowerCase();
      const existing = dishMap.get(key) ?? {
        name: item.name.trim(),
        quantity: 0,
        revenue: 0,
        ordersCount: 0,
      };
      existing.quantity += qty;
      existing.revenue += lineRev;
      if (!seenInOrder.has(key)) {
        existing.ordersCount += 1;
        seenInOrder.add(key);
      }
      dishMap.set(key, existing);
    }
  }

  const cancelledOrders = statusCounts.cancelled;
  const validOrders = orders.length - cancelledOrders;
  const avgOrderValue =
    validOrders > 0 ? Math.round((totalRevenue / validOrders) * 100) / 100 : 0;
  const viewToQrOrderRate =
    views.length > 0 ? Math.round((qrOrders / views.length) * 1000) / 10 : 0;

  let peakHourIdx = -1;
  let peakHourCount = 0;
  hourBuckets.forEach((count, hour) => {
    if (count > peakHourCount) {
      peakHourCount = count;
      peakHourIdx = hour;
    }
  });
  const peakHourLabel = peakHourIdx >= 0 ? formatHourLabel(peakHourIdx) : '—';

  // Daily series (views + orders + revenue)
  const dailyMap = new Map<string, { views: number; orders: number; revenue: number }>();

  if (params.range !== 'all') {
    const days = params.range === 'today' ? 1 : params.range === '7d' ? 7 : params.range === '14d' ? 14 : 30;
    const todayStart = startOfDay(new Date(nowTs));
    for (let i = days - 1; i >= 0; i--) {
      const key = format(subDays(todayStart, i), 'yyyy-MM-dd');
      dailyMap.set(key, { views: 0, orders: 0, revenue: 0 });
    }
  }

  for (const v of views) {
    const entry = dailyMap.get(v.dateKey) ?? { views: 0, orders: 0, revenue: 0 };
    entry.views += 1;
    dailyMap.set(v.dateKey, entry);
  }

  for (const order of orders) {
    const key = format(new Date(order.createdAt), 'yyyy-MM-dd');
    const entry = dailyMap.get(key) ?? { views: 0, orders: 0, revenue: 0 };
    if (order.status !== 'cancelled') {
      entry.orders += 1;
      entry.revenue += Number.isFinite(order.total) ? order.total : 0;
    }
    dailyMap.set(key, entry);
  }

  const dailySeries: DailyMetricPoint[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(params.range === 'all' ? -30 : undefined)
    .map(([dateKey, vals]) => ({
      dateKey,
      label: dateKey.slice(5), // MM-DD
      views: vals.views,
      orders: vals.orders,
      revenue: Math.round(vals.revenue * 100) / 100,
    }));

  const viewsByMenu: MenuViewBreakdown[] = params.menus
    .map((m) => ({
      id: m.id,
      name: m.name,
      views: viewsByMenuId[m.id] ?? 0,
      isLive: Boolean(m.isPublished && m.isActive),
    }))
    .sort((a, b) => b.views - a.views);

  const topDishes: TopDishEntry[] = Array.from(dishMap.values())
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 10)
    .map((d) => ({
      ...d,
      revenue: Math.round(d.revenue * 100) / 100,
    }));

  // Catalog & QR snapshot
  const totalMenus = params.menus.length;
  const publishedMenus = params.menus.filter((m) => m.isPublished).length;
  const liveMenus = params.menus.filter((m) => m.isPublished && m.isActive).length;
  const totalCategories = Object.values(params.categoryCountsByMenu).reduce((s, n) => s + n, 0);
  const totalMenuEntries = Object.values(params.itemCountsByMenu).reduce((s, n) => s + n, 0);
  const activeQrCodes = params.qrCodes.filter((q) => !q.isRevoked).length;
  const totalQrScanCount = params.qrCodes.reduce((s, q) => s + (q.scanCount ?? 0), 0);

  return {
    totalViews: views.length,
    todayViews,
    qrViews,
    directViews: views.length - qrViews,
    peakHourLabel,
    totalOrders: orders.length,
    validOrders,
    cancelledOrders,
    pendingOrders: statusCounts.pending,
    completedOrders: statusCounts.completed,
    qrOrders,
    staffOrders,
    totalItemsOrdered,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    paidRevenue: Math.round(paidRevenue * 100) / 100,
    unpaidRevenue: Math.round(unpaidRevenue * 100) / 100,
    paidOrders,
    unpaidOrders,
    avgOrderValue,
    viewToQrOrderRate,
    statusCounts,
    orderTypeCounts,
    totalMenus,
    publishedMenus,
    liveMenus,
    totalCategories,
    totalMenuEntries,
    activeQrCodes,
    totalQrScanCount,
    dailySeries,
    viewsByMenu,
    topDishes,
  };
}
