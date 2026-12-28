import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  LogOut,
  Search,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  acceptStaffInvite,
  fetchMyStaffMemberships,
  fetchRestaurantById,
} from '@/services/restaurantService';
import {
  fetchMenuItems,
  fetchRestaurantMenus,
  setMenuActive,
  updateMenuItem,
} from '@/services/menuService';
import { fetchRestaurantViews } from '@/services/analyticsService';
import { formatCurrency, FOOD_TYPE_META } from '@/lib/utils';
import type { RestaurantMember, StaffPermissionRole } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, Switch } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/FormControls';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { FirebaseBanner } from '@/components/layout/FirebaseBanner';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';

const ROLE_LABELS: Record<StaffPermissionRole, { label: string; desc: string }> = {
  owner: {
    label: 'Owner Preview',
    desc: 'Full preview access across your restaurant menus & analytics.',
  },
  availability_manager: {
    label: 'Availability Manager',
    desc: 'Fast toggles to pause menus and mark dishes Available / Sold Out.',
  },
  menu_editor: {
    label: 'Menu Editor',
    desc: 'Manage menu availability, dish prices, and sold-out status.',
  },
  analytics_viewer: {
    label: 'Analytics Viewer',
    desc: 'Read-only access to menu counts and page view analytics.',
  },
};

