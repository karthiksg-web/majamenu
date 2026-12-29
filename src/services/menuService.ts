import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  limit,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase';
import { slugify } from '@/lib/utils';
import type { ParsedMenuImport } from '@/lib/menuImport';
import type {
  Category,
  DishLabel,
  DishVariant,
  FoodType,
  LocalizedText,
  Menu,
  MenuItem,
  MenuSchedule,
  MenuThemeId,
} from '@/types';

export interface CreateMenuInput {
  restaurantId: string;
  restaurantSlug: string;
  name: string;
  description: string;
  language?: string;
  theme?: MenuThemeId;
  coverUrl?: string;
}

export async function fetchRestaurantMenus(restaurantId: string): Promise<Menu[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, 'menus'),
    where('restaurantId', '==', restaurantId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Menu);
}

export async function fetchMenuById(menuId: string): Promise<Menu | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, 'menus', menuId));
  return snap.exists() ? (snap.data() as Menu) : null;
}

export async function fetchPublicMenuBySlugs(
  restaurantSlug: string,
  menuSlug: string,
  restaurantId?: string,
  publicOnly = true
): Promise<Menu | null> {
  const db = getFirebaseDb();
  const constraints = restaurantId
    ? [where('restaurantId', '==', restaurantId), where('slug', '==', slugify(menuSlug))]
    : [where('restaurantSlug', '==', slugify(restaurantSlug)), where('slug', '==', slugify(menuSlug))];

  if (publicOnly) {
    constraints.push(where('isPublished', '==', true), where('isActive', '==', true));
  }

  const q = query(collection(db, 'menus'), ...constraints, limit(1));
  const snap = await getDocs(q);
  return snap.empty ? null : (snap.docs[0].data() as Menu);
}

export async function createMenu(input: CreateMenuInput): Promise<Menu> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, 'menus'));
  const baseSlug = slugify(input.name) || 'menu';
  const existing = await fetchRestaurantMenus(input.restaurantId);
  const slugTaken = existing.some((m) => m.slug === baseSlug);
  const slug = slugTaken ? `${baseSlug}-${ref.id.slice(0, 4).toLowerCase()}` : baseSlug;

  const now = Date.now();
  const menu: Menu = {
    id: ref.id,
    restaurantId: input.restaurantId,
    restaurantSlug: input.restaurantSlug,
    name: input.name.trim(),
    slug,
    description: input.description.trim(),
    language: input.language || 'en',
    theme: input.theme || 'classic',
    coverUrl: input.coverUrl,
    isPublished: false,
    isActive: false,
    scheduleEnabled: false,
    schedule: null,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(ref, menu);
  return menu;
}

export async function updateMenu(
  menuId: string,
  updates: Partial<Omit<Menu, 'id' | 'restaurantId' | 'createdAt'>>
): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'menus', menuId), {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function setMenuPublished(menuId: string, isPublished: boolean): Promise<void> {
  await updateMenu(menuId, { isPublished });
}

export async function setMenuActive(menuId: string, isActive: boolean): Promise<void> {
  await updateMenu(menuId, { isActive });
}

export async function updateMenuSchedule(
  menuId: string,
  scheduleEnabled: boolean,
  schedule: MenuSchedule | null
): Promise<void> {
  await updateMenu(menuId, { scheduleEnabled, schedule });
}

export async function deleteMenu(menuId: string, restaurantId?: string): Promise<void> {
  const db = getFirebaseDb();
  const batch = writeBatch(db);
  const catConstraints = restaurantId
    ? [where('menuId', '==', menuId), where('restaurantId', '==', restaurantId)]
    : [where('menuId', '==', menuId)];
  const [cats, items] = await Promise.all([
    getDocs(query(collection(db, 'categories'), ...catConstraints)),
    getDocs(query(collection(db, 'menu_items'), ...catConstraints)),
  ]);
  cats.forEach((d) => batch.delete(d.ref));
  items.forEach((d) => batch.delete(d.ref));
  batch.delete(doc(db, 'menus', menuId));
  await batch.commit();
}

// ---------- Categories ----------

export async function fetchMenuCategories(
  menuId: string,
  restaurantId?: string,
  publicOnly = false
): Promise<Category[]> {
  const db = getFirebaseDb();
  const constraints = [where('menuId', '==', menuId)];
  if (restaurantId) constraints.push(where('restaurantId', '==', restaurantId));
  if (publicOnly) constraints.push(where('isVisible', '==', true));
  const q = query(collection(db, 'categories'), ...constraints);
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as Category)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

export async function createCategory(input: {
  menuId: string;
  restaurantId: string;
  name: string;
  description?: string;
  sortOrder: number;
}): Promise<Category> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, 'categories'));
  const now = Date.now();
  const category: Category = {
    id: ref.id,
    menuId: input.menuId,
    restaurantId: input.restaurantId,
    name: input.name.trim(),
    description: input.description?.trim() ?? '',
    sortOrder: input.sortOrder,
    isVisible: true,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(ref, category);
  return category;
}

