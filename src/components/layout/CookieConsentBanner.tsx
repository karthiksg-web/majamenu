import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, SlidersHorizontal, X } from 'lucide-react';
import { Switch } from '@/components/ui/Badge';

export const COOKIE_CONSENT_KEY = 'majamenu_cookie_consent_v1';

export interface CookieConsentPrefs {
  essential: true;
  preferences: boolean;
  analytics: boolean;
  updatedAt: number;
}

function readConsent(): CookieConsentPrefs | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentPrefs>;
    if (typeof parsed.preferences !== 'boolean' || typeof parsed.analytics !== 'boolean') {
      return null;
    }
    return {
      essential: true,
      preferences: parsed.preferences,
      analytics: parsed.analytics,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function writeConsent(prefs: CookieConsentPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors in restricted/private browser contexts.
  }
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState<boolean>(() => readConsent() === null);
  const [showCustomise, setShowCustomise] = useState(false);
  const [preferences, setPreferences] = useState(true);
  const [analytics, setAnalytics] = useState(false);

  if (!visible) return null;

  const saveAndClose = (nextPrefs: boolean, nextAnalytics: boolean) => {
    writeConsent({
      essential: true,
      preferences: nextPrefs,
      analytics: nextAnalytics,
      updatedAt: Date.now(),
    });
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Privacy and storage preferences"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md sm:right-auto sm:mx-0"
    >
      <div className="rounded-2xl border border-[#3a3832] bg-[#181714]/95 p-5 text-white shadow-2xl backdrop-blur">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cookie className="h-5 w-5 shrink-0 text-[#f5b942]" />
            <h2 className="font-display text-base font-bold text-white">We value your privacy</h2>
          </div>
          <button
            type="button"
            onClick={() => setVisible(false)}
            aria-label="Dismiss privacy banner"
            className="rounded-lg p-1 text-stone-400 transition-colors hover:bg-[#2a2824] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-stone-300">
          We use essential browser storage to keep your session secure and save preferences like
          order alert sounds on Maja Menu. Read our{' '}
          <Link
            to="/privacy#cookies-storage"
            className="font-semibold text-[#f5b942] underline underline-offset-2 hover:text-amber-300"
          >
            Privacy Policy
          </Link>
          .
        </p>

        {showCustomise && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-[#3a3832] bg-[#242320] p-3 text-xs">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-white">Essential Storage</p>
                <p className="text-[11px] text-stone-400">
                  Required for login sessions, security &amp; PWA caching.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#193829] px-2 py-0.5 text-[10px] font-semibold text-[#4ade80]">
                Always On
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#3a3832] pt-2.5">
              <div>
                <p className="font-semibold text-white">Preferences</p>
                <p className="text-[11px] text-stone-400">
                  Remembers sound alert settings &amp; active business.
                </p>
              </div>
              <Switch
                label="Allow preference storage"
                checked={preferences}
                onCheckedChange={setPreferences}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#3a3832] pt-2.5">
              <div>
                <p className="font-semibold text-white">Optional Analytics</p>
                <p className="text-[11px] text-stone-400">
                  No third-party ad trackers or pixels are active.
                </p>
              </div>
              <Switch
                label="Allow optional analytics"
                checked={analytics}
                onCheckedChange={setAnalytics}
              />
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {showCustomise ? (
            <button
              type="button"
              onClick={() => saveAndClose(preferences, analytics)}
              className="flex-1 rounded-xl bg-[#ea580c] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#c2410c]"
            >
              Save Preferences
            </button>
          ) : (
            <button
              type="button"
              onClick={() => saveAndClose(true, true)}
              className="flex-1 rounded-xl bg-[#ea580c] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#c2410c]"
            >
              Accept All
            </button>
          )}

          <button
            type="button"
            onClick={() => saveAndClose(false, false)}
            className="rounded-xl border border-[#4a473f] bg-transparent px-3.5 py-2 text-xs font-semibold text-stone-200 transition-colors hover:bg-[#2a2824]"
          >
            Reject
          </button>

          <button
            type="button"
            onClick={() => setShowCustomise((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#4a473f] bg-transparent px-3.5 py-2 text-xs font-semibold text-stone-200 transition-colors hover:bg-[#2a2824]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Customise
          </button>
        </div>
      </div>
    </div>
  );
}
