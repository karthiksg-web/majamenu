import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft,
  Camera,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileJson,
  GripVertical,
  ImagePlus,
  Loader2,
  Plus,
  QrCode,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  createCategory,
  createMenuItem,
  deleteCategoryWithStrategy,
  deleteMenuItem,
  duplicateMenuItem,
  fetchMenuById,
  fetchMenuCategories,
  fetchMenuItems,
  importMenuJsonIntoExisting,
  reorderCategories,
  reorderMenuItems,
  setMenuActive,
  setMenuPublished,
  updateCategory,
  updateMenu,
  updateMenuItem,
  updateMenuSchedule,
} from '@/services/menuService';
import { buildMenuExportPayload, type ParsedMenuImport } from '@/lib/menuImport';
import { uploadRestaurantImage } from '@/services/storageService';
import { evaluateMenuVisibility, formatScheduleSummary } from '@/lib/visibility';
import {
  DAY_LABELS,
  DISH_LABEL_META,
  FOOD_TYPE_META,
  formatCurrency,
} from '@/lib/utils';
import { COMMON_ALLERGENS } from '@/lib/i18n';
import type { Category, DishLabel, DishVariant, FoodType, LocalizedText, MenuItem } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, Switch } from '@/components/ui/Badge';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { MenuJsonImportModal } from '@/components/menu/MenuJsonImportModal';

