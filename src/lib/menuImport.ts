import { z } from 'zod';
import type {
  Category,
  DishLabel,
  DishVariant,
  FoodType,
  LocalizedText,
  Menu,
  MenuItem,
  MenuThemeId,
} from '@/types';

const FOOD_TYPES: FoodType[] = ['veg', 'non_veg', 'egg', 'vegan', 'other'];
const DISH_LABELS: DishLabel[] = ['bestseller', 'new', 'chefs_special', 'spicy'];
const MENU_THEMES: MenuThemeId[] = [
  'classic',
  'minimal',
  'premium',
  'cafe',
  'dark',
  'traditional',
];

function normalizeFoodType(value: unknown): FoodType {
  if (typeof value !== 'string') return 'veg';
  const cleaned = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (cleaned === 'nonveg' || cleaned === 'non_veg' || cleaned === 'meat') return 'non_veg';
  if (cleaned === 'veg' || cleaned === 'vegetarian') return 'veg';
  if (cleaned === 'egg' || cleaned === 'eggetarian') return 'egg';
  if (cleaned === 'vegan' || cleaned === 'plant_based') return 'vegan';
  if (FOOD_TYPES.includes(cleaned as FoodType)) return cleaned as FoodType;
  return 'other';
}

function normalizeDishLabels(value: unknown): DishLabel[] {
  if (!Array.isArray(value)) return [];
  const result = new Set<DishLabel>();
  for (const raw of value) {
    if (typeof raw !== 'string') continue;
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[\s-]+/g, '_');
    if (cleaned === 'chef_special' || cleaned === 'chefs_special' || cleaned === 'special') {
      result.add('chefs_special');
    } else if (cleaned === 'best_seller' || cleaned === 'bestseller' || cleaned === 'popular') {
      result.add('bestseller');
    } else if (DISH_LABELS.includes(cleaned as DishLabel)) {
      result.add(cleaned as DishLabel);
    }
  }
  return Array.from(result);
}

const localizedTextSchema = z.object({
  name: z.string().trim().optional(),
  description: z.string().trim().optional(),
});

const variantSchema = z.object({
  name: z.string().trim().min(1, 'Variant name is required'),
  price: z.coerce.number().finite().min(0, 'Variant price must be 0 or greater'),
});

const rawItemSchema = z
  .object({
    name: z.string().trim().min(1, 'Dish name is required'),
    description: z.string().trim().optional().default(''),
    price: z.coerce.number().finite().min(0, 'Price must be 0 or greater'),
    foodType: z.unknown().optional(),
    isAvailable: z.boolean().optional().default(true),
    isSpecial: z.boolean().optional().default(false),
    variants: z.array(variantSchema).optional(),
    labels: z.unknown().optional(),
    allergens: z.array(z.string().trim().min(1)).optional().default([]),
    prepTimeMinutes: z.coerce.number().finite().positive().optional(),
    portionDetails: z.string().trim().optional(),
    portion: z.string().trim().optional(),
    imageUrl: z.string().trim().optional(),
    translations: z.record(z.string(), localizedTextSchema).optional(),
  })
  .transform((item) => {
    const rawImage = item.imageUrl?.trim();
    const safeImageUrl =
      rawImage && (rawImage.startsWith('https://') || rawImage.startsWith('http://'))
        ? rawImage
        : undefined;
    const portionDetails = item.portionDetails || item.portion || undefined;
    const variants: DishVariant[] = (item.variants ?? []).map((v) => ({
      name: v.name,
      price: Math.round(v.price * 100) / 100,
    }));
    const translations: Record<string, LocalizedText> | undefined = item.translations
      ? Object.fromEntries(
          Object.entries(item.translations).filter(([, t]) => Boolean(t.name || t.description))
        )
      : undefined;

    return {
      name: item.name,
      description: item.description ?? '',
      price: Math.round(item.price * 100) / 100,
      foodType: normalizeFoodType(item.foodType),
      isAvailable: item.isAvailable ?? true,
      isSpecial: item.isSpecial ?? false,
      variants,
      labels: normalizeDishLabels(item.labels),
      allergens: item.allergens ?? [],
      prepTimeMinutes: item.prepTimeMinutes,
      portionDetails,
      imageUrl: safeImageUrl,
      translations: translations && Object.keys(translations).length > 0 ? translations : undefined,
    };
  });