export async function updateCategory(
  categoryId: string,
  updates: Partial<Omit<Category, 'id' | 'menuId' | 'restaurantId' | 'createdAt'>>
): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'categories', categoryId), {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function reorderCategories(orderedIds: string[]): Promise<void> {
  const db = getFirebaseDb();
  const batch = writeBatch(db);
  const now = Date.now();
  orderedIds.forEach((id, index) => {
    batch.update(doc(db, 'categories', id), { sortOrder: index, updatedAt: now });
  });
  await batch.commit();
}

export async function deleteCategoryWithStrategy(
  categoryId: string,
  strategy: { mode: 'delete_items' } | { mode: 'move_items'; targetCategoryId: string },
  restaurantId?: string
): Promise<void> {
  const db = getFirebaseDb();
  const constraints = [where('categoryId', '==', categoryId)];
  if (restaurantId) constraints.push(where('restaurantId', '==', restaurantId));
  const itemsSnap = await getDocs(query(collection(db, 'menu_items'), ...constraints));
  const batch = writeBatch(db);
  const now = Date.now();
  itemsSnap.forEach((d) => {
    if (strategy.mode === 'delete_items') {
      batch.delete(d.ref);
    } else {
      batch.update(d.ref, { categoryId: strategy.targetCategoryId, updatedAt: now });
    }
  });
  batch.delete(doc(db, 'categories', categoryId));
  await batch.commit();
}

// ---------- Menu Items ----------

export async function fetchMenuItems(
  menuId: string,
  restaurantId?: string
): Promise<MenuItem[]> {
  const db = getFirebaseDb();
  const constraints = [where('menuId', '==', menuId)];
  if (restaurantId) constraints.push(where('restaurantId', '==', restaurantId));
  const q = query(collection(db, 'menu_items'), ...constraints);
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as MenuItem)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

export async function fetchRestaurantItemCounts(restaurantId: string): Promise<{
  totalItems: number;
  byMenu: Record<string, number>;
}> {
  const db = getFirebaseDb();
  const snap = await getDocs(query(collection(db, 'menu_items'), where('restaurantId', '==', restaurantId)));
  const byMenu: Record<string, number> = {};
  snap.docs.forEach((d) => {
    const data = d.data() as MenuItem;
    byMenu[data.menuId] = (byMenu[data.menuId] ?? 0) + 1;
  });
  return { totalItems: snap.size, byMenu };
}

export async function fetchRestaurantCategoryCounts(restaurantId: string): Promise<Record<string, number>> {
  const db = getFirebaseDb();
  const snap = await getDocs(query(collection(db, 'categories'), where('restaurantId', '==', restaurantId)));
  const byMenu: Record<string, number> = {};
  snap.docs.forEach((d) => {
    const data = d.data() as Category;
    byMenu[data.menuId] = (byMenu[data.menuId] ?? 0) + 1;
  });
  return byMenu;
}

export interface CreateMenuItemInput {
  menuId: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  foodType: FoodType;
  isAvailable?: boolean;
  isSpecial?: boolean;
  variants?: DishVariant[];
  translations?: Record<string, LocalizedText>;
  labels?: DishLabel[];
  allergens?: string[];
  prepTimeMinutes?: number;
  portionDetails?: string;
  sortOrder: number;
}

export async function createMenuItem(input: CreateMenuItemInput): Promise<MenuItem> {
  if (!Number.isFinite(input.price) || input.price < 0) {
    throw new Error('Price must be a valid non-negative number.');
  }
  const db = getFirebaseDb();
  const ref = doc(collection(db, 'menu_items'));
  const now = Date.now();
  const item: MenuItem = {
    id: ref.id,
    menuId: input.menuId,
    restaurantId: input.restaurantId,
    categoryId: input.categoryId,
    name: input.name.trim(),
    description: input.description.trim(),
    price: Math.round(input.price * 100) / 100,
    imageUrl: input.imageUrl,
    foodType: input.foodType,
    isAvailable: input.isAvailable ?? true,
    isSpecial: input.isSpecial ?? false,
    variants: input.variants ?? [],
    translations: input.translations,
    labels: input.labels ?? [],
    allergens: input.allergens ?? [],
    prepTimeMinutes: input.prepTimeMinutes,
    portionDetails: input.portionDetails?.trim(),
    sortOrder: input.sortOrder,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(ref, item);
  return item;
}

export async function updateMenuItem(
  itemId: string,
  updates: Partial<Omit<MenuItem, 'id' | 'menuId' | 'restaurantId' | 'createdAt'>>
): Promise<void> {
  if (updates.price !== undefined && (!Number.isFinite(updates.price) || updates.price < 0)) {
    throw new Error('Price must be a valid non-negative number.');
  }
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'menu_items', itemId), {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function deleteMenuItem(itemId: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, 'menu_items', itemId));
}

export async function reorderMenuItems(orderedIds: string[]): Promise<void> {
  const db = getFirebaseDb();
  const batch = writeBatch(db);
  const now = Date.now();
  orderedIds.forEach((id, index) => {
    batch.update(doc(db, 'menu_items', id), { sortOrder: index, updatedAt: now });
  });
  await batch.commit();
}

/**
 * Duplicates a menu along with all its categories and dishes into a new Draft menu.
 */
export async function duplicateMenu(source: Menu): Promise<Menu> {
  const db = getFirebaseDb();
  const newMenu = await createMenu({
    restaurantId: source.restaurantId,
    restaurantSlug: source.restaurantSlug,
    name: `${source.name} (Copy)`,
    description: source.description,
    language: source.language,
    theme: source.theme,
    coverUrl: source.coverUrl,
  });

  const [sourceCats, sourceItems] = await Promise.all([
    fetchMenuCategories(source.id, source.restaurantId),
    fetchMenuItems(source.id, source.restaurantId),
  ]);

  if (sourceCats.length === 0 && sourceItems.length === 0) {
    return newMenu;
  }

  const batch = writeBatch(db);
  const now = Date.now();
  const catIdMap = new Map<string, string>();

  sourceCats.forEach((cat) => {
    const newCatRef = doc(collection(db, 'categories'));
    catIdMap.set(cat.id, newCatRef.id);
    batch.set(newCatRef, {
      id: newCatRef.id,
      menuId: newMenu.id,
      restaurantId: source.restaurantId,
      name: cat.name,
      description: cat.description,
      sortOrder: cat.sortOrder,
      isVisible: cat.isVisible,
      createdAt: now,
      updatedAt: now,
    });
  });

  sourceItems.forEach((item) => {
    const mappedCatId = catIdMap.get(item.categoryId);
    if (!mappedCatId) return;
    const newItemRef = doc(collection(db, 'menu_items'));
    batch.set(newItemRef, {
      ...item,
      id: newItemRef.id,
      menuId: newMenu.id,
      categoryId: mappedCatId,
      createdAt: now,
      updatedAt: now,
    });
  });

  await batch.commit();
  return newMenu;
}

export async function duplicateMenuItem(item: MenuItem, targetCategoryId: string, sortOrder: number): Promise<MenuItem> {
  return createMenuItem({
    menuId: item.menuId,
    restaurantId: item.restaurantId,
    categoryId: targetCategoryId,
    name: `${item.name} (Copy)`,
    description: item.description,
    price: item.price,
    imageUrl: item.imageUrl,
    foodType: item.foodType,
    isAvailable: item.isAvailable,
    labels: item.labels,
    allergens: item.allergens,
    prepTimeMinutes: item.prepTimeMinutes,
    portionDetails: item.portionDetails,
    sortOrder,
  });
}

// ---------- Bulk JSON Menu Import ----------

const FIRESTORE_BATCH_LIMIT = 400;

interface BatchOp {
  apply: (batch: ReturnType<typeof writeBatch>) => void;
}

async function commitBatchOps(db: ReturnType<typeof getFirebaseDb>, ops: BatchOp[]): Promise<void> {
  for (let i = 0; i < ops.length; i += FIRESTORE_BATCH_LIMIT) {
    const batch = writeBatch(db);
    const chunk = ops.slice(i, i + FIRESTORE_BATCH_LIMIT);
    chunk.forEach((op) => op.apply(batch));
    await batch.commit();
  }
}

export interface MenuImportSummary {
  categoriesCreated: number;
  categoriesReused: number;
  itemsCreated: number;
  itemsDeleted: number;
}

/**
 * Bulk-imports validated JSON categories and dishes into an existing menu.
 * Automatically chunks writes to stay safely below Firestore's 500-op batch limit.
 */
export async function importMenuJsonIntoExisting(
  menuId: string,
  restaurantId: string,
  data: ParsedMenuImport,
  mode: 'merge' | 'replace' = 'merge'
): Promise<MenuImportSummary> {
  const db = getFirebaseDb();
  const now = Date.now();
  const ops: BatchOp[] = [];

  let categoriesCreated = 0;
  let categoriesReused = 0;
  let itemsCreated = 0;
  let itemsDeleted = 0;

  const existingCatByName = new Map<string, Category>();
  let nextCatSortOrder = 0;
  const nextItemSortByCat = new Map<string, number>();

  const [existingCats, existingItems] = await Promise.all([
    fetchMenuCategories(menuId, restaurantId),
    fetchMenuItems(menuId, restaurantId),
  ]);

  if (mode === 'replace') {
    existingCats.forEach((cat) => {
      ops.push({ apply: (batch) => batch.delete(doc(db, 'categories', cat.id)) });
    });
    existingItems.forEach((item) => {
      itemsDeleted += 1;
      ops.push({ apply: (batch) => batch.delete(doc(db, 'menu_items', item.id)) });
    });
  } else {
    existingCats.forEach((cat) => {
      existingCatByName.set(cat.name.trim().toLowerCase(), cat);
      nextCatSortOrder = Math.max(nextCatSortOrder, (cat.sortOrder ?? 0) + 1);
    });
    existingItems.forEach((item) => {
      const nextOrder = Math.max(nextItemSortByCat.get(item.categoryId) ?? 0, (item.sortOrder ?? 0) + 1);
      nextItemSortByCat.set(item.categoryId, nextOrder);
    });
  }

  for (const catInput of data.categories) {
    const key = catInput.name.trim().toLowerCase();
    let categoryId: string;

    if (mode === 'merge' && existingCatByName.has(key)) {
      categoryId = existingCatByName.get(key)!.id;
      categoriesReused += 1;
    } else {
      const catRef = doc(collection(db, 'categories'));
      categoryId = catRef.id;
      categoriesCreated += 1;
      const catDoc: Category = {
        id: catRef.id,
        menuId,
        restaurantId,
        name: catInput.name.trim(),
        description: catInput.description.trim(),
        translations: catInput.translations,
        sortOrder: nextCatSortOrder,
        isVisible: catInput.isVisible,
        createdAt: now,
        updatedAt: now,
      };
      nextCatSortOrder += 1;
      ops.push({ apply: (batch) => batch.set(catRef, catDoc) });
    }

    let itemSortOrder = nextItemSortByCat.get(categoryId) ?? 0;
    for (const itemInput of catInput.items) {
      const itemRef = doc(collection(db, 'menu_items'));
      itemsCreated += 1;
      const itemDoc: MenuItem = {
        id: itemRef.id,
        menuId,
        restaurantId,
        categoryId,
        name: itemInput.name.trim(),
        description: itemInput.description.trim(),
        price: itemInput.price,
        variants: itemInput.variants,
        isSpecial: itemInput.isSpecial,
        imageUrl: itemInput.imageUrl,
        foodType: itemInput.foodType,
        isAvailable: itemInput.isAvailable,
        labels: itemInput.labels,
        allergens: itemInput.allergens,
        prepTimeMinutes: itemInput.prepTimeMinutes,
        portionDetails: itemInput.portionDetails,
        translations: itemInput.translations,
        sortOrder: itemSortOrder,
        createdAt: now,
        updatedAt: now,
      };
      itemSortOrder += 1;
      ops.push({ apply: (batch) => batch.set(itemRef, itemDoc) });
    }
    nextItemSortByCat.set(categoryId, itemSortOrder);
  }

  await commitBatchOps(db, ops);
  await updateMenu(menuId, {});

  return {
    categoriesCreated,
    categoriesReused,
    itemsCreated,
    itemsDeleted,
  };
}

/**
 * Creates a brand-new Draft menu and bulk-imports validated JSON categories and dishes into it.
 */
export async function createMenuFromImport(
  restaurantId: string,
  restaurantSlug: string,
  data: ParsedMenuImport,
  overrides?: { name?: string; description?: string; language?: string; theme?: MenuThemeId }
): Promise<{ menu: Menu; summary: MenuImportSummary }> {
  const menu = await createMenu({
    restaurantId,
    restaurantSlug,
    name: (overrides?.name?.trim() || data.name?.trim() || 'Imported Menu'),
    description: (overrides?.description?.trim() ?? data.description ?? ''),
    language: overrides?.language || data.language || 'en',
    theme: overrides?.theme || data.theme || 'classic',
  });

  const summary = await importMenuJsonIntoExisting(menu.id, restaurantId, data, 'merge');
  return { menu, summary };
}