function SortableCategoryRow({
  category,
  selected,
  count,
  onSelect,
  onEdit,
  onDelete,
}: {
  category: Category;
  selected: boolean;
  count: number;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: category.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 rounded-lg border px-2 py-2 text-sm transition-colors ${
        selected
          ? 'border-brand-300 bg-brand-50 text-brand-800'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab text-slate-400 hover:text-slate-600"
        aria-label={`Reorder ${category.name}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <button type="button" onClick={onSelect} className="min-w-0 flex-1 text-left">
        <p className="truncate font-medium">{category.name}</p>
        <p className="text-[11px] text-slate-400">{count} items</p>
      </button>
      <button
        type="button"
        onClick={onEdit}
        className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
        aria-label={`Edit ${category.name}`}
      >
        <Edit3 className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
        aria-label={`Delete ${category.name}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function SortableDishRow({
  item,
  currency,
  categoryLabel,
  disableReorder = false,
  uploadingPhoto = false,
  onQuickPhotoUpload,
  onToggleAvailable,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  item: MenuItem;
  currency: string;
  categoryLabel?: string;
  disableReorder?: boolean;
  uploadingPhoto?: boolean;
  onQuickPhotoUpload: (file: File) => void;
  onToggleAvailable: (next: boolean) => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: item.id,
    disabled: disableReorder,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  const food = FOOD_TYPE_META[item.foodType];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3 ${
        item.isAvailable ? 'bg-white' : 'bg-slate-50 opacity-75'
      }`}
    >
      {!disableReorder && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          aria-label={`Reorder ${item.name}`}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}

      <label
        className={`group relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border transition-colors ${
          item.imageUrl
            ? 'border-transparent'
            : 'border-dashed border-amber-300 bg-amber-50/70 hover:border-brand-400 hover:bg-brand-50'
        }`}
        title={item.imageUrl ? `Replace photo for ${item.name}` : `Upload photo for ${item.name}`}
      >
        {uploadingPhoto ? (
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
        ) : item.imageUrl ? (
          <>
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="h-4 w-4" />
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-0.5 text-[10px] font-medium text-amber-700 group-hover:text-brand-700">
            <ImagePlus className="h-4 w-4" />
            Photo
          </span>
        )}
        <input
          type="file"
          accept="image/*"
          disabled={uploadingPhoto}
          className="hidden"
          aria-label={`Upload photo for ${item.name}`}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) onQuickPhotoUpload(file);
          }}
        />
      </label>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border ${food.color}`}
            title={food.label}
            aria-label={food.label}
          >
            <span className={`h-2 w-2 rounded-full ${food.dot}`} />
          </span>
          <p className="font-semibold text-slate-900">{item.name}</p>
          {categoryLabel && <Badge variant="info">{categoryLabel}</Badge>}
          {item.isSpecial && <Badge variant="warning">Today&apos;s Special</Badge>}
          {!item.isAvailable && <Badge variant="danger">Sold Out</Badge>}
          {item.labels.map((lbl) => (
            <span
              key={lbl}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${DISH_LABEL_META[lbl].className}`}
            >
              {DISH_LABEL_META[lbl].label}
            </span>
          ))}
        </div>
        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
          {item.description || 'No description'}
        </p>
        <p className="mt-1 text-sm font-bold text-brand-700">
          {formatCurrency(item.price, currency)}
          {item.portionDetails && (
            <span className="ml-1.5 text-xs font-normal text-slate-400">
              · {item.portionDetails}
            </span>
          )}
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        <Switch
          label={`Availability for ${item.name}`}
          checked={item.isAvailable}
          onCheckedChange={onToggleAvailable}
        />
        <Button size="icon" variant="ghost" onClick={onEdit} aria-label={`Edit ${item.name}`}>
          <Edit3 className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={onDuplicate}
          aria-label={`Duplicate ${item.name}`}
        >
          <Copy className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="text-red-600 hover:bg-red-50"
          onClick={onDelete}
          aria-label={`Delete ${item.name}`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function MenuEditorPage() {
  const { menuId } = useParams<{ menuId: string }>();
  const { activeRestaurant } = useAuth();
  const queryClient = useQueryClient();
  const sensors = useSensors(useSensor(PointerSensor));

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [orderedCats, setOrderedCats] = useState<Category[]>([]);
  const [orderedDishIds, setOrderedDishIds] = useState<string[]>([]);

  // Modals
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const [deleteCatTarget, setDeleteCatTarget] = useState<Category | null>(null);
  const [deleteCatStrategy, setDeleteCatStrategy] = useState<'delete' | 'move'>('move');
  const [moveTargetId, setMoveTargetId] = useState<string>('');

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategoryId, setItemCategoryId] = useState('');
  const [itemFoodType, setItemFoodType] = useState<FoodType>('veg');
  const [itemLabels, setItemLabels] = useState<DishLabel[]>([]);
  const [itemAvailable, setItemAvailable] = useState(true);
  const [itemSpecial, setItemSpecial] = useState(false);
  const [itemAllergens, setItemAllergens] = useState<string[]>([]);
  const [itemVariants, setItemVariants] = useState<DishVariant[]>([]);
  const [itemKnName, setItemKnName] = useState('');
  const [itemKnDesc, setItemKnDesc] = useState('');
  const [itemHiName, setItemHiName] = useState('');
  const [itemHiDesc, setItemHiDesc] = useState('');
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [itemPortion, setItemPortion] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [schedEnabled, setSchedEnabled] = useState(false);
  const [schedDays, setSchedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [schedStart, setSchedStart] = useState('07:00');
  const [schedEnd, setSchedEnd] = useState('23:00');

  const [menuEditOpen, setMenuEditOpen] = useState(false);
  const [menuTitle, setMenuTitle] = useState('');
  const [menuDesc, setMenuDesc] = useState('');

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [showMissingPhotosOnly, setShowMissingPhotosOnly] = useState(false);
  const [quickUploadingItemId, setQuickUploadingItemId] = useState<string | null>(null);

  const menuQuery = useQuery({
    queryKey: ['menu', menuId],
    queryFn: () => fetchMenuById(menuId!),
    enabled: Boolean(menuId),
  });

  const catsQuery = useQuery({
    queryKey: ['categories', menuId, activeRestaurant?.id],
    queryFn: () => fetchMenuCategories(menuId!, activeRestaurant?.id),
    enabled: Boolean(menuId && activeRestaurant?.id),
  });

  const itemsQuery = useQuery({
    queryKey: ['items', menuId, activeRestaurant?.id],
    queryFn: () => fetchMenuItems(menuId!, activeRestaurant?.id),
    enabled: Boolean(menuId && activeRestaurant?.id),
  });

  useEffect(() => {
    const list = catsQuery.data ?? [];
    setOrderedCats(list);
    if (list.length > 0 && (!selectedCategoryId || !list.some((c) => c.id === selectedCategoryId))) {
      setSelectedCategoryId(list[0].id);
    }
  }, [catsQuery.data, selectedCategoryId]);

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['menu', menuId] });
    void queryClient.invalidateQueries({ queryKey: ['categories', menuId] });
    void queryClient.invalidateQueries({ queryKey: ['items', menuId] });
    void queryClient.invalidateQueries({ queryKey: ['menus', activeRestaurant?.id] });
  };

  const menu = menuQuery.data;
  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data]);
  const missingPhotoCount = useMemo(
    () => items.filter((i) => !i.imageUrl).length,
    [items]
  );
  const categoryNameById = useMemo(() => {
    const map: Record<string, string> = {};
    orderedCats.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [orderedCats]);
  const visibleItems = useMemo(() => {
    if (showMissingPhotosOnly) {
      return items.filter((i) => !i.imageUrl);
    }
    const filtered = selectedCategoryId
      ? items.filter((i) => i.categoryId === selectedCategoryId)
      : items;
    if (orderedDishIds.length === 0) return filtered;
    const rank = new Map(orderedDishIds.map((id, idx) => [id, idx]));
    return [...filtered].sort(
      (a, b) => (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER)
    );
  }, [items, selectedCategoryId, orderedDishIds, showMissingPhotosOnly]);

  useEffect(() => {
    setOrderedDishIds([]);
  }, [selectedCategoryId]);

  const itemCountByCat = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((i) => {
      map[i.categoryId] = (map[i.categoryId] ?? 0) + 1;
    });
    return map;
  }, [items]);

  const openCatModal = (cat?: Category) => {
    setEditingCat(cat ?? null);
    setCatName(cat?.name ?? '');
    setCatDesc(cat?.description ?? '');
    setCatModalOpen(true);
  };

  const openItemModal = (item?: MenuItem) => {
    setEditingItem(item ?? null);
    setItemName(item?.name ?? '');
    setItemDesc(item?.description ?? '');
    setItemPrice(item ? String(item.price) : '');
    setItemCategoryId(item?.categoryId ?? selectedCategoryId ?? orderedCats[0]?.id ?? '');
    setItemFoodType(item?.foodType ?? 'veg');
    setItemLabels(item?.labels ?? []);
    setItemAvailable(item?.isAvailable ?? true);
    setItemSpecial(item?.isSpecial ?? false);
    setItemAllergens(item?.allergens ?? []);
    setItemVariants(item?.variants ?? []);
    setItemKnName(item?.translations?.kn?.name ?? '');
    setItemKnDesc(item?.translations?.kn?.description ?? '');
    setItemHiName(item?.translations?.hi?.name ?? '');
    setItemHiDesc(item?.translations?.hi?.description ?? '');
    setItemImageUrl(item?.imageUrl ?? '');
    setItemPortion(item?.portionDetails ?? '');
    setItemModalOpen(true);
  };

  const openScheduleModal = () => {
    if (!menu) return;
    setSchedEnabled(menu.scheduleEnabled);
    setSchedDays(menu.schedule?.days ?? [0, 1, 2, 3, 4, 5, 6]);
    setSchedStart(menu.schedule?.startTime ?? '07:00');
    setSchedEnd(menu.schedule?.endTime ?? '23:00');
    setScheduleModalOpen(true);
  };

  const saveCatMutation = useMutation({
    mutationFn: async () => {
      if (editingCat) {
        await updateCategory(editingCat.id, { name: catName.trim(), description: catDesc.trim() });
      } else {
        await createCategory({
          menuId: menuId!,
          restaurantId: activeRestaurant!.id,
          name: catName,
          description: catDesc,
          sortOrder: orderedCats.length,
        });
      }
    },
    onSuccess: () => {
      toast.success(editingCat ? 'Category updated.' : 'Category added.');
      setCatModalOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to save category.'),
  });

  const deleteCatMutation = useMutation({
    mutationFn: async () => {
      if (!deleteCatTarget) return;
      const count = itemCountByCat[deleteCatTarget.id] ?? 0;
      if (count > 0 && deleteCatStrategy === 'move' && moveTargetId) {
        await deleteCategoryWithStrategy(
          deleteCatTarget.id,
          {
            mode: 'move_items',
            targetCategoryId: moveTargetId,
          },
          activeRestaurant?.id
        );
      } else {
        await deleteCategoryWithStrategy(
          deleteCatTarget.id,
          { mode: 'delete_items' },
          activeRestaurant?.id
        );
      }
    },
    onSuccess: () => {
      toast.success('Category deleted.');
      setDeleteCatTarget(null);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete category.'),
  });

  const saveItemMutation = useMutation({
    mutationFn: async () => {
      const priceNum = Number(itemPrice);
      if (!Number.isFinite(priceNum) || priceNum < 0) {
        throw new Error('Price must be a valid non-negative number.');
      }
      if (!itemCategoryId) throw new Error('Please create and select a category first.');
      const cleanVariants = itemVariants
        .map((v) => ({ name: v.name.trim(), price: Number(v.price) }))
        .filter((v) => v.name && Number.isFinite(v.price) && v.price >= 0);

      const translations: Record<string, LocalizedText> = {};
      if (itemKnName.trim() || itemKnDesc.trim()) {
        translations.kn = {
          name: itemKnName.trim() || undefined,
          description: itemKnDesc.trim() || undefined,
        };
      }
      if (itemHiName.trim() || itemHiDesc.trim()) {
        translations.hi = {
          name: itemHiName.trim() || undefined,
          description: itemHiDesc.trim() || undefined,
        };
      }

      if (editingItem) {
        await updateMenuItem(editingItem.id, {
          name: itemName.trim(),
          description: itemDesc.trim(),
          price: priceNum,
          categoryId: itemCategoryId,
          foodType: itemFoodType,
          labels: itemLabels,
          allergens: itemAllergens,
          isSpecial: itemSpecial,
          variants: cleanVariants,
          translations: Object.keys(translations).length > 0 ? translations : {},
          isAvailable: itemAvailable,
          imageUrl: itemImageUrl || undefined,
          portionDetails: itemPortion.trim() || undefined,
        });
      } else {
        await createMenuItem({
          menuId: menuId!,
          restaurantId: activeRestaurant!.id,
          categoryId: itemCategoryId,
          name: itemName,
          description: itemDesc,
          price: priceNum,
          foodType: itemFoodType,
          labels: itemLabels,
          allergens: itemAllergens,
          isSpecial: itemSpecial,
          variants: cleanVariants,
          translations: Object.keys(translations).length > 0 ? translations : undefined,
          isAvailable: itemAvailable,
          imageUrl: itemImageUrl || undefined,
          portionDetails: itemPortion.trim() || undefined,
          sortOrder: items.length,
        });
      }
    },
    onSuccess: () => {
      toast.success(editingItem ? 'Dish updated!' : 'Dish added!');
      setItemModalOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to save dish.'),
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = orderedCats.findIndex((c) => c.id === active.id);
    const newIndex = orderedCats.findIndex((c) => c.id === over.id);
    const updated = arrayMove(orderedCats, oldIndex, newIndex);
    setOrderedCats(updated);
    void reorderCategories(updated.map((c) => c.id))
      .then(() => toast.success('Category order saved.'))
      .catch(() => toast.error('Could not save order.'));
  };

  const handleDishDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const currentIds = visibleItems.map((i) => i.id);
    const oldIndex = currentIds.indexOf(String(active.id));
    const newIndex = currentIds.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const nextIds = arrayMove(currentIds, oldIndex, newIndex);
    setOrderedDishIds(nextIds);
    void reorderMenuItems(nextIds)
      .then(() => {
        toast.success('Dish order saved.');
        invalidateAll();
      })
      .catch(() => toast.error('Could not save dish order.'));
  };

  const handleItemImageUpload = async (file: File | undefined) => {
    if (!file || !activeRestaurant) return;
    setUploadingImage(true);
    try {
      const url = await uploadRestaurantImage(activeRestaurant.id, 'items', file);
      setItemImageUrl(url);
      toast.success('Dish image uploaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleQuickDishPhotoUpload = async (item: MenuItem, file: File) => {
    if (!activeRestaurant) return;
    setQuickUploadingItemId(item.id);
    try {
      const url = await uploadRestaurantImage(activeRestaurant.id, 'items', file);
      await updateMenuItem(item.id, { imageUrl: url });
      toast.success(`Photo added to ${item.name}!`);
      invalidateAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setQuickUploadingItemId(null);
    }
  };

  const importJsonMutation = useMutation({
    mutationFn: ({ data, mode }: { data: ParsedMenuImport; mode: 'merge' | 'replace' }) =>
      importMenuJsonIntoExisting(menuId!, activeRestaurant!.id, data, mode),
    onSuccess: (summary, vars) => {
      setImportModalOpen(false);
      if (vars.mode === 'replace') {
        setSelectedCategoryId(null);
      }
      invalidateAll();
      toast.success(
        `Imported ${summary.itemsCreated} dish(es) across ${summary.categoriesCreated} new` +
          (summary.categoriesReused > 0 ? ` & ${summary.categoriesReused} existing` : '') +
          ' category(ies)!'
      );
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'JSON import failed.'),
  });

  const handleExportMenuJson = () => {
    if (!menu) return;
    const payload = buildMenuExportPayload(menu, orderedCats, items);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${menu.slug || 'menu'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${items.length} dish(es) to JSON.`);
  };

  if (menuQuery.isLoading || !menu || !activeRestaurant) {
    return <p className="py-10 text-center text-sm text-slate-500">Loading menu editor...</p>;
  }

  const visibility = evaluateMenuVisibility(menu, activeRestaurant);
  const otherCategories = orderedCats.filter((c) => c.id !== deleteCatTarget?.id);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/app/menus"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Menus
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">{menu.name}</h1>
            <Badge variant={menu.isPublished ? 'brand' : 'default'}>
              {menu.isPublished ? 'Published' : 'Draft'}
            </Badge>
            <Badge variant={visibility.visible ? 'success' : 'warning'}>
              {visibility.ownerLabel}
            </Badge>
          </div>
          <p className="text-xs text-slate-500">
            {menu.description || 'No description yet.'}{' '}
            <button
              type="button"
              onClick={() => {
                setMenuTitle(menu.name);
                setMenuDesc(menu.description);
                setMenuEditOpen(true);
              }}
              className="font-medium text-brand-600 hover:underline"
            >
              Edit details
            </button>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={menu.isPublished ? 'outline' : 'default'}
            size="sm"
            onClick={() => {
              void setMenuPublished(menu.id, !menu.isPublished).then(() => {
                toast.success(!menu.isPublished ? 'Menu published.' : 'Menu unpublished.');
                invalidateAll();
              });
            }}
          >
            {menu.isPublished ? 'Unpublish' : 'Publish'}
          </Button>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5">
            <span className="text-xs font-medium text-slate-700">Active</span>
            <Switch
              label="Toggle active"
              checked={menu.isActive}
              onCheckedChange={(next) => {
                void setMenuActive(menu.id, next).then(() => {
                  toast.success(next ? 'Menu activated.' : 'Menu deactivated.');
                  invalidateAll();
                });
              }}
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setImportModalOpen(true)}>
            <FileJson className="h-3.5 w-3.5" />
            Import JSON
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={orderedCats.length === 0}
            onClick={handleExportMenuJson}
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
          <Button variant="outline" size="sm" onClick={openScheduleModal}>
            <Clock className="h-3.5 w-3.5" />
            Schedule
          </Button>
          <Link to={`/app/menus/${menu.id}/qr`}>
            <Button variant="outline" size="sm">
              <QrCode className="h-3.5 w-3.5" />
              QR Code
            </Button>
          </Link>
          <a
            href={`/r/${activeRestaurant.slug}/${menu.slug}?preview=1`}
            target="_blank"
            rel="noreferrer"
          >
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Preview
            </Button>
          </a>
        </div>
      </div>

      {menu.scheduleEnabled && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs text-sky-900">
          <strong>Schedule enabled:</strong> {formatScheduleSummary(menu.schedule)} (
          {activeRestaurant.timezone}). Manual deactivation always overrides this schedule.
        </div>
      )}

      {/* Main Editor Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Categories Sidebar */}
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm">Categories</CardTitle>
            <Button size="sm" variant="outline" onClick={() => openCatModal()}>
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {catsQuery.error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                Could not load categories:{' '}
                {catsQuery.error instanceof Error ? catsQuery.error.message : 'Unknown error'}
              </div>
            )}
            {catsQuery.isLoading ? (
              <p className="py-4 text-center text-xs text-slate-500">Loading categories...</p>
            ) : orderedCats.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                Add your first category (e.g. Starters, Main Course, Drinks).
              </p>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext
                  items={orderedCats.map((c) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-2">
                    {orderedCats.map((cat) => (
                      <SortableCategoryRow
                        key={cat.id}
                        category={cat}
                        selected={cat.id === selectedCategoryId}
                        count={itemCountByCat[cat.id] ?? 0}
                        onSelect={() => setSelectedCategoryId(cat.id)}
                        onEdit={() => openCatModal(cat)}
                        onDelete={() => {
                          setDeleteCatTarget(cat);
                          const fallback = orderedCats.find((c) => c.id !== cat.id);
                          setMoveTargetId(fallback?.id ?? '');
                          setDeleteCatStrategy(fallback ? 'move' : 'delete');
                        }}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </CardContent>
        </Card>

        {/* Dishes Panel */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2 pb-3 sm:flex-row">
            <div>
              <CardTitle className="text-sm">
                {showMissingPhotosOnly
                  ? 'Dishes Missing Photos (All Categories)'
                  : (orderedCats.find((c) => c.id === selectedCategoryId)?.name ?? 'Dishes')}
              </CardTitle>
              <p className="text-xs text-slate-500">
                {visibleItems.length} dish(es) shown · Click any photo tile to upload instantly
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowMissingPhotosOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    showMissingPhotosOnly
                      ? 'border-amber-500 bg-amber-100 text-amber-900'
                      : missingPhotoCount > 0
                        ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  {missingPhotoCount > 0
                    ? `Missing photos (${missingPhotoCount})`
                    : 'All photos added'}
                </button>
              )}
              <Button
                size="sm"
                disabled={orderedCats.length === 0}
                onClick={() => openItemModal()}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Dish
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {itemsQuery.error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                Could not load dishes:{' '}
                {itemsQuery.error instanceof Error ? itemsQuery.error.message : 'Unknown error'}
              </div>
            )}
            {orderedCats.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Create a category or import your entire menu from JSON
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setImportModalOpen(true)}>
                    <FileJson className="h-4 w-4" />
                    Import JSON
                  </Button>
                  <Button size="sm" onClick={() => openCatModal()}>
                    <Plus className="h-4 w-4" />
                    Add Category
                  </Button>
                </div>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  {showMissingPhotosOnly
                    ? 'Every dish already has a photo!'
                    : 'No dishes in this category yet'}
                </p>
                {showMissingPhotosOnly ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3"
                    onClick={() => setShowMissingPhotosOnly(false)}
                  >
                    Show Selected Category
                  </Button>
                ) : (
                  <Button size="sm" className="mt-3" onClick={() => openItemModal()}>
                    <Plus className="h-4 w-4" />
                    Add First Dish
                  </Button>
                )}
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDishDragEnd}
              >
                <SortableContext
                  items={visibleItems.map((i) => i.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-3">
                    {visibleItems.map((item) => (
                      <SortableDishRow
                        key={item.id}
                        item={item}
                        currency={activeRestaurant.currency}
                        categoryLabel={
                          showMissingPhotosOnly ? categoryNameById[item.categoryId] : undefined
                        }
                        disableReorder={showMissingPhotosOnly}
                        uploadingPhoto={quickUploadingItemId === item.id}
                        onQuickPhotoUpload={(file) => void handleQuickDishPhotoUpload(item, file)}
                        onToggleAvailable={(next) => {
                          void updateMenuItem(item.id, { isAvailable: next }).then(() => {
                            toast.success(next ? 'Marked available.' : 'Marked sold out.');
                            invalidateAll();
                          });
                        }}
                        onEdit={() => openItemModal(item)}
                        onDuplicate={() => {
                          void duplicateMenuItem(item, item.categoryId, items.length).then(() => {
                            toast.success('Dish duplicated.');
                            invalidateAll();
                          });
                        }}
                        onDelete={() => {
                          void deleteMenuItem(item.id).then(() => {
                            toast.success('Dish deleted.');
                            invalidateAll();
                          });
                        }}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Create/Edit Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit Category' : 'Add Category'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!catName.trim()) return;
            saveCatMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="c-name">Category Name *</Label>
            <Input
              id="c-name"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. South Indian, Starters, Desserts"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-desc">Description (optional)</Label>
            <Textarea
              id="c-desc"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCatModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveCatMutation.isPending}>
              {editingCat ? 'Save Category' : 'Add Category'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Safe Delete Category Modal */}
      <Modal
        open={Boolean(deleteCatTarget)}
        onClose={() => setDeleteCatTarget(null)}
        title={`Delete "${deleteCatTarget?.name}"?`}
        description="Choose what should happen to any dishes inside this category."
      >
        <div className="space-y-4">
          {deleteCatTarget && (itemCountByCat[deleteCatTarget.id] ?? 0) > 0 ? (
            <div className="space-y-3 text-sm">
              <p className="text-slate-700">
                This category contains{' '}
                <strong>{itemCountByCat[deleteCatTarget.id]} dish(es)</strong>.
              </p>
              {otherCategories.length > 0 && (
                <label className="flex items-start gap-2 rounded-lg border border-slate-200 p-3">
                  <input
                    type="radio"
                    name="delStrategy"
                    checked={deleteCatStrategy === 'move'}
                    onChange={() => setDeleteCatStrategy('move')}
                    className="mt-1"
                  />
                  <div className="flex-1 space-y-2">
                    <span className="font-medium text-slate-900">Move dishes to another category</span>
                    {deleteCatStrategy === 'move' && (
                      <Select
                        value={moveTargetId}
                        onChange={(e) => setMoveTargetId(e.target.value)}
                      >
                        {otherCategories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </Select>
                    )}
                  </div>
                </label>
              )}
              <label className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/50 p-3">
                <input
                  type="radio"
                  name="delStrategy"
                  checked={deleteCatStrategy === 'delete'}
                  onChange={() => setDeleteCatStrategy('delete')}
                  className="mt-1"
                />
                <span className="font-medium text-red-700">Delete all dishes inside this category</span>
              </label>
            </div>
          ) : (
            <p className="text-sm text-slate-600">This category is empty and safe to delete.</p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteCatTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={deleteCatMutation.isPending}
              onClick={() => deleteCatMutation.mutate()}
            >
              Confirm Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Food Item Create/Edit Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? 'Edit Dish' : 'Add Dish'}
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveItemMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="i-name">Dish Name *</Label>
              <Input
                id="i-name"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Paneer Butter Masala"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="i-price">Price ({activeRestaurant.currency}) *</Label>
              <Input
                id="i-price"
                type="number"
                min="0"
                step="0.01"
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
                placeholder="220"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="i-cat">Category *</Label>
              <Select
                id="i-cat"
                value={itemCategoryId}
                onChange={(e) => setItemCategoryId(e.target.value)}
              >
                {orderedCats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="i-food">Food Type</Label>
              <Select
                id="i-food"
                value={itemFoodType}
                onChange={(e) => setItemFoodType(e.target.value as FoodType)}
              >
                {Object.entries(FOOD_TYPE_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="i-portion">Portion / Variant (optional)</Label>
              <Input
                id="i-portion"
                value={itemPortion}
                onChange={(e) => setItemPortion(e.target.value)}
                placeholder="e.g. Half / Full, 250 ml"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="i-desc">Description</Label>
              <Textarea
                id="i-desc"
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                placeholder="Short appetizing description..."
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Labels</Label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(DISH_LABEL_META) as DishLabel[]).map((lbl) => {
                  const active = itemLabels.includes(lbl);
                  return (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() =>
                        setItemLabels((prev) =>
                          prev.includes(lbl) ? prev.filter((x) => x !== lbl) : [...prev, lbl]
                        )
                      }
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {DISH_LABEL_META[lbl].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Contains Allergens (optional)</Label>
              <div className="flex flex-wrap gap-2">
                {COMMON_ALLERGENS.map((allergen) => {
                  const active = itemAllergens.includes(allergen);
                  return (
                    <button
                      key={allergen}
                      type="button"
                      onClick={() =>
                        setItemAllergens((prev) =>
                          prev.includes(allergen)
                            ? prev.filter((x) => x !== allergen)
                            : [...prev, allergen]
                        )
                      }
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'border-amber-600 bg-amber-600 text-white'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {allergen}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label>Portion Variants (optional — Half / Full, S / M / L)</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setItemVariants((prev) => [...prev, { name: '', price: Number(itemPrice) || 0 }])
                  }
                >
                  <Plus className="h-3 w-3" />
                  Add Variant
                </Button>
              </div>
              {itemVariants.map((variant, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    placeholder="e.g. Half / Full"
                    value={variant.name}
                    onChange={(e) =>
                      setItemVariants((prev) =>
                        prev.map((v, i) => (i === idx ? { ...v, name: e.target.value } : v))
                      )
                    }
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-28"
                    placeholder="Price"
                    value={variant.price}
                    onChange={(e) =>
                      setItemVariants((prev) =>
                        prev.map((v, i) =>
                          i === idx ? { ...v, price: Number(e.target.value) } : v
                        )
                      )
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="text-red-600"
                    onClick={() => setItemVariants((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove variant"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:col-span-2">
              <p className="text-xs font-semibold text-slate-700">
                Optional Translations (auto-shows language switcher on customer menu)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  placeholder="Kannada name (ಕನ್ನಡ ಹೆಸರು)"
                  value={itemKnName}
                  onChange={(e) => setItemKnName(e.target.value)}
                />
                <Input
                  placeholder="Hindi name (हिन्दी नाम)"
                  value={itemHiName}
                  onChange={(e) => setItemHiName(e.target.value)}
                />
                <Input
                  placeholder="Kannada description (optional)"
                  value={itemKnDesc}
                  onChange={(e) => setItemKnDesc(e.target.value)}
                />
                <Input
                  placeholder="Hindi description (optional)"
                  value={itemHiDesc}
                  onChange={(e) => setItemHiDesc(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/50 px-3 py-2 sm:col-span-2">
              <span className="text-sm font-medium text-amber-900">Pin as Today&apos;s Special</span>
              <Switch checked={itemSpecial} onCheckedChange={setItemSpecial} />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label>Dish Photo (optional — auto-compressed free or paste URL)</Label>
              <div className="flex items-center gap-3">
                {itemImageUrl && (
                  <img
                    src={itemImageUrl}
                    alt="Dish preview"
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                )}
                <label className="cursor-pointer">
                  <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImage ? 'Compressing...' : 'Upload Photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    disabled={uploadingImage}
                    onChange={(e) => void handleItemImageUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
              <Input
                placeholder="Or paste dish image URL (https://...)"
                value={itemImageUrl.startsWith('data:') ? '' : itemImageUrl}
                onChange={(e) => setItemImageUrl(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 sm:col-span-2">
              <span className="text-sm font-medium text-slate-700">Currently Available</span>
              <Switch checked={itemAvailable} onCheckedChange={setItemAvailable} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setItemModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveItemMutation.isPending}>
              {editingItem ? 'Save Dish' : 'Add Dish'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Modal */}
      <Modal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Menu Serving Schedule"
        description={`Uses your restaurant timezone: ${activeRestaurant.timezone}. Overnight windows (e.g. 22:00–02:00) are supported.`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5">
            <div>
              <p className="text-sm font-medium text-slate-800">Enable Schedule</p>
              <p className="text-xs text-slate-500">Manual Active OFF always overrides schedule.</p>
            </div>
            <Switch checked={schedEnabled} onCheckedChange={setSchedEnabled} />
          </div>

          {schedEnabled && (
            <>
              <div className="space-y-1.5">
                <Label>Days of Week</Label>
                <div className="flex flex-wrap gap-1.5">
                  {DAY_LABELS.map((day, idx) => {
                    const selected = schedDays.includes(idx);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setSchedDays((prev) =>
                            prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx]
                          )
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          selected
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-slate-300 bg-white text-slate-600'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="s-start">Start Time</Label>
                  <Input
                    id="s-start"
                    type="time"
                    value={schedStart}
                    onChange={(e) => setSchedStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-end">End Time</Label>
                  <Input
                    id="s-end"
                    type="time"
                    value={schedEnd}
                    onChange={(e) => setSchedEnd(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setScheduleModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (schedEnabled && schedDays.length === 0) {
                  toast.error('Select at least one day.');
                  return;
                }
                void updateMenuSchedule(
                  menu.id,
                  schedEnabled,
                  schedEnabled ? { days: schedDays, startTime: schedStart, endTime: schedEnd } : null
                ).then(() => {
                  toast.success('Schedule updated!');
                  setScheduleModalOpen(false);
                  invalidateAll();
                });
              }}
            >
              Save Schedule
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Menu Details Modal */}
      <Modal
        open={menuEditOpen}
        onClose={() => setMenuEditOpen(false)}
        title="Edit Menu Details"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!menuTitle.trim()) return;
            void updateMenu(menu.id, { name: menuTitle.trim(), description: menuDesc.trim() }).then(
              () => {
                toast.success('Menu details updated.');
                setMenuEditOpen(false);
                invalidateAll();
              }
            );
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="me-title">Menu Name</Label>
            <Input
              id="me-title"
              value={menuTitle}
              onChange={(e) => setMenuTitle(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="me-desc">Description</Label>
            <Textarea
              id="me-desc"
              value={menuDesc}
              onChange={(e) => setMenuDesc(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setMenuEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      <MenuJsonImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        currency={activeRestaurant.currency}
        targetMode="existing_menu"
        existingMenuName={menu.name}
        importing={importJsonMutation.isPending}
        onConfirmImport={async ({ data, mode }) => {
          await importJsonMutation.mutateAsync({ data, mode });
        }}
      />
    </div>
  );
}
