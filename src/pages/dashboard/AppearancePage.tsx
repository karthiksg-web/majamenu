import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { updateRestaurantAppearance } from '@/services/restaurantService';
import { MENU_THEMES } from '@/lib/utils';
import type { MenuThemeId, RestaurantAppearance } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Label, Select } from '@/components/ui/FormControls';

const DEFAULT_THEME_STATE: RestaurantAppearance = {
  theme: 'classic',
  primaryColor: '#2B2A7B',
  backgroundColor: '#F8FAFC',
  fontPairing: 'modern',
  cardLayout: 'list',
  imageAspectRatio: 'square',
};

export function AppearancePage() {
  const { activeRestaurant, refreshRestaurants } = useAuth();
  const savedAppearance = activeRestaurant?.appearance ?? DEFAULT_THEME_STATE;
  const [appearance, setAppearance] = useState<RestaurantAppearance>(savedAppearance);
  const [saving, setSaving] = useState(false);

  const isDirty = useMemo(
    () => JSON.stringify(appearance) !== JSON.stringify(savedAppearance),
    [appearance, savedAppearance]
  );
  useUnsavedChanges(isDirty);

  if (!activeRestaurant) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-slate-600">
          Create your restaurant profile first to customize menu appearance.
        </CardContent>
      </Card>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateRestaurantAppearance(activeRestaurant.id, appearance);
      await refreshRestaurants();
      toast.success('Appearance settings saved!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save appearance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Appearance</h1>
            {isDirty && (
              <Badge variant="warning" role="status" aria-live="polite">
                Unsaved changes
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Choose a clean theme and layout optimized for mobile food discovery.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isDirty && (
            <Button variant="outline" onClick={() => setAppearance(savedAppearance)}>
              Discard
            </Button>
          )}
          <Button onClick={() => void handleSave()} loading={saving} disabled={!isDirty}>
            Save Appearance
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Theme Presets</CardTitle>
          <CardDescription>Select one of six curated menu themes.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(MENU_THEMES) as MenuThemeId[]).map((id) => {
            const t = MENU_THEMES[id];
            const selected = appearance.theme === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  setAppearance((prev) => ({
                    ...prev,
                    theme: id,
                    primaryColor: t.accent,
                  }))
                }
                className={`rounded-xl border-2 p-4 text-left transition-all ${
                  selected ? 'border-brand-600 bg-brand-50/40' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{t.name}</span>
                  {selected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">{t.description}</p>
                <div className="mt-3 flex items-center gap-2">
                  <span
                    className="h-5 w-5 rounded-full border border-slate-200"
                    style={{ backgroundColor: t.accent }}
                  />
                  <span className={`h-5 flex-1 rounded border ${t.border} ${t.bg}`} />
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Basic Customization</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="primaryColor">Primary Accent Color</Label>
            <div className="flex items-center gap-2">
              <input
                id="primaryColor"
                type="color"
                value={appearance.primaryColor}
                onChange={(e) =>
                  setAppearance((prev) => ({ ...prev, primaryColor: e.target.value }))
                }
                className="h-10 w-12 cursor-pointer rounded border border-slate-300 p-1"
              />
              <span className="font-mono text-xs text-slate-600">{appearance.primaryColor}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cardLayout">Dish Card Layout</Label>
            <Select
              id="cardLayout"
              value={appearance.cardLayout}
              onChange={(e) =>
                setAppearance((prev) => ({
                  ...prev,
                  cardLayout: e.target.value as 'list' | 'grid',
                }))
              }
            >
              <option value="list">Compact List (best for mobile)</option>
              <option value="grid">Card Grid (best for photos)</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fontPairing">Font Style</Label>
            <Select
              id="fontPairing"
              value={appearance.fontPairing}
              onChange={(e) =>
                setAppearance((prev) => ({
                  ...prev,
                  fontPairing: e.target.value as 'modern' | 'classic' | 'playful',
                }))
              }
            >
              <option value="modern">Modern Sans</option>
              <option value="classic">Classic Editorial</option>
              <option value="playful">Warm &amp; Friendly</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="aspectRatio">Image Aspect Ratio</Label>
            <Select
              id="aspectRatio"
              value={appearance.imageAspectRatio}
              onChange={(e) =>
                setAppearance((prev) => ({
                  ...prev,
                  imageAspectRatio: e.target.value as 'square' | 'landscape',
                }))
              }
            >
              <option value="square">Square (1:1)</option>
              <option value="landscape">Landscape (16:9)</option>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
