import { describe, expect, it } from 'vitest';
import {
  evaluateMenuVisibility,
  formatScheduleSummary,
  getNextAvailabilityText,
  isWithinSchedule,
} from '@/lib/visibility';
import type { Menu, Restaurant } from '@/types';

const baseRestaurant: Restaurant = {
  id: 'rest-1',
  ownerId: 'owner-1',
  registrationNumber: 'MM-2026-TEST01',
  name: 'Spice Garden',
  slug: 'spice-garden',
  businessType: 'restaurant',
  description: 'Fresh South Indian cuisine',
  phone: '+91 9876543210',
  address: '12 MG Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  country: 'India',
  timezone: 'Asia/Kolkata',
  currency: 'INR',
  appearance: {
    theme: 'classic',
    primaryColor: '#2B2A7B',
    backgroundColor: '#F8FAFC',
    fontPairing: 'modern',
    cardLayout: 'list',
    imageAspectRatio: 'square',
  },
  isSuspended: false,
  createdAt: 1,
  updatedAt: 1,
};

const baseMenu: Menu = {
  id: 'menu-1',
  restaurantId: 'rest-1',
  restaurantSlug: 'spice-garden',
  name: 'Breakfast',
  slug: 'breakfast',
  description: 'Morning dishes',
  language: 'en',
  theme: 'classic',
  isPublished: true,
  isActive: true,
  scheduleEnabled: false,
  schedule: null,
  createdAt: 1,
  updatedAt: 1,
};

describe('evaluateMenuVisibility', () => {
  it('hides menu when restaurant is suspended', () => {
    const res = evaluateMenuVisibility(baseMenu, { ...baseRestaurant, isSuspended: true });
    expect(res.visible).toBe(false);
    expect(res.reason).toBe('restaurant_suspended');
  });

  it('hides draft menu even if isActive is true', () => {
    const res = evaluateMenuVisibility({ ...baseMenu, isPublished: false, isActive: true }, baseRestaurant);
    expect(res.visible).toBe(false);
    expect(res.reason).toBe('draft_unpublished');
  });

  it('hides published menu when manually inactive', () => {
    const res = evaluateMenuVisibility({ ...baseMenu, isPublished: true, isActive: false }, baseRestaurant);
    expect(res.visible).toBe(false);
    expect(res.reason).toBe('manually_inactive');
  });

  it('manual inactive always overrides an active schedule window', () => {
    const now = new Date('2026-12-28T03:00:00Z'); // 08:30 IST (Mon)
    const menu: Menu = {
      ...baseMenu,
      isPublished: true,
      isActive: false,
      scheduleEnabled: true,
      schedule: { days: [1], startTime: '07:00', endTime: '11:00' },
    };
    const res = evaluateMenuVisibility(menu, baseRestaurant, now);
    expect(res.visible).toBe(false);
    expect(res.reason).toBe('manually_inactive');
  });

  it('shows published and active menu when schedule is disabled', () => {
    const res = evaluateMenuVisibility(baseMenu, baseRestaurant);
    expect(res.visible).toBe(true);
    expect(res.reason).toBe('visible');
    expect(res.ownerLabel).toBe('Live');
  });

  it('uses restaurant timezone (Asia/Kolkata UTC+5:30) rather than UTC', () => {
    // 2026-12-28T03:00:00Z === 08:30 IST (Monday)
    const insideIst = new Date('2026-12-28T03:00:00Z');
    // 2026-12-28T06:00:00Z === 11:30 IST (Monday)
    const outsideIst = new Date('2026-12-28T06:00:00Z');

    const menu: Menu = {
      ...baseMenu,
      scheduleEnabled: true,
      schedule: { days: [1], startTime: '07:00', endTime: '11:00' },
    };

    expect(evaluateMenuVisibility(menu, baseRestaurant, insideIst).visible).toBe(true);
    const outsideRes = evaluateMenuVisibility(menu, baseRestaurant, outsideIst);
    expect(outsideRes.visible).toBe(false);
    expect(outsideRes.reason).toBe('outside_schedule');
  });
});

describe('isWithinSchedule (overnight & same-day)', () => {
  it('handles overnight windows crossing midnight correctly', () => {
    // Late night dinner: Fri 22:00 - Sat 02:00 IST
    const schedule = { days: [5], startTime: '22:00', endTime: '02:00' };

    // Friday 2026-12-25 23:00 IST === 2026-12-25T17:30:00Z
    expect(isWithinSchedule(schedule, 'Asia/Kolkata', new Date('2026-12-25T17:30:00Z'))).toBe(true);
    // Saturday 2026-12-26 01:15 IST === 2026-12-25T19:45:00Z
    expect(isWithinSchedule(schedule, 'Asia/Kolkata', new Date('2026-12-25T19:45:00Z'))).toBe(true);
    // Saturday 2026-12-26 02:30 IST === 2026-12-25T21:00:00Z
    expect(isWithinSchedule(schedule, 'Asia/Kolkata', new Date('2026-12-25T21:00:00Z'))).toBe(false);
  });

  it('returns next availability label cleanly', () => {
    // Monday 06:00 IST === 2026-12-28T00:30:00Z
    const now = new Date('2026-12-28T00:30:00Z');
    const schedule = { days: [1, 2], startTime: '07:00', endTime: '11:00' };
    expect(getNextAvailabilityText(schedule, 'Asia/Kolkata', now)).toBe('Today at 07:00');
  });

  it('formats common day presets', () => {
    expect(
      formatScheduleSummary({ days: [0, 1, 2, 3, 4, 5, 6], startTime: '07:00', endTime: '23:00' })
    ).toBe('Every day · 07:00–23:00');
    expect(
      formatScheduleSummary({ days: [0, 6], startTime: '10:00', endTime: '22:00' })
    ).toBe('Sat & Sun · 10:00–22:00');
  });
});