const rawCategorySchema = z
  .object({
    name: z.string().trim().min(1, 'Category name is required'),
    description: z.string().trim().optional().default(''),
    isVisible: z.boolean().optional().default(true),
    translations: z.record(z.string(), localizedTextSchema).optional(),
    items: z.array(rawItemSchema).optional(),
    dishes: z.array(rawItemSchema).optional(),
  })
  .transform((cat) => {
    const mergedItems = cat.items ?? cat.dishes ?? [];
    const translations: Record<string, LocalizedText> | undefined = cat.translations
      ? Object.fromEntries(
          Object.entries(cat.translations).filter(([, t]) => Boolean(t.name || t.description))
        )
      : undefined;
    return {
      name: cat.name,
      description: cat.description ?? '',
      isVisible: cat.isVisible ?? true,
      translations: translations && Object.keys(translations).length > 0 ? translations : undefined,
      items: mergedItems,
    };
  });

const fullMenuImportSchema = z.object({
  name: z.string().trim().optional(),
  description: z.string().trim().optional(),
  language: z.string().trim().optional(),
  theme: z.string().trim().optional(),
  categories: z.array(rawCategorySchema).min(1, 'Include at least one category'),
});

export interface ParsedMenuImportItem {
  name: string;
  description: string;
  price: number;
  foodType: FoodType;
  isAvailable: boolean;
  isSpecial: boolean;
  variants: DishVariant[];
  labels: DishLabel[];
  allergens: string[];
  prepTimeMinutes?: number;
  portionDetails?: string;
  imageUrl?: string;
  translations?: Record<string, LocalizedText>;
}

export interface ParsedMenuImportCategory {
  name: string;
  description: string;
  isVisible: boolean;
  translations?: Record<string, LocalizedText>;
  items: ParsedMenuImportItem[];
}

export interface ParsedMenuImport {
  name?: string;
  description?: string;
  language?: string;
  theme?: MenuThemeId;
  categories: ParsedMenuImportCategory[];
  totalCategories: number;
  totalItems: number;
  warnings: string[];
}

export type ParseMenuImportResult =
  | { ok: true; data: ParsedMenuImport }
  | { ok: false; errors: string[] };

function formatZodIssues(error: z.ZodError): string[] {
  return error.issues.slice(0, 12).map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
    return `${path}: ${issue.message}`;
  });
}

function mergeDuplicateCategories(
  categories: ParsedMenuImportCategory[]
): { merged: ParsedMenuImportCategory[]; warnings: string[] } {
  const byKey = new Map<string, ParsedMenuImportCategory>();
  const warnings: string[] = [];

  for (const cat of categories) {
    const key = cat.name.trim().toLowerCase();
    const existing = byKey.get(key);
    if (existing) {
      existing.items.push(...cat.items);
      if (!existing.description && cat.description) existing.description = cat.description;
      warnings.push(`Merged duplicate category "${cat.name}" into one section.`);
    } else {
      byKey.set(key, {
        ...cat,
        items: [...cat.items],
      });
    }
  }

  return { merged: Array.from(byKey.values()), warnings };
}

export function parseMenuImportJson(rawText: string): ParseMenuImportResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, errors: ['Please upload a .json file or paste menu JSON content.'] };
  }

  // Strip optional markdown code fences if user pasted straight from ChatGPT/Gemini.
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(unfenced);
  } catch (err) {
    return {
      ok: false,
      errors: [
        `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Could not parse JSON.'}`,
      ],
    };
  }

  const normalizedRoot = Array.isArray(parsedJson) ? { categories: parsedJson } : parsedJson;
  const result = fullMenuImportSchema.safeParse(normalizedRoot);

  if (!result.success) {
    return { ok: false, errors: formatZodIssues(result.error) };
  }

  const { merged, warnings } = mergeDuplicateCategories(result.data.categories);
  const totalItems = merged.reduce((sum, cat) => sum + cat.items.length, 0);

  if (totalItems === 0) {
    warnings.push('No dishes found in the JSON — only empty categories will be created.');
  }

  const safeTheme =
    result.data.theme && MENU_THEMES.includes(result.data.theme as MenuThemeId)
      ? (result.data.theme as MenuThemeId)
      : undefined;

  return {
    ok: true,
    data: {
      name: result.data.name || undefined,
      description: result.data.description || undefined,
      language: result.data.language || undefined,
      theme: safeTheme,
      categories: merged,
      totalCategories: merged.length,
      totalItems,
      warnings,
    },
  };
}

