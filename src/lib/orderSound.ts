import type { OrderRecord } from '@/types';

export type OrderAlertTone = 'chime' | 'bell' | 'urgent';

export interface OrderSoundPreferences {
  enabled: boolean;
  tone: OrderAlertTone;
  /** Normalized volume between 0.1 and 1.0 */
  volume: number;
  /** Repeat alert every 15 seconds while pending QR orders await approval */
  repeatUntilHandled: boolean;
}

export const ORDER_SOUND_STORAGE_KEY = 'majamenu_order_sound_prefs_v1';

export const DEFAULT_ORDER_SOUND_PREFS: OrderSoundPreferences = {
  enabled: true,
  tone: 'chime',
  volume: 0.8,
  repeatUntilHandled: false,
};

export const ORDER_ALERT_TONES: Array<{
  id: OrderAlertTone;
  label: string;
  description: string;
}> = [
  {
    id: 'chime',
    label: 'Restaurant Chime',
    description: 'Bright 3-note ascending chime (clear in cafés & counters)',
  },
  {
    id: 'bell',
    label: 'Service Bell',
    description: 'Classic brass "ding-ding" desk bell',
  },
  {
    id: 'urgent',
    label: 'Kitchen Double Alert',
    description: 'Loud repeated pulse for noisy kitchens',
  },
];

export const REMINDER_INTERVAL_MS = 15_000;

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_ORDER_SOUND_PREFS.volume;
  return Math.round(Math.max(0.1, Math.min(1, value)) * 100) / 100;
}

export function sanitizeOrderSoundPrefs(
  raw: Partial<OrderSoundPreferences> | null | undefined
): OrderSoundPreferences {
  const tone: OrderAlertTone =
    raw?.tone === 'bell' || raw?.tone === 'urgent' || raw?.tone === 'chime'
      ? raw.tone
      : DEFAULT_ORDER_SOUND_PREFS.tone;

  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : DEFAULT_ORDER_SOUND_PREFS.enabled,
    tone,
    volume: typeof raw?.volume === 'number' ? clampVolume(raw.volume) : DEFAULT_ORDER_SOUND_PREFS.volume,
    repeatUntilHandled:
      typeof raw?.repeatUntilHandled === 'boolean'
        ? raw.repeatUntilHandled
        : DEFAULT_ORDER_SOUND_PREFS.repeatUntilHandled,
  };
}

export function loadOrderSoundPrefs(): OrderSoundPreferences {
  if (typeof window === 'undefined') return DEFAULT_ORDER_SOUND_PREFS;
  try {
    const raw = window.localStorage.getItem(ORDER_SOUND_STORAGE_KEY);
    if (!raw) return DEFAULT_ORDER_SOUND_PREFS;
    return sanitizeOrderSoundPrefs(JSON.parse(raw) as Partial<OrderSoundPreferences>);
  } catch {
    return DEFAULT_ORDER_SOUND_PREFS;
  }
}

export function saveOrderSoundPrefs(prefs: OrderSoundPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ORDER_SOUND_STORAGE_KEY, JSON.stringify(sanitizeOrderSoundPrefs(prefs)));
  } catch {
    // Ignore storage quota/privacy-mode errors.
  }
}

/**
 * Finds newly arrived pending QR menu orders compared to the previously observed set.
 * On the initial snapshot, returns an empty list so opening the dashboard doesn't chime
 * for pre-existing orders.
 */
export function findNewPendingOrders(
  orders: OrderRecord[],
  knownPendingIds: Set<string>,
  isInitialLoad: boolean
): {
  newOrders: OrderRecord[];
  nextKnownPendingIds: Set<string>;
} {
  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const nextKnownPendingIds = new Set(pendingOrders.map((o) => o.id));
  if (isInitialLoad) {
    return { newOrders: [], nextKnownPendingIds };
  }
  const newOrders = pendingOrders.filter((o) => !knownPendingIds.has(o.id));
  return { newOrders, nextKnownPendingIds };
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext || win.webkitAudioContext || null;
}

function getOrCreateAudioContext(): AudioContext | null {
  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

export function isOrderAudioLocked(): boolean {
  if (typeof window === 'undefined') return false;
  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return false;
  if (!sharedAudioCtx) return true;
  return sharedAudioCtx.state !== 'running';
}

/**
 * Creates/resumes the shared AudioContext. Best called inside a user gesture handler
 * (click, tap, or keypress) so subsequent async order snapshots can play sound freely.
 */
export async function unlockOrderAudio(): Promise<boolean> {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === 'running';
}

function scheduleTone(
  ctx: AudioContext,
  startAt: number,
  freq: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine',
  overtoneRatio?: number,
  overtoneGain = 0.3
): void {
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, startAt);
  master.gain.linearRampToValueAtTime(peakGain, startAt + 0.015);
  master.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  master.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);
  osc.connect(master);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);

  if (overtoneRatio) {
    const overtone = ctx.createOscillator();
    const oGain = ctx.createGain();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * overtoneRatio, startAt);
    oGain.gain.setValueAtTime(overtoneGain, startAt);
    overtone.connect(oGain);
    oGain.connect(master);
    overtone.start(startAt);
    overtone.stop(startAt + duration + 0.02);
  }
}

function synthesizeTone(ctx: AudioContext, tone: OrderAlertTone, volume: number): void {
  const now = ctx.currentTime + 0.02;
  const vol = clampVolume(volume);

  if (tone === 'bell') {
    // Classic brass counter service bell: double ding-ding with metallic overtone
    scheduleTone(ctx, now, 1567.98, 0.55, 0.28 * vol, 'sine', 2.756, 0.35);
    scheduleTone(ctx, now + 0.28, 1567.98, 0.75, 0.32 * vol, 'sine', 2.756, 0.35);
    return;
  }

  if (tone === 'urgent') {
    // Attention-grabbing double pulse alert for noisy kitchens
    const pulses = [0, 0.22, 0.54, 0.76];
    pulses.forEach((offset, idx) => {
      const freq = idx % 2 === 0 ? 1046.5 : 1396.91;
      scheduleTone(ctx, now + offset, freq, 0.18, 0.32 * vol, 'triangle', 2, 0.25);
    });
    return;
  }

  // Default: pleasant, unmistakable 3-note ascending restaurant chime (A5 -> C#6 -> E6 -> A6 tail)
  scheduleTone(ctx, now, 880, 0.28, 0.28 * vol, 'triangle', 2, 0.2);
  scheduleTone(ctx, now + 0.16, 1108.73, 0.3, 0.28 * vol, 'triangle', 2, 0.2);
  scheduleTone(ctx, now + 0.32, 1318.51, 0.55, 0.32 * vol, 'sine', 2, 0.25);
}

/**
 * Plays the selected order notification sound via Web Audio API.
 * Returns true if audio playback started, false if unavailable or blocked by autoplay policy.
 */
export async function playOrderNotificationSound(
  tone: OrderAlertTone = DEFAULT_ORDER_SOUND_PREFS.tone,
  volume: number = DEFAULT_ORDER_SOUND_PREFS.volume
): Promise<boolean> {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }

  if (ctx.state !== 'running') {
    return false;
  }

  try {
    synthesizeTone(ctx, tone, volume);
    return true;
  } catch {
    return false;
  }
}

export function triggerOrderVibration(): void {
  if (typeof navigator === 'undefined') return;
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    // Ignore unsupported vibration API errors.
  }
}
