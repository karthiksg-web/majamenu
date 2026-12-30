import { describe, expect, it } from 'vitest';
import { computeLiveOpsSnapshot, formatMinutesAgo } from '@/lib/liveOps';
import type { OrderRecord } from '@/types';

const nowTs = new Date('2026-12-30T12:00:00Z').getTime();

function makeOrder(overrides: Partial<OrderRecord> & { id: string }): OrderRecord {
  return {
    restaurantId: 'r1',
    orderNumber: `ORD-${overrides.id}`,
    source: 'customer_qr',
    orderType: 'Dine-In',
    tableLabel: 'Table 1',
    items: [{ name: 'Masala Dosa', quantity: 1, unitPrice: 120 }],
    subtotal: 120,
    taxPercent: 5,
    discountAmount: 0,
    total: 126,
    status: 'pending',
    paymentMethod: 'counter',
    paymentStatus: 'unpaid',
    printedPrinters: [],
    createdByUid: 'customer_qr',
    createdByName: 'Guest',
    createdAt: nowTs - 60_000,
    updatedAt: nowTs - 60_000,
    ...overrides,
  };
}

describe('liveOps helpers', () => {
  it('computes active tables, kitchen tickets, pending count, and today sales excluding cancelled', () => {
    const orders: OrderRecord[] = [
      makeOrder({ id: '1', tableLabel: 'T-04', status: 'pending', total: 500, createdAt: nowTs - 60_000 }),
      makeOrder({ id: '2', tableLabel: 't-04', status: 'preparing', total: 300, createdAt: nowTs - 120_000 }),
      makeOrder({ id: '3', tableLabel: 'T-09', status: 'new', source: 'staff', total: 200, createdAt: nowTs - 180_000 }),
      makeOrder({ id: '4', tableLabel: 'T-11', status: 'ready', total: 400, createdAt: nowTs - 240_000 }),
      makeOrder({ id: '5', tableLabel: 'T-01', status: 'completed', total: 1000, createdAt: nowTs - 300_000 }),
      makeOrder({ id: '6', tableLabel: 'T-02', status: 'cancelled', total: 999, createdAt: nowTs - 360_000 }),
      makeOrder({ id: '7', tableLabel: 'T-03', status: 'completed', total: 777, createdAt: nowTs - 2 * 86_400_000 }),
    ];

    const snap = computeLiveOpsSnapshot(orders, nowTs);
    // Distinct open tables: t-04, t-09, t-11 (case-insensitive)
    expect(snap.activeTablesCount).toBe(3);
    expect(snap.activeOrdersCount).toBe(4);
    // In kitchen = new + preparing (ids 2, 3)
    expect(snap.inKitchenCount).toBe(2);
    expect(snap.pendingApprovalCount).toBe(1);
    expect(snap.readyCount).toBe(1);
    // Today sales exclude cancelled (id 6) and yesterday (id 7): 500 + 300 + 200 + 400 + 1000 = 2400
    expect(snap.todaySales).toBe(2400);
    expect(snap.todayOrdersCount).toBe(5);
    // Featured order prefers newest pending QR order (id 1); kitchen card picks a different active kitchen order (id 2)
    expect(snap.featuredOrder?.id).toBe('1');
    expect(snap.kitchenOrder?.id).toBe('2');
  });

  it('formats elapsed minutes cleanly', () => {
    expect(formatMinutesAgo(nowTs - 15_000, nowTs)).toBe('Just now');
    expect(formatMinutesAgo(nowTs - 4 * 60_000, nowTs)).toBe('4m ago');
    expect(formatMinutesAgo(nowTs - 2 * 3_600_000, nowTs)).toBe('2h ago');
  });
});
