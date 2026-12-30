import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  UtensilsCrossed,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { fetchRestaurantBySlug } from '@/services/restaurantService';
import {
  fetchMenuById,
  fetchMenuCategories,
  fetchMenuItems,
  fetchPublicMenuBySlugs,
} from '@/services/menuService';
import { recordMenuView } from '@/services/analyticsService';
import { isFirebaseConfigured } from '@/services/firebase';
import { evaluateMenuVisibility } from '@/lib/visibility';
import { getAvailableLanguages, getLocalizedField } from '@/lib/i18n';
import {
  DISH_LABEL_META,
  FOOD_TYPE_META,
  MENU_THEMES,
  formatCurrency,
} from '@/lib/utils';
import type { FoodType, MenuItem, PrintableOrderItem } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { CustomerCartDrawer } from '@/components/menu/CustomerCartDrawer';
import { Globe, Plus, ShoppingBag, Sparkles } from 'lucide-react';

export function PublicMenuPage({
  forcedRestaurantSlug,
  forcedMenuSlug,
  forcedMenuId,
  qrCode,
}: {
  forcedRestaurantSlug?: string;
  forcedMenuSlug?: string;
  forcedMenuId?: string;
  qrCode?: string;
}) {
  const params = useParams<{ restaurantSlug: string; menuSlug: string }>();
  const [searchParams] = useSearchParams();
  const restaurantSlug = forcedRestaurantSlug ?? params.restaurantSlug ?? '';
  const menuSlug = forcedMenuSlug ?? params.menuSlug ?? '';
  const isOwnerPreview = searchParams.get('preview') === '1';

  const [search, setSearch] = useState('');
  const [foodFilter, setFoodFilter] = useState<'all' | FoodType>('all');
  const [excludeAllergens, setExcludeAllergens] = useState<string[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<string>('all');
  const [selectedLang, setSelectedLang] = useState<string>('');
  const [cart, setCart] = useState<PrintableOrderItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const restaurantQuery = useQuery({
    queryKey: ['publicRestaurant', restaurantSlug],
    queryFn: () => fetchRestaurantBySlug(restaurantSlug),
    enabled: isFirebaseConfigured && Boolean(restaurantSlug),
  });

  const restaurant = restaurantQuery.data;

  const menuQuery = useQuery({
    queryKey: ['publicMenu', restaurantSlug, menuSlug, restaurant?.id, forcedMenuId, !isOwnerPreview],
    queryFn: () =>
      forcedMenuId
        ? fetchMenuById(forcedMenuId)
        : fetchPublicMenuBySlugs(restaurantSlug, menuSlug, restaurant?.id, !isOwnerPreview),
    enabled:
      isFirebaseConfigured &&
      Boolean(forcedMenuId || (restaurant?.id && restaurantSlug && menuSlug)),
  });

  const menu = menuQuery.data;

  const visibility = useMemo(() => {
    if (!menu) return null;
    return evaluateMenuVisibility(menu, restaurant);
  }, [menu, restaurant]);

  const canLoadItems = Boolean(menu && (visibility?.visible || isOwnerPreview));

  const categoriesQuery = useQuery({
    queryKey: ['publicCats', menu?.id, menu?.restaurantId, !isOwnerPreview],
    queryFn: () => fetchMenuCategories(menu!.id, menu!.restaurantId, !isOwnerPreview),
    enabled: canLoadItems,
  });

  const itemsQuery = useQuery({
    queryKey: ['publicItems', menu?.id, menu?.restaurantId],
    queryFn: () => fetchMenuItems(menu!.id, menu!.restaurantId),
    enabled: canLoadItems,
  });

  // Log privacy-conscious view count once when menu is actually visible to a customer
  useEffect(() => {
    if (menu && restaurant && visibility?.visible && !isOwnerPreview) {
      void recordMenuView({
        restaurantId: restaurant.id,
        menuId: menu.id,
        qrCode,
      });
    }
  }, [menu, restaurant, visibility?.visible, isOwnerPreview, qrCode]);

  const baseLang = menu?.language || 'en';
  const currentLang = selectedLang || baseLang;

  const availableLanguages = useMemo(() => {
    if (!menu) return [];
    return getAvailableLanguages(menu, categoriesQuery.data ?? [], itemsQuery.data ?? []);
  }, [menu, categoriesQuery.data, itemsQuery.data]);

  const availableAllergens = useMemo(() => {
    const set = new Set<string>();
    (itemsQuery.data ?? []).forEach((i) => (i.allergens ?? []).forEach((a) => set.add(a)));
    return Array.from(set).sort();
  }, [itemsQuery.data]);

  const filteredItems = useMemo(() => {
    return (itemsQuery.data ?? []).filter((item) => {
      if (activeCategoryId !== 'all' && item.categoryId !== activeCategoryId) return false;
      if (foodFilter !== 'all' && item.foodType !== foodFilter) return false;
      if (
        excludeAllergens.length > 0 &&
        (item.allergens ?? []).some((a) => excludeAllergens.includes(a))
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const locName = getLocalizedField(item, currentLang, 'name', baseLang).toLowerCase();
        const locDesc = getLocalizedField(item, currentLang, 'description', baseLang).toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          locName.includes(q) ||
          locDesc.includes(q)
        );
      }
      return true;
    });
  }, [itemsQuery.data, activeCategoryId, foodFilter, excludeAllergens, search, currentLang, baseLang]);

  const specialItems = useMemo(
    () => filteredItems.filter((i) => i.isSpecial && i.isAvailable),
    [filteredItems]
  );

  if (!isFirebaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="text-lg font-bold text-slate-900">Backend Pending Configuration</h1>
          <p className="text-sm text-slate-600">
            Configure Firebase environment variables to load live restaurant menus.
          </p>
        </div>
      </div>
    );
  }

  if (restaurantQuery.isLoading || (Boolean(restaurant) && menuQuery.isLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          Loading menu...
        </div>
      </div>
    );
  }

  if (!restaurant || !menu) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <UtensilsCrossed className="mx-auto h-10 w-10 text-slate-300" />
          <h1 className="text-xl font-bold text-slate-900">Menu Unavailable</h1>
          <p className="text-sm text-slate-600">
            We couldn’t find this menu or it is currently not available for public viewing.
          </p>
          <Link to="/" className="inline-block text-xs font-medium text-brand-600 hover:underline">
            Powered by Maja Menu
          </Link>
        </div>
      </div>
    );
  }

  if (visibility && !visibility.visible && !isOwnerPreview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          {restaurant.logoUrl && (
            <img
              src={restaurant.logoUrl}
              alt={restaurant.name}
              className="mx-auto h-16 w-16 rounded-full border border-slate-200 object-cover"
            />
          )}
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {restaurant.name}
            </p>
            <h1 className="text-xl font-bold text-slate-900">{visibility.publicTitle}</h1>
          </div>
          <p className="text-sm text-slate-600">{visibility.publicMessage}</p>
          {visibility.reason === 'outside_schedule' && visibility.nextAvailability && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
              <Clock className="h-3.5 w-3.5" />
              Next available: {visibility.nextAvailability}
            </div>
          )}
          <p className="pt-2 text-[11px] text-slate-400">Powered by Maja Menu</p>
        </div>
      </div>
    );
  }

  const theme = MENU_THEMES[restaurant.appearance?.theme ?? menu.theme ?? 'classic'];
  const accentColor = restaurant.appearance?.primaryColor || theme.accent;
  const visibleCats = (categoriesQuery.data ?? []).filter((c) => c.isVisible);
  const isGrid = restaurant.appearance?.cardLayout === 'grid';
  const qrOrderingEnabled = Boolean(restaurant.qrOrderingEnabled && !isOwnerPreview);
  const categoryNameById = new Map((categoriesQuery.data ?? []).map((c) => [c.id, c.name]));

  const addDishToCart = (item: MenuItem, portion?: string, unitPrice?: number) => {
    const price = unitPrice ?? item.price;
    const category = categoryNameById.get(item.categoryId);
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.name === item.name && c.portion === portion);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { name: item.name, quantity: 1, unitPrice: price, category, portion }];
    });
  };

  const cartItemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

  return (
    <div className={`min-h-screen pb-16 ${theme.bg} ${theme.text}`}>
      {isOwnerPreview && visibility && !visibility.visible && (
        <div className="bg-amber-500 px-4 py-2 text-center text-xs font-semibold text-white">
          Owner Preview Mode — This menu is currently hidden from customers ({visibility.ownerLabel}).
        </div>
      )}

      {/* Restaurant Hero */}
      <div className="relative" style={{ backgroundColor: accentColor }}>
        {restaurant.coverUrl && (
          <img
            src={restaurant.coverUrl}
            alt={restaurant.name}
            className="h-40 w-full object-cover opacity-50"
          />
        )}
        <div className="mx-auto max-w-2xl px-4 py-6 text-white">
          <div className="flex items-center gap-3.5">
            {restaurant.logoUrl ? (
              <img
                src={restaurant.logoUrl}
                alt={restaurant.name}
                className="h-14 w-14 rounded-full border-2 border-white bg-white object-cover shadow"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/60 bg-white/20 font-display text-xl font-bold">
                {restaurant.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-bold">{restaurant.name}</h1>
              <p className="text-sm text-white/90">{menu.name}</p>
            </div>
          </div>
          {restaurant.description && (
            <p className="mt-3 text-xs leading-relaxed text-white/85">{restaurant.description}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {restaurant.phone && (
              <a
                href={`tel:${restaurant.phone}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur hover:bg-white/25"
              >
                <Phone className="h-3.5 w-3.5" />
                Call
              </a>
            )}
            {restaurant.whatsapp && (
              <a
                href={`https://wa.me/${restaurant.whatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/90 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-600"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            )}
            {restaurant.address && (
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(
                  `${restaurant.address}, ${restaurant.city}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white hover:bg-white/25"
              >
                <MapPin className="h-3.5 w-3.5" />
                Directions
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Search & Category Tabs */}
      <div className={`sticky top-0 z-20 border-b ${theme.border} ${theme.card}/95 backdrop-blur`}>
        <div className="mx-auto max-w-2xl space-y-2.5 px-4 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search dishes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="scrollbar-hide flex items-center gap-2 overflow-x-auto pb-0.5">
            {(['all', 'veg', 'non_veg', 'egg', 'vegan'] as const).map((ft) => (
              <button
                key={ft}
                type="button"
                onClick={() => setFoodFilter(ft)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  foodFilter === ft
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {ft === 'all' ? 'All' : FOOD_TYPE_META[ft].label}
              </button>
            ))}
            {availableAllergens.map((allergen) => {
              const active = excludeAllergens.includes(allergen);
              return (
                <button
                  key={allergen}
                  type="button"
                  onClick={() =>
                    setExcludeAllergens((prev) =>
                      prev.includes(allergen)
                        ? prev.filter((a) => a !== allergen)
                        : [...prev, allergen]
                    )
                  }
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  No {allergen}
                </button>
              );
            })}
          </div>

          {availableLanguages.length > 1 && (
            <div className="scrollbar-hide flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              {availableLanguages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setSelectedLang(lang.code)}
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    currentLang === lang.code
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {lang.nativeLabel}
                </button>
              ))}
            </div>
          )}

          {visibleCats.length > 0 && (
            <div className="scrollbar-hide flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setActiveCategoryId('all')}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeCategoryId === 'all'
                    ? 'text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
                style={activeCategoryId === 'all' ? { backgroundColor: accentColor } : undefined}
              >
                All Categories
              </button>
              {visibleCats.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategoryId(cat.id)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeCategoryId === cat.id
                      ? 'text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                  style={
                    activeCategoryId === cat.id ? { backgroundColor: accentColor } : undefined
                  }
                >
                  {getLocalizedField(cat, currentLang, 'name', baseLang)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Menu Content */}
      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-5">
        {specialItems.length > 0 && activeCategoryId === 'all' && (
          <section className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="flex items-center gap-2 text-amber-900">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <h2 className="font-display text-base font-bold">Today&apos;s Specials</h2>
            </div>
            <div className="space-y-2">
              {specialItems.map((item) => (
                <div
                  key={`special-${item.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {getLocalizedField(item, currentLang, 'name', baseLang)}
                    </p>
                    {item.description && (
                      <p className="truncate text-[11px] text-slate-500">
                        {getLocalizedField(item, currentLang, 'description', baseLang)}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-sm font-bold text-amber-800">
                    {formatCurrency(item.price, restaurant.currency)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {filteredItems.length === 0 ? (
          <div className={`rounded-2xl border ${theme.border} ${theme.card} p-10 text-center`}>
            <UtensilsCrossed className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-medium">No dishes match your filter.</p>
          </div>
        ) : (
          visibleCats
            .filter((cat) => activeCategoryId === 'all' || cat.id === activeCategoryId)
            .map((cat) => {
              const catItems = filteredItems.filter((i) => i.categoryId === cat.id);
              if (catItems.length === 0) return null;
              return (
                <section key={cat.id} className="space-y-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      {getLocalizedField(cat, currentLang, 'name', baseLang)}
                    </h2>
                    {cat.description && (
                      <p className={`text-xs ${theme.muted}`}>
                        {getLocalizedField(cat, currentLang, 'description', baseLang)}
                      </p>
                    )}
                  </div>
                  <div className={isGrid ? 'grid grid-cols-2 gap-3' : 'space-y-3'}>
                    {catItems.map((item) => {
                      const food = FOOD_TYPE_META[item.foodType];
                      return (
                        <article
                          key={item.id}
                          className={`overflow-hidden rounded-xl border ${theme.border} ${theme.card} ${
                            isGrid ? 'flex flex-col' : 'flex gap-3 p-3.5'
                          } ${!item.isAvailable ? 'opacity-65' : ''}`}
                        >
                          {item.imageUrl && isGrid && (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-32 w-full object-cover"
                            />
                          )}
                          <div className={`min-w-0 flex-1 ${isGrid ? 'p-3' : ''}`}>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${food.color}`}
                                title={food.label}
                              >
                                <span className={`h-2 w-2 rounded-full ${food.dot}`} />
                              </span>
                              {!item.isAvailable && <Badge variant="danger">Unavailable</Badge>}
                            </div>
                            <h3 className="mt-1 text-base font-semibold leading-snug">
                              {getLocalizedField(item, currentLang, 'name', baseLang)}
                            </h3>
                            {item.description && (
                              <p className={`mt-1 line-clamp-2 text-xs leading-relaxed ${theme.muted}`}>
                                {getLocalizedField(item, currentLang, 'description', baseLang)}
                              </p>
                            )}
                            {item.variants && item.variants.length > 0 ? (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {item.variants.map((variant) =>
                                  qrOrderingEnabled && item.isAvailable ? (
                                    <button
                                      key={variant.name}
                                      type="button"
                                      onClick={() =>
                                        addDishToCart(item, variant.name, variant.price)
                                      }
                                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-brand-50 ${theme.border}`}
                                      style={{ color: accentColor }}
                                    >
                                      <Plus className="h-3 w-3" />
                                      {variant.name}:{' '}
                                      {formatCurrency(variant.price, restaurant.currency)}
                                    </button>
                                  ) : (
                                    <span
                                      key={variant.name}
                                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-semibold ${theme.border}`}
                                      style={{ color: accentColor }}
                                    >
                                      {variant.name}:{' '}
                                      {formatCurrency(variant.price, restaurant.currency)}
                                    </span>
                                  )
                                )}
                              </div>
                            ) : (
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className="text-base font-bold"
                                    style={{ color: accentColor }}
                                  >
                                    {formatCurrency(item.price, restaurant.currency)}
                                  </span>
                                  {item.portionDetails && (
                                    <span className={`text-[11px] ${theme.muted}`}>
                                      · {item.portionDetails}
                                    </span>
                                  )}
                                </div>
                                {qrOrderingEnabled && item.isAvailable && (
                                  <button
                                    type="button"
                                    onClick={() => addDishToCart(item, item.portionDetails)}
                                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold text-white shadow-sm"
                                    style={{ backgroundColor: accentColor }}
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                    Add
                                  </button>
                                )}
                              </div>
                            )}
                            {(item.allergens?.length ?? 0) > 0 && (
                              <p className={`mt-1 text-[10px] ${theme.muted}`}>
                                Contains: {item.allergens.join(', ')}
                              </p>
                            )}
                            {item.labels.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {item.labels.map((lbl) => (
                                  <span
                                    key={lbl}
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${DISH_LABEL_META[lbl].className}`}
                                  >
                                    {DISH_LABEL_META[lbl].label}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          {item.imageUrl && !isGrid && (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-24 w-24 shrink-0 rounded-lg object-cover"
                            />
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })
        )}

        <footer className="border-t border-slate-200/60 pt-6 text-center text-xs text-slate-400">
          {restaurant.openingHours && <p className="mb-1">Hours: {restaurant.openingHours}</p>}
          <p>
            Menu hosted free on{' '}
            <Link to="/" className="font-semibold text-brand-600 hover:underline">
              Maja Menu
            </Link>{' '}
            · Built by Karthik Sulakhe
          </p>
        </footer>
      </div>

      {qrOrderingEnabled && cartItemCount > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full max-w-md items-center justify-between rounded-2xl px-5 py-3.5 text-sm font-bold text-white shadow-xl transition-transform active:scale-[0.98]"
            style={{ backgroundColor: accentColor }}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              {cartItemCount} item{cartItemCount === 1 ? '' : 's'} ·{' '}
              {formatCurrency(cartSubtotal, restaurant.currency)}
            </span>
            <span>View Order →</span>
          </button>
        </div>
      )}

      {qrOrderingEnabled && (
        <CustomerCartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          restaurant={restaurant}
          cart={cart}
          onUpdateQty={(index, delta) => {
            setCart((prev) => {
              const next = [...prev];
              const newQty = next[index].quantity + delta;
              if (newQty <= 0) next.splice(index, 1);
              else next[index] = { ...next[index], quantity: newQty };
              return next;
            });
          }}
          onUpdateNote={(index, note) => {
            setCart((prev) => {
              const next = [...prev];
              next[index] = { ...next[index], notes: note };
              return next;
            });
          }}
          onClearCart={() => setCart([])}
        />
      )}
    </div>
  );
}
