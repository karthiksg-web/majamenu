import { describe, expect, it } from 'vitest';
import { buildSalesGstCsv, computeAnalytics } from '@/lib/analytics';
import type { Menu, MenuViewRecord, OrderRecord, QRCodeRecord } from '@/types';

const nowTs = new Date('2026-12-30T14:30:00Z').getTime();
const oneDayMs = 86_400_000;

const menus: Menu[] = [
  {
    id: 'm1',
    restaurantId: 'r1',
    restaurantSlug: 'cafe',
    name: 'Breakfast Menu',
    slug: 'breakfast',
    description: '',
    language: 'en',
    theme: 'classic',
    isPublished: true,
    isActive: true,
    scheduleEnabled: false,
    schedule: null,
    createdAt: nowTs - 10 * oneDayMs,
    updatedAt: nowTs,
  },
  {
    id: 'm2',
    restaurantId: 'r1',
    restaurantSlug: 'cafe',
    name: 'Dinner Draft',
    slug: 'dinner',
    description: '',
    language: 'en',
    theme: 'dark',
    isPublished: false,
    isActive: false,
    scheduleEnabled: false,
    schedule: null,
    createdAt: nowTs - 5 * oneDayMs,
    updatedAt: nowTs,
  },
];

const views: MenuViewRecord[] = [
  { id: 'v1', restaurantId: 'r1', menuId: 'm1', qrCode: 'ABC123', dateKey: '2026-12-30', createdAt: nowTs - 60_000 },
  { id: 'v2', restaurantId: 'r1', menuId: 'm1', qrCode: '', dateKey: '2026-12-30', createdAt: nowTs - 120_000 },
  { id: 'v3', restaurantId: 'r1', menuId: 'm1', qrCode: 'ABC123', dateKey: '2026-12-28', createdAt: nowTs - 2 * oneDayMs },
  { id: 'v4', restaurantId: 'r1', menuId: 'm2', qrCode: 'XYZ789', dateKey: '2026-12-01', createdAt: nowTs - 29 * oneDayMs },
];

const orders: OrderRecord[] = [
  {
    id: 'o1',
    restaurantId: 'r1',
    orderNumber: 'ORD-1001',
    source: 'customer_qr',
    orderType: 'Dine-In',
    items: [
      { name: 'Masala Dosa', quantity: 2, unitPrice: 120 },
      { name: 'Filter Coffee', quantity: 1, unitPrice: 50 },
    ],
    subtotal: 290,
    taxPercent: 5,
    discountAmount: 0,
    total: 304.5,
    status: 'completed',
    paymentMethod: 'counter',
    paymentStatus: 'paid',
    printedPrinters: [],
    createdByUid: 'customer_qr',
    createdByName: 'Guest',
    createdAt: nowTs - 60_000,
    updatedAt: nowTs,
  },
  {
    id: 'o2',
    restaurantId: 'r1',
    orderNumber: 'ORD-1002',
    source: 'staff',
    orderType: 'Takeaway',
    items: [{ name: 'Masala Dosa', quantity: 1, unitPrice: 120 }],
    subtotal: 120,
    taxPercent: 5,
    discountAmount: 0,
    total: 126,
    status: 'pending',
    paymentMethod: 'counter',
    paymentStatus: 'unpaid',
    printedPrinters: [],
    createdByUid: 'u1',
    createdByName: 'Owner',
    createdAt: nowTs - 30_000,
    updatedAt: nowTs,
  },
  {
    id: 'o3',
    restaurantId: 'r1',
    orderNumber: 'ORD-1003',
    source: 'customer_qr',
    orderType: 'Dine-In',
    items: [{ name: 'Idli Vada', quantity: 3, unitPrice: 80 }],
    subtotal: 240,
    taxPercent: 5,
    discountAmount: 0,
    total: 252,
    status: 'cancelled',
    paymentMethod: 'counter',
    paymentStatus: 'unpaid',
    printedPrinters: [],
    createdByUid: 'customer_qr',
    createdByName: 'Guest',
    createdAt: nowTs - 15_000,
    updatedAt: nowTs,
  },
];

