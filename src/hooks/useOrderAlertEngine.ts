import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { subscribeRestaurantOrders } from '@/services/orderService';
import {
  REMINDER_INTERVAL_MS,
  findNewPendingOrders,
  isOrderAudioLocked,
  loadOrderSoundPrefs,
  playOrderNotificationSound,
  sanitizeOrderSoundPrefs,
  saveOrderSoundPrefs,
  triggerOrderVibration,
  unlockOrderAudio,
  type OrderSoundPreferences,
} from '@/lib/orderSound';
import type { OrderRecord } from '@/types';

export interface OrderAlertsState {
  orders: OrderRecord[];
  ordersLoading: boolean;
  pendingOrders: OrderRecord[];
  pendingCount: number;
  prefs: OrderSoundPreferences;
  audioLocked: boolean;
  updatePrefs: (patch: Partial<OrderSoundPreferences>) => void;
  unlockAudio: () => Promise<boolean>;
  testSound: (override?: Partial<OrderSoundPreferences>) => Promise<boolean>;
}

interface UseOrderAlertEngineOptions {
  restaurantId?: string | null;
  enabled?: boolean;
  ordersRoute?: string;
}

export function useOrderAlertEngine({
  restaurantId,
  enabled = true,
  ordersRoute = '/app/orders',
}: UseOrderAlertEngineOptions): OrderAlertsState {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(Boolean(enabled && restaurantId));
  const [prefs, setPrefs] = useState<OrderSoundPreferences>(() => loadOrderSoundPrefs());
  const [audioLocked, setAudioLocked] = useState<boolean>(() => isOrderAudioLocked());

  const prefsRef = useRef<OrderSoundPreferences>(prefs);
  prefsRef.current = prefs;

  const knownPendingIdsRef = useRef<Set<string>>(new Set());
  const firstLoadRef = useRef(true);
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const ordersRouteRef = useRef(ordersRoute);
  ordersRouteRef.current = ordersRoute;

  const unlockAudio = useCallback(async () => {
    const unlocked = await unlockOrderAudio();
    setAudioLocked(!unlocked);
    return unlocked;
  }, []);

  // Automatically unlock Web Audio API on the first user interaction anywhere in the app.
  useEffect(() => {
    if (!enabled) return;

    const handleGesture = () => {
      if (!isOrderAudioLocked()) {
        setAudioLocked(false);
        return;
      }
      void unlockOrderAudio().then((unlocked) => {
        if (unlocked) {
          setAudioLocked(false);
        }
      });
    };

    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    window.addEventListener('touchstart', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
    };
  }, [enabled]);

  const updatePrefs = useCallback((patch: Partial<OrderSoundPreferences>) => {
    setPrefs((prev) => {
      const next = sanitizeOrderSoundPrefs({ ...prev, ...patch });
      saveOrderSoundPrefs(next);
      return next;
    });
    if (patch.enabled === true) {
      void unlockOrderAudio().then((unlocked) => setAudioLocked(!unlocked));
    }
  }, []);

  const testSound = useCallback(async (override?: Partial<OrderSoundPreferences>) => {
    const active = sanitizeOrderSoundPrefs({ ...prefsRef.current, ...override });
    const played = await playOrderNotificationSound(active.tone, active.volume);
    setAudioLocked(isOrderAudioLocked());
    return played;
  }, []);

  // Live Firestore subscription for incoming QR table orders.
  // Never re-subscribes when toggling mute/tone/volume.
  useEffect(() => {
    if (!enabled || !restaurantId) {
      setOrders([]);
      setOrdersLoading(false);
      knownPendingIdsRef.current = new Set();
      firstLoadRef.current = true;
      return;
    }

    setOrdersLoading(true);
    knownPendingIdsRef.current = new Set();
    firstLoadRef.current = true;

    const unsub = subscribeRestaurantOrders(
      restaurantId,
      (incoming) => {
        const { newOrders, nextKnownPendingIds } = findNewPendingOrders(
          incoming,
          knownPendingIdsRef.current,
          firstLoadRef.current
        );
        knownPendingIdsRef.current = nextKnownPendingIds;
        firstLoadRef.current = false;

        setOrders(incoming);
        setOrdersLoading(false);

        if (newOrders.length > 0) {
          const currentPrefs = prefsRef.current;
          const newest = newOrders[0];
          const label =
            newOrders.length === 1
              ? `New QR order ${newest.orderNumber}${newest.tableLabel ? ` · ${newest.tableLabel}` : ''}`
              : `${newOrders.length} new QR orders waiting for approval!`;

          toast.info(label, {
            duration: 8000,
            description:
              newest.items.length > 0
                ? newest.items
                    .slice(0, 2)
                    .map((i) => `${i.quantity}× ${i.name}`)
                    .join(', ') + (newest.items.length > 2 ? '…' : '')
                : 'Tap View Order to approve & print KOT.',
            action: {
              label: 'View Order',
              onClick: () => navigateRef.current(ordersRouteRef.current),
            },
          });

          triggerOrderVibration();

          if (currentPrefs.enabled) {
            void playOrderNotificationSound(currentPrefs.tone, currentPrefs.volume).then(
              (played) => {
                if (!played) {
                  setAudioLocked(isOrderAudioLocked());
                } else {
                  setAudioLocked(false);
                }
              }
            );
          }
        }
      },
      () => setOrdersLoading(false)
    );

    return unsub;
  }, [enabled, restaurantId]);

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'pending'),
    [orders]
  );

  // Optional periodic reminder chime while pending QR orders remain unapproved.
  useEffect(() => {
    if (!enabled || !prefs.enabled || !prefs.repeatUntilHandled || pendingOrders.length === 0) {
      return;
    }

    const id = window.setInterval(() => {
      const currentPrefs = prefsRef.current;
      if (!currentPrefs.enabled || !currentPrefs.repeatUntilHandled) return;
      void playOrderNotificationSound(currentPrefs.tone, currentPrefs.volume).then((played) => {
        if (!played) setAudioLocked(isOrderAudioLocked());
      });
    }, REMINDER_INTERVAL_MS);

    return () => window.clearInterval(id);
  }, [enabled, prefs.enabled, prefs.repeatUntilHandled, pendingOrders.length]);

  return {
    orders,
    ordersLoading,
    pendingOrders,
    pendingCount: pendingOrders.length,
    prefs,
    audioLocked,
    updatePrefs,
    unlockAudio,
    testSound,
  };
}
