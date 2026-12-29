import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Plus,
  QrCode,
  Search,
  Trash2,
  BookOpen,
  FileJson,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  createMenu,
  createMenuFromImport,
  deleteMenu,
  duplicateMenu,
  fetchRestaurantCategoryCounts,
  fetchRestaurantItemCounts,
  fetchRestaurantMenus,
  setMenuActive,
  setMenuPublished,
} from '@/services/menuService';
import { evaluateMenuVisibility, formatScheduleSummary } from '@/lib/visibility';
import { MENU_THEMES } from '@/lib/utils';
import type { ParsedMenuImport } from '@/lib/menuImport';
import type { Menu, MenuThemeId } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, Switch } from '@/components/ui/Badge';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { MenuJsonImportModal } from '@/components/menu/MenuJsonImportModal';

type FilterMode = 'all' | 'draft' | 'published' | 'active' | 'inactive';

export function MenusListPage() {
  const { activeRestaurant } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'publish' | 'unpublish' | 'deactivate' | 'delete';
    menu: Menu;
  } | null>(null);

  // Create menu form state
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newLang, setNewLang] = useState('en');
  const [newTheme, setNewTheme] = useState<MenuThemeId>('classic');

  const menusQuery = useQuery({
    queryKey: ['menus', activeRestaurant?.id],
    queryFn: () => fetchRestaurantMenus(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const catCountsQuery = useQuery({
    queryKey: ['catCounts', activeRestaurant?.id],
    queryFn: () => fetchRestaurantCategoryCounts(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const itemCountsQuery = useQuery({
    queryKey: ['itemCounts', activeRestaurant?.id],
    queryFn: () => fetchRestaurantItemCounts(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['menus', activeRestaurant?.id] });
    void queryClient.invalidateQueries({ queryKey: ['catCounts', activeRestaurant?.id] });
    void queryClient.invalidateQueries({ queryKey: ['itemCounts', activeRestaurant?.id] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      createMenu({
        restaurantId: activeRestaurant!.id,
        restaurantSlug: activeRestaurant!.slug,
        name: newName,
        description: newDesc,
        language: newLang,
        theme: newTheme,
      }),
    onSuccess: () => {
      toast.success('Menu created as Draft.');
      setCreateOpen(false);
      setNewName('');
      setNewDesc('');
      invalidate();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not create menu.'),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, published }: { id: string; published: boolean }) =>
      setMenuPublished(id, published),
    onSuccess: (_d, vars) => {
      toast.success(vars.published ? 'Menu published.' : 'Menu unpublished (hidden from public).');
      setConfirmAction(null);
      invalidate();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update status.'),
  });

  const activeMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setMenuActive(id, active),
    onSuccess: (_d, vars) => {
      toast.success(
        vars.active
          ? 'Menu activated. Live if published and within schedule.'
          : 'Menu paused. Existing QR code remains valid.'
      );
      setConfirmAction(null);
      invalidate();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to toggle active.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMenu(id, activeRestaurant?.id),
    onSuccess: () => {
      toast.success('Menu deleted.');
      setConfirmAction(null);
      invalidate();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not delete menu.'),
  });

  const duplicateMutation = useMutation({
    mutationFn: (menu: Menu) => duplicateMenu(menu),
    onSuccess: (copy) => {
      toast.success(`Duplicated as "${copy.name}" (Draft).`);
      invalidate();
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : 'Could not duplicate menu.'),
  });

  const importMutation = useMutation({
    mutationFn: ({
      data,
      menuNameOverride,
    }: {
      data: ParsedMenuImport;
      menuNameOverride?: string;
    }) =>
      createMenuFromImport(activeRestaurant!.id, activeRestaurant!.slug, data, {
        name: menuNameOverride,
      }),
    onSuccess: ({ menu, summary }) => {
      toast.success(
        `Imported "${menu.name}" with ${summary.categoriesCreated} category(ies) & ${summary.itemsCreated} dish(es)!`
      );
      setImportOpen(false);
      invalidate();
      navigate(`/app/menus/${menu.id}`);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'JSON import failed.'),
  });

  const filteredMenus = useMemo(() => {
    const list = menusQuery.data ?? [];
    return list.filter((m) => {
      const matchesSearch =
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.description.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (filter === 'draft') return !m.isPublished;
      if (filter === 'published') return m.isPublished;
      if (filter === 'active') return m.isActive;
      if (filter === 'inactive') return !m.isActive;
      return true;
    });
  }, [menusQuery.data, search, filter]);

  if (!activeRestaurant) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="font-medium text-slate-800">Please create your restaurant profile first.</p>
          <Link to="/app/restaurant" className="mt-4 inline-block">
            <Button>Go to Restaurant Profile</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Menus</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage Breakfast, Lunch, Dinner, and Specials with independent Publish and Active controls.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <FileJson className="h-4 w-4" />
            Import JSON
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Menu
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search menus..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'draft', 'published', 'active', 'inactive'] as FilterMode[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === f
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Cards */}
      {menusQuery.isLoading ? (
        <p className="py-10 text-center text-sm text-slate-500">Loading menus...</p>
      ) : filteredMenus.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <BookOpen className="h-10 w-10 text-slate-300" />
            <p className="font-semibold text-slate-800">
              {menusQuery.data?.length === 0 ? 'Create your first menu' : 'No matching menus'}
            </p>
            <p className="max-w-sm text-xs text-slate-500">
              Each menu gets its own permanent QR code, categories, dishes, and schedule.
            </p>
            {menusQuery.data?.length === 0 && (
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
                  <FileJson className="h-4 w-4" />
                  Import JSON
                </Button>
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create Menu
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredMenus.map((menu) => {
            const vis = evaluateMenuVisibility(menu, activeRestaurant);
            const catCount = catCountsQuery.data?.[menu.id] ?? 0;
            const itemCount = itemCountsQuery.data?.byMenu[menu.id] ?? 0;
            return (
              <Card key={menu.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col gap-4 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-slate-900">{menu.name}</h2>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                        {menu.description || 'No description'}
                      </p>
                    </div>
                    <Badge variant={vis.visible ? 'success' : 'warning'}>{vis.ownerLabel}</Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={menu.isPublished ? 'brand' : 'default'}>
                      {menu.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                    <Badge variant={menu.isActive ? 'success' : 'danger'}>
                      {menu.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    {menu.scheduleEnabled && (
                      <Badge variant="info">
                        <Clock className="h-3 w-3" />
                        Scheduled
                      </Badge>
                    )}
                  </div>

                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>
                        {catCount} categories · {itemCount} dishes
                      </span>
                      <span className="capitalize">{menu.theme} theme</span>
                    </div>
                    {menu.scheduleEnabled && (
                      <p className="mt-1 text-[11px] text-sky-700">
                        {formatScheduleSummary(menu.schedule)} ({activeRestaurant.timezone})
                      </p>
                    )}
                  </div>

                  {/* Independent Active Switch */}
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-800">Manual Active Status</p>
                      <p className="text-[11px] text-slate-500">
                        {menu.isPublished
                          ? 'Toggle visibility without deleting or changing QR'
                          : 'Publish first to show to customers'}
                      </p>
                    </div>
                    <Switch
                      label={`Toggle ${menu.name} active`}
                      checked={menu.isActive}
                      onCheckedChange={(next) => {
                        if (!next && menu.isPublished) {
                          setConfirmAction({ type: 'deactivate', menu });
                        } else {
                          activeMutation.mutate({ id: menu.id, active: next });
                        }
                      }}
                    />
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <Link to={`/app/menus/${menu.id}`}>
                      <Button size="sm">
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    </Link>
                    <Link to={`/app/menus/${menu.id}/qr`}>
                      <Button size="sm" variant="outline">
                        <QrCode className="h-3.5 w-3.5" />
                        QR Code
                      </Button>
                    </Link>
                    <a
                      href={`/r/${activeRestaurant.slug}/${menu.slug}?preview=1`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button size="sm" variant="outline">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Preview
                      </Button>
                    </a>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setConfirmAction({
                          type: menu.isPublished ? 'unpublish' : 'publish',
                          menu,
                        })
                      }
                    >
                      {menu.isPublished ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={duplicateMutation.isPending && duplicateMutation.variables?.id === menu.id}
                      onClick={() => duplicateMutation.mutate(menu)}
                      aria-label={`Duplicate ${menu.name}`}
                      title="Duplicate menu with categories & dishes"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setConfirmAction({ type: 'delete', menu })}
                      aria-label={`Delete ${menu.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Menu Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Menu"
        description="Menus start as Draft so you can finish adding dishes before publishing."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newName.trim().length < 2) {
              toast.error('Please enter a menu name.');
              return;
            }
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="m-name">Menu Name *</Label>
            <Input
              id="m-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Breakfast, Dinner, Beverages"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-desc">Description</Label>
            <Textarea
              id="m-desc"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Served fresh every morning from 7 AM to 11 AM."
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="m-lang">Primary Language</Label>
              <Select id="m-lang" value={newLang} onChange={(e) => setNewLang(e.target.value)}>
                <option value="en">English</option>
                <option value="kn">Kannada (ಕನ್ನಡ)</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="ta">Tamil (தமிழ்)</option>
                <option value="te">Telugu (తెలుగు)</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-theme">Menu Theme</Label>
              <Select
                id="m-theme"
                value={newTheme}
                onChange={(e) => setNewTheme(e.target.value as MenuThemeId)}
              >
                {Object.entries(MENU_THEMES).map(([id, t]) => (
                  <option key={id} value={id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Menu
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Lifecycle Action Modal */}
      <Modal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={
          confirmAction?.type === 'publish'
            ? `Publish "${confirmAction.menu.name}"?`
            : confirmAction?.type === 'unpublish'
              ? `Unpublish "${confirmAction.menu.name}"?`
              : confirmAction?.type === 'deactivate'
                ? `Deactivate "${confirmAction.menu.name}"?`
                : `Delete "${confirmAction?.menu.name}"?`
        }
        description={
          confirmAction?.type === 'publish'
            ? 'Publishing approves this menu for public viewing. Remember to toggle Active ON when you want customers to see it.'
            : confirmAction?.type === 'unpublish'
              ? 'Unpublishing hides this menu from all customers even if Active stays ON. Existing QR codes remain valid.'
              : confirmAction?.type === 'deactivate'
                ? 'Customers scanning the QR code will see a friendly unavailable message. Your categories, dishes, and QR code are preserved.'
                : 'This permanently deletes this menu along with its categories and dishes. This action cannot be undone.'
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setConfirmAction(null)}>
            Cancel
          </Button>
          {confirmAction?.type === 'publish' && (
            <Button
              loading={publishMutation.isPending}
              onClick={() => publishMutation.mutate({ id: confirmAction.menu.id, published: true })}
            >
              Confirm Publish
            </Button>
          )}
          {confirmAction?.type === 'unpublish' && (
            <Button
              variant="destructive"
              loading={publishMutation.isPending}
              onClick={() =>
                publishMutation.mutate({ id: confirmAction.menu.id, published: false })
              }
            >
              Unpublish Menu
            </Button>
          )}
          {confirmAction?.type === 'deactivate' && (
            <Button
              variant="destructive"
              loading={activeMutation.isPending}
              onClick={() => activeMutation.mutate({ id: confirmAction.menu.id, active: false })}
            >
              Deactivate Menu
            </Button>
          )}
          {confirmAction?.type === 'delete' && (
            <Button
              variant="destructive"
              loading={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate(confirmAction.menu.id)}
            >
              Delete Permanently
            </Button>
          )}
        </div>
      </Modal>

      <MenuJsonImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        currency={activeRestaurant.currency}
        targetMode="create_menu"
        importing={importMutation.isPending}
        onConfirmImport={async ({ data, menuNameOverride }) => {
          await importMutation.mutateAsync({ data, menuNameOverride });
        }}
      />
    </div>
  );
}