const qrCodes: QRCodeRecord[] = [
  {
    publicCode: 'ABC123',
    menuId: 'm1',
    restaurantId: 'r1',
    restaurantSlug: 'cafe',
    menuSlug: 'breakfast',
    label: 'Primary',
    isRevoked: false,
    scanCount: 42,
    createdAt: nowTs - 10 * oneDayMs,
    updatedAt: nowTs,
  },
  {
    publicCode: 'REV000',
    menuId: 'm1',
    restaurantId: 'r1',
    restaurantSlug: 'cafe',
    menuSlug: 'breakfast',
    label: 'Old',
    isRevoked: true,
    scanCount: 8,
    createdAt: nowTs - 20 * oneDayMs,
    updatedAt: nowTs,
  },
];

describe('computeAnalytics', () => {
  it('computes order, revenue, paid/unpaid, menu entries, and QR KPIs excluding cancelled orders from revenue', () => {
    const stats = computeAnalytics({
      views,
      orders,
      menus,
      categoryCountsByMenu: { m1: 4, m2: 2 },
      itemCountsByMenu: { m1: 25, m2: 10 },
      qrCodes,
      range: '7d',
      nowTs,
    });

    // Views in 7d range: v1, v2, v3 (v4 is 29d old)
    expect(stats.totalViews).toBe(3);
    expect(stats.todayViews).toBe(2);
    expect(stats.qrViews).toBe(2);
    expect(stats.directViews).toBe(1);

    // Orders: 3 total, 2 valid, 1 cancelled
    expect(stats.totalOrders).toBe(3);
    expect(stats.validOrders).toBe(2);
    expect(stats.cancelledOrders).toBe(1);
    expect(stats.pendingOrders).toBe(1);
    expect(stats.completedOrders).toBe(1);
    expect(stats.qrOrders).toBe(2);
    expect(stats.staffOrders).toBe(1);
    // Gross sales = 290 + 120 = 410 (excludes cancelled 240); GST 5% = 20.50; Total = 430.50
    expect(stats.grossSales).toBe(410);
    expect(stats.totalDiscounts).toBe(0);
    expect(stats.taxableSales).toBe(410);
    expect(stats.gstCollected).toBe(20.5);
    expect(stats.gstBreakdown).toEqual([
      { taxPercent: 5, ordersCount: 2, taxableAmount: 410, gstAmount: 20.5, totalAmount: 430.5 },
    ]);
    expect(stats.totalRevenue).toBe(430.5);
    expect(stats.paidRevenue).toBe(304.5);
    expect(stats.unpaidRevenue).toBe(126);
    expect(stats.paidOrders).toBe(1);
    expect(stats.unpaidOrders).toBe(1);
    expect(stats.avgOrderValue).toBe(215.25);
    expect(stats.totalItemsOrdered).toBe(4);

    // Top dishes exclude cancelled order items (Idli Vada)
    expect(stats.topDishes.map((d) => d.name)).toEqual(['Masala Dosa', 'Filter Coffee']);
    expect(stats.topDishes[0].quantity).toBe(3);
    expect(stats.topDishes[0].ordersCount).toBe(2);

    // Catalog & QR snapshot
    expect(stats.totalMenus).toBe(2);
    expect(stats.publishedMenus).toBe(1);
    expect(stats.liveMenus).toBe(1);
    expect(stats.totalCategories).toBe(6);
    expect(stats.totalMenuEntries).toBe(35);
    expect(stats.activeQrCodes).toBe(1);
    expect(stats.totalQrScanCount).toBe(50);

    // 7-day continuous series
    expect(stats.dailySeries).toHaveLength(7);
  });

  it('supports all-time view filtering including older records', () => {
    const stats = computeAnalytics({
      views,
      orders,
      menus,
      categoryCountsByMenu: { m1: 4 },
      itemCountsByMenu: { m1: 25 },
      qrCodes,
      range: 'all',
      nowTs,
    });
    expect(stats.totalViews).toBe(4);
    expect(stats.viewsByMenu[0].id).toBe('m1');
    expect(stats.viewsByMenu[1].id).toBe('m2');
  });

  it('builds RFC-4180 escaped Sales & GST CSV output', () => {
    const csv = buildSalesGstCsv(orders, 'INR');
    const lines = csv.split('\r\n');
    expect(lines[0]).toContain('Gross Sales (INR)');
    expect(lines[0]).toContain('GST Collected (INR)');
    expect(lines).toHaveLength(4); // header + 3 orders
    expect(lines[1]).toContain('ORD-1001');
    expect(lines[1]).toContain('290.00');
    expect(lines[1]).toContain('14.50');
    expect(lines[1]).toContain('304.50');
  });
});