export function buildMenuExportPayload(
  menu: Menu,
  categories: Category[],
  items: MenuItem[]
) {
  const sortedCats = [...categories].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const itemsByCat = new Map<string, MenuItem[]>();

  items.forEach((item) => {
    const list = itemsByCat.get(item.categoryId) ?? [];
    list.push(item);
    itemsByCat.set(item.categoryId, list);
  });

  return {
    name: menu.name,
    description: menu.description,
    language: menu.language,
    theme: menu.theme,
    categories: sortedCats.map((cat) => {
      const catItems = (itemsByCat.get(cat.id) ?? []).sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
      );
      return {
        name: cat.name,
        description: cat.description,
        isVisible: cat.isVisible,
        ...(cat.translations ? { translations: cat.translations } : {}),
        items: catItems.map((item) => ({
          name: item.name,
          description: item.description,
          price: item.price,
          foodType: item.foodType,
          isAvailable: item.isAvailable,
          ...(item.isSpecial ? { isSpecial: true } : {}),
          ...(item.variants && item.variants.length > 0 ? { variants: item.variants } : {}),
          ...(item.labels.length > 0 ? { labels: item.labels } : {}),
          ...(item.allergens.length > 0 ? { allergens: item.allergens } : {}),
          ...(item.prepTimeMinutes ? { prepTimeMinutes: item.prepTimeMinutes } : {}),
          ...(item.portionDetails ? { portionDetails: item.portionDetails } : {}),
          // Keep portable https URLs only; inline base64 photos stay in full backups.
          ...(item.imageUrl && item.imageUrl.startsWith('http') ? { imageUrl: item.imageUrl } : {}),
          ...(item.translations ? { translations: item.translations } : {}),
        })),
      };
    }),
  };
}

export const SAMPLE_MENU_IMPORT_JSON = JSON.stringify(
  {
    name: 'All-Day Menu',
    description: 'Freshly prepared dishes served all day.',
    language: 'en',
    theme: 'classic',
    categories: [
      {
        name: 'Starters',
        description: 'Crispy appetizers to begin your meal',
        items: [
          {
            name: 'Paneer Tikka',
            description: 'Charcoal-grilled cottage cheese cubes marinated in spices.',
            price: 240,
            foodType: 'veg',
            labels: ['bestseller'],
            portionDetails: '6 pcs',
            allergens: ['Dairy'],
          },
          {
            name: 'Chicken 65',
            description: 'Spicy South Indian crispy fried chicken bites.',
            price: 280,
            foodType: 'non_veg',
            labels: ['spicy'],
            portionDetails: '1 plate',
          },
        ],
      },
      {
        name: 'Beverages',
        description: 'Chilled & hot drinks',
        items: [
          {
            name: 'Filter Coffee',
            description: 'Traditional South Indian decoction coffee.',
            price: 60,
            foodType: 'veg',
            variants: [
              { name: 'Regular', price: 60 },
              { name: 'Strong', price: 75 },
            ],
          },
        ],
      },
    ],
  },
  null,
  2
);

export const AI_MENU_EXTRACTION_PROMPT = `Convert the attached menu photo/PDF into strictly valid JSON only (no extra commentary) using this exact structure:
{
  "name": "Menu Name",
  "description": "Short subtitle",
  "categories": [
    {
      "name": "Category Name",
      "description": "",
      "items": [
        {
          "name": "Dish Name",
          "description": "Short description if visible, otherwise empty string",
          "price": 120,
          "foodType": "veg",
          "labels": [],
          "portionDetails": "",
          "variants": []
        }
      ]
    }
  ]
}
Rules:
- "foodType" must be one of: "veg", "non_veg", "egg", "vegan", "other".
- "price" must be a number (no currency symbols). If a dish has sizes (e.g. Half/Full), put the lowest price in "price" and list sizes in "variants" as [{"name":"Half","price":120},{"name":"Full","price":220}].
- "labels" may contain only: "bestseller", "new", "chefs_special", "spicy".
- Do NOT include imageUrl — images will be added manually.
- Output ONLY valid JSON.`;