export function StaffPortalPage() {
  const { user, profile, restaurants, loading, isConfigured, signOut } = useAuth();
  const queryClient = useQueryClient();

  const [selectedRestaurantKey, setSelectedRestaurantKey] = useState<string>('');
  const [selectedMenuId, setSelectedMenuId] = useState<string>('');
  const [dishSearch, setDishSearch] = useState('');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');

  const membershipsQuery = useQuery({
    queryKey: ['myStaffMemberships', user?.uid, user?.email],
    queryFn: () => fetchMyStaffMemberships(user!.uid, user!.email ?? ''),
    enabled: Boolean(isConfigured && user?.uid),
  });

  // Combine real active staff memberships with any restaurants owned by the signed-in user
  const workspaces = useMemo(() => {
    const map = new Map<
      string,
      { restaurantId: string; restaurantName: string; role: StaffPermissionRole; isOwner: boolean }
    >();
    (membershipsQuery.data?.active ?? []).forEach((m) => {
      map.set(m.restaurantId, {
        restaurantId: m.restaurantId,
        restaurantName: m.restaurantName || 'Restaurant',
        role: m.role,
        isOwner: false,
      });
    });
    restaurants.forEach((r) => {
      if (!map.has(r.id)) {
        map.set(r.id, {
          restaurantId: r.id,
          restaurantName: r.name,
          role: 'owner',
          isOwner: true,
        });
      }
    });
    return Array.from(map.values());
  }, [membershipsQuery.data?.active, restaurants]);

  const activeWorkspace =
    workspaces.find((w) => w.restaurantId === selectedRestaurantKey) ?? workspaces[0] ?? null;

  const activeRole = activeWorkspace?.role ?? 'analytics_viewer';
  const canToggleAvailability =
    activeRole === 'owner' ||
    activeRole === 'menu_editor' ||
    activeRole === 'availability_manager';
  const canEditPrices = activeRole === 'owner' || activeRole === 'menu_editor';
  const canViewAnalytics = activeRole === 'owner' || activeRole === 'analytics_viewer';

  const restaurantQuery = useQuery({
    queryKey: ['staffRestaurant', activeWorkspace?.restaurantId],
    queryFn: () => fetchRestaurantById(activeWorkspace!.restaurantId),
    enabled: Boolean(activeWorkspace?.restaurantId),
  });

  const menusQuery = useQuery({
    queryKey: ['staffMenus', activeWorkspace?.restaurantId],
    queryFn: () => fetchRestaurantMenus(activeWorkspace!.restaurantId),
    enabled: Boolean(activeWorkspace?.restaurantId),
  });

  const menus = useMemo(() => menusQuery.data ?? [], [menusQuery.data]);
  const activeMenu = menus.find((m) => m.id === selectedMenuId) ?? menus[0] ?? null;

  const itemsQuery = useQuery({
    queryKey: ['staffItems', activeMenu?.id, activeWorkspace?.restaurantId],
    queryFn: () => fetchMenuItems(activeMenu!.id, activeWorkspace?.restaurantId),
    enabled: Boolean(activeMenu?.id && activeWorkspace?.restaurantId && canToggleAvailability),
  });

  const viewsQuery = useQuery({
    queryKey: ['staffViews', activeWorkspace?.restaurantId],
    queryFn: () => fetchRestaurantViews(activeWorkspace!.restaurantId),
    enabled: Boolean(activeWorkspace?.restaurantId && canViewAnalytics),
  });

  const acceptMutation = useMutation({
    mutationFn: (invite: RestaurantMember) =>
      acceptStaffInvite(invite, {
        uid: user!.uid,
        email: user!.email ?? invite.email,
        displayName: profile?.displayName || user!.displayName || invite.displayName,
      }),
    onSuccess: (member) => {
      toast.success(`Joined ${member.restaurantName || 'restaurant'} as ${ROLE_LABELS[member.role].label}!`);
      void queryClient.invalidateQueries({ queryKey: ['myStaffMemberships'] });
      setSelectedRestaurantKey(member.restaurantId);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not accept invite.'),
  });

  const filteredDishes = useMemo(() => {
    const list = itemsQuery.data ?? [];
    if (!dishSearch.trim()) return list;
    const q = dishSearch.toLowerCase();
    return list.filter((i) => i.name.toLowerCase().includes(q));
  }, [itemsQuery.data, dishSearch]);

  const currency = restaurantQuery.data?.currency ?? 'INR';
  const pendingInvites = membershipsQuery.data?.invites ?? [];

  const viewsByMenu = useMemo(() => {
    const map: Record<string, number> = {};
    (viewsQuery.data ?? []).forEach((v) => {
      map[v.menuId] = (map[v.menuId] ?? 0) + 1;
    });
    return map;
  }, [viewsQuery.data]);

  const handleSavePrice = async (itemId: string) => {
    const num = Number(priceDraft);
    if (!Number.isFinite(num) || num < 0) {
      toast.error('Enter a valid non-negative price.');
      return;
    }
    try {
      await updateMenuItem(itemId, { price: Math.round(num * 100) / 100 });
      toast.success('Price updated live!');
      setEditingPriceId(null);
      void queryClient.invalidateQueries({ queryKey: ['staffItems', activeMenu?.id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update price.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <FirebaseBanner />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <BrandLogo to="/staff" />
            <Badge variant="info">Staff Sub-Platform</Badge>
          </div>
          <div className="flex items-center gap-2">
            <InstallAppButton />
            {user && (
              <>
                <Link to="/app">
                  <Button variant="outline" size="sm">
                    Owner App
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void signOut()}
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            Loading Staff Workspace...
          </div>
        ) : !user ? (
          <>
            <Card className="border-brand-200 bg-brand-50/40">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-brand-600" />
                  <CardTitle className="text-xl">Sign in to Your Staff Workspace</CardTitle>
                </div>
                <CardDescription>
                  Use the email address invited by your restaurant owner (Google or Email Sign-In).
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Link to="/login" state={{ from: '/staff' }}>
                  <Button>Staff Sign In</Button>
                </Link>
                <Link to="/signup">
                  <Button variant="outline">Create Account</Button>
                </Link>
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-3">
              {(['availability_manager', 'menu_editor', 'analytics_viewer'] as const).map(
                (roleKey) => {
                  const Icon =
                    roleKey === 'menu_editor'
                      ? Edit3
                      : roleKey === 'analytics_viewer'
                        ? BarChart3
                        : Clock;
                  return (
                    <Card key={roleKey}>
                      <CardContent className="space-y-3 pt-5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-brand-700">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h2 className="font-semibold text-slate-900">
                          {ROLE_LABELS[roleKey].label}
                        </h2>
                        <p className="text-xs leading-relaxed text-slate-600">
                          {ROLE_LABELS[roleKey].desc}
                        </p>
                      </CardContent>
                    </Card>
                  );
                }
              )}
            </div>
          </>
        ) : (
          <>
            {/* Pending Staff Invitations */}
            {pendingInvites.length > 0 && (
              <Card className="border-emerald-200 bg-emerald-50/60">
                <CardHeader>
                  <CardTitle className="text-base text-emerald-900">
                    Pending Staff Invitation(s)
                  </CardTitle>
                  <CardDescription className="text-emerald-800/80">
                    Accept to activate your assigned role immediately.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {pendingInvites.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-white p-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {inv.restaurantName || 'Restaurant Invite'}
                        </p>
                        <p className="text-xs text-slate-600">
                          Role: <strong>{ROLE_LABELS[inv.role].label}</strong> ({inv.email})
                        </p>
                      </div>
                      <Button
                        size="sm"
                        loading={acceptMutation.isPending}
                        onClick={() => acceptMutation.mutate(inv)}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Accept Invite
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {!activeWorkspace ? (
              <Card>
                <CardContent className="space-y-3 py-12 text-center">
                  <Store className="mx-auto h-10 w-10 text-slate-300" />
                  <h1 className="text-lg font-bold text-slate-900">No Staff Workspace Yet</h1>
                  <p className="mx-auto max-w-md text-sm text-slate-600">
                    Signed in as <strong>{user.email}</strong>. Ask your restaurant owner to invite
                    this exact email from <strong>Dashboard → Settings → Staff Members</strong>.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Workspace Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold text-slate-900">
                        {restaurantQuery.data?.name || activeWorkspace.restaurantName}
                      </h1>
                      <Badge variant="brand">{ROLE_LABELS[activeRole].label}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{ROLE_LABELS[activeRole].desc}</p>
                  </div>
                  {workspaces.length > 1 && (
                    <Select
                      className="w-auto min-w-[200px]"
                      aria-label="Select restaurant workspace"
                      value={activeWorkspace.restaurantId}
                      onChange={(e) => {
                        setSelectedRestaurantKey(e.target.value);
                        setSelectedMenuId('');
                      }}
                    >
                      {workspaces.map((w) => (
                        <option key={w.restaurantId} value={w.restaurantId}>
                          {w.restaurantName} ({ROLE_LABELS[w.role].label})
                        </option>
                      ))}
                    </Select>
                  )}
                </div>

                {/* Availability & Menu Editor Workspace */}
                {canToggleAvailability && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Quick Menu On / Off</CardTitle>
                        <CardDescription>
                          Pause or resume published menus without affecting printed QR codes.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="grid gap-3 sm:grid-cols-2">
                        {menus.length === 0 ? (
                          <p className="text-sm text-slate-500">No menus found.</p>
                        ) : (
                          menus.map((menu) => (
                            <div
                              key={menu.id}
                              className={`flex items-center justify-between rounded-xl border p-3 ${
                                activeMenu?.id === menu.id
                                  ? 'border-brand-300 bg-brand-50/40'
                                  : 'border-slate-200 bg-white'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedMenuId(menu.id)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <p className="truncate font-semibold text-slate-900">{menu.name}</p>
                                <div className="mt-1 flex gap-1.5">
                                  <Badge variant={menu.isPublished ? 'brand' : 'default'}>
                                    {menu.isPublished ? 'Published' : 'Draft'}
                                  </Badge>
                                  <Badge variant={menu.isActive ? 'success' : 'danger'}>
                                    {menu.isActive ? 'Active' : 'Paused'}
                                  </Badge>
                                </div>
                              </button>
                              <Switch
                                label={`Toggle ${menu.name} active`}
                                checked={menu.isActive}
                                onCheckedChange={(next) => {
                                  void setMenuActive(menu.id, next)
                                    .then(() => {
                                      toast.success(
                                        next ? `${menu.name} activated.` : `${menu.name} paused.`
                                      );
                                      void queryClient.invalidateQueries({
                                        queryKey: ['staffMenus', activeWorkspace.restaurantId],
                                      });
                                    })
                                    .catch((err) =>
                                      toast.error(
                                        err instanceof Error ? err.message : 'Update failed.'
                                      )
                                    );
                                }}
                              />
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>

                    {activeMenu && (
                      <Card>
                        <CardHeader className="flex flex-wrap items-center justify-between gap-3 sm:flex-row">
                          <div>
                            <CardTitle className="text-base">
                              Dish Availability — {activeMenu.name}
                            </CardTitle>
                            <CardDescription>
                              {canEditPrices
                                ? 'Toggle sold-out items or tap Edit to update prices.'
                                : 'Fast mobile switches to mark items Available or Sold Out.'}
                            </CardDescription>
                          </div>
                          <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <Input
                              placeholder="Search dish..."
                              value={dishSearch}
                              onChange={(e) => setDishSearch(e.target.value)}
                              className="pl-9"
                            />
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                          {itemsQuery.isLoading ? (
                            <p className="py-6 text-center text-sm text-slate-500">
                              Loading dishes...
                            </p>
                          ) : filteredDishes.length === 0 ? (
                            <p className="py-6 text-center text-sm text-slate-500">
                              No matching dishes in this menu.
                            </p>
                          ) : (
                            filteredDishes.map((item) => {
                              const food = FOOD_TYPE_META[item.foodType];
                              const isEditingThis = editingPriceId === item.id;
                              return (
                                <div
                                  key={item.id}
                                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 ${
                                    item.isAvailable ? 'bg-white' : 'bg-slate-50 opacity-75'
                                  }`}
                                >
                                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                    <span
                                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${food.color}`}
                                      aria-label={food.label}
                                    >
                                      <span className={`h-2 w-2 rounded-full ${food.dot}`} />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate font-medium text-slate-900">
                                        {item.name}
                                      </p>
                                      <div className="flex items-center gap-2 text-xs text-slate-500">
                                        {isEditingThis ? (
                                          <div className="mt-1 flex items-center gap-1.5">
                                            <Input
                                              type="number"
                                              min="0"
                                              step="0.01"
                                              value={priceDraft}
                                              onChange={(e) => setPriceDraft(e.target.value)}
                                              className="h-7 w-24 text-xs"
                                            />
                                            <Button
                                              size="sm"
                                              className="h-7 px-2 text-xs"
                                              onClick={() => void handleSavePrice(item.id)}
                                            >
                                              Save
                                            </Button>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              className="h-7 px-2 text-xs"
                                              onClick={() => setEditingPriceId(null)}
                                            >
                                              Cancel
                                            </Button>
                                          </div>
                                        ) : (
                                          <>
                                            <span className="font-semibold text-brand-700">
                                              {formatCurrency(item.price, currency)}
                                            </span>
                                            {canEditPrices && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingPriceId(item.id);
                                                  setPriceDraft(String(item.price));
                                                }}
                                                className="font-medium text-brand-600 hover:underline"
                                              >
                                                Edit price
                                              </button>
                                            )}
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <Badge variant={item.isAvailable ? 'success' : 'danger'}>
                                      {item.isAvailable ? 'Available' : 'Sold Out'}
                                    </Badge>
                                    <Switch
                                      label={`Toggle ${item.name} availability`}
                                      checked={item.isAvailable}
                                      onCheckedChange={(next) => {
                                        void updateMenuItem(item.id, { isAvailable: next })
                                          .then(() => {
                                            toast.success(
                                              next
                                                ? `${item.name} available.`
                                                : `${item.name} sold out.`
                                            );
                                            void queryClient.invalidateQueries({
                                              queryKey: ['staffItems', activeMenu.id],
                                            });
                                          })
                                          .catch((err) =>
                                            toast.error(
                                              err instanceof Error ? err.message : 'Update failed.'
                                            )
                                          );
                                      }}
                                    />
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </CardContent>
                      </Card>
                    )}
                  </>
                )}

                {/* Analytics Viewer (Read-Only) */}
                {canViewAnalytics && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <BarChart3 className="h-4 w-4 text-brand-600" />
                        Menu Views Summary (Read-Only)
                      </CardTitle>
                      <CardDescription>
                        Total recorded page views: <strong>{viewsQuery.data?.length ?? 0}</strong>{' '}
                        (privacy-safe aggregate counts).
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="divide-y divide-slate-100">
                      {menus.length === 0 ? (
                        <p className="text-sm text-slate-500">No menus yet.</p>
                      ) : (
                        menus.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between py-2.5 text-sm"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-slate-900">{m.name}</span>
                              <Badge variant={m.isPublished && m.isActive ? 'success' : 'default'}>
                                {m.isPublished && m.isActive ? 'Live' : 'Hidden'}
                              </Badge>
                            </div>
                            <span className="font-semibold text-brand-700">
                              {viewsByMenu[m.id] ?? 0} views
                            </span>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </>
        )}

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          Staff permissions are strictly enforced server-side via Firestore Security Rules — staff
          cannot delete the restaurant, modify owner settings, or escalate their own role.
        </div>
      </main>
    </div>
  );
}
