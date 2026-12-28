import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Upload, CheckCircle2, Globe } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { Badge, Switch } from '@/components/ui/Badge';
import { isValidUpiId } from '@/lib/upi';
import {
  createRestaurant,
  isSlugAvailable,
  updateRestaurant,
} from '@/services/restaurantService';
import { uploadRestaurantImage } from '@/services/storageService';
import {
  BUSINESS_TYPE_LABELS,
  COMMON_CURRENCIES,
  COMMON_TIMEZONES,
  slugify,
} from '@/lib/utils';
import type { BusinessType } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';

export function RestaurantProfilePage() {
  const { user, profile, activeRestaurant, refreshRestaurants } = useAuth();
  const isEditing = Boolean(activeRestaurant);

  const [name, setName] = useState(activeRestaurant?.name ?? '');
  const [slug, setSlug] = useState(activeRestaurant?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [businessType, setBusinessType] = useState<BusinessType>(
    activeRestaurant?.businessType ?? 'restaurant'
  );
  const [description, setDescription] = useState(activeRestaurant?.description ?? '');
  const [phone, setPhone] = useState(activeRestaurant?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(activeRestaurant?.whatsapp ?? '');
  const [address, setAddress] = useState(activeRestaurant?.address ?? '');
  const [city, setCity] = useState(activeRestaurant?.city ?? '');
  const [stateName, setStateName] = useState(activeRestaurant?.state ?? '');
  const [country, setCountry] = useState(activeRestaurant?.country ?? 'India');
  const [timezone, setTimezone] = useState(activeRestaurant?.timezone ?? 'Asia/Kolkata');
  const [currency, setCurrency] = useState(activeRestaurant?.currency ?? 'INR');
  const [openingHours, setOpeningHours] = useState(activeRestaurant?.openingHours ?? '');
  const [logoUrl, setLogoUrl] = useState(activeRestaurant?.logoUrl ?? '');
  const [coverUrl, setCoverUrl] = useState(activeRestaurant?.coverUrl ?? '');
  const [qrOrderingEnabled, setQrOrderingEnabled] = useState(
    activeRestaurant?.qrOrderingEnabled ?? false
  );
  const [payAtCounterEnabled, setPayAtCounterEnabled] = useState(
    activeRestaurant?.payAtCounterEnabled ?? true
  );
  const [upiId, setUpiId] = useState(activeRestaurant?.upiId ?? '');
  const [upiPayeeName, setUpiPayeeName] = useState(activeRestaurant?.upiPayeeName ?? '');
  const [upiTimeoutMinutes, setUpiTimeoutMinutes] = useState(
    activeRestaurant?.upiTimeoutMinutes ?? 5
  );
  const [defaultTaxPercent, setDefaultTaxPercent] = useState(
    activeRestaurant?.defaultTaxPercent ?? 5
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'cover' | null>(null);
  const [slugStatus, setSlugStatus] = useState<'idle' | 'available' | 'taken'>('idle');

  const isDirty = useMemo(() => {
    if (!activeRestaurant) {
      return Boolean(name.trim() || description.trim() || phone.trim());
    }
    return (
      name !== activeRestaurant.name ||
      businessType !== activeRestaurant.businessType ||
      description !== activeRestaurant.description ||
      phone !== activeRestaurant.phone ||
      whatsapp !== (activeRestaurant.whatsapp ?? '') ||
      address !== activeRestaurant.address ||
      city !== activeRestaurant.city ||
      stateName !== activeRestaurant.state ||
      country !== activeRestaurant.country ||
      timezone !== activeRestaurant.timezone ||
      currency !== activeRestaurant.currency ||
      openingHours !== (activeRestaurant.openingHours ?? '') ||
      logoUrl !== (activeRestaurant.logoUrl ?? '') ||
      coverUrl !== (activeRestaurant.coverUrl ?? '') ||
      qrOrderingEnabled !== (activeRestaurant.qrOrderingEnabled ?? false) ||
      payAtCounterEnabled !== (activeRestaurant.payAtCounterEnabled ?? true) ||
      upiId !== (activeRestaurant.upiId ?? '') ||
      upiPayeeName !== (activeRestaurant.upiPayeeName ?? '') ||
      upiTimeoutMinutes !== (activeRestaurant.upiTimeoutMinutes ?? 5) ||
      defaultTaxPercent !== (activeRestaurant.defaultTaxPercent ?? 5)
    );
  }, [
    activeRestaurant,
    name,
    businessType,
    description,
    phone,
    whatsapp,
    address,
    city,
    stateName,
    country,
    timezone,
    currency,
    openingHours,
    logoUrl,
    coverUrl,
    qrOrderingEnabled,
    payAtCounterEnabled,
    upiId,
    upiPayeeName,
    upiTimeoutMinutes,
    defaultTaxPercent,
  ]);
  useUnsavedChanges(isDirty);

  useEffect(() => {
    if (activeRestaurant) {
      setName(activeRestaurant.name);
      setSlug(activeRestaurant.slug);
      setSlugTouched(true);
      setBusinessType(activeRestaurant.businessType);
      setDescription(activeRestaurant.description);
      setPhone(activeRestaurant.phone);
      setWhatsapp(activeRestaurant.whatsapp ?? '');
      setAddress(activeRestaurant.address);
      setCity(activeRestaurant.city);
      setStateName(activeRestaurant.state);
      setCountry(activeRestaurant.country);
      setTimezone(activeRestaurant.timezone);
      setCurrency(activeRestaurant.currency);
      setOpeningHours(activeRestaurant.openingHours ?? '');
      setLogoUrl(activeRestaurant.logoUrl ?? '');
      setCoverUrl(activeRestaurant.coverUrl ?? '');
      setQrOrderingEnabled(activeRestaurant.qrOrderingEnabled ?? false);
      setPayAtCounterEnabled(activeRestaurant.payAtCounterEnabled ?? true);
      setUpiId(activeRestaurant.upiId ?? '');
      setUpiPayeeName(activeRestaurant.upiPayeeName ?? '');
      setUpiTimeoutMinutes(activeRestaurant.upiTimeoutMinutes ?? 5);
      setDefaultTaxPercent(activeRestaurant.defaultTaxPercent ?? 5);
    }
  }, [activeRestaurant]);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
      setSlugStatus('idle');
    }
  };

  const checkSlug = async () => {
    const cleaned = slugify(slug);
    setSlug(cleaned);
    if (cleaned.length < 3) {
      toast.error('Slug must be at least 3 characters.');
      return;
    }
    const ok = await isSlugAvailable(cleaned, activeRestaurant?.id);
    setSlugStatus(ok ? 'available' : 'taken');
    if (ok) toast.success('Public link is available!');
    else toast.error('That public link is already taken.');
  };

  const handleUpload = async (file: File | undefined, type: 'logo' | 'cover') => {
    if (!file || !activeRestaurant) {
      toast.info('Save your restaurant profile first before uploading images.');
      return;
    }
    setUploading(type);
    try {
      const url = await uploadRestaurantImage(activeRestaurant.id, 'brand', file);
      if (type === 'logo') setLogoUrl(url);
      else setCoverUrl(url);
      await updateRestaurant(activeRestaurant.id, type === 'logo' ? { logoUrl: url } : { coverUrl: url });
      await refreshRestaurants();
      toast.success(`${type === 'logo' ? 'Logo' : 'Cover image'} uploaded!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (name.trim().length < 2) {
      toast.error('Business name is required.');
      return;
    }
    const cleanedSlug = slugify(slug || name);
    if (cleanedSlug.length < 3) {
      toast.error('Public URL slug must be at least 3 characters.');
      return;
    }

    if (upiId.trim() && !isValidUpiId(upiId)) {
      toast.error('Please enter a valid UPI ID (e.g. yourcafe@okaxis) or leave it blank.');
      return;
    }

    setSaving(true);
    try {
      if (activeRestaurant) {
        await updateRestaurant(activeRestaurant.id, {
          name: name.trim(),
          businessType,
          description: description.trim(),
          phone: phone.trim(),
          whatsapp: whatsapp.trim(),
          address: address.trim(),
          city: city.trim(),
          state: stateName.trim(),
          country: country.trim(),
          timezone,
          currency,
          openingHours: openingHours.trim(),
          logoUrl: logoUrl || undefined,
          coverUrl: coverUrl || undefined,
          qrOrderingEnabled,
          payAtCounterEnabled,
          upiId: upiId.trim(),
          upiPayeeName: upiPayeeName.trim(),
          upiTimeoutMinutes: Math.max(1, Math.min(60, Math.round(Number(upiTimeoutMinutes) || 5))),
          defaultTaxPercent: Math.max(0, Math.min(30, Number(defaultTaxPercent) || 0)),
        });
        toast.success('Restaurant profile updated!');
      } else {
        await createRestaurant({
          ownerId: user.uid,
          registrationNumber: profile?.registrationNumber ?? '',
          name,
          slug: cleanedSlug,
          businessType,
          description,
          phone,
          whatsapp,
          address,
          city,
          state: stateName,
          country,
          timezone,
          currency,
          openingHours,
          logoUrl: logoUrl || undefined,
          coverUrl: coverUrl || undefined,
        });
        toast.success('Restaurant profile created!');
      }
      await refreshRestaurants();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save restaurant profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-900">
            {isEditing ? 'Restaurant Profile' : 'Create Restaurant Profile'}
          </h1>
          {isDirty && (
            <Badge variant="warning" role="status" aria-live="polite">
              Unsaved changes
            </Badge>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-600">
          This identity appears at the top of every public menu your customers scan.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Business Identity</CardTitle>
              <CardDescription>Required details for your public menu page.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="r-name">Business Name *</Label>
                <Input
                  id="r-name"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Spice Garden Café"
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="r-slug">Unique Public Slug *</Label>
                <div className="flex gap-2">
                  <div className="flex flex-1 items-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-500">
                    <span className="shrink-0">/r/</span>
                    <input
                      id="r-slug"
                      value={slug}
                      disabled={isEditing}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(slugify(e.target.value));
                        setSlugStatus('idle');
                      }}
                      className="w-full bg-transparent py-2 pl-1 text-slate-900 focus:outline-none disabled:text-slate-500"
                      placeholder="spice-garden-cafe"
                    />
                  </div>
                  {!isEditing && (
                    <Button type="button" variant="outline" onClick={() => void checkSlug()}>
                      Check
                    </Button>
                  )}
                </div>
                {slugStatus === 'available' && (
                  <p className="flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Available!
                  </p>
                )}
                {slugStatus === 'taken' && (
                  <p className="text-xs font-medium text-red-600">Already taken. Try another slug.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="r-type">Business Type</Label>
                <Select
                  id="r-type"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                >
                  {Object.entries(BUSINESS_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="r-currency">Currency</Label>
                <Select id="r-currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {COMMON_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="r-desc">Short Description</Label>
                <Textarea
                  id="r-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Authentic coastal dishes, fresh filter coffee, and warm hospitality."
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contact &amp; Location</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="r-phone">Phone Number</Label>
                <Input
                  id="r-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-whatsapp">WhatsApp Number (optional)</Label>
                <Input
                  id="r-whatsapp"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="r-address">Street Address</Label>
                <Input
                  id="r-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="12 MG Road, Indiranagar"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-city">City</Label>
                <Input id="r-city" value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-state">State</Label>
                <Input
                  id="r-state"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-country">Country</Label>
                <Input id="r-country" value={country} onChange={(e) => setCountry(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-tz">Timezone (for Menu Schedules)</Label>
                <Select id="r-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="r-hours">Opening Hours (optional)</Label>
                <Input
                  id="r-hours"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="Daily: 7:00 AM – 10:30 PM"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer QR Ordering &amp; Free Payments</CardTitle>
              <CardDescription>
                Let diners place table orders directly from your QR menu (0% gateway fees, works
                on free Spark plan). Orders arrive as <strong>Pending Approval</strong> before
                Kitchen KOT prints.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    Allow Customer QR Table Ordering
                  </p>
                  <p className="text-xs text-slate-500">
                    OFF = view-only QR menu · ON = diners can add dishes &amp; submit orders
                  </p>
                </div>
                <Switch
                  label="Allow customer QR ordering"
                  checked={qrOrderingEnabled}
                  onCheckedChange={setQrOrderingEnabled}
                />
              </div>

              {qrOrderingEnabled && (
                <div className="grid gap-4 rounded-xl border border-brand-100 bg-brand-50/40 p-4 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 sm:col-span-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-800">
                        Pay at Counter / Table (Cash or Counter QR)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Customer orders now and pays when the bill arrives.
                      </p>
                    </div>
                    <Switch
                      label="Allow pay at counter"
                      checked={payAtCounterEnabled}
                      onCheckedChange={setPayAtCounterEnabled}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="r-upi">Direct UPI ID (0% fee, optional)</Label>
                    <Input
                      id="r-upi"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. sisyaacafe@okaxis"
                    />
                    <p className="text-[11px] text-slate-500">
                      Money goes straight to your bank via GPay / PhonePe / Paytm. Verify on your
                      Soundbox/app before clicking Mark Paid.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="r-upi-name">UPI Payee Name (optional)</Label>
                    <Input
                      id="r-upi-name"
                      value={upiPayeeName}
                      onChange={(e) => setUpiPayeeName(e.target.value)}
                      placeholder={name || 'Restaurant Name'}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="r-tax">Default GST / Tax (%)</Label>
                    <Input
                      id="r-tax"
                      type="number"
                      min="0"
                      max="30"
                      step="0.5"
                      value={defaultTaxPercent}
                      onChange={(e) => setDefaultTaxPercent(Number(e.target.value))}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="r-upi-timer">UPI Payment Timer (minutes)</Label>
                    <Input
                      id="r-upi-timer"
                      type="number"
                      min="1"
                      max="60"
                      step="1"
                      value={upiTimeoutMinutes}
                      onChange={(e) => setUpiTimeoutMinutes(Number(e.target.value))}
                    />
                    <p className="text-[11px] text-slate-500">
                      Countdown shown on the customer&apos;s UPI QR screen (1–60 min, default 5).
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg" loading={saving}>
              {isEditing ? 'Save Changes' : 'Create Restaurant Profile'}
            </Button>
          </div>
        </form>

        {/* Brand Uploads & Live Identity Preview */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Logo &amp; Cover Image</CardTitle>
              <CardDescription>
                Max 5 MB · Automatically compressed free (no Storage upgrade needed) or paste an
                image link.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Restaurant Logo</Label>
                <div className="flex items-center gap-3">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo preview" className="h-full w-full object-cover" />
                    ) : (
                      <Globe className="h-6 w-6 text-slate-400" />
                    )}
                  </div>
                  <label className="cursor-pointer">
                    <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading === 'logo' ? 'Compressing...' : 'Upload Logo'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      disabled={!isEditing || uploading !== null}
                      onChange={(e) => void handleUpload(e.target.files?.[0], 'logo')}
                    />
                  </label>
                </div>
                <Input
                  placeholder="Or paste logo image URL (https://...)"
                  value={logoUrl.startsWith('data:') ? '' : logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Cover Banner</Label>
                <div className="h-28 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  {coverUrl ? (
                    <img src={coverUrl} alt="Cover preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      No cover uploaded
                    </div>
                  )}
                </div>
                <label className="inline-block cursor-pointer">
                  <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading === 'cover' ? 'Compressing...' : 'Upload Cover'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    disabled={!isEditing || uploading !== null}
                    onChange={(e) => void handleUpload(e.target.files?.[0], 'cover')}
                  />
                </label>
                <Input
                  placeholder="Or paste cover image URL (https://...)"
                  value={coverUrl.startsWith('data:') ? '' : coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                />
              </div>
              {!isEditing && (
                <p className="text-xs text-amber-700">
                  Save your restaurant profile first to enable image uploads.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="bg-brand-600 px-4 py-5 text-white">
              <div className="flex items-center gap-3">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt=""
                    className="h-11 w-11 rounded-full border-2 border-white/60 object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20 text-sm font-bold">
                    {(name || 'M').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold">{name || 'Your Restaurant Name'}</p>
                  <p className="truncate text-xs text-brand-100">
                    {BUSINESS_TYPE_LABELS[businessType]} · {city || 'City'}
                  </p>
                </div>
              </div>
            </div>
            <CardContent className="pt-4">
              <p className="text-xs text-slate-600">
                {description || 'Your short description will appear here for customers.'}
              </p>
              <p className="mt-2 font-mono text-[11px] text-slate-400">
                /r/{slug || 'your-restaurant'}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
