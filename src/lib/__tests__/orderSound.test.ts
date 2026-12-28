import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ORDER_SOUND_PREFS,
  clampVolume,
  findNewPendingOrders,
  sanitizeOrderSoundPrefs,
} from '@/lib/orderSound';
import type { OrderRecord } from '@/types';

function makeOrder(id: string, status: OrderRecord['status'], source: OrderRecord['source'] = 'customer_qr'): OrderRecord {
  return {
    id,
    restaurantId: 'rest-1',
    orderNumber: `ORD-${id}`,
    source,
    orderType: 'Dine-In',
    items: [{ name: 'Masala Dosa', quantity: 1, unitPrice: 120 }],
    subtotal: 120,
    taxPercent: 5,
    discountAmount: 0,
    total: 126,
    status,
    paymentMethod: 'upi',
    paymentStatus: 'unpaid',
    printedPrinters: [],
    createdByUid: 'customer_qr',
    createdByName: 'Guest',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

describe('orderSound helpers', () => {
  it('clamps volume safely within 0.1 to 1.0', () => {
    expect(clampVolume(-2)).toBe(0.1);
    expect(clampVolume(0)).toBe(0.1);
    expect(clampVolume(0.65)).toBe(0.65);
    expect(clampVolume(3)).toBe(1);
    expect(clampVolume(Number.NaN)).toBe(DEFAULT_ORDER_SOUND_PREFS.volume);
  });

  it('sanitizes persisted sound preferences safely', () => {
    expect(sanitizeOrderSoundPrefs(null)).toEqual(DEFAULT_ORDER_SOUND_PREFS);
    expect(
      sanitizeOrderSoundPrefs({
        enabled: false,
        tone: 'bell',
        volume: 0.9,
        repeatUntilHandled: true,
      })
    ).toEqual({
      enabled: false,
      tone: 'bell',
      volume: 0.9,
      repeatUntilHandled: true,
    });
    expect(
      sanitizeOrderSoundPrefs({
        // @ts-expect-error testing invalid runtime tone
        tone: 'siren',
        volume: 5,
      })
    ).toEqual({
      ...DEFAULT_ORDER_SOUND_PREFS,
      volume: 1,
    });
  });

  it('suppresses alerts on initial snapshot and detects new pending orders afterward', () => {
    const initial = findNewPendingOrders(
      [makeOrder('1', 'pending'), makeOrder('2', 'new', 'staff')],
      new Set(),
      true
    );
    expect(initial.newOrders).toEqual([]);
    expect(Array.from(initial.nextKnownPendingIds)).toEqual(['1']);

    const afterNew = findNewPendingOrders(
      [makeOrder('3', 'pending'), makeOrder('1', 'pending'), makeOrder('2', 'new', 'staff')],
      initial.nextKnownPendingIds,
      false
    );
    expect(afterNew.newOrders.map((o) => o.id)).toEqual(['3']);
    expect(Array.from(afterNew.nextKnownPendingIds).sort()).toEqual(['1', '3']);

    const afterApproved = findNewPendingOrders(
      [makeOrder('3', 'new'), makeOrder('1', 'pending')],
      afterNew.nextKnownPendingIds,
      false
    );
    expect(afterApproved.newOrders).toEqual([]);
    expect(Array.from(afterApproved.nextKnownPendingIds)).toEqual(['1']);
  });
});
