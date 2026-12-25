import type { Menu, MenuSchedule, Restaurant, VisibilityResult } from '@/types';
import { DAY_LABELS } from './utils';

interface LocalClock {
  day: number; // 0 = Sun ... 6 = Sat
  minutes: number; // 0..1439
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function getLocalClock(date: Date, timezone: string): LocalClock {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'Asia/Kolkata',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Sun';
    const hourStr = parts.find((p) => p.type === 'hour')?.value ?? '00';
    const minStr = parts.find((p) => p.type === 'minute')?.value ?? '00';
    const hour = hourStr === '24' ? 0 : Number(hourStr);
    const minute = Number(minStr);
    return {
      day: WEEKDAY_MAP[weekday] ?? date.getDay(),
      minutes: hour * 60 + minute,
    };
  } catch {
    return {
      day: date.getDay(),
      minutes: date.getHours() * 60 + date.getMinutes(),
    };
  }
}

function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/**
 * Checks whether `now` falls inside the configured schedule using the restaurant's timezone.
 * Correctly handles overnight windows that cross midnight (e.g. 22:00 - 02:00).
 */
export function isWithinSchedule(
  schedule: MenuSchedule | null | undefined,
  timezone: string,
  now: Date = new Date()
): boolean {
  if (!schedule || !schedule.days || schedule.days.length === 0) return false;
  const start = parseTimeToMinutes(schedule.startTime);
  const end = parseTimeToMinutes(schedule.endTime);
  if (start === null || end === null || start === end) return false;

  const clock = getLocalClock(now, timezone);

  if (start < end) {
    // Same-day window (e.g., 07:00 - 11:00)
    return schedule.days.includes(clock.day) && clock.minutes >= start && clock.minutes < end;
  }

  // Overnight window (e.g., 22:00 - 02:00)
  const previousDay = (clock.day + 6) % 7;
  if (clock.minutes >= start && schedule.days.includes(clock.day)) {
    return true;
  }
  if (clock.minutes < end && schedule.days.includes(previousDay)) {
    return true;
  }
  return false;
}

export function getNextAvailabilityText(
  schedule: MenuSchedule | null | undefined,
  timezone: string,
  now: Date = new Date()
): string | undefined {
  if (!schedule || !schedule.days || schedule.days.length === 0) return undefined;
  const start = parseTimeToMinutes(schedule.startTime);
  if (start === null) return undefined;

  const clock = getLocalClock(now, timezone);
  for (let offset = 0; offset < 7; offset++) {
    const targetDay = (clock.day + offset) % 7;
    if (!schedule.days.includes(targetDay)) continue;
    if (offset === 0 && clock.minutes < start) {
      return `Today at ${schedule.startTime}`;
    }
    if (offset === 1) {
      return `Tomorrow at ${schedule.startTime}`;
    }
    if (offset > 1) {
      return `${DAY_LABELS[targetDay]} at ${schedule.startTime}`;
    }
  }
  return `${DAY_LABELS[schedule.days[0]]} at ${schedule.startTime}`;
}

export function formatScheduleSummary(schedule: MenuSchedule | null | undefined): string {
  if (!schedule || !schedule.days || schedule.days.length === 0) {
    return 'No schedule set';
  }
  const sorted = [...new Set(schedule.days)].sort((a, b) => a - b);
  let daysText = sorted.map((d) => DAY_LABELS[d]).join(', ');
  if (sorted.length === 7) daysText = 'Every day';
  else if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') daysText = 'Mon–Fri';
  else if (sorted.length === 2 && sorted.join(',') === '0,6') daysText = 'Sat & Sun';
  return `${daysText} · ${schedule.startTime}–${schedule.endTime}`;
}

/**
 * Single shared visibility evaluator for both owner dashboard badges and public menu display.
 * Note: Firestore Security Rules must enforce public read protection independently.
 */
export function evaluateMenuVisibility(
  menu: Menu,
  restaurant: Restaurant | null | undefined,
  now: Date = new Date()
): VisibilityResult {
  if (!restaurant || restaurant.isSuspended) {
    return {
      visible: false,
      reason: 'restaurant_suspended',
      publicTitle: 'Menu Currently Unavailable',
      publicMessage: 'This menu is not available right now. Please check with the restaurant directly.',
      ownerLabel: 'Restaurant suspended',
    };
  }

  if (!menu.isPublished) {
    return {
      visible: false,
      reason: 'draft_unpublished',
      publicTitle: 'Menu Currently Unavailable',
      publicMessage: 'This menu is currently unavailable. Please check back later or ask our staff.',
      ownerLabel: 'Draft (unpublished)',
    };
  }

  // Manual deactivation always overrides schedule
  if (!menu.isActive) {
    return {
      visible: false,
      reason: 'manually_inactive',
      publicTitle: 'Menu Currently Unavailable',
      publicMessage: 'This menu is temporarily paused by the restaurant. Please scan again later.',
      ownerLabel: 'Manually inactive',
    };
  }

  if (menu.scheduleEnabled && !isWithinSchedule(menu.schedule, restaurant.timezone, now)) {
    const next = getNextAvailabilityText(menu.schedule, restaurant.timezone, now);
    return {
      visible: false,
      reason: 'outside_schedule',
      publicTitle: 'Outside Serving Hours',
      publicMessage: next
        ? `This menu is not available at this time. Next available: ${next} (${restaurant.timezone}).`
        : 'This menu is not available at this time. Please check back during serving hours.',
      ownerLabel: next ? `Outside schedule · Next: ${next}` : 'Outside schedule',
      nextAvailability: next,
    };
  }

  return {
    visible: true,
    reason: 'visible',
    publicTitle: 'Live',
    publicMessage: '',
    ownerLabel: menu.scheduleEnabled ? 'Live (Scheduled)' : 'Live',
  };
}
