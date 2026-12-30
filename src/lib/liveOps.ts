import { startOfDay } from 'date-fns';
import type { OrderRecord } from '@/types';

const OPEN_STATUSES = new Set(['pending', 'new', 'preparing', 'ready']);
const KITCHEN_STATUSES = new Set(['new', 'preparing']);

export interface LiveOpsSnapshot {
  activeTablesCount: number;
  activeOrdersCount: number;
  inKitchenCount: number;
  pendingApprovalCount: number;
  readyCount: number;
  todaySales: number;
  todayOrdersCount: number;
  featuredOrder: OrderRecord | null;
  kitchenOrder: OrderRecord | null;
}

export function computeLiveOpsSnapshot(
  orders: OrderRecord[],
  nowTs = Date.now()
): LiveOpsSnapshot {
  const todayStartMs = startOfDay(new Date(nowTs)).getTime();

  const openTables = new Set<string>();
  let activeOrdersCount = 0;
  let inKitchenCount = 0;
  let pendingApprovalCount = 0;
  let readyCount = 0;
  let todaySales = 0;
  let todayOrdersCount = 0;

  const sorted = [...orders].sort((a, b) => b.createdAt - a.createdAt);

  for (const order of sorted) {
    if (order.createdAt >= todayStartMs && order.status !== 'cancelled') {
      todayOrdersCount += 1;
      todaySales += Number.isFinite(order.total) ? order.total : 0;
    }

    if (OPEN_STATUSES.has(order.status)) {
      activeOrdersCount += 1;
      const tbl = order.tableLabel?.trim().toLowerCase();
      if (tbl) openTables.add(tbl);
    }

    if (KITCHEN_STATUSES.has(order.status)) inKitchenCount += 1;
    if (order.status === 'pending') pendingApprovalCount += 1;
    if (order.status === 'ready') readyCount += 1;
  }

  const openOrders = sorted.filter((o) => OPEN_STATUSES.has(o.status));
  const featuredOrder =
    openOrders.find((o) => o.source === 'customer_qr' && o.status === 'pending') ??
    openOrders.find((o) => o.source === 'customer_qr') ??
    openOrders[0] ??
    null;

  const kitchenCandidates = openOrders.filter((o) =>
    o.status === 'new' || o.status === 'preparing' || o.status === 'ready'
  );
  const kitchenOrder =
    kitchenCandidates.find((o) => o.id !== featuredOrder?.id) ??
    kitchenCandidates[0] ??
    null;

  return {
    activeTablesCount: openTables.size,
    activeOrdersCount,
    inKitchenCount,
    pendingApprovalCount,
    readyCount,
    todaySales: Math.round(todaySales * 100) / 100,
    todayOrdersCount,
    featuredOrder,
    kitchenOrder,
  };
}

export function formatMinutesAgo(createdAt: number, nowTs = Date.now()): string {
  const diffMin = Math.max(0, Math.floor((nowTs - createdAt) / 60_000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  return `${hrs}h ago`;
}
