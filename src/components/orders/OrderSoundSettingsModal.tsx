import { toast } from 'sonner';
import { Bell, BellOff, Volume2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/FormControls';
import { Switch } from '@/components/ui/Badge';
import {
  ORDER_ALERT_TONES,
  type OrderAlertTone,
  type OrderSoundPreferences,
} from '@/lib/orderSound';

interface OrderSoundSettingsModalProps {
  open: boolean;
  onClose: () => void;
  prefs: OrderSoundPreferences;
  audioLocked: boolean;
  onUpdatePrefs: (patch: Partial<OrderSoundPreferences>) => void;
  onTestSound: (override?: Partial<OrderSoundPreferences>) => Promise<boolean>;
}

export function OrderSoundSettingsModal({
  open,
  onClose,
  prefs,
  audioLocked,
  onUpdatePrefs,
  onTestSound,
}: OrderSoundSettingsModalProps) {
  const handlePreviewTone = async (tone: OrderAlertTone) => {
    onUpdatePrefs({ tone });
    const played = await onTestSound({ tone });
    if (!played) {
      toast.error('Your browser blocked audio. Tap Test Sound again after interacting.');
    }
  };

  const handleTest = async () => {
    const played = await onTestSound();
    if (played) {
      toast.success('Notification sound is working!');
    } else {
      toast.error('Audio is blocked by browser autoplay policy. Check device volume.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="QR Order Notification Sound"
      description="Plays across every dashboard page whenever a new online QR order arrives."
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
          <div className="flex items-center gap-2.5">
            {prefs.enabled ? (
              <Bell className="h-4 w-4 text-emerald-600" />
            ) : (
              <BellOff className="h-4 w-4 text-slate-400" />
            )}
            <div>
              <p className="text-sm font-semibold text-slate-900">Play sound on new QR orders</p>
              <p className="text-xs text-slate-500">
                Alerts you even when browsing Overview, Menus, or Analytics.
              </p>
            </div>
          </div>
          <Switch
            label="Enable QR order notification sound"
            checked={prefs.enabled}
            onCheckedChange={(checked) => onUpdatePrefs({ enabled: checked })}
          />
        </div>

        {audioLocked && prefs.enabled && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            Browser audio is waiting for a click. Click <strong>Test Sound</strong> below to
            activate out-loud alerts for this tab.
          </div>
        )}

        <div className="space-y-2">
          <Label>Alert Tone</Label>
          <div className="space-y-2">
            {ORDER_ALERT_TONES.map((tone) => {
              const selected = prefs.tone === tone.id;
              return (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => void handlePreviewTone(tone.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-brand-600 bg-brand-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{tone.label}</p>
                    <p className="text-xs text-slate-500">{tone.description}</p>
                  </div>
                  <span className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600">
                    Preview
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="order-alert-volume" className="flex items-center gap-1.5">
              <Volume2 className="h-4 w-4 text-slate-500" />
              Volume
            </Label>
            <span className="font-mono text-xs font-semibold text-slate-700">
              {Math.round(prefs.volume * 100)}%
            </span>
          </div>
          <input
            id="order-alert-volume"
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={prefs.volume}
            onChange={(e) => onUpdatePrefs({ volume: Number(e.target.value) })}
            className="w-full accent-brand-600"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-3">
          <div>
            <p className="text-sm font-medium text-slate-900">Repeat until approved</p>
            <p className="text-xs text-slate-500">
              Chime every 15 seconds while pending QR orders remain unapproved.
            </p>
          </div>
          <Switch
            label="Repeat alert until order is approved"
            checked={prefs.repeatUntilHandled}
            onCheckedChange={(checked) => onUpdatePrefs({ repeatUntilHandled: checked })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <Button variant="outline" onClick={() => void handleTest()}>
            <Volume2 className="h-4 w-4" />
            Test Sound
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  );
}
